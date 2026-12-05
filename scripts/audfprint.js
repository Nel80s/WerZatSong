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
 * Output: temp/_results.json (all matches) and temp/_failed_pklzs.txt (one
 * "<path>\t<reason>" line per shard that could not be matched), plus
 * temp/_checkpoint.json: the shards finished so far and their results, written
 * between shards about once a minute (less often once it is large), so
 * werzatsong.js --resume can carry on after a crash or cancel (--resume-from
 * <checkpoint> starts from one; the shard list then holds only the shards still
 * to do). Both JSON files are written a few thousand entries per line (see
 * utils/bigjson.js), _results.json only when the search starts and ends.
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
const { closeSync, createReadStream, existsSync, mkdirSync, openSync, readFileSync, renameSync, unlinkSync, writeFileSync } = require('node:fs')
const { basename, dirname, join } = require('node:path')
const readline = require('node:readline')
const { hideBin } = require('yargs/helpers')
const yargs = require('yargs/yargs')
const { readObjectLines, writeObjectLines } = require('../utils/bigjson')
const consts = require('../utils/consts')
const { t } = require('../utils/i18n')

// WerZatSong's own .env, wherever it is started from.
dotenv.config({ path: consts.ENV_FILE })

const { argv } = yargs(hideBin(process.argv))

const FAILED_FILE = join(consts.TEMP_FOLDER, '_failed_pklzs.txt')
const CHECKPOINT_FILE = join(consts.TEMP_FOLDER, '_checkpoint.json')
const CHECKPOINT_VERSION = 1
const RESULTS_FLUSH_MS = 60_000 // keep the checkpoint roughly current without rewriting it per shard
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

// fingerprint: the database file's path, kept with each match (pklz_path) so
// werzatsong.js can look up who made it.
async function readMatches(resultsFile, basenameFingerprint, into, fingerprint){
    if(!existsSync(resultsFile))
        return
    let unreadable = 0
    const lines = readline.createInterface({ input: createReadStream(resultsFile, { encoding: 'utf-8' }), crlfDelay: Infinity })
    for await(const line of lines){
        if(!line.startsWith('{'))
            continue
        let parsed
        try { parsed = JSON.parse(line) }
        catch { unreadable += 1; continue } // a match killed mid-write can leave half a line
        const uniqueKey = `${parsed.input_file}:${parsed.matched_file}:${basenameFingerprint}`
        const existing = into[uniqueKey]
        if(!existing)
            into[uniqueKey] = { ...parsed, counter: 1, pklz_path: fingerprint }
        else {
            if(parsed.common_hashes > existing.common_hashes){
                existing.common_hashes = parsed.common_hashes
                existing.total_hashes = parsed.total_hashes
                existing.match_time = parsed.match_time
                existing.rank_position = parsed.rank_position
                existing.pklz_path = fingerprint
            }
            existing.counter += 1
        }
    }
    try { unlinkSync(resultsFile) }
    catch { /* already gone; nothing to fold in twice */ }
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
    replaceAtomically(path, partial => writeFileSync(partial, text, 'utf-8'))
}

// The same for a file that write(partialPath) writes.
function replaceAtomically(path, write){
    const partial = `${path}.partial`
    write(partial)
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

// --resume-from: the checkpoint of an earlier attempt at this search. Its
// results are the starting point, and its finished shards stay finished:
// failed ones stay failed too, because whatever they printed before failing
// is already in the results and searching them again would count it twice.
function readCheckpoint(path){
    try {
        // Read entry by entry (see utils/bigjson.js): the results it holds can
        // be bigger than the longest string Node can hold.
        const results = {}
        const checkpoint = readObjectLines(path, (key, value) => { results[key] = value }, { entriesKey: 'results' })
        if(checkpoint.version !== CHECKPOINT_VERSION || !Array.isArray(checkpoint.done))
            throw new Error(t('checkpoint_wrong_version'))
        return { ...checkpoint, results }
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
    const earlier = argv['resume-from'] ? readCheckpoint(String(argv['resume-from'])) : { done: [], results: {} }
    const results = earlier.results
    // { fingerprint, error } for every shard folded in, this attempt or earlier ones.
    const done = [...earlier.done]
    const failures = done.filter(entry => entry.error).map(({ fingerprint, error }) => ({ fingerprint, error }))
    const wholeSearch = total + done.length
    let finished = 0
    let exiting = false
    let dirty = false

    writeObjectLines(consts.RESULTS_FILE, results)
    writeFileSync(FAILED_FILE, '', 'utf-8')

    // Only ever called between two folds (from the fold chain or after it), so
    // the checkpoint's shard list and results always describe the same shards.
    // Both are written line by line (utils/bigjson.js): as one string, the
    // results of a large search can outgrow the longest string Node can hold
    // (about 512 MB), and the save would fail with "Invalid string length".
    const saveResults = () => replaceAtomically(consts.RESULTS_FILE, partial => writeObjectLines(partial, results))
    const saveCheckpoint = () => replaceAtomically(CHECKPOINT_FILE, partial =>
        writeObjectLines(partial, results, { head: { version: CHECKPOINT_VERSION, done }, entriesKey: 'results' }))
    // While the search runs only the checkpoint is kept current: --resume
    // reads it, and _results.json is written when the search ends. A save
    // takes longer the more results there are, so the next one waits at least
    // ten times as long as the last one took.
    let nextSave = 0
    const writeResults = () => {
        const started = Date.now()
        saveCheckpoint()
        dirty = false
        nextSave = Date.now() + 10 * (Date.now() - started)
    }
    // A save that fails costs that save, never the search: the next one tries
    // again, and the end of the run tries harder. An exception here must not
    // reject the fold chain, which nothing catches.
    const saveProgress = () => {
        try { writeResults() }
        catch(error){ console.error(t('results_save_retry', { error: error.message })) }
    }

    // Folding results in is serialised: each shard's file is read completely and
    // merged before the next one starts, and the run ends only after the last.
    let foldChain = Promise.resolve()
    const fold = (fingerprint, error) => {
        const basenameFingerprint = basename(fingerprint)
        foldChain = foldChain
            .then(() => readMatches(matchFiles.get(fingerprint), basenameFingerprint, results, fingerprint))
            .then(() => {
                done.push({ fingerprint, error: error || null })
                dirty = true
            })
            .catch(readError => {
                // Part of its rows may be in: it must not be searched again on resume.
                const reason = t('shard_results_unreadable_reason', { error: readError.message })
                console.error(t('shard_results_unreadable', { file: basenameFingerprint, error: readError.message }))
                done.push({ fingerprint, error: error || reason })
                if(!error)
                    failures.push({ fingerprint, error: reason })
                dirty = true
            })
        return foldChain
    }
    const flushTimer = setInterval(() => {
        foldChain = foldChain.then(() => { if(dirty && Date.now() >= nextSave) saveProgress() })
        saveVerified()
    }, RESULTS_FLUSH_MS)

    const finishIfDone = async () => {
        if(exiting || finished < total)
            return
        exiting = true
        await foldChain
        clearInterval(flushTimer)
        // werzatsong.js reads the results from this file, so it has to land.
        let saved = false
        for(let attempt = 1; attempt <= 5 && !saved; attempt++){
            try {
                saveResults()
                saved = true
            }
            catch(error){
                console.error(t('results_save_attempt', { attempt, attempts: 5, error: error.message }))
                if(attempt < 5)
                    await new Promise(resolve => setTimeout(resolve, 3000))
            }
        }
        // The final checkpoint only matters if werzatsong.js dies before it has
        // reported, and an older one still resumes correctly: worth a try, not
        // worth failing the run over.
        try { saveCheckpoint() }
        catch(error){ console.error(t('checkpoint_update_failed', { error: error.message })) }
        saveVerified()
        if(failures.length > 0){
            try { writeAtomically(FAILED_FILE, failures.map(({ fingerprint, error }) => `${fingerprint}\t${error}`).join('\n') + '\n') }
            catch(error){ console.error(t('unsearched_list_failed', { error: error.message })) }
            console.error(t('unsearched_summary', { count: failures.length, total: wholeSearch, file: FAILED_FILE }))
        }
        for(const worker of Object.values(cluster.workers))
            worker.kill()
        process.exit(saved ? 0 : 1)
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
