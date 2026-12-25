const dotenv = require('dotenv')
const { execFile } = require('node:child_process')
const cluster = require('node:cluster')
const { accessSync, chmodSync, constants, statSync, unlinkSync, writeFileSync } = require('node:fs')
const { availableParallelism } = require('node:os')
const { basename, join } = require('node:path')
const { promisify } = require('node:util')
const { hideBin } = require('yargs/helpers')
const yargs = require('yargs/yargs')
const consts = require('../utils/consts')
const { songInput, splitCommand, trimExtension } = require('../utils/helpers')

// WerZatSong's own .env, wherever it is started from. What werzatsong.js
// passes down in the environment comes first.
dotenv.config({ path: consts.ENV_FILE })

const MAX_CORES_ALLOWED = 8 // the most fpcalc workers at once
const MUSICBRAINZ_LIMIT = 110 // seconds

// The copy in libs/fpcalc, or the system's own where there is none for it
// (utils/consts.js).
const FPCALC = consts.FPCALC_PROGRAM

const execFileP = promisify(execFile)
const { argv } = yargs(hideBin(process.argv))

// On Linux and macOS, a copy from a drive formatted for Windows, or an unzip
// tool that drops file permissions, leaves fpcalc without its executable bit,
// and every MusicBrainz search then fails with EACCES. It is given back when
// it can be; when it can't, the search says why fpcalc doesn't start.
function makeRunnable(path){
    if(process.platform === 'win32')
        return
    try { accessSync(path, constants.X_OK) }
    catch {
        try { chmodSync(path, statSync(path).mode | 0o111) }
        catch { /* reported when fpcalc is started */ }
    }
}

// Programs are started with their arguments as a list, never through a shell:
// an FFMPEG_COMMAND with spaces in its path works, and a file name with
// quotes, $ or ` in it is only a name.
function runTool(command, args){
    const { exe, preArgs } = splitCommand(command)
    return execFileP(exe, [...preArgs, ...args], { maxBuffer: 64 * 1024 * 1024, windowsHide: true })
}

// The song with offset seconds of silence before it, cut to the length fpcalc
// reads, in temp/: lossless WAV, so fpcalc gets the song's own audio. fpcalc
// never reads the song itself, not even at offset 0: it has its own copy of
// FFmpeg inside, from 2021, and security fixes only reach the FFmpeg of the
// computer. Returns the copy, to delete afterwards.
async function extendFile(file, offset){
    const destPath = join(consts.TEMP_FOLDER, `${trimExtension(basename(file))}-${offset}.wav`)
    const ffmpeg = process.env.FFMPEG_COMMAND || 'ffmpeg'
    const quiet = ['-nostdin', '-hide_banner', '-loglevel', 'error']
    const wav = ['-c:a', 'pcm_s16le', '-ar', '44100', '-y', destPath]
    if(offset === 0){
        await runTool(ffmpeg, [...quiet, ...songInput(file), '-map', '0:a:0', '-t', String(MUSICBRAINZ_LIMIT), ...wav])
        return destPath
    }
    await runTool(ffmpeg, [
        ...quiet,
        '-i', consts.FILLER_FILE,
        ...songInput(file),
        '-filter_complex', `[0:a]atrim=0:${offset},asetpts=PTS-STARTPTS[trimmed];[trimmed][1:a]concat=n=2:v=0:a=1[concat];[concat]atrim=0:${MUSICBRAINZ_LIMIT},asetpts=PTS-STARTPTS[final]`,
        '-map', '[final]', ...wav
    ])
    return destPath
}

async function calculateFingerprint(file, offset){
    const path = await extendFile(file, offset)
    try {
        const { stdout } = await execFileP(FPCALC, ['-length', String(MUSICBRAINZ_LIMIT), '-json', path], { windowsHide: true })
        const { fingerprint } = JSON.parse(stdout.trim())
        return fingerprint
    }
    finally {
        try { unlinkSync(path) }
        catch { /* already gone */ }
    }
}

const firstLine = error => String(error.stderr || error.message).trim().split('\n')[0]

if(cluster.isPrimary){
    // Once, before the workers start it. Only the copy that comes with
    // WerZatSong: the system's own is left as it is.
    if(consts.FPCALC_BUNDLED)
        makeRunnable(FPCALC)
    const { extension, file } = argv
    const fingerprints = {}
    const offsets = Array.from({ length: parseInt(extension) + 1 }, (_, i) => i)
    let completed = 0
    const fail = error => {
        console.error(error)
        process.exit(1)
    }
    const done = (offset, fingerprint) => {
        completed += 1
        fingerprints[String(offset)] = fingerprint
        if(completed === offsets.length){
            writeFileSync(join(consts.TEMP_FOLDER, `${trimExtension(basename(file))}.json`), JSON.stringify({ fingerprints }))
            process.exit()
        }
    }
    // The first offset is worked out here, without waiting for a worker to
    // start, and the workers share the others, so a search without
    // --extension starts none.
    calculateFingerprint(file, offsets[0]).then(fingerprint => done(offsets[0], fingerprint), error => fail(firstLine(error)))
    const shared = offsets.slice(1)
    const workers = Math.min(MAX_CORES_ALLOWED, availableParallelism(), shared.length)
    const chunks = Array.from({ length: workers }, () => [])
    shared.forEach((offset, index) => {
        chunks[index % workers].push(offset)
    })
    // A worker that fails ends the whole run with its error: musicbrainz mode
    // then reports the file as not searched, instead of waiting for a
    // fingerprint that never comes.
    cluster.on('exit', (worker, code) => {
        if(code !== 0 && completed < offsets.length)
            process.exit(code || 1)
    })
    for(const chunk of chunks){
        const worker = cluster.fork()
        worker.send({ file, offsets: chunk })
        worker.on('message', message => {
            if(message.status === 'failed')
                fail(message.error)
            if(message.status === 'done')
                done(message.offset, message.fingerprint)
        })
    }
}
else {
    // Once one fingerprint fails, fpcalc.js stops without waiting for the
    // others: a worker still busy then has no one left to tell, and stops too.
    process.on('message', async ({ file, offsets }) => {
        for(const offset of offsets){
            try {
                const fingerprint = await calculateFingerprint(file, offset)
                if(!process.connected)
                    return
                process.send({ status: 'done', offset, fingerprint })
            }
            catch(error){
                if(process.connected)
                    process.send({ status: 'failed', error: firstLine(error) })
                return
            }
        }
    })
}
