const FormData = require('form-data')
const { createReadStream } = require('node:fs')
const { basename, extname } = require('node:path')
const { request } = require('undici')
const consts = require('../utils/consts')
const { appendLogLine, maskKey, sleep } = require('../utils/helpers')

const AUDIOTAG_DURATION = 180 // seconds
// The result is asked for every half second the first AUDIOTAG_QUICK_ASKS
// times, then every AUDIOTAG_SLOW_SLEEP seconds, for up to
// AUDIOTAG_RESULT_WAIT seconds in all: a busy server can take a while, and
// the token of a search lasts 5 minutes (Audiotag's API documentation).
const AUDIOTAG_SLEEP = 0.5 // seconds
const AUDIOTAG_QUICK_ASKS = 20
const AUDIOTAG_SLOW_SLEEP = 2 // seconds
const AUDIOTAG_RESULT_WAIT = 120 // seconds
// How long Audiotag may take to answer a request without a song in it.
const AUDIOTAG_TIMEOUT = 30000 // milliseconds

const Status = {
    FOUND: 'found',
    WAIT: 'wait',
    NOT_FOUND: 'not found'
}

// Audiotag's error texts (table 2 of its API documentation), grouped into the
// cases WerZatSong tells apart. A part of the text is enough, so a small change
// in Audiotag's wording still lands in the right group.
const ERROR_GROUPS = [
    ['NO_CREDIT', ['credit balance exhausted', 'credit balance insufficient or exhausted']],
    ['KEY_REJECTED', ['api key expired', 'api key inactive', 'api key unrecognized', 'api key invalid or empty']],
    ['TOO_SHORT', ['audio duration is too short']],
    ['BAD_AUDIO', ['no audio found, format invalid or unsupported']],
    ['SERVER', ['service temporarily not available', 'internal error']],
    ['TOKEN', ['invalid token or no recognition results found for the token']]
]

function errorGroup(text){
    const lower = String(text || '').toLowerCase()
    const group = ERROR_GROUPS.find(([, phrases]) => phrases.some(phrase => lower.includes(phrase)))
    return group ? group[0] : 'UNKNOWN'
}

async function postAudiotag(data, isValidating = false, key = null, action = null){
    const isToken = typeof data === 'string'
    const response = await request(consts.AUDIOTAG_ENDPOINT, {
        method: 'POST',
        ...(isToken ? { headersTimeout: AUDIOTAG_TIMEOUT, bodyTimeout: AUDIOTAG_TIMEOUT } : {}),
        headers: isToken ? {
            'Content-Type': 'application/x-www-form-urlencoded'
        } : data.getHeaders(),
        body: isToken ? new URLSearchParams({
            action: action || (isValidating ? 'info' : 'get_result'),
            apikey: key,
            token: isValidating ? null : data
        }).toString() : data
    })
    // An answer that is not JSON (a web server's error page) is reported
    // with its HTTP status and its first words.
    const text = await response.body.text()
    try { return JSON.parse(text) }
    catch { throw new Error(`HTTP ${response.statusCode}: ${text.trim().slice(0, 200) || 'empty answer'}`) }
}

// What is left on the account: credits, free seconds and searches made so far.
// Null when Audiotag doesn't answer.
async function getAudiotagStat(key, logFile = null){
    try {
        const stat = await postAudiotag('stat', true, key, 'stat')
        appendLogLine(logFile, { step: 'stat', key: maskKey(key), response: stat })
        return stat?.success ? stat : null
    }
    catch(error){
        appendLogLine(logFile, { step: 'stat', key: maskKey(key), error: error.message })
        return null
    }
}

// status is 'found', 'not_found', 'timeout' or 'error'. For an error,
// errorGroup says which kind and rawError is Audiotag's own text.
async function searchWithAudiotag(key, file, { logFile = null, seconds = AUDIOTAG_DURATION } = {}){
    const response = { error: null, match: null, status: null, errorGroup: null, rawError: null }
    const failed = rawError => {
        response.status = 'error'
        response.rawError = rawError || null
        response.errorGroup = errorGroup(rawError)
        return response
    }
    try {
        const formData = new FormData()
        formData.append('action', 'identify')
        formData.append('apikey', key)
        // Under a plain name with the extension in lower case: Audiotag tells
        // the format by the extension, and the name goes into the request as
        // it is, where quotes or letters outside ASCII could garble it.
        formData.append('file', createReadStream(file), { filename: `audio${extname(file).toLowerCase()}` })
        formData.append('start_time', '0')
        formData.append('time_len', String(seconds))
        const initialResult = await postAudiotag(formData)
        appendLogLine(logFile, { step: 'identify', key: maskKey(key), file: basename(file), response: initialResult })
        if(!initialResult.success)
            return failed(initialResult.error)
        if(initialResult.job_status === Status.FOUND){
            response.match = initialResult.data?.[0]?.tracks?.[0] || null
            response.status = response.match ? 'found' : 'not_found'
            return response
        }
        if(initialResult.job_status !== Status.WAIT){
            response.status = 'not_found'
            return response
        }
        const asked = Date.now()
        let noAnswer = null
        for(let attempt = 1; Date.now() - asked < AUDIOTAG_RESULT_WAIT * 1000; attempt++){
            await sleep(attempt <= AUDIOTAG_QUICK_ASKS ? AUDIOTAG_SLEEP : AUDIOTAG_SLOW_SLEEP)
            let searchResult
            // The song is uploaded and charged by now: when the connection
            // drops, or a web server's error page comes back, the result is
            // asked for again.
            try {
                searchResult = await postAudiotag(initialResult.token, false, key)
                noAnswer = null
            }
            catch(error){
                noAnswer = error
                appendLogLine(logFile, { step: 'get_result', key: maskKey(key), file: basename(file), attempt, error: error.message })
                continue
            }
            appendLogLine(logFile, { step: 'get_result', key: maskKey(key), file: basename(file), attempt, response: searchResult })
            if(!searchResult.success)
                return failed(searchResult.error)
            if(searchResult.result === Status.WAIT)
                continue
            // An expired token comes back as the "result", not as an error.
            if(searchResult.result !== Status.FOUND && searchResult.result !== Status.NOT_FOUND)
                return failed(searchResult.result)
            response.match = searchResult.result === Status.FOUND ? searchResult.data?.[0]?.tracks?.[0] || null : null
            response.status = response.match ? 'found' : 'not_found'
            return response
        }
        if(noAnswer)
            throw noAnswer
        response.status = 'timeout'
        return response
    }
    catch(error){
        appendLogLine(logFile, { step: 'error', key: maskKey(key), file: basename(file), error: error.message })
        response.error = error
        response.status = 'error'
        response.errorGroup = 'UNKNOWN'
        response.rawError = error.message
        return response
    }
}

module.exports = { AUDIOTAG_DURATION, getAudiotagStat, postAudiotag, searchWithAudiotag }
