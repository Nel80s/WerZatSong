const dotenv = require('dotenv')
const { readFileSync, unlinkSync } = require('node:fs')
const { join } = require('node:path')
const { getGlobalDispatcher, request } = require('undici')
const { hideBin } = require('yargs/helpers')
const yargs = require('yargs/yargs')
const consts = require('../utils/consts')
const { appendLogLine, maskKey, sleep, trimExtension } = require('../utils/helpers')

// WerZatSong's own .env, wherever it is started from.
dotenv.config({ path: consts.ENV_FILE })

const BLACKLISTED_RESULTS_REGEX = /^94765\d{3}$/
// AcoustID allows three requests a second: one lookup at most every
// INTERVAL_DELAY milliseconds, which is two and a half. When it answers that
// these are too many (error 14), as it can when it is busy, the time between
// them grows by INTERVAL_STEP, up to INTERVAL_MAX, for the rest of the run:
// werzatsong.js passes it on from one song to the next with --interval.
const INTERVAL_DELAY = 400 // milliseconds
const INTERVAL_STEP = 200
const INTERVAL_MAX = 1200
const TOO_MANY_REQUESTS = 14
const DURATION_STEP = 5 // seconds
const REQUEST_TIMEOUT = 30000 // milliseconds
// A lookup AcoustID cannot answer is sent again with the next key, and so on
// round the list of keys. With a single key, it is sent again up to RETRIES
// times, after RETRY_WAIT seconds, when no answer comes or when AcoustID's
// server fails (error 5), is not available (13) or gets too many requests (14).
const RETRIES = 2
const RETRY_WAIT = 3 // seconds
const TEMPORARY_ERRORS = new Set([5, 13, 14])
const INVALID_KEY = 4
// Errors about what was asked, such as an invalid fingerprint (3) or duration
// (8): the same lookup with another key gets the same answer, so the key stays.
// After GIVE_UP_AFTER lookups in a row that end in one of them, the song is not
// searched any further.
const REQUEST_ERRORS = new Set([1, 2, 3, 7, 8, 9, 10, 11, 16, 18])
const GIVE_UP_AFTER = 3
// A search makes one lookup for each fingerprint at each duration, so it can
// take minutes: before the first lookup it announces how many it makes at
// most, and every PROGRESS_SECONDS how many are done.
const PROGRESS_SECONDS = 30

const { argv } = yargs(hideBin(process.argv))

async function isBlacklisted(trackId){
    try {
        const { body } = await request(`${consts.ACOUSTID_TRACK_ENDPOINT}/${trackId}`, { headersTimeout: REQUEST_TIMEOUT, bodyTimeout: REQUEST_TIMEOUT })
        const html = await body.text()
        const matches = [...html.matchAll(/<a\shref="\/fingerprint\/\d+">(\d+)<\/a>/g)]
        if(matches.length > 1)
            return false
        const fingerprintId = matches[0][1]
        return BLACKLISTED_RESULTS_REGEX.test(fingerprintId)
    }
    catch {
        return false
    }
}

// One AcoustID lookup. `response` is AcoustID's answer as it came, `error` says
// why there are no results when the lookup failed, and `results` has the tracks
// found, the blacklisted ones taken out.
async function searchAcoustID(acoustKey, duration, fingerprint){
    const url = new URL(consts.ACOUSTID_LOOKUP_ENDPOINT)
    url.searchParams.append('format', 'json')
    url.searchParams.append('client', acoustKey)
    url.searchParams.append('duration', duration)
    url.searchParams.append('fingerprint', fingerprint)
    let response
    try {
        const { body, statusCode } = await request(url.toString(), { headersTimeout: REQUEST_TIMEOUT, bodyTimeout: REQUEST_TIMEOUT })
        const text = await body.text()
        try { response = JSON.parse(text) }
        catch { return { error: `HTTP ${statusCode}: ${text.trim().slice(0, 200) || 'empty answer'}`, temporary: true, tooMany: statusCode === 429 } }
    }
    catch(error){
        return { error: error.message || String(error), temporary: true }
    }
    if(response?.status !== 'ok'){
        const code = response?.error?.code
        const message = response?.error?.message || 'unknown error'
        return {
            response,
            error: `${message}${code ? ` (error ${code})` : ''}`,
            invalidKey: code === INVALID_KEY || message === 'invalid API key',
            temporary: TEMPORARY_ERRORS.has(code),
            tooMany: code === TOO_MANY_REQUESTS,
            aboutRequest: REQUEST_ERRORS.has(code)
        }
    }
    const found = response.results || []
    const flags = await Promise.all(found.map(result => isBlacklisted(result.id)))
    const blacklisted = found.filter((_, index) => flags[index]).map(result => result.id)
    return { response, results: found.filter((_, index) => !flags[index]), blacklisted }
}

const percent = score => (Number(score) * 100).toFixed(2)

// A line werzatsong.js shows while the search goes on, before the summary.
const announce = entry => process.stdout.write(`${JSON.stringify(entry)}\n`)

/*
 * Each fingerprint is looked up at every duration from minDuration, in steps
 * of DURATION_STEP seconds, until one gives a track that scores at least
 * minScore. One lookup at a time, with one key at a time: the search starts
 * with the key at --key-index in ACOUSTID_KEY and keeps it while AcoustID
 * answers. A key AcoustID turns down is left out. When every key in turn
 * cannot answer the same lookup, the song is not searched any further and the
 * next one starts with the first key.
 *
 * Lines werzatsong.js shows as they come: plan, before the first lookup, with
 * how many lookups the search makes at most; progress, every PROGRESS_SECONDS,
 * with how many are done and about how many seconds the rest takes at the
 * pace so far; dropped and switched, about the keys.
 *
 * What werzatsong.js reads, as the last line of JSON: searches, lookups of one
 * fingerprint at one duration; failed, those that got no answer; requests,
 * everything sent, the lookups sent again too; keysUsed, the keys that sent
 * them (masked); dropped, the keys AcoustID turned down; noKeysLeft, true when
 * that was every key; cutShort, 'keys' when every key failed the same lookup,
 * 'errors' when the search stopped for another error, null otherwise;
 * keyIndex, the key the next song starts with; interval, the milliseconds
 * between two lookups it starts with.
 */
async function main(){
    const { duration, file, log } = argv
    const minScore = Number(argv['min-score']) || 0
    let interval = Math.min(INTERVAL_MAX, Math.max(INTERVAL_DELAY, Number(argv.interval) || 0))
    const keys = String(process.env.ACOUSTID_KEY || '').split(',').map(key => key.trim()).filter(Boolean)
    let current = Math.min(Math.max(0, Math.floor(Number(argv['key-index'])) || 0), Math.max(0, keys.length - 1))
    const [minDuration, maxDuration] = String(duration).split(':').map(Number)
    const fingerprintsFile = join(consts.TEMP_FOLDER, `${trimExtension(file)}.json`)
    const summary = { searches: 0, requests: 0, failed: 0, lastError: null, matches: [], belowMinimum: [], keysUsed: [], dropped: [], noKeysLeft: false, cutShort: null, keyIndex: 0, interval }
    try {
        const { fingerprints } = JSON.parse(readFileSync(fingerprintsFile))
        const durations = []
        for(let seconds = minDuration; seconds < maxDuration; seconds += DURATION_STEP)
            durations.push(seconds)
        const offsets = Object.keys(fingerprints).map(Number)
        const total = offsets.length * durations.length
        if(total > 0)
            announce({ plan: { searches: total, fingerprints: offsets.length, extension: Math.max(...offsets), durations: durations.length,
                min: durations[0], max: durations[durations.length - 1], interval: interval / 1000 } })
        const startedAt = Date.now()
        let progressAt = startedAt
        let wrongRequests = 0
        search:
        for(const [extension, fingerprint] of Object.entries(fingerprints)){
            for(let seconds = minDuration; seconds < maxDuration; seconds += DURATION_STEP){
                let answer
                // The keys that could not answer this lookup, one after the other.
                let failedKeys = 0
                for(let attempt = 0, retries = 0; ; attempt++){
                    if(keys.length === 0)
                        break search
                    const key = keys[current]
                    if(!summary.keysUsed.includes(maskKey(key)))
                        summary.keysUsed.push(maskKey(key))
                    const started = Date.now()
                    answer = await searchAcoustID(key, seconds, fingerprint)
                    const ms = Date.now() - started
                    const failing = Boolean(answer.error && !answer.invalidKey && !answer.aboutRequest)
                    const retrying = failing && answer.temporary && keys.length === 1 && retries < RETRIES
                    const switching = failing && keys.length > 1 && failedKeys + 1 < keys.length
                    appendLogLine(log, {
                        file,
                        key: maskKey(key),
                        extension: Number(extension),
                        duration: seconds,
                        attempt,
                        ms,
                        ...(answer.error ? { error: answer.error } : {}),
                        ...(answer.response ? { response: answer.response } : {}),
                        ...(answer.blacklisted?.length ? { blacklisted: answer.blacklisted } : {}),
                        ...(retrying ? { retrying: true } : {}),
                        ...(switching ? { nextKey: maskKey(keys[(current + 1) % keys.length]) } : {})
                    })
                    summary.requests += 1
                    if(answer.tooMany)
                        interval = Math.min(INTERVAL_MAX, interval + INTERVAL_STEP)
                    await sleep(Math.max(0, interval - ms) / 1000)
                    if(answer.invalidKey){
                        keys.splice(current, 1)
                        summary.dropped.push(key)
                        announce({ dropped: key, left: keys.length })
                        current = keys.length > 0 ? current % keys.length : 0
                        continue
                    }
                    if(retrying){
                        retries += 1
                        await sleep(RETRY_WAIT)
                        continue
                    }
                    if(switching){
                        failedKeys += 1
                        const next = (current + 1) % keys.length
                        announce({ switched: { from: maskKey(key), to: maskKey(keys[next]), error: answer.error } })
                        current = next
                        continue
                    }
                    break
                }
                summary.searches += 1
                if(Date.now() - progressAt >= PROGRESS_SECONDS * 1000 && summary.searches < total){
                    progressAt = Date.now()
                    const perSearch = (progressAt - startedAt) / summary.searches
                    announce({ progress: { done: summary.searches, searches: total, left: Math.round((total - summary.searches) * perSearch / 1000) } })
                }
                if(answer.error){
                    summary.failed += 1
                    summary.lastError = answer.error
                    if(!answer.aboutRequest){
                        summary.cutShort = keys.length > 1 ? 'keys' : 'errors'
                        current = 0
                        break search
                    }
                    wrongRequests += 1
                    if(wrongRequests >= GIVE_UP_AFTER){
                        summary.cutShort = 'errors'
                        break search
                    }
                    continue
                }
                wrongRequests = 0
                for(const result of answer.results || []){
                    if(Number(percent(result.score)) >= minScore)
                        continue
                    const known = summary.belowMinimum.find(entry => entry.trackId === result.id)
                    const entry = { trackId: result.id, score: percent(result.score), extension: Number(extension), duration: seconds }
                    if(!known)
                        summary.belowMinimum.push(entry)
                    else if(Number(entry.score) > Number(known.score))
                        Object.assign(known, entry)
                }
                const good = (answer.results || []).filter(result => Number(percent(result.score)) >= minScore)
                if(good.length > 0){
                    summary.matches = good.map(result => ({ trackId: result.id, score: percent(result.score), extension: Number(extension), duration: seconds }))
                    break search
                }
            }
        }
    }
    finally {
        try { unlinkSync(fingerprintsFile) }
        catch { /* already gone */ }
    }
    summary.interval = interval
    summary.noKeysLeft = keys.length === 0
    summary.keyIndex = keys.length > 0 ? current : 0
    process.stdout.write(`${JSON.stringify(summary)}\n`)
    // The program ends by itself once its connections are closed. On Windows,
    // process.exit() while they still close can crash Node, and the exit code
    // of the crash makes a search that is done count as a failed one.
    await getGlobalDispatcher().close()
}

main()
