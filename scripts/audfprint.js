/*
 * audfprint match fan-out: the database shards (.pklz) are matched by --threads
 * Python matchers side by side, each kept running and given one shard at a time
 * (libs/audfprint/match_server.py, the same code as `audfprint.py match`).
 *
 * A shard that cannot be matched (a corrupt or truncated .pklz, a MemoryError,
 * a shard deleted mid-run) is reported and skipped; it never takes the run
 * down with it, and nothing waits for a shard that cannot report.
 *
 * Scheduling and temp files:
 *   - a matcher that is free gets the next shard in order, so none is idle
 *     while there are shards left;
 *   - the matches of a shard come with the matcher's reply. When there are many,
 *     or they take a while, they are in temp/<shard>.match.txt instead, deleted
 *     once they are folded in (the 2nd, 3rd ... shard with the same file name
 *     uses temp/<shard>~2.match.txt, ~3 ...; see assignMatchFiles);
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
 * (size and modification time, read from the open file). They are kept in
 * cache/pklz-verified.json, and later searches send them back with the file:
 * if the file still has that size and time, the matcher skips
 * the CRC32 (libs/audfprint/hash_table.py, _read_pklz; the deflate data and
 * every length are still checked). A file is verified again when it changes
 * and anyway every CHECKSUM_REVERIFY_DAYS days, give or take half, so that not
 * all files come due at once. VERIFY_CHECKSUMS=always (environment or .env)
 * verifies every file on every search.
 *
 * Read ahead: with each shard a matcher is told which shard it will be asked
 * for next, and reads that file while it matches the current one
 * (libs/audfprint/match_server.py).
 *
 * Started ahead: werzatsong.js starts this program with --wait while it still
 * checks the tools and prepares the songs, and FIRST_MATCHERS matchers start
 * with it, as Python takes a moment to load. The options then come as a line of
 * JSON on stdin, { threads, timeout, resumeFrom }, when there is something to
 * search. When stdin ends, werzatsong.js is gone, and this program ends too.
 *
 * --timeout <seconds>: a shard whose matcher has not answered by then is
 * reported as failed and its matcher stopped (the next shard starts a new one),
 * instead of one hung Python holding up the search for good. --timeout 0 sets
 * no limit: werzatsong.js gives it to a search of .afpt and .afpk files alone,
 * which can have any number of them.
 */

const dotenv = require('dotenv')
const { spawn } = require('node:child_process')
const { appendFileSync, closeSync, existsSync, ftruncateSync, fstatSync, mkdirSync, openSync, readFileSync, renameSync, rmSync, unlinkSync, writeFileSync, writeSync } = require('node:fs')
const { basename, dirname, join } = require('node:path')
const readline = require('node:readline')
const { hideBin } = require('yargs/helpers')
const yargs = require('yargs/yargs')
const consts = require('../utils/consts')
const { t } = require('../utils/i18n')
const { readLines } = require('../utils/lines')

// WerZatSong's own .env, wherever it is started from.
dotenv.config({ path: consts.ENV_FILE })

const { argv } = yargs(hideBin(process.argv))

const FAILED_FILE = join(consts.TEMP_FOLDER, '_failed_pklzs.txt')
const CHECKPOINT_FILE = join(consts.TEMP_FOLDER, '_checkpoint.ndjson')
const CHECKPOINT_VERSION = 3
const APPEND_CHUNK_BYTES = 1 << 20
const STDERR_TAIL_BYTES = 4096
const FIRST_MATCHERS = 3
// Between a minute and a day, or null for no limit (--timeout 0). Node's
// timers hold at most 2^31 - 1 ms (24.8 days) and fire at once when given
// more, which would fail every shard at once.
const timeoutMs = seconds => Number(seconds) === 0 ? null : Math.min(Math.max(60, Number(seconds) || 900), 24 * 60 * 60) * 1000
let shardTimeoutMs = null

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
 * The matchers
 *
 * Each matcher is one Python kept running and handed one shard at a time, so
 * Python's start-up and imports happen once per matcher instead of once per
 * shard. It runs the command line's own code, so what it finds in a shard is
 * what `audfprint.py match` prints for it. If it dies, only the shard it was on
 * is lost and the next shard starts a new one; every SHARDS_PER_MATCHER shards
 * it is replaced anyway, so nothing it holds can build up over a long run.
 * ------------------------------------------------------------------------ */

const MATCH_SERVER = join(dirname(consts.AUDFPRINT_PROGRAM), 'match_server.py')
const SHARDS_PER_MATCHER = 500

// Every Python that has not ended yet.
const running = new Set()

// Matchers started ahead that no lane has taken yet.
const spare = []

// The matcher of a lane (see runLane) that has none.
function newMatcher(){
    while(spare.length > 0){
        const state = spare.shift()
        if(!state.gone)
            return state
    }
    return startMatcher()
}

function startMatcher(){
    const state = { child: null, pending: null, served: 0, stderrTail: '', gone: false, reason: null }
    const gone = reason => {
        if(state.gone)
            return
        state.gone = true
        state.reason = reason
        running.delete(state)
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
    running.add(state)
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
        const output = typeof reply.output === 'string' ? reply.output : null
        pending.resolve(reply.ok === true
            ? { ok: true, output, verified: reply.verified === true && Number.isSafeInteger(reply.size) && /^\d+$/.test(String(reply.mtime_ns)) ? [reply.size, String(reply.mtime_ns)] : null }
            : { ok: false, output, error: reply.error || t('unknown_error') })
    })
    child.stderr.on('data', chunk => {
        state.stderrTail = (state.stderrTail + chunk.toString()).slice(-STDERR_TAIL_BYTES)
    })
    child.stdin.on('error', () => { /* python is gone; 'close' reports it */ })
    child.on('error', error => gone(t('python_cannot_start', { error: error.message })))
    child.on('close', code => gone(t('python_exited', { code })))
    return state
}

// Lets a matcher that has nothing left to do end, with the memory it holds.
function endMatcher(state){
    if(state && !state.gone)
        state.child.stdin.end()
}

// Resolves { ok, output, error }. Never rejects: a failure here must cost one
// shard, not the matcher and everything still to come. next: the file this
// matcher is most likely asked for after this one.
function matchFingerprint(lane, { fingerprint, matchFile, trusted }, next){
    return new Promise(resolve => {
        // Only what this match writes may be in it.
        try { rmSync(matchFile, { force: true }) }
        catch(error){ return resolve({ ok: false, error: t('match_output_unwritable', { error: error.message }) }) }
        if(lane.matcher && lane.matcher.served >= SHARDS_PER_MATCHER){
            endMatcher(lane.matcher)
            lane.matcher = null
        }
        if(!lane.matcher || lane.matcher.gone)
            lane.matcher = newMatcher()
        const state = lane.matcher
        if(state.gone){
            lane.matcher = null
            return resolve({ ok: false, error: state.reason })
        }
        // A matcher that does not answer in time is stopped; the shard counts
        // as failed and the next one gets a fresh matcher.
        const timer = shardTimeoutMs === null ? null : setTimeout(() => {
            if(state.pending?.fingerprint !== fingerprint)
                return
            state.pending = null
            if(lane.matcher === state)
                lane.matcher = null
            state.gone = true
            running.delete(state)
            state.reason = t('matcher_stopped_timeout')
            try { state.child.kill() }
            catch { /* already gone */ }
            resolve({ ok: false, error: t('matcher_timeout', { minutes: Math.round(shardTimeoutMs / 60000) }) })
        }, shardTimeoutMs)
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

/* ---------------------------------------------------------------------------
 * The search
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
// (pklz_path) so werzatsong.js can look up who made it. output: the matches
// that came with the matcher's reply; what it wrote is in resultsFile. On an
// error, the results file is cut back to where it was, so a shard is either all
// in or not at all.
async function appendMatches(resultsFile, output, basenameFingerprint, results, fingerprint){
    const written = !output && existsSync(resultsFile)
    if(!output && !written)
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
        for await(const line of written ? readLines(resultsFile) : output.split('\n')){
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
    if(written){
        try { unlinkSync(resultsFile) }
        catch { /* already gone; nothing to add twice */ }
    }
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

function run(options){
    const threads = Math.max(1, Math.floor(Number(options.threads)) || 1)
    shardTimeoutMs = timeoutMs(options.timeout)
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
    const total = fingerprints.length
    const earlier = options.resumeFrom
        ? readCheckpoint(String(options.resumeFrom))
        : { done: [], ndjsonBytes: 0, text: `${JSON.stringify({ version: CHECKPOINT_VERSION })}\n` }
    // { fingerprint, error } for every shard earlier attempts finished.
    const failures = earlier.done.filter(entry => entry.error).map(({ fingerprint, error }) => ({ fingerprint, error }))
    const wholeSearch = total + earlier.done.length
    let finished = 0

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
        console.error(t('resume_from_failed', { file: String(options.resumeFrom || consts.RESULTS_FILE), error: error.message }))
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
    const fold = ({ fingerprint, matchFile }, output, error) => {
        const basenameFingerprint = basename(fingerprint)
        foldChain = foldChain
            .then(() => appendMatches(matchFile, output, basenameFingerprint, results, fingerprint))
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

    const finish = async () => {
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
        process.exit(0)
    }

    const recordFailure = (fingerprint, error) => {
        failures.push({ fingerprint, error })
        // stderr, so the orchestrator surfaces it as a warning line
        console.error(t('analysis_failed', { completed: finished, total, file: basename(fingerprint), error }))
    }

    const done = (task, result) => {
        const { fingerprint } = task
        finished += 1
        const error = result.ok ? null : (result.error || t('unknown_error'))
        if(result.ok && Array.isArray(result.verified) && !VERIFY_ALWAYS){
            verified[fingerprint] = [result.verified[0], result.verified[1], Date.now()]
            verifiedDirty = true
        }
        if(result.ok)
            console.log(t('analysis_completed', { completed: finished, total, file: basename(fingerprint) }))
        else
            recordFailure(fingerprint, error)
        // Fold even a failed shard: whatever it printed before failing is still valid.
        fold(task, result.output, error)
    }

    // A lane has one matcher, which gets the next shard when it is done with
    // one. The shard after that is set aside for it, as it reads that file
    // ahead; a lane with nothing left takes the one set aside for another.
    // Every lane has its first shard before any is set aside.
    let position = 0
    const nextTask = () => position < total ? tasks[position++] : null
    const lanes = Array.from({ length: Math.min(threads, total) }, () => ({ matcher: null, aside: nextTask() }))
    const takeTask = lane => {
        let task = lane.aside || nextTask()
        lane.aside = null
        if(!task){
            const other = lanes.find(({ aside }) => aside !== null)
            if(other){
                task = other.aside
                other.aside = null
            }
        }
        if(task)
            lane.aside = nextTask()
        return task
    }
    const runLane = async lane => {
        for(let task = takeTask(lane); task; task = takeTask(lane)){
            let result
            try { result = await matchFingerprint(lane, task, lane.aside?.fingerprint) }
            catch(error){ result = { ok: false, error: error.message } }
            done(task, result)
        }
        endMatcher(lane.matcher)
    }
    const searching = lanes.map(runLane)
    // Every lane has its matcher now, so no other one is needed.
    spare.splice(0).forEach(endMatcher)
    Promise.all(searching).then(finish)
}

// When the search is stopped, its matchers stop too: they would otherwise
// finish the database file they are on first, and write into temp/ after a new
// search had emptied it. When this program is ended so fast that it cannot do
// this, they notice by themselves (see match_server.py).
process.on('exit', () => {
    for(const { child } of running){
        try { child.kill() }
        catch { /* already gone */ }
    }
})

if(argv.wait){
    for(let i = 0; i < FIRST_MATCHERS; i++)
        spare.push(startMatcher())
    const input = readline.createInterface({ input: process.stdin })
    input.once('line', line => run(JSON.parse(line)))
    input.on('close', () => process.exit(1))
}
else
    run({ threads: argv.threads, timeout: argv.timeout, resumeFrom: argv['resume-from'] })
