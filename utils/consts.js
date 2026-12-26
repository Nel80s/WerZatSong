const { readFileSync } = require('node:fs')
const { homedir } = require('node:os')
const { join, resolve } = require('node:path')

const ROOT_PATH = join(__dirname, '..')

// A folder setting as a full path: "~" is the home folder, and a path that
// is not a full one is taken from WerZatSong's folder, wherever it is run from.
function folderPath(path){
    const text = String(path)
    const home = /^~(?=$|[\\/])/.test(text) ? homedir() + text.slice(1) : text
    return resolve(ROOT_PATH, home)
}

// The settings of a .env file as dotenv reads them, with two changes that
// keep paths whole. dotenv turns \n and \r inside double quotes into line
// breaks, which no setting holds: they are put back, or a Windows path such
// as "C:\Program Files\nodejs\node.exe" would lose its backslashes. And it
// ends a value without quotes at its first #, which a folder can have in its
// name: there, only a # after a space starts a note (D:\songs#2 # mine).
function parseEnv(text){
    const parsed = require('dotenv').parse(text)
    for(const name of Object.keys(parsed))
        parsed[name] = parsed[name].replace(/\r/g, '\\r').replace(/\n/g, '\\n')
    const unquoted = new Map()
    for(const line of String(text).split(/\r?\n/)){
        const match = /^\s*(?:export\s+)?([\w.-]+)\s*=\s*(.*)$/.exec(line)
        if(match)
            unquoted.set(match[1], /^['"`]/.test(match[2]) ? null : match[2])
    }
    for(const [name, value] of unquoted)
        if(value !== null && value.includes('#') && name in parsed)
            parsed[name] = value.replace(/(^|\s)#.*$/, '').trim()
    return parsed
}

// A setting of WerZatSong's own .env, read from the file and not from the
// environment, as LANGUAGE is (see utils/i18n.js): '' when the file or the
// setting is not there.
function envSetting(name){
    try { return String(parseEnv(readFileSync(join(ROOT_PATH, '.env')))[name] ?? '').trim() }
    catch { return '' }
}

const consts = {
    // Endpoints
    ACOUSTID_LOOKUP_ENDPOINT: 'https://api.acoustid.org/v2/lookup',
    ACOUSTID_TRACK_ENDPOINT: 'https://acoustid.org/track',
    AUDIOTAG_ENDPOINT: 'https://audiotag.info/api',
    // The GitHub repositories --update takes the newest version from: the
    // original one, or the fork with from-fork (see scripts/update.js).
    UPDATE_REPOSITORY: 'Nel80s/WerZatSong',
    UPDATE_FORK_REPOSITORY: 'LostwaveItalia/WerZatSong',
    // Folders
    // Where the PKLZ files are when DATABASE_FOLDER in .env is empty:
    // WerZatSong's own "database" folder, or any other folder, for example
    // 'D:/pklz', '/Volumes/Drive/pklz' or '~/pklz' (write / between folders).
    DATABASE_FOLDER: 'database',
    // The fingerprint caches and the times of the last parts sent to Shazam,
    // kept from one search to the next.
    CACHE_FOLDER: join(ROOT_PATH, 'cache'),
    INPUT_FOLDER: join(ROOT_PATH, 'input'),
    LOGS_FOLDER: join(ROOT_PATH, 'logs'),
    PRECOMPUTED_FOLDER: join(ROOT_PATH, 'precomputed'),
    PROCESSED_FOLDER: join(ROOT_PATH, 'processed'),
    TEMP_FOLDER: join(ROOT_PATH, 'temp'),
    // Files
    AFPTS_FILE: join(ROOT_PATH, 'temp', '_afpts.txt'),
    AUDFPRINT_PROGRAM: join(ROOT_PATH, 'libs', 'audfprint', 'audfprint.py'),
    AUDFPRINT_SCRIPT: join(ROOT_PATH, 'scripts', 'audfprint.js'),
    ENV_FILE: join(ROOT_PATH, '.env'),
    EXAMPLE_ENV_FILE: join(ROOT_PATH, '.env.example'),
    FILLER_FILE: join(ROOT_PATH, 'resources', 'filler.mp3'),
    FPCALC_SCRIPT: join(ROOT_PATH, 'scripts', 'fpcalc.js'),
    MUSICBRAINZ_SCRIPT: join(ROOT_PATH, 'scripts', 'musicbrainz.js'),
    PKLZS_FILE: join(ROOT_PATH, 'temp', '_pklzs.txt'),
    RESULTS_FILE: join(ROOT_PATH, 'temp', '_results.ndjson'),
    SHAZAM_SCRIPT: join(ROOT_PATH, 'scripts', 'shazam.py'),
    SHAZAM_SENT_FILE: join(ROOT_PATH, 'cache', 'shazam-sent.json')
}

// The formats FFmpeg may read a song as. FFmpeg goes by what a file holds, not
// by its name, and a playlist named "song.mp3" would make it open the files
// the playlist names, on other computers too. libs/audfprint/audio_read.py
// has the same list.
consts.SONG_FORMATS = 'aac,ac3,aiff,amr,ape,asf,au,avi,caf,dsf,dts,dtshd,eac3,flac,flv,loas,matroska,mov,mp3,mpc,mpc8,mpeg,mpegts,ogg,tta,w64,wav,wv'

// fpcalc makes the fingerprints MusicBrainz mode searches with. WerZatSong
// comes with it for Windows, macOS (Intel and Apple silicon) and Linux on
// 64-bit Intel and AMD processors; anywhere else, Linux on ARM such as a
// Raspberry Pi among them, the system's own is used, from Chromaprint.
const BUNDLED_FPCALC = { win32: 'fpcalc.exe', darwin: 'fpcalc_macos', 'linux-x64': 'fpcalc_linux' }
const bundledFpcalc = BUNDLED_FPCALC[process.platform] || BUNDLED_FPCALC[`${process.platform}-${process.arch}`]
consts.FPCALC_BUNDLED = Boolean(bundledFpcalc)
consts.FPCALC_PROGRAM = bundledFpcalc ? join(ROOT_PATH, 'libs', 'fpcalc', bundledFpcalc) : 'fpcalc'

// DATABASE_FOLDER and INPUT_FOLDER in .env go before the folders above, read
// once, when this file loads.
consts.DEFAULT_DATABASE_FOLDER = folderPath('database')
consts.DEFAULT_INPUT_FOLDER = consts.INPUT_FOLDER
consts.DATABASE_SETTING = envSetting('DATABASE_FOLDER')
consts.INPUT_SETTING = envSetting('INPUT_FOLDER')
consts.DATABASE_FOLDER = folderPath(consts.DATABASE_SETTING || consts.DATABASE_FOLDER)
consts.INPUT_FOLDER = consts.INPUT_SETTING ? folderPath(consts.INPUT_SETTING) : consts.DEFAULT_INPUT_FOLDER
consts.envSetting = envSetting
consts.parseEnv = parseEnv
consts.folderPath = folderPath

module.exports = consts
