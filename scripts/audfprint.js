/*
 * audfprint match fan-out: the database shards (.pklz) are spread round-robin
 * over --threads worker processes, and each worker has its shards matched one at
 * a time by a Python matcher it keeps running (libs/audfprint/match_server.py,
 * the same code as `audfprint.py match`).
 *
 * A shard that cannot be matched (a corrupt or truncated .pklz, a MemoryError,
 * a shard deleted mid-run) is reported and skipped; it never takes the run
 * down with it, and the primary never waits for a shard that cannot report.
 *
 * Scheduling and temp files:
 *   - scheduling is round-robin: shard i goes to worker i % threads, in order;
 *   - a shard being matched has a temp/<shard>.match.txt, created before its
 *     match starts and deleted once its results are folded in (the 2nd, 3rd ...
 *     shard with the same file name uses temp/<shard>~2.match.txt, ~3 ...; see
 *     assignMatchFiles);
 *   - each finished shard prints "(n/total) Analysis completed for: <shard>".
 *
 * Output: temp/_results.ndjson and temp/_failed_pklzs.txt (one
 * "<path>\t<reason>" line per shard that could not be matched).
 * _results.ndjson has one match per line, as JSON: a query, a song of a
 * database file, how well they matched, the hashes of the pair's strongest
 * other alignment (second_hashes, from the same line as the aligned hashes
 * kept), how many of the shard's lines named that pair (counter) and the
 * database file (pklz_path). Each finished shard's matches are added at its
 * end, so the file never has to be held or written whole, whatever its size.
 * temp/_checkpoint.ndjson gets one line for each shard once its matches are
 * in: the shard, its error if it failed, and the length of _results.ndjson
 * after it. While the search runs, lines are only added to it. werzatsong.js
 * --resume carries on from it after a crash or cancel: --resume-from
 * <checkpoint> cuts _results.ndjson back to the length its last whole line
 * names and starts from there, the shard list then holding only the shards
 * still to do.
 *
 * Load speed: checksums are verified once.
 * Every .pklz is a gzip file, and verifying its CRC32 costs about a quarter
 * of loading it. The matcher reports each file whose checksum it verified
 * (size and modification time, read from the open file), the primary keeps
 * them in cache/pklz-verified.json, and on later searches sends that back
 * with the file: if the file still has that size and time, the matcher skips
 * the CRC32 (libs/audfprint/hash_table.py, _read_pklz; the deflate data and
 * every length are still checked). A file is verified again when it changes
 * and anyway every CHECKSUM_REVERIFY_DAYS days, give or take half, so that not
 * all files come due at once. VERIFY_CHECKSUMS=always (environment or .env)
 * verifies every file on every search.
 *
 * Read ahead: with each shard a worker tells its matcher which shard it will
 * ask for next, and the matcher reads that file while it matches the current
 * one (libs/audfprint/match_server.py).
 *
 * --timeout <seconds>: a shard whose matcher has not answered by then is
 * reported as failed and its matcher stopped (the next shard starts a new one),
 * instead of one hung Python holding up its worker for good. --timeout 0 sets
 * no limit: werzatsong.js gives it to a search of .afpt and .afpk files alone,
 * which can have any number of them.
 */

const dotenv = require('dotenv')
const { spawn } = require('node:child_process')
const cluster = require('node:cluster')
const { appendFileSync, closeSync, createReadStream, existsSync, ftruncateSync, fstatSync, mkdirSync, openSync, readFileSync, renameSync, unlinkSync, writeFileSync, writeSync } = require('node:fs')
const { basename, dirname, join } = require('node:path')
const readline = require('node:readline')
const { hideBin } = require('yargs/helpers')
const yargs = require('yargs/yargs')
const consts = require('../utils/consts')
const { t } = require('../utils/i18n')

// WerZatSong's own .env, wherever it is started from.
dotenv.config({ path: consts.ENV_FILE })

const { argv } = yargs(hideBin(process.argv))

const FAILED_FILE = join(consts.TEMP_FOLDER, '_failed_pklzs.txt')
const CHECKPOINT_FILE = join(consts.TEMP_FOLDER, '_checkpoint.ndjson')
const CHECKPOINT_VERSION = 3
const APPEND_CHUNK_BYTES = 1 << 20
const STDERR_TAIL_BYTES = 4096
// Between a minute and a day, or null for no limit (--timeout 0). Node's
// timers hold at most 2^31 - 1 ms (24.8 days) and fire at once when given
// more, which would fail every shard at once.
const SHARD_TIMEOUT_MS = Number(argv.timeout) === 0 ? null : Math.min(Math.max(60, Number(argv.timeout) || 900), 24 * 60 * 60) * 1000

const MATCH_SUFFIX = '.match.txt'

// Verified checksums: see the header.
const VERIFIED_FILE = join(consts.CACHE_FOLDER, 'pklz-verified.json')
const VERIFIED_VERSION = 1
const CHECKSUM_REVERIFY_DAYS = 30
const VERIFY_ALWAYS = String(process.env.VERIFY_CHECKSUMS || '').trim().toLowerCase() === 'always'

// The temp file each shard's matches are collected in. A file name can turn up
// in several database folders (copies, or different files that happen to share
// a name). If two of them shared one temp file and were matched at the same
// time, the first to finish would be folded in and deleted while the other was
// still writing to it, and the rest of that shard's matches would be lost. So
// the first shard with a name gets "<name>.match.txt" and the n-th gets
// "<name>~n.match.txt". Counted without case, as NTFS compares names.
function assignMatchFiles(fingerprints){
    const seen = new Map()
    return fingerprints.map(fingerprint => {
        const name = basename(fingerprint)
        const n = (seen.get(name.toLowerCase()) || 0) + 1
        seen.set(name.toLowerCase(), n)
        return { fingerprint, matchFile: join(consts.TEMP_FOLDER, `${n === 1 ? name : `${name}~${n}`}${MATCH_SUFFIX}`) }
    })
}

// Same rules as werzatsong.js: "python", "py -3" or a full path with spaces.
function splitCommand(command){
    const trimmed = (command || '').trim()
    if(trimmed === '' || existsSync(trimmed))
        return { exe: trimmed || 'python', preArgs: [] }
    const parts = trimmed.split(/\s+/)
    return { exe: parts[0], preArgs: parts.slice(1) }
}

/* ---------------------------------------------------------------------------
 * Worker side
 *
 * Each worker keeps one Python matcher running and hands it one shard at a
 * time, so Python's start-up and imports (numpy, scipy, joblib) happen once
 * per matcher instead of once per shard. The matcher runs the command line's
 * own code, so what it writes for a shard is what `audfprint.py match` prints
 * for it. If it dies, only the
 * shard it was on is lost and the next shard starts a new one; every
 * SHARDS_PER_MATCHER shards it is replaced anyway, so nothing it holds can
 * build up over a long run.
 * ------------------------------------------------------------------------ */

const MATCH_SERVER = join(dirname(consts.AUDFPRINT_PROGRAM), 'match_server.py')
const SHARDS_PER_MATCHER = 500

let matcher = null

function startMatcher(){
    const state = { child: null, pending: null, served: 0, stderrTail: '', gone: false, reason: null }
    const gone = reason => {
        if(state.gone)
            return
        state.gone = true
        state.reason = reason
        if(matcher === state)
            matcher = null
        const pending = state.pending
        state.pending = null
        if(pending){
            const lines = state.stderrTail.trim().split(/\r?\n/).filter(Boolean)
            pending.resolve({ ok: false, error: lines.length ? lines[lines.length - 1].trim() : reason })
        }
    }
    const { exe, preArgs } = splitCommand(process.env.PYTHON_COMMAND)
    try {
        // Argument array, no shell. The same options as `audfprint.py match`;
        // --dbase comes with each request.
        state.child = spawn(exe, [
            ...preArgs,
            MATCH_SERVER,
            '--min-count', '5',
            '--max-matches', '75',
            '--search-depth', '10000',
            '--list', consts.AFPTS_FILE
        ], { windowsHide: true })
    }
    catch(error){
        gone(t('python_cannot_start', { error: error.message }))
        return state
    }
    const child = state.child
    // Replies are single JSON lines; anything else on stdout is ignored.
    readline.createInterface({ input: child.stdout }).on('line', line => {
        if(!line.startsWith('{'))
            return
        let reply
        try { reply = JSON.parse(line) }
        catch { return }
        const pending = state.pending
        if(!pending || reply.dbase !== pending.fingerprint)
            return
        state.pending = null
        pending.resolve(reply.ok === true
            ? { ok: true, verified: reply.verified === true && Number.isSafeInteger(reply.size) && /^\d+$/.test(String(reply.mtime_ns)) ? [reply.size, String(reply.mtime_ns)] : null }
            : { ok: false, error: reply.error || t('unknown_error') })
    })
    child.stderr.on('data', chunk => {
        state.stderrTail = (state.stderrTail + chunk.toString()).slice(-STDERR_TAIL_BYTES)
    })
    child.stdin.on('error', () => { /* python is gone; 'close' reports it */ })
    child.on('error', error => gone(t('python_cannot_start', { error: error.message })))
    child.on('close', code => gone(t('python_exited', { code })))
    return state
}

// Resolves { ok, error }. Never rejects: a failure here must cost one shard,
// not the worker and everything still queued behind it.
function matchFingerprint({ fingerprint, matchFile, trusted }, next){
    return new Promise(resolve => {
        // Created before the matcher starts on it, so a temp/ that cannot be
        // written fails this shard here. The matcher appends the shard's
        // output to it.
        try { closeSync(openSync(matchFile, 'a')) }
        catch(error){ return resolve({ ok: false, error: t('match_output_unwritable', { error: error.message }) }) }
        if(matcher && matcher.served >= SHARDS_PER_MATCHER){
            matcher.child.stdin.end() // end of input: that python exits
            matcher = null
        }
        if(!matcher)
            matcher = startMatcher()
        const state = matcher
        if(state.gone)
            return resolve({ ok: false, error: state.reason })
        // A matcher that does not answer in time is stopped; the shard counts
        // as failed and the next one gets a fresh matcher.
        const timer = SHARD_TIMEOUT_MS === null ? null : setTimeout(() => {
            if(state.pending?.fingerprint !== fingerprint)
                return
            state.pending = null
            if(matcher === state)
                matcher = null
            state.gone = true
            state.reason = t('matcher_stopped_timeout')
            try { state.child.kill() }
            catch { /* already gone */ }
            resolve({ ok: false, error: t('matcher_timeout', { minutes: Math.round(SHARD_TIMEOUT_MS / 60000) }) })
        }, SHARD_TIMEOUT_MS)
        state.pending = { fingerprint, resolve: result => { clearTimeout(timer); resolve(result) } }
        state.served += 1
        const request = { dbase: fingerprint, out: matchFile }
        if(trusted)
            request.trusted = trusted
        if(next)
            request.next = next
        state.child.stdin.write(`${JSON.stringify(request)}\n`)
    })
}

function runWorker(){
    // A worker ends this way when the search is stopped (werzatsong.js gone
    // with its primary). Its matcher would otherwise finish the database file
    // it is on first, and write into temp/ after a new search had emptied it.
    process.on('exit', () => {
        try { matcher?.child?.kill() }
        catch { /* already gone */ }
    })
    process.on('message', async ({ tasks }) => {
        for(let index = 0; index < tasks.length; index++){
            const task = tasks[index]
            let result
            try {
                result = await matchFingerprint(task, tasks[index + 1]?.fingerprint)
            }
            catch(error){
                result = { ok: false, error: error.message }
            }
            process.send({ status: 'done', fingerprint: task.fingerprint, ok: result.ok, error: result.error || null, verified: result.verified || null })
        }
    })
}

/* ---------------------------------------------------------------------------
 * Primary side
 * ------------------------------------------------------------------------ */

// Writes all of text at the end of the results file (results: { fd, size },
// size being where the file ends). Every write names its position: Windows
// cannot cut back a file opened for appending, so it is opened for writing.
function writeAll(results, text){
    const bytes = Buffer.from(text, 'utf-8')
    let offset = 0
    while(offset < bytes.length){
        const written = writeSync(results.fd, bytes, offset, bytes.length - offset, results.size)
        offset += written
        results.size += written
    }
}

// Adds one shard's matches at the end of the results file (see writeAll).
// audfprint writes the matches of one query together, and can name a song of
// the database file several times for it (at other offsets): those lines
// become one match with the most aligned hashes, counter saying how many
// there were. fingerprint: the database file's path, kept with each match
// (pklz_path) so werzatsong.js can look up who made it. On an error, the
// results file is cut back to where it was, so a shard is either all in or
// not at all.
async function appendMatches(resultsFile, basenameFingerprint, results, fingerprint){
    if(!existsSync(resultsFile))
        return
    const startedAt = results.size
    let unreadable = 0
    let query = null
    let pairs = new Map()
    let chunk = ''
    const flushQuery = () => {
        for(const match of pairs.values()){
            chunk += `${JSON.stringify(match)}\n`
            if(chunk.length >= APPEND_CHUNK_BYTES){
                writeAll(results, chunk)
                chunk = ''
            }
        }
        pairs = new Map()
    }
    try {
        const lines = readline.createInterface({ input: createReadStream(resultsFile, { encoding: 'utf-8' }), crlfDelay: Infinity })
        for await(const line of lines){
            if(!line.startsWith('{'))
                continue
            let parsed
            try { parsed = JSON.parse(line) }
            catch { unreadable += 1; continue } // a match killed mid-write can leave half a line
            if(parsed.input_file !== query){
                flushQuery()
                query = parsed.input_file
            }
            const existing = pairs.get(parsed.matched_file)
            if(!existing)
                pairs.set(parsed.matched_file, { ...parsed, counter: 1, pklz_path: fingerprint })
            else {
                if(parsed.common_hashes > existing.common_hashes){
                    existing.common_hashes = parsed.common_hashes
                    existing.total_hashes = parsed.total_hashes
                    existing.match_time = parsed.match_time
                    existing.rank_position = parsed.rank_position
                    existing.second_hashes = parsed.second_hashes
                }
                existing.counter += 1
            }
        }
        flushQuery()
        writeAll(results, chunk)
    }
    catch(error){
        try {
            ftruncateSync(results.fd, startedAt)
            results.size = startedAt
        }
        catch { /* the checkpoint still names the length to go back to */ }
        throw error
    }
    try { unlinkSync(resultsFile) }
    catch { /* already gone; nothing to add twice */ }
    if(unreadable > 0)
        // stderr, so the orchestrator shows it as a warning: matches were lost
        console.error(t('worker_unreadable_lines', { count: unreadable, file: basenameFingerprint }))
}

function sleepSync(ms){
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms)
}

// Written under a temporary name and renamed into place: a crash mid-write
// leaves the previous file, never half of a new one. Windows refuses to replace
// a file another program has open (Defender scanning it, an editor, a backup
// tool), so the rename is retried for about two seconds before it gives up.
function writeAtomically(path, text){
    const partial = `${path}.partial`
    writeFileSync(partial, text, 'utf-8')
    for(let attempt = 1; ; attempt++){
        try {
            renameSync(partial, path)
            return
        }
        catch(error){
            if(attempt >= 10)
                throw error
            sleepSync(200)
        }
    }
}

// --resume-from: the checkpoint of an earlier attempt at this search, a line
// { version } and then a line { fingerprint, error, ndjsonBytes } for each
// shard it finished. Its finished shards stay finished, and the results file
// is cut back to the length of its last line: whatever a shard being matched
// at the stop added is taken out, as that shard is searched again. A line cut
// short by the stop ends it, and what follows such a line is left out too.
// Failed shards stay failed, because whatever they printed before failing is
// already in the results and searching them again would count it twice.
// Returns { done, ndjsonBytes, text: the lines that count }.
function readCheckpoint(path){
    try {
        const bytes = readFileSync(path)
        let end = bytes.indexOf(0x0a)
        const head = end < 0 ? null : JSON.parse(bytes.toString('utf-8', 0, end))
        if(head?.version !== CHECKPOINT_VERSION)
            throw new Error(t('checkpoint_wrong_version'))
        end += 1
        const done = []
        let ndjsonBytes = 0
        for(let next = bytes.indexOf(0x0a, end); next >= 0; next = bytes.indexOf(0x0a, end)){
            let entry = null
            try { entry = JSON.parse(bytes.toString('utf-8', end, next)) }
            catch { break }
            if(typeof entry?.fingerprint !== 'string' || !Number.isSafeInteger(entry.ndjsonBytes) || entry.ndjsonBytes < ndjsonBytes)
                break
            done.push({ fingerprint: entry.fingerprint, error: typeof entry.error === 'string' ? entry.error : null })
            ndjsonBytes = entry.ndjsonBytes
            end = next + 1
        }
        return { done, ndjsonBytes, text: bytes.toString('utf-8', 0, end) }
    }
    catch(error){
        console.error(t('resume_from_failed', { file: path, error: error.message }))
        process.exit(1)
    }
}

// { path: [size, mtime_ns, verified at (ms)] }. Unreadable or from another
// version: start empty, every file is verified again.
function readVerified(){
    try {
        const stored = JSON.parse(readFileSync(VERIFIED_FILE, 'utf-8'))
        if(stored.version === VERIFIED_VERSION && stored.files && typeof stored.files === 'object')
            return stored.files
    }
    catch { /* none yet */ }
    return {}
}

// How long a verification of this file stands: CHECKSUM_REVERIFY_DAYS, give or
// take half, the same for a file every time (from its path).
function reverifyAfterMs(path){
    let hash = 0
    for(let i = 0; i < path.length; i++)
        hash = (hash * 31 + path.charCodeAt(i)) >>> 0
    return CHECKSUM_REVERIFY_DAYS * (0.5 + (hash % 1000) / 1000) * 24 * 60 * 60 * 1000
}

function runPrimary(){
    const threads = Math.max(1, Math.floor(Number(argv.threads)) || 1)
    const fingerprints = readFileSync(consts.PKLZS_FILE, 'utf-8').split('\n').map(line => line.trim()).filter(Boolean)
    const tasks = assignMatchFiles(fingerprints)
    const verified = VERIFY_ALWAYS ? {} : readVerified()
    let verifiedDirty = false
    if(!VERIFY_ALWAYS){
        const now = Date.now()
        for(const task of tasks){
            const entry = verified[task.fingerprint]
            if(Array.isArray(entry) && entry.length === 3 && now - entry[2] >= 0 && now - entry[2] < reverifyAfterMs(task.fingerprint))
                task.trusted = [entry[0], entry[1]]
        }
    }
    // Losing this list only costs time: every file is verified again.
    const saveVerified = () => {
        if(VERIFY_ALWAYS || !verifiedDirty)
            return
        try {
            mkdirSync(dirname(VERIFIED_FILE), { recursive: true })
            writeAtomically(VERIFIED_FILE, JSON.stringify({ version: VERIFIED_VERSION, files: verified }))
            verifiedDirty = false
        }
        catch(error){ console.error(t('verified_list_save_failed', { error: error.message })) }
    }
    const matchFiles = new Map(tasks.map(task => [task.fingerprint, task.matchFile]))
    const total = fingerprints.length
    const earlier = argv['resume-from']
        ? readCheckpoint(String(argv['resume-from']))
        : { done: [], ndjsonBytes: 0, text: `${JSON.stringify({ version: CHECKPOINT_VERSION })}\n` }
    // { fingerprint, error } for every shard earlier attempts finished.
    const failures = earlier.done.filter(entry => entry.error).map(({ fingerprint, error }) => ({ fingerprint, error }))
    const wholeSearch = total + earlier.done.length
    let finished = 0
    let exiting = false

    // A new search starts the results file empty; a resumed one cuts it back
    // to the checkpoint's length, and stops when it is shorter than that.
    const results = { fd: null, size: 0 }
    try {
        results.fd = openSync(consts.RESULTS_FILE, earlier.ndjsonBytes > 0 ? 'r+' : 'w')
        const size = fstatSync(results.fd).size
        if(size < earlier.ndjsonBytes)
            throw new Error(t('resume_results_shorter', { file: basename(consts.RESULTS_FILE), size, expected: earlier.ndjsonBytes }))
        ftruncateSync(results.fd, earlier.ndjsonBytes)
        results.size = earlier.ndjsonBytes
    }
    catch(error){
        console.error(t('resume_from_failed', { file: String(argv['resume-from'] || consts.RESULTS_FILE), error: error.message }))
        process.exit(1)
    }
    writeFileSync(FAILED_FILE, '', 'utf-8')

    // The checkpoint starts with the lines that count (see readCheckpoint),
    // then gets a line for each shard once its matches are in, so its last
    // line and the results file always describe the same shards. A line that
    // cannot be added waits for the next shard, in order, so none is skipped,
    // and a failure costs that update, never the search. Without its first
    // line it would be unreadable, so then nothing more is added to it.
    let checkpointOn = true
    try { writeAtomically(CHECKPOINT_FILE, earlier.text) }
    catch(error){
        console.error(t('checkpoint_update_failed', { error: error.message }))
        checkpointOn = false
    }
    let unwritten = ''
    let warned = false
    const writeCheckpoint = () => {
        if(!checkpointOn || unwritten === '')
            return
        try {
            appendFileSync(CHECKPOINT_FILE, unwritten, 'utf-8')
            unwritten = ''
            warned = false
        }
        catch(error){
            if(!warned)
                console.error(t('checkpoint_update_failed', { error: error.message }))
            warned = true
        }
    }

    // Adding results is serialised: each shard's file is read completely and
    // added before the next one starts, and the run ends only after the last.
    let foldChain = Promise.resolve()
    const fold = (fingerprint, error) => {
        const basenameFingerprint = basename(fingerprint)
        foldChain = foldChain
            .then(() => appendMatches(matchFiles.get(fingerprint), basenameFingerprint, results, fingerprint))
            .then(() => {
                unwritten += `${JSON.stringify({ fingerprint, error: error || null, ndjsonBytes: results.size })}\n`
                writeCheckpoint()
            })
            .catch(readError => {
                // Nothing of it is in the results: left out of the finished
                // shards, so --resume searches it again.
                console.error(t('shard_results_unreadable', { file: basenameFingerprint, error: readError.message }))
                if(!error)
                    failures.push({ fingerprint, error: t('shard_results_unreadable_reason', { error: readError.message }) })
            })
        return foldChain
    }
    const flushTimer = setInterval(saveVerified, 60_000)

    const finishIfDone = async () => {
        if(exiting || finished < total)
            return
        exiting = true
        await foldChain
        clearInterval(flushTimer)
        writeCheckpoint()
        try { closeSync(results.fd) }
        catch { /* written with every shard: nothing is left to flush */ }
        saveVerified()
        if(failures.length > 0){
            try { writeAtomically(FAILED_FILE, failures.map(({ fingerprint, error }) => `${fingerprint}\t${error}`).join('\n') + '\n') }
            catch(error){ console.error(t('unsearched_list_failed', { error: error.message })) }
            console.error(t('unsearched_summary', { count: failures.length, total: wholeSearch, file: FAILED_FILE }))
        }
        for(const worker of Object.values(cluster.workers))
            worker.kill()
        process.exit(0)
    }

    const recordFailure = (fingerprint, error) => {
        failures.push({ fingerprint, error })
        // stderr, so the orchestrator surfaces it as a warning line
        console.error(t('analysis_failed', { completed: finished, total, file: basename(fingerprint), error }))
    }

    if(total === 0){
        finishIfDone()
        return
    }

    const chunks = Array.from({ length: threads }, () => [])
    tasks.forEach((task, index) => {
        chunks[index % threads].push(task)
    })

    for(const chunk of chunks){
        if(chunk.length === 0)
            continue
        const remaining = new Set(chunk.map(task => task.fingerprint))
        const worker = cluster.fork()
        worker.send({ tasks: chunk })
        worker.on('message', message => {
            if(message.status !== 'done' || !remaining.delete(message.fingerprint))
                return
            finished += 1
            const basenameFingerprint = basename(message.fingerprint)
            const error = message.ok ? null : (message.error || t('unknown_error'))
            if(message.ok && Array.isArray(message.verified) && !VERIFY_ALWAYS){
                verified[message.fingerprint] = [message.verified[0], message.verified[1], Date.now()]
                verifiedDirty = true
            }
            if(message.ok)
                console.log(t('analysis_completed', { completed: finished, total, file: basenameFingerprint }))
            else
                recordFailure(message.fingerprint, error)
            // Fold even a failed shard: whatever it printed before failing is still valid.
            fold(message.fingerprint, error).then(finishIfDone)
        })
        // A worker that dies with shards left would otherwise leave the run
        // waiting for them forever. Count them as failed and carry on.
        worker.on('exit', (code, signal) => {
            if(exiting || remaining.size === 0)
                return
            const reason = t('worker_exited_unexpectedly', { how: signal || t('worker_exit_code_how', { code }) })
            for(const fingerprint of remaining){
                finished += 1
                recordFailure(fingerprint, reason)
            }
            remaining.clear()
            finishIfDone()
        })
    }
}

if(cluster.isPrimary)
    runPrimary()
else
    runWorker()
