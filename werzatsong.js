 /*
 * WerZatSong: the main program.
 * https://github.com/Nel80s/WerZatSong
 *
 * SEARCHING
 *  - Each input file is fingerprinted with audfprint precompute in a
 *    bounded parallel pool, after --trim has cut it when it is used: the jobs
 *    are independent and CPU-bound, so they run on several cores at once.
 *  - Query fingerprints (.afpt) are cached in "cache/afpt", keyed by the
 *    source file's content hash, the trim and shifts settings and a tag for
 *    the tools that made them (python, numpy, scipy, ffmpeg and the
 *    fingerprinting code; utils/toolchain.js), so an updated tool never mixes
 *    old and new fingerprints. Searching the same clips again against a
 *    growing database skips ffmpeg and precompute entirely.
 *  - Query-side --shifts is configurable (default 4). Shifts multiply the
 *    query hashes and part of the match cost; --shifts 2 is the quick option.
 *  - "--merge" combines the many .pklz files of a database folder into a few
 *    large shards with audfprint's newmerge. audfprint loads (gunzip and
 *    unpickle) every database file on every match run, so fewer, larger
 *    shards save most of that time, but only while the merged table has
 *    room: every table has the same fixed capacity and full buckets drop
 *    hashes at random. A shard that loses more than --max-dropped (default
 *    3%) is discarded, and whole-database searches skip "__merged" folders so
 *    they never search the same material twice.
 *
 * ROBUSTNESS
 *  - Child processes are started with execFile/spawn and argument arrays,
 *    never through a shell: file names with quotes, spaces or shell
 *    characters are safe, and verbose output is never cut by maxBuffer.
 *  - The audfprint worker's stderr is not treated as an error, since
 *    Python, numpy and librosa print harmless warnings there. Success is
 *    decided by the exit code, and a MemoryError still gets its own hint.
 *  - A damaged or too short input file is skipped with a warning, and the
 *    rest of the batch carries on.
 *  - The worker's stdout is read line by line (readline), so log lines never
 *    interleave mid-line.
 *  - A failed webhook post is caught and logged.
 *
 * RESULTS
 *  - Match scoring uses audfprint's own terms:
 *      aligned  = time-consistent common hashes (the main evidence: per
 *                 audfprint's README, more than 5-6 aligned hashes usually
 *                 means a true match)
 *      raw      = all common hashes before time filtering
 *      cons%    = aligned / raw
 *    Two ladders give each match its label (see the thresholds below):
 *    ladder 1 the matches (very strong, strong, probable), ladder 2 the
 *    borderline candidates worth a look by hand.
 *  - scripts/audfprint.js writes every match to temp/_results.ndjson as it
 *    goes, one line each, so the results of a search never have to fit in
 *    the memory. The reports read it back song by song.
 *  - Every search writes a log per song with every candidate, and three
 *    summary files: !summary_<time>.txt (what the search was, every match of
 *    every song, the other modes' answers, the songs that found nothing) and
 *    two tables for Excel, !summary_high_matches_<time>.txt (every match) and
 *    !summary_low_matches_<time>.txt (every borderline candidate).
 *    --log (LOG_STYLE in .env) sets the layout of a match, verbose or
 *    compact, the same in the logs, in !summary and on Discord.
 *    --summary-order (SUMMARY_ORDER) puts !summary in song order or every
 *    match strongest first. --webhook-style (WEBHOOK_STYLE) sends a Discord
 *    message per song or one at the end with !summary attached.
 *  - --analyze-only writes the reports of the last search again from
 *    temp/_results.ndjson, without searching.
 *  - The console names the songs with a very strong or strong match at the
 *    end, and counts the others.
 *  - Each option a search can take every time has a setting in .env with
 *    its name (SHIFTS for --shifts): see readSearchSettings.
 *
 * THE OTHER MODES
 *  The other modes (musicbrainz, audiotag, shazam) search while the audfprint
 *  matching stage runs. They wait on web services (a musicbrainz search makes
 *  many paced AcoustID lookups per file), the matching stage
 *  on the disk and the processors, so neither slows the other down. They do
 *  not wait for each other either: each goes through the songs at the pace its
 *  service allows. So a run takes about as long as the longest of them. The
 *  other modes post as they go, one message at a time, and the audfprint
 *  reports wait until they have finished. See searchOtherModes and
 *  runMatchingStage. SEQUENTIAL_MODES=on in .env runs the other modes first,
 *  one after the other for each song, and audfprint after them.
 *
 * LANGUAGES, DISCORD AND CREDITS
 *  - --language English / Français / Italiano / Português: every text this
 *    program and the scripts it starts print or write is in that language
 *    (utils/i18n.js, localizations/).
 *  - The Discord messages are posted to WEBHOOK_URL in .env with the name and
 *    picture of WEBHOOK_NAME and WEBHOOK_AVATAR, or WerZatSong's own when
 *    those are not set. --webhook-link, --webhook-name and --webhook-avatar
 *    replace them for one run, and a name or picture Discord does not accept
 *    gives way to WerZatSong's own (utils/validators.js, utils/webhook.js).
 *  - Text that reaches Discord outside a code block is made harmless first:
 *    file names go into inline code with their backticks removed, and
 *    everything else has its markdown escaped (utils/discord.js).
 *  - Each audfprint match gets a credits line: who fingerprinted the pklz it
 *    came from and who suggested its source, from the credits file that
 *    comes with WerZatSong plus what the online credits sheet said the last
 *    time update-credits ran (utils/credits.js). A search never downloads
 *    the sheet: when some credits are unknown, it says how to update them.
 *    --merge keeps a <shard>.sources.json next to each shard with the pklz
 *    every track came from, so merged shards keep their credits.
 */

const dotenv = require('dotenv')
const { execFile, spawn, spawnSync } = require('node:child_process')
const crypto = require('node:crypto')
const { appendFileSync, closeSync, copyFileSync, createReadStream, existsSync, mkdirSync, openSync, readdirSync, readFileSync, readSync, renameSync, rmSync, statfsSync, statSync, truncateSync, unlinkSync, writeFileSync, writeSync } = require('node:fs')
const { availableParallelism, cpus, freemem } = require('node:os')
const processorAtStart = processorTimes()  // for busyThreads(), before the rest of WerZatSong loads
const { basename, dirname, extname, join, parse, resolve } = require('node:path')
const readline = require('node:readline')
const { promisify } = require('node:util')
const { hideBin } = require('yargs/helpers')
const yargs = require('yargs/yargs')
// Before anything reads the arguments: "D:\my songs\" typed in quotes on
// Windows arrives glued to the options after it, option names can be typed
// in any case, and a value typed without quotes arrives one word at a time
// (see utils/helpers.js).
const { SPACED_VALUES, WERZATSONG_OPTIONS, WERZATSONG_SWITCHES, groupArguments, knownOption, normalizeOptionNames, repairArguments } = require('./utils/helpers')
const argumentsSure = repairArguments(process.argv)
normalizeOptionNames(process.argv, WERZATSONG_OPTIONS, undefined, WERZATSONG_SWITCHES)
const typedWords = groupArguments(process.argv)
// First: everything below prints in the language it picks.
const { languageMissing, supportedLanguageCodes, supportedLanguageNames, t, unsupportedLanguage, yargsLocale } = require('./utils/i18n')
const { AUDIOTAG_DURATION, getAudiotagStat, searchWithAudiotag } = require('./scripts/audiotag')
const consts = require('./utils/consts')
const { CREDITS_SHEET, CREDIT_SEPARATOR_COMPACT, UPDATE_LAUNCHER, creditDetails, creditLineExample, formatCreditLine, mergeSourcesFile, prepareCredits, readCreditsAhead, writeMergeSources } = require('./utils/credits')
const { runCheck } = require('./utils/check')
const { findSearchFolder, isFolder, isMerged, listPklz, partsInside, shownFolder } = require('./utils/database')
const { escapeMarkdown, inlineCode } = require('./utils/discord')
const { appendLogLine, generateUnique, maskKey, printable, sleep, songInput, splitCommand, trimExtension } = require('./utils/helpers')
const { databaseFolders, folderFromArgument, isInside, makeFolder, moveSearched, moveTarget, readInputFolder, removeEmptyFolders } = require('./utils/input')
const { readLines } = require('./utils/lines')
const { editDistance, moveModes, moveWords, readyToMove, typedMoveWords } = require('./utils/moving')
const runLock = require('./utils/lock')
const { empty, exit, info, success, warning } = require('./utils/messages')
const { checkToolchain, describeToolchain, fingerprintRecipe, shazamioStatus } = require('./utils/toolchain')
const { DEFAULT_EXTENSION, MAX_DURATION_ALLOWED, MAX_EXTENSION_ALLOWED, MIN_DURATION_ALLOWED, MIN_EXTENSION_ALLOWED, NO_DISCORD_VALUES, RUN_OPTIONS, WEBHOOK_NAME_MAX, WEBHOOK_OPTIONS, acoustidKeys, audiotagKeys, keyOptionChoice, noDiscordChoice, notAcoustidKeys, notAudiotagKeys, pictureInUse, planSetup, splitKeys, validateAudiotag, validateDuration, validateExtension, validateMusicbrainz, validateWebhook, webhookIdentity, webhookLinkChoice, webhookSetting } = require('./utils/validators')
const postWebhook = require('./utils/webhook')
const { neutraliseMentions, setIdentity } = postWebhook

require('node:events').setMaxListeners(100) // raise the listener limit

// Node skips what is set to happen on exit (the lock released, the Audfprint
// worker stopped, an unused --move-searched folder taken away) when a signal
// ends it: Ctrl+C, a closed terminal, or another program stopping WerZatSong.
// The worker would then search on for nobody, and the lock stay behind.
for(const [signal, number] of [['SIGINT', 2], ['SIGTERM', 15], ['SIGHUP', 1]])
    process.on(signal, () => process.exit(128 + number))

// Said before yargs runs, so it is there even with --help. In English: the
// language asked for is the one that could not be found.
const languagesAccepted = `${supportedLanguageNames.join(', ')}, ${supportedLanguageCodes.join(', ')}`
if(unsupportedLanguage !== null)
    warning(t('language_unsupported', { value: unsupportedLanguage, supported: languagesAccepted }))
else if(languageMissing)
    warning(t('language_missing', { supported: languagesAccepted }))
// A guess at them could search the wrong folder or move files into one.
if(!argumentsSure)
    exit(t('arguments_backslash_quote'))

/*
 * ---- audfprint match confidence: two ladders --------------------------------
 * Each match has three measures:
 *   aligned  time-aligned hashes in common, the main evidence: per audfprint's
 *            README, more than 5-6 of them usually means a true match.
 *   cons%    aligned / raw, the share of the hashes in common that line up.
 *            The more raw hashes a pair has, the more of them line up by
 *            chance, so a true match with many raw hashes can have a low
 *            share (536 aligned of 39,430 raw is 1.36%).
 *   second   the aligned hashes of the pair's strongest other alignment
 *            (second_hashes, written by the matcher). A true match tends to
 *            line up in one place; a chance match spreads over several.
 *
 * LADDER 1 gives the labels very strong, strong and probable. A match gets one
 * when any of these clears:
 *   (A) steps that each pair a number of aligned hashes ("amount") with the
 *       aligned/raw percentage ("score") it needs, fewer hashes needing a
 *       higher share, and never under AUDFPRINT_MIN_SCORE %:
 *         EXTREME                    -> very strong
 *         HIGHEST, HIGHER            -> strong
 *         HIGH, MEDIUM, LOW, LOWER,
 *         LOWEST                     -> probable
 *   (B) how many times aligned is above what an unrelated pair with as many
 *       raw hashes reaches by chance: chance(raw) = CHANCE_BASE_HASHES +
 *       CHANCE_SQRT_FACTOR * sqrt(raw), and sig = aligned / chance(raw). From
 *       SIG_PROBABLE on it is a match, labelled by the SIG_* steps, but never
 *       higher than the LABEL_*_HASHES step its aligned hashes reach alone, so
 *       a short clip with few hashes is never a very strong match this way.
 *   (C) aligned - second, from SECOND_MARGIN_PROBABLE on a match, labelled by
 *       the SECOND_MARGIN_* steps.
 *   When more than one clears, the highest label counts. --ladder (LADDER in
 *   .env) picks which of them are used: share is (A), chance (B) and
 *   separation (C), called Ladder A, B and C in !summary, and legacy is (A)
 *   with the other ladder 2 below.
 * LADDER 2 labels borderline the rest that is worth a manual look: sig from
 * SIG_REVIEW on, or REVIEW_MIN_ALIGNED aligned hashes or more at
 * REVIEW_SHORT_CONS % or more (such as 9 aligned of 9 raw). With legacy (the
 * labels of version 3.2.0) it is LEGACY_REVIEW_ALIGNED aligned hashes or more
 * at AUDFPRINT_MIN_SCORE % or more, or LEGACY_REVIEW_LOW_SCORE_ALIGNED or more
 * under it.
 * audfprint's rank takes no part: it is the order within one database file.
 */
const AUDFPRINT_LOWEST_HASHES = 13      // amount
const AUDFPRINT_LOWEST_SCORE = 10       // percentage
const AUDFPRINT_LOWER_HASHES = 15       // amount
const AUDFPRINT_LOWER_SCORE = 8         // percentage
const AUDFPRINT_LOW_HASHES = 17         // amount
const AUDFPRINT_LOW_SCORE = 7           // percentage
const AUDFPRINT_MEDIUM_HASHES = 20      // amount
const AUDFPRINT_MEDIUM_SCORE = 6        // percentage
const AUDFPRINT_HIGH_HASHES = 25        // amount
const AUDFPRINT_HIGH_SCORE = 5          // percentage
const AUDFPRINT_HIGHER_HASHES = 40      // amount
const AUDFPRINT_HIGHER_SCORE = 3        // percentage
const AUDFPRINT_HIGHEST_HASHES = 45     // amount
const AUDFPRINT_HIGHEST_SCORE = 2       // percentage
const AUDFPRINT_EXTREME_HASHES = 65     // amount
const AUDFPRINT_EXTREME_SCORE = 2       // percentage
const AUDFPRINT_MIN_SCORE = 2           // percentage: no step of (A) under this

// Strongest step first; the first one a match reaches gives its label.
const AUDFPRINT_LADDER = [
    { hashes: AUDFPRINT_EXTREME_HASHES, score: AUDFPRINT_EXTREME_SCORE, label: 'very strong' },
    { hashes: AUDFPRINT_HIGHEST_HASHES, score: AUDFPRINT_HIGHEST_SCORE, label: 'strong' },
    { hashes: AUDFPRINT_HIGHER_HASHES, score: AUDFPRINT_HIGHER_SCORE, label: 'strong' },
    { hashes: AUDFPRINT_HIGH_HASHES, score: AUDFPRINT_HIGH_SCORE, label: 'probable' },
    { hashes: AUDFPRINT_MEDIUM_HASHES, score: AUDFPRINT_MEDIUM_SCORE, label: 'probable' },
    { hashes: AUDFPRINT_LOW_HASHES, score: AUDFPRINT_LOW_SCORE, label: 'probable' },
    { hashes: AUDFPRINT_LOWER_HASHES, score: AUDFPRINT_LOWER_SCORE, label: 'probable' },
    { hashes: AUDFPRINT_LOWEST_HASHES, score: AUDFPRINT_LOWEST_SCORE, label: 'probable' },
]

// (B): the aligned hashes an unrelated pair reaches by chance grow with the
// square root of its raw hashes.
const CHANCE_BASE_HASHES = 3
const CHANCE_SQRT_FACTOR = 0.35
const SIG_VERY_STRONG = 8               // aligned / chance
const SIG_STRONG = 4
const SIG_PROBABLE = 2.5
const LABEL_VERY_STRONG_HASHES = 65     // the most a label of (B) can be with fewer aligned hashes
const LABEL_STRONG_HASHES = 40
const LABEL_PROBABLE_HASHES = 13
// (C): aligned - second, at least this many for each label.
const SECOND_MARGIN_VERY_STRONG = 14
const SECOND_MARGIN_STRONG = 12
const SECOND_MARGIN_PROBABLE = 11
// Ladder 2
const SIG_REVIEW = 1.5
const REVIEW_MIN_ALIGNED = 6            // amount
const REVIEW_SHORT_CONS = 50            // percentage
// Ladder 2 with --ladder legacy
const LEGACY_REVIEW_ALIGNED = 10        // amount, at AUDFPRINT_MIN_SCORE % or more
const LEGACY_REVIEW_LOW_SCORE_ALIGNED = 65 // amount, under AUDFPRINT_MIN_SCORE %

const BUSY_EXIT_CODE = 75                  // another run holds the install's lock (EX_TEMPFAIL); try again later
const DEFAULT_QUERY_SHIFTS = 4             // query-side --shifts (2 for a quicker search; see header)
const FAILED_PKLZS_FILE = join(consts.TEMP_FOLDER, '_failed_pklzs.txt') // written by scripts/audfprint.js
const DEFAULT_MERGE_SHARD_FILES = 64       // source pklz files merged per output shard in --merge mode
const DEFAULT_MERGE_MAX_DROPPED = 3        // % of hashes a merged shard may lose to full buckets before it is discarded
const MAX_FILES_PER_SEARCH = 30            // amount, except in a search of .afpt and .afpk files alone, or with Audfprint alone and the limit lifted (see loadSamples)
const MAX_PREP_CONCURRENCY = 16            // upper bound for parallel ffmpeg/precompute workers
const MUSICBRAINZ_MIN_SCORE = 60           // percentage
const PROGRAM_VERSION = 'v3.5.1'
const RESULTS_FOLDER = join(consts.LOGS_FOLDER, generateUnique())
const WEBHOOK_SLEEP = 2                    // seconds between Discord posts (coarse rate limiting)
const DEFAULT_SHARD_TIMEOUT = 15           // minutes one database file may take before its matcher is stopped (see shardTimeoutSeconds)
const THREADS_LEFT_FREE = 2                // the fewest processor threads a search without --threads or THREADS leaves to the other programs (see defaultThreads)
const BUSY_FEW = 2                         // threads left to the other programs in any case (see threadsAsked)
const BUSY_SAMPLE_MS = 250                 // how long the processor is watched at least, to see how busy the other programs keep it (see busyThreads)
// Memory one matching thread needs at its peak (see matcherPeakBytes). Every
// table inflates to about 424 MB, which libs/audfprint/hash_table.py inflates
// in place, and the rest grows with the database file: measured on Linux with
// 30 queries, a matcher peaked at 528 MB with a file of 12 MB, 606 MB with one
// of 100 MB and 725 MB with one of 269 MB, and at 805 MB when the 269 MB file
// was matched while the 100 MB one was read ahead.
const MATCHER_BASE_BYTES = 0.5 * 2 ** 30
const READ_AHEAD_MAX_BYTES = 96 * 2 ** 20  // the largest file a matcher reads ahead (PREFETCH_MAX_BYTES in libs/audfprint/match_server.py)
const QUERY_CACHE_BYTES = 64 * 2 ** 20     // the most query fingerprints a matcher keeps (QUERY_CACHE_MAX_BYTES in libs/audfprint/match_server.py)
// MEMORY_KEPT_FREE_GB in .env: the memory kept free for the other programs on
// top of what they already use, which the free memory read below leaves out,
// so they have room to grow during the search.
const MEMORY_KEPT_FREE = { fallback: 4, min: 0, max: 64 }
const DISK_WARN_BYTES = 2 * 2 ** 30        // free space below this on the drive of temp/, logs/ or the cache gets a warning
// Written while the matching stage runs, so --resume can continue it (see resumeSearch).
const RUN_STATE_FILE = join(consts.TEMP_FOLDER, '_run.json')
const CHECKPOINT_FILE = join(consts.TEMP_FOLDER, '_checkpoint.ndjson') // written by scripts/audfprint.js
// The checkpoint of WerZatSong 3.2.0 and earlier, which --resume cannot continue.
const OLD_CHECKPOINT_FILE = join(consts.TEMP_FOLDER, '_checkpoint.json')
const ALL_PKLZS_FILE = join(consts.TEMP_FOLDER, '_pklzs_all.txt')
// Which input files the other modes had not searched yet (see searchOtherModes).
const OTHER_MODES_FILE = join(consts.TEMP_FOLDER, '_other_modes.json')
// The modes that got an answer (a match or no match) for each input file, as
// --move-searched goes by them, kept for --resume.
const ANSWERS_FILE = join(consts.TEMP_FOLDER, '_answers.json')
// scripts/fpcalc.js keeps "<input name>.json" in temp/ while musicbrainz mode
// searches a file. Run side by side with the matching stage, an input with one
// of these names would overwrite that stage's own files.
const RESERVED_TEMP_NAMES = new Set(['_results', '_checkpoint', '_run', '_other_modes', '_answers'])

// The query-fingerprint cache, "cache/afpt" in WerZatSong's folder. It is
// kept from one run to the next: setupFolders() never empties it.
const CACHE_FOLDER = join(consts.CACHE_FOLDER, 'afpt')

// The folder the songs are searched in: the one --input names, otherwise
// INPUT_FOLDER in .env, otherwise "input". Every mode reads the songs there
// in their own format: audfprint, fpcalc and FFmpeg all decode them.
const inputFolderOf = argv => argv.input === undefined ? consts.INPUT_FOLDER : folderFromArgument(argv.input)
// --trim cuts the start of each song into processed/ without encoding it
// again: the copy keeps the song's audio, so the first seconds are exactly
// the ones the whole file has, and its format whenever the extension's
// format can hold it. The first audio stream only: no cover art, no video.
const TRIM_COPY = ['-map', '0:a:0', '-vn', '-c', 'copy']
// The name each query in precomputed/ goes by in the results, when it is not
// <query>.mp3: a song in another format, a fingerprint (.afpt) or peak file
// (.afpk) from the input folder, or an MP3 whose extension is not written in
// lower case ("song.MP3").
const queryNames = new Map()
const queryName = query => queryNames.get(query) || `${query}.mp3`
let inputFolder = consts.INPUT_FOLDER
const inputPath = name => join(inputFolder, name)
// The name each file of the input folder is searched by (see searchNames in
// utils/input.js). A file missing from it is searched by its own name.
const searchNames = new Map()
const searchName = name => searchNames.get(name) || basename(name)
// A song searched by another name than its own, or with a path of LONG_PATH
// characters or more, is read from a copy in COPIES_FOLDER: programs on
// Windows can fail to open a path longer than 260 characters.
const COPIES_FOLDER = join(consts.TEMP_FOLDER, 'copies')
const LONG_PATH = 250
// Emptied at the start of every search (see setupFolders).
const WIPED_FOLDERS = [consts.PRECOMPUTED_FOLDER, consts.PROCESSED_FOLDER, consts.TEMP_FOLDER]

const Mode = {
    AUDFPRINT: 'audfprint',
    AUDIOTAG: 'audiotag',
    MUSICBRAINZ: 'musicbrainz',
    SHAZAM: 'shazam'
}

const execFileP = promisify(execFile)

// The Audiotag settings in .env, with their defaults and the values they take.
// The wait between songs and the pause after many songs with one key spread
// the searches out, so Audiotag's server is not asked too often from one
// computer; 0 turns either off.
const AUDIOTAG_SETTINGS = {
    AUDIOTAG_SECONDS: { fallback: AUDIOTAG_DURATION, min: 15, max: AUDIOTAG_DURATION },
    AUDIOTAG_MIN_SECONDS: { fallback: 15, min: 5, max: 60 },
    AUDIOTAG_COOLDOWN_MIN: { fallback: 10, min: 0, max: 300 },
    AUDIOTAG_COOLDOWN_MAX: { fallback: 30, min: 0, max: 300 },
    AUDIOTAG_PAUSE_AFTER: { fallback: 100, min: 0, max: 1000 },
    AUDIOTAG_PAUSE_SECONDS: { fallback: 300, min: 60, max: 3600 }
}

function audiotagLimits(name){
    const { fallback, min, max } = AUDIOTAG_SETTINGS[name]
    return { min, max, default: fallback }
}

// The Shazam settings in .env and the values they take: the most windows
// (parts of 12 seconds) a song gets, and after how many windows with no match
// at all it counts as one Shazam doesn't know. They have no fixed default:
// without them, scripts/shazam.py works both out from the length of each song.
const SHAZAM_SETTINGS = {
    SHAZAM_MAX_WINDOWS: { min: 1, max: 100 },
    SHAZAM_GIVE_UP_AFTER: { min: 1, max: 100 }
}

// -h, -v, -u, --check and --folders each do their job and stop, whatever else
// the command has. When it has more than one of them, only the first one runs.
const STANDALONE_OPTIONS = { '--help': 'help', '-h': 'help', '--version': 'version', '-v': 'version', '--update': 'update', '-u': 'update', '--check': 'check', '--folders': 'folders' }
const STANDALONE_LETTERS = { h: 'help', v: 'version', u: 'update' }
function firstStandalone(args){
    for(const arg of args){
        if(arg === '--')
            break
        // --update and -u can take a word, also after an = (see opt_update).
        const name = /^(--update|-u)=/.test(arg) ? arg.slice(0, arg.indexOf('=')) : arg
        if(Object.hasOwn(STANDALONE_OPTIONS, name))
            return STANDALONE_OPTIONS[name]
        // Short options written together, like -hv.
        if(/^-[a-z]{2,}$/i.test(arg))
            for(const letter of arg.slice(1))
                if(Object.hasOwn(STANDALONE_LETTERS, letter))
                    return STANDALONE_LETTERS[letter]
    }
    return null
}
// The fork typed after --update from-fork or from-fork-force: the word after
// the word of --update, when it has a / and is not an option. scripts/update.js
// turns it down after any other word. With --update typed more than once, the
// one whose word is used (the last one that has a word). null when there is
// none.
function updateRepository(args){
    let repository = null
    for(let index = 0; index < args.length && args[index] !== '--'; index++){
        const equals = /^(--update|-u)=/.test(args[index])
        if(!equals && args[index] !== '--update' && args[index] !== '-u')
            continue
        const word = equals ? args[index].slice(args[index].indexOf('=') + 1) : args[index + 1]
        if(word === undefined || word.trim() === '' || (!equals && word.startsWith('-')))
            continue
        const next = args[index + (equals ? 1 : 2)]
        repository = next !== undefined && next.includes('/') && !next.startsWith('-') ? next : null
    }
    return repository
}
const commandArgs = hideBin(process.argv)
const standalone = firstStandalone(commandArgs)
if(standalone === 'version'){
    console.log(PROGRAM_VERSION)
    process.exit(0)
}
// yargs answers -h and -v before anything else, so after another of these
// options they are left out, from short options written together too.
const YARGS_STANDALONE = new Set(['--help', '-h', '--version', '-v'])
const withoutHelp = arg => /^-[a-z]{2,}$/i.test(arg) ? arg.replace(/(?!^)[hv]/g, '') : arg
// The words after --help name options to show (see helpTopics), not
// options to use.
const yargsArgs = standalone === 'help' ? ['--help']
    : standalone === null ? commandArgs
    : commandArgs.map(withoutHelp).filter(arg => arg !== '-' && !YARGS_STANDALONE.has(arg))

const parser = yargs(yargsArgs)
// --no-discord and --no-prompt are options of their own, not "--discord" and
// "--prompt" turned off.
.parserConfiguration({ 'boolean-negation': false })
// yargs' own texts (--help headings, its error messages) in the same language
.locale(yargsLocale)
// --help and --version
.help('help', t('opt_help'))
.alias('help', 'h')
.version('version', t('opt_version'), PROGRAM_VERSION)
.alias('version', 'v')
// Each of these does its job and stops, whatever else the command has (see
// firstStandalone). --update can take a word that says where from (see
// scripts/update.js).
.option('update', { alias: 'u', type: 'string', description: t('opt_update', { fork: consts.UPDATE_FORK_REPOSITORY, repository: consts.UPDATE_REPOSITORY }) })
.option('check', { type: 'boolean', description: t('opt_check') })
.option('folders', { type: 'boolean', description: t('opt_folders') })
// Search modes
.option(Mode.AUDFPRINT, { type: 'boolean', description: t('opt_audfprint', { setting: 'AUDFPRINT' }) })
.option(Mode.AUDIOTAG, { type: 'boolean', description: t('opt_audiotag', { setting: 'AUDIOTAG' }) })
.option(Mode.MUSICBRAINZ, { type: 'boolean', description: t('opt_musicbrainz', { setting: 'MUSICBRAINZ' }) })
.option(Mode.SHAZAM, { type: 'boolean', description: t('opt_shazam', { setting: 'SHAZAM' }) })
// Global options
.option('language', { alias: 'l', type: 'string', description: t('opt_language', { supported: supportedLanguageNames.join(', '), codes: supportedLanguageCodes.join(', ') }) })
.option('trim', { type: 'number', description: t('opt_trim') })
.option('input', { type: 'string', description: t('opt_input') })
.option('move-searched', { type: 'string', description: t('opt_move_searched') })
// Discord and questions. The --webhook-* options override WEBHOOK_URL,
// WEBHOOK_NAME and WEBHOOK_AVATAR in .env for this run.
.option(RUN_OPTIONS.discord, { type: 'string', description: t('opt_no_discord') })
.option(RUN_OPTIONS.prompt, { type: 'boolean', description: t('opt_no_prompt') })
.option(RUN_OPTIONS.webhookLink, { type: 'string', description: t('opt_webhook_link') })
.option(RUN_OPTIONS.webhookName, { type: 'string', description: t('opt_webhook_name', { max: WEBHOOK_NAME_MAX, default: postWebhook.DEFAULT_NAME }) })
.option(RUN_OPTIONS.webhookAvatar, { type: 'string', description: t('opt_webhook_avatar') })
// MusicBrainz options
.option(RUN_OPTIONS.musicbrainzKey, { type: 'string', description: t('opt_musicbrainz_key') })
.option('duration', { type: 'string', description: t('opt_duration') })
.option('extension', { type: 'number', description: t('opt_extension') })
// Audiotag options: each one overrides its setting in .env for this run
.option(RUN_OPTIONS.audiotagKey, { type: 'string', description: t('opt_audiotag_key') })
.option('audiotag-seconds', { type: 'string', description: t('opt_audiotag_seconds', audiotagLimits('AUDIOTAG_SECONDS')) })
.option('audiotag-min-seconds', { type: 'string', description: t('opt_audiotag_min_seconds', audiotagLimits('AUDIOTAG_MIN_SECONDS')) })
.option('audiotag-cooldown-min', { type: 'string', description: t('opt_audiotag_cooldown_min', audiotagLimits('AUDIOTAG_COOLDOWN_MIN')) })
.option('audiotag-cooldown-max', { type: 'string', description: t('opt_audiotag_cooldown_max', audiotagLimits('AUDIOTAG_COOLDOWN_MAX')) })
.option('audiotag-pause-after', { type: 'string', description: t('opt_audiotag_pause_after', audiotagLimits('AUDIOTAG_PAUSE_AFTER')) })
.option('audiotag-pause-seconds', { type: 'string', description: t('opt_audiotag_pause_seconds', audiotagLimits('AUDIOTAG_PAUSE_SECONDS')) })
// Shazam options: each one overrides its setting in .env for this run
.option('shazam-max-windows', { type: 'string', description: t('opt_shazam_max_windows', SHAZAM_SETTINGS.SHAZAM_MAX_WINDOWS) })
.option('shazam-give-up-after', { type: 'string', description: t('opt_shazam_give_up_after', SHAZAM_SETTINGS.SHAZAM_GIVE_UP_AFTER) })
// Audfprint options
.option('folder', { type: 'string', description: t('opt_folder') })
.option('threads', { type: 'number', description: t('opt_threads', { max: threadsAllowed() }) })
.option('shifts', { type: 'number', description: t('opt_shifts', { default: DEFAULT_QUERY_SHIFTS }) })
.option('shard-timeout', { type: 'number', description: t('opt_shard_timeout', { default: DEFAULT_SHARD_TIMEOUT, limit: MAX_FILES_PER_SEARCH }) })
.option('no-song-limit', { type: 'boolean', description: t('opt_no_song_limit', { audfprint: Mode.AUDFPRINT, limit: MAX_FILES_PER_SEARCH }) })
.option('resume', { type: 'boolean', description: t('opt_resume') })
.option('log', { type: 'string', description: t('opt_log') })
.option('summary-order', { type: 'string', description: t('opt_summary_order') })
.option('ladder', { type: 'string', description: t('opt_ladder') })
.option('webhook-style', { type: 'string', description: t('opt_webhook_style', { limit: MAX_FILES_PER_SEARCH }) })
.option('analyze-only', { type: 'boolean', description: t('opt_analyze_only') })
// Database maintenance
.option('merge', { type: 'string', description: t('opt_merge') })
.option('shard-files', { type: 'number', description: t('opt_shard_files', { default: DEFAULT_MERGE_SHARD_FILES }) })
.option('max-dropped', { type: 'number', description: t('opt_max_dropped', { default: DEFAULT_MERGE_MAX_DROPPED }) })
// The name of every option, without its dashes (see init).
const OPTION_NAMES = new Set(Object.keys(parser.getOptions().key).filter(name => name.length > 1))

// The option a name typed with -- most likely stands for: the one at the
// fewest letters added, taken away or changed, when that is 1 or 2 and no
// other option is as near. null when none is near enough.
function nearestOption(name){
    const scored = [...OPTION_NAMES].map(option => ({ option, score: editDistance(name.toLowerCase(), option) })).sort((a, b) => a.score - b.score)
    return scored[0].score <= 2 && scored[1]?.score !== scored[0].score ? scored[0].option : null
}

// The value typed after an option, as it was typed: yargs turns a word into
// NaN for a number option. The last one counts, as in yargs.
function typedValue(name){
    let value
    for(let index = 0; index < commandArgs.length && commandArgs[index] !== '--'; index++){
        const arg = commandArgs[index]
        const next = commandArgs[index + 1]
        if(arg.startsWith(`--${name}=`))
            value = arg.slice(name.length + 3)
        else if(arg === `--${name}`)
            value = next !== undefined && !next.startsWith('--') ? next : ''
    }
    return value
}

// A number option typed with a value it can't take is reported and left out,
// so what applies without it is used: its setting in .env (see
// NUMBER_SETTINGS, THREADS for --threads), otherwise the default. A valid
// option is set to the number it gives.
function checkOptionValues(){
    const report = (key, name, values) => {
        warning(t(key, { option: name, value: typedValue(name), ...values }))
    }
    const whole = (name, min, max, fallback) => {
        const setting = NUMBER_SETTINGS[name]
        if(setting)
            fallback = numberSetting(setting.setting, min, max) ?? fallback
        if(argv[name] === undefined)
            return
        const { valid, number } = wholeNumber(typedValue(name), min, max)
        if(valid)
            argv[name] = number
        else {
            report('option_number_invalid', name, { min, max, fallback })
            argv[name] = undefined
        }
    }
    whole('shifts', 1, 8, DEFAULT_QUERY_SHIFTS)
    whole('shard-timeout', 1, 24 * 60, DEFAULT_SHARD_TIMEOUT)
    whole('extension', MIN_EXTENSION_ALLOWED, MAX_EXTENSION_ALLOWED, DEFAULT_EXTENSION)
    whole('shard-files', 1, 100000, DEFAULT_MERGE_SHARD_FILES)
    // More threads than threadsAllowed() get that many.
    if(argv.threads !== undefined){
        const typed = wholeNumber(typedValue('threads'), 1, Number.MAX_SAFE_INTEGER)
        const most = threadsAllowed()
        const fallback = typed.valid ? most : defaultThreads(consts.envSetting('THREADS'))
        if(!typed.valid || typed.number > most)
            report('option_number_invalid', 'threads', { min: 1, max: most, fallback })
        argv.threads = typed.valid ? Math.min(most, typed.number) : undefined
    }
    if(argv.trim !== undefined){
        const typed = typedValue('trim')
        const seconds = String(typed).trim() === '' ? NaN : Number(typed)
        const setting = consts.envSetting('TRIM')
        const fallback = setting === '' ? NaN : Number(setting)
        if(Number.isFinite(seconds) && seconds >= 0)
            argv.trim = seconds
        else {
            report(Number.isFinite(fallback) && fallback >= 0 ? 'option_trim_invalid_setting' : 'option_trim_invalid', 'trim', { fallback })
            argv.trim = undefined
        }
    }
    if(argv['max-dropped'] !== undefined){
        const typed = typedValue('max-dropped')
        const percent = String(typed).trim() === '' ? NaN : Number(typed)
        if(Number.isFinite(percent) && percent >= 0 && percent <= 100)
            argv['max-dropped'] = percent
        else {
            report('option_percent_invalid', 'max-dropped', { fallback: DEFAULT_MERGE_MAX_DROPPED })
            argv['max-dropped'] = undefined
        }
    }
    if(argv.duration !== undefined){
        const typed = typedValue('duration')
        const setting = consts.envSetting('DURATION')
        const checked = validateDuration(typed) === String(typed).trim() ? String(typed).trim() : validateDuration(setting)
        if(checked !== String(typed).trim())
            report('option_duration_invalid', 'duration', { min: MIN_DURATION_ALLOWED, max: MAX_DURATION_ALLOWED, fallback: checked })
        argv.duration = checked
    }
    // Words that start with -- and name no option, like a typo (--extention),
    // would be passed over without a word.
    for(let index = 0; index < commandArgs.length && commandArgs[index] !== '--'; index++){
        const arg = commandArgs[index]
        if(!arg.startsWith('--'))
            continue
        const name = arg.slice(2).split('=')[0]
        if(name in parser.getOptions().key)
            continue
        const meant = nearestOption(name)
        warning(meant ? t('unknown_option_near', { option: `--${name}`, meant: `--${meant}` }) : t('unknown_option', { option: `--${name}` }))
    }
}

/*
 * ---- settings of a search in .env ----
 * Each option a search can take every time has a setting in .env, so that it
 * can be set once: the setting counts when the command does not have its
 * option, and the option typed wins over it (--shifts 2 over SHIFTS=4). The
 * options that do one job and stop (--update, --check, --folders, --merge,
 * --resume, --analyze-only) have none. A setting that can't be used gets a
 * warning, only when no option takes its place, and the default is used.
 */
// Each mode on or off: --audfprint, --audfprint false, AUDFPRINT=true.
const MODE_SETTINGS = Object.fromEntries(Object.values(Mode).map(mode => [mode, mode.toUpperCase()]))
const NUMBER_SETTINGS = {
    shifts: { setting: 'SHIFTS', min: 1, max: 8, fallback: DEFAULT_QUERY_SHIFTS },
    'shard-timeout': { setting: 'SHARD_TIMEOUT', min: 1, max: 24 * 60, fallback: DEFAULT_SHARD_TIMEOUT },
    extension: { setting: 'EXTENSION', min: MIN_EXTENSION_ALLOWED, max: MAX_EXTENSION_ALLOWED, fallback: DEFAULT_EXTENSION }
}
// The values a search takes from .env, by option name (see readSearchSettings).
const fromSettings = {}
// The value of an option of a search: as typed, otherwise from its setting.
const searchOption = name => argv[name] ?? fromSettings[name]

// A whole number setting: the number, or null when it is empty or can't be used.
function numberSetting(name, min, max){
    const { valid, number } = wholeNumber(consts.envSetting(name), min, max)
    return valid ? number : null
}

// A true/false setting, in any case: true, false, or null when it is empty.
// Anything else gets a warning when report is true, and counts as empty.
function trueFalseSetting(name, { report = true } = {}){
    const text = consts.envSetting(name)
    if(['true', 'false'].includes(text.toLowerCase()))
        return text.toLowerCase() === 'true'
    if(text !== '' && report)
        warning(t('setting_true_false_invalid', { name, value: text }))
    return null
}

// An option that is on or off: typed alone or with true it is on, typed with
// false it is off, and not typed its setting decides, off when empty.
function onOrOff(option, setting){
    if(argv[option] !== undefined)
        return argv[option] === true
    return trueFalseSetting(setting) === true
}

// A setting that is one of a few words, in any case (LOG_STYLE and the like):
// the option typed, otherwise the setting, otherwise fallback. fallbackText:
// what the warnings say is used when fallback is null.
function wordChoice(option, setting, values, fallback, fallbackText = fallback){
    const wordOf = text => values.find(value => value === String(text ?? '').trim().toLowerCase()) ?? null
    const typed = argv[option] === undefined ? null : wordOf(lastValue(argv[option]))
    if(typed !== null)
        return typed
    const text = consts.envSetting(setting)
    const fromEnv = wordOf(text)
    const chosen = fromEnv ?? fallback
    const shown = chosen ?? fallbackText
    if(argv[option] !== undefined)
        warning(t('option_word_invalid', { option: `--${option}`, value: String(lastValue(argv[option])).trim(), values: values.join(', '), fallback: shown }))
    if(fromEnv === null && text !== '')
        warning(t('setting_word_invalid', { name: setting, value: text, values: values.join(', '), fallback: shown }))
    return chosen
}

// An option typed twice has the value typed last.
const lastValue = value => Array.isArray(value) ? value[value.length - 1] : value

/*
 * --ladder, otherwise LADDER in .env: the ways of ladder 1 that give labels,
 * as all or any of LADDER_WORDS, and legacy, which is share with the ladder 2
 * of legacy. The words come in any order and case, separated by commas or
 * spaces (quotes around each word are taken off). Words that are none of
 * these are left out with a warning, and a value with no ladder left counts
 * as not given. Neither: all of them.
 */
function ladderChoice(){
    const values = ['all', ...LADDER_WORDS, 'legacy'].join(', ')
    const chosen = (text, leftOutKey, noneKey) => {
        const words = String(text ?? '').split(/[\s,;]+/).map(word => word.replace(/["']/g, '').toLowerCase()).filter(Boolean)
        const unknown = words.filter(word => word !== 'all' && word !== 'legacy' && !LADDER_WORDS.includes(word))
        if(unknown.length > 0)
            warning(t(leftOutKey, { count: unknown.length, words: unknown.join(', '), values }))
        const known = [
            ...LADDER_WORDS.filter(word => words.includes('all') || words.includes(word)),
            ...(words.includes('legacy') ? ['legacy'] : [])
        ]
        if(known.length === 0)
            warning(t(noneKey))
        return known.length > 0 ? known : null
    }
    const typed = argv.ladder === undefined ? null : chosen(lastValue(argv.ladder), 'ladder_option_left_out', 'ladder_option_none')
    const text = consts.envSetting('LADDER')
    const fromEnv = typed === null && text !== '' ? chosen(text, 'ladder_setting_left_out', 'ladder_setting_none') : null
    const used = typed ?? fromEnv ?? LADDER_WORDS
    ladders.legacy = used.includes('legacy')
    for(const word of LADDER_WORDS)
        ladders[word] = used.includes(word) || (word === 'share' && ladders.legacy)
}

// The ladders of this run as --ladder writes them: legacy stands for share.
const ladderText = () => ladders.legacy
    ? ['legacy', ...LADDER_WORDS.filter(word => word !== 'share' && ladders[word])].join(', ')
    : LADDER_WORDS.every(word => ladders[word]) ? 'all' : LADDER_WORDS.filter(word => ladders[word]).join(', ')

/*
 * The settings of the options checkOptionValues reads, for a search: TRIM,
 * SHIFTS, SHARD_TIMEOUT, EXTENSION, DURATION and FOLDER, in fromSettings
 * when their option is not typed or can't be used.
 */
function readSearchSettings(){
    for(const [option, { setting, min, max, fallback }] of Object.entries(NUMBER_SETTINGS)){
        if(argv[option] !== undefined)
            continue
        const number = numberSetting(setting, min, max)
        if(number !== null)
            fromSettings[option] = number
        else if(consts.envSetting(setting) !== '')
            warning(t('env_number_invalid', { name: setting, value: consts.envSetting(setting), min, max, fallback }))
    }
    if(argv.trim === undefined){
        const text = consts.envSetting('TRIM')
        const seconds = text === '' ? NaN : Number(text)
        if(Number.isFinite(seconds) && seconds >= 0)
            fromSettings.trim = seconds
        else if(text !== '')
            warning(t('setting_trim_invalid', { name: 'TRIM', value: text }))
    }
    if(argv.duration === undefined){
        const text = consts.envSetting('DURATION')
        const checked = validateDuration(text)
        if(text !== '' && checked !== text)
            warning(t('setting_duration_invalid', { name: 'DURATION', value: text, min: MIN_DURATION_ALLOWED, max: MAX_DURATION_ALLOWED, fallback: checked }))
        if(text !== '')
            fromSettings.duration = checked
    }
    if(argv.folder === undefined && consts.envSetting('FOLDER') !== '')
        fromSettings.folder = consts.envSetting('FOLDER')
}

// --no-discord, otherwise NO_DISCORD in .env: one of NO_DISCORD_VALUES, or
// null when the messages are posted. --no-discord alone and NO_DISCORD=true
// are all; --no-discord false and NO_DISCORD=false or empty post. A value
// that is none of these stops the run, as either could leave out messages
// that were wanted or post those that were not.
function noDiscordOf(){
    const words = ['true', 'false', ...NO_DISCORD_VALUES].join(', ')
    const typed = argv[RUN_OPTIONS.discord]
    if(typed !== undefined){
        if(String(lastValue(typed)).trim().toLowerCase() === 'false')
            return null
        const choice = noDiscordChoice(lastValue(typed))
        if(choice === undefined)
            exit(t('no_discord_unknown_value', { value: String(lastValue(typed)).trim(), values: NO_DISCORD_VALUES.join(', ') }), 'discord')
        return choice
    }
    const text = consts.envSetting('NO_DISCORD')
    if(['', 'false'].includes(text.toLowerCase()))
        return null
    if(text.toLowerCase() === 'true')
        return 'all'
    const choice = noDiscordChoice(text)
    if(choice === undefined)
        exit(t('no_discord_setting_unknown', { value: text, values: words }), 'discord')
    return choice
}

/*
 * --move-searched, otherwise MOVE_SEARCHED in .env, as its words (see
 * moveWords in utils/moving.js), or null when nothing is moved:
 * --move-searched false and MOVE_SEARCHED=false or empty move nothing, and
 * MOVE_SEARCHED=true is --move-searched alone. A folder of the setting that
 * is not a full path starts from WerZatSong's folder, as the folders of .env
 * do. fromSetting: false to leave the setting aside (--resume keeps what the
 * stopped search had); then a --move-searched false gives false.
 */
function moveChoiceOf({ fromSetting = true } = {}){
    if(argv['move-searched'] !== undefined){
        const words = typedMoveWords(typedWords.values, argv['move-searched'])
        if(words.length === 1 && words[0].trim().toLowerCase() === 'false')
            return fromSetting ? null : false
        return moveWords(words)
    }
    const text = consts.envSetting('MOVE_SEARCHED')
    if(!fromSetting || ['', 'false'].includes(text.toLowerCase()))
        return null
    const choice = moveWords(text.toLowerCase() === 'true' ? [] : text.split(/\s+/))
    if(choice.folder !== '')
        choice.folder = consts.folderPath(choice.folder)
    return choice
}

// The options named after --help, in any form and any case: audfprint,
// -Audfprint, --AUDFPRINT, --no-discord=all, or a one-letter name such as
// l. A --language and its value there set the language, as anywhere else in
// the command. The value after another option (keep-nomatch after
// --no-discord, the words of a folder after --input) is passed over, so
// --help can go in front of a whole command.
function helpTopics(words){
    const letters = new Map(Object.entries(parser.getOptions().alias).flatMap(([name, short]) => short.map(letter => [letter, name])))
    const yesNoOptions = new Set(parser.getOptions().boolean)
    const topics = []
    // The option the words that follow can be the value of.
    let valueOf = null
    for(let index = 0; index < words.length; index++){
        const word = words[index]
        if(word === '' || /^(--language|-l)=/.test(word))
            continue
        if((word === '--language' || word === '-l') && words[index + 1] !== undefined && !words[index + 1].startsWith('-')){
            index++
            valueOf = null
            continue
        }
        const name = word.replace(/^--?/, '').replace(/=[\s\S]*$/, '')
        const option = knownOption(name, [...OPTION_NAMES]) ?? letters.get(name.toLowerCase())
        if(option !== undefined){
            topics.push(option)
            valueOf = yesNoOptions.has(option) || word.includes('=') ? null : option
        }
        else if(valueOf === null)
            warning(t('help_unknown', { name: word }))
        else if(!SPACED_VALUES.includes(`--${valueOf}`))
            valueOf = null
    }
    return topics
}
// --help with option names after it shows only those, and lists every option
// without any.
const helpWanted = standalone === 'help' && typedWords.help !== null ? helpTopics(typedWords.help) : []
if(helpWanted.length > 0)
    for(const name of OPTION_NAMES)
        if(!helpWanted.includes(name))
            parser.hide(name)
const { argv } = parser

/* ---------------------------------------------------------------------------
 * Small generic helpers
 * ------------------------------------------------------------------------ */

// execFile wrapper: no shell (filenames with spaces/quotes/metacharacters are
// safe), generous maxBuffer, hidden console windows on Windows.
function runTool(command, args, options = {}){
    const { exe, preArgs } = splitCommand(command)
    return execFileP(exe, [...preArgs, ...args], {
        maxBuffer: 64 * 1024 * 1024,
        windowsHide: true,
        ...options
    })
}

// runTool for a program that reports while it runs: onLine gets each line of
// its output as it comes. Resolves with { stdout, stderr }, or rejects with an
// error that has code, stdout and stderr, as runTool does.
function runToolLines(command, args, onLine){
    const { exe, preArgs } = splitCommand(command)
    return new Promise((resolve, reject) => {
        const child = spawn(exe, [...preArgs, ...args], { windowsHide: true })
        let stdout = ''
        let stderr = ''
        let partial = ''
        child.stdout.setEncoding('utf8')
        child.stderr.setEncoding('utf8')
        child.stdout.on('data', chunk => {
            stdout += chunk
            const lines = (partial + chunk).split('\n')
            partial = lines.pop()
            for(const line of lines)
                onLine(line.trim())
        })
        child.stderr.on('data', chunk => { stderr += chunk })
        child.on('error', reject)
        child.on('close', code => {
            if(code === 0)
                return resolve({ stdout, stderr })
            const error = new Error(`Command failed: ${[exe, ...preArgs, ...args].join(' ')}\n${stderr}`)
            Object.assign(error, { code, stdout, stderr })
            reject(error)
        })
    })
}

// What a search script answers: the last line it prints, as JSON. field is one
// that only the answer has, not the lines before it. A script that fails after
// its answer, while it ends, has answered all the same.
async function scriptAnswer(search, field){
    const lastLine = stdout => JSON.parse(String(stdout || '').trim().split('\n').pop())
    try { return lastLine((await search).stdout) }
    catch(error){
        let answer = null
        try { answer = lastLine(error.stdout) }
        catch { /* it failed before it had an answer */ }
        if(answer?.[field] === undefined)
            throw error
        return answer
    }
}

// Bounded-concurrency pool. Preserves input order in the returned array and
// never rejects as long as `worker` handles its own errors.
async function runPool(items, limit, worker){
    const results = new Array(items.length)
    let next = 0
    const lanes = Array.from({ length: Math.max(1, Math.min(limit, items.length)) }, async () => {
        while(next < items.length){
            const index = next++
            results[index] = await worker(items[index], index)
        }
    })
    await Promise.all(lanes)
    return results
}

// Takes a file or folder of temp/ away. One that is still held (on Windows, a
// virus scanner can hold a file that was just written) stays, and the search
// goes on: the next one empties temp/.
function dropTemp(path){
    try { rmSync(path, { recursive: true, force: true }) }
    catch { /* see above */ }
}

// Streaming SHA-1 of a file's contents (cache key ingredient).
function hashFile(path){
    return new Promise((resolve, reject) => {
        const hash = crypto.createHash('sha1')
        const stream = createReadStream(path)
        stream.on('error', reject)
        stream.on('data', chunk => hash.update(chunk))
        stream.on('end', () => resolve(hash.digest('hex')))
    })
}

// Recursively look for an exact filename below `dir` (used to locate the
// .afpt that audfprint precompute wrote, wherever it mirrored it).
function findFileRecursively(dir, filename){
    let entries
    try { entries = readdirSync(dir, { withFileTypes: true }) }
    catch { return null }
    for(const entry of entries){
        const fullPath = join(dir, entry.name)
        if(entry.isDirectory()){
            const found = findFileRecursively(fullPath, filename)
            if(found)
                return found
        }
        else if(entry.isFile() && entry.name === filename)
            return fullPath
    }
    return null
}

// The worker emits some fields pre-decorated for display: rank_position
// arrives as "#0" and match_time as "-3.53s". Re-adding "#"/"s" on top of
// them produces "##0" / "-3.53ss", so they are stripped to a plain number on
// parse; the display layer re-adds the decoration.
function parseNumericField(value){
    if(typeof value === 'number')
        return value
    const parsed = parseFloat(String(value ?? '').replace(/[^0-9.eE+-]/g, ''))
    return isNaN(parsed) ? 0 : parsed
}

function formatSeconds(ms){
    const totalSeconds = Math.round(ms / 1000)
    const minutes = Math.floor(totalSeconds / 60)
    const seconds = totalSeconds % 60
    return minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`
}

// audfprint's precomputed-hash file: a 16-byte magic, then one 8-byte
// (time, hash) record per landmark (audfprint_analyze.py HASH_MAGIC/HASH_FMT).
// A query that is not one of these (wrong header, truncated, no landmarks)
// makes `audfprint.py match` raise at that query, and that ends the match of
// that query and every query listed after it, in every shard of the run.
// audfprint's peak file (.afpk) has the same layout, with its own magic and
// one (time, bin) record per peak (PEAK_MAGIC/PEAK_FMT).
// Returns why a file is unusable, or null when it is fine. peaks: the file is
// a peak file (.afpk), not a fingerprint (.afpt).
const AFPT_MAGIC = Buffer.from('audfprinthashV00', 'latin1')
const AFPK_MAGIC = Buffer.from('audfprintpeakV00', 'latin1')
const AFPT_RECORD_BYTES = 8
function fingerprintProblem(path, peaks = false){
    const magic = peaks ? AFPK_MAGIC : AFPT_MAGIC
    let size
    try { size = statSync(path).size }
    catch(error){ return t('afpt_problem_unreadable', { error: error.message }) }
    if(size < magic.length + AFPT_RECORD_BYTES || (size - magic.length) % AFPT_RECORD_BYTES !== 0)
        return t(peaks ? 'afpk_problem_size' : 'afpt_problem_size', { size })
    const head = Buffer.alloc(magic.length)
    let fd
    try {
        fd = openSync(path, 'r')
        readSync(fd, head, 0, head.length, 0)
    }
    catch(error){ return t('afpt_problem_unreadable', { error: error.message }) }
    finally { if(fd !== undefined) closeSync(fd) }
    return head.equals(magic) ? null : t(peaks ? 'afpk_problem_header' : 'afpt_problem_header')
}

/* ---------------------------------------------------------------------------
 * Setup / input loading
 * ------------------------------------------------------------------------ */

// keepSearchState: --resume continues the search kept in temp/ (run state,
// checkpoint, database list) with the query fingerprints in precomputed/, so
// only processed/ is emptied.
function setupFolders({ keepSearchState = false } = {}){
    const foldersToClean = keepSearchState
        ? [consts.PROCESSED_FOLDER]
        : [consts.PRECOMPUTED_FOLDER, consts.PROCESSED_FOLDER, consts.TEMP_FOLDER]
    // Emptied, not deleted and re-created. Windows refuses to remove a directory
    // while anything else has it open (a shell or Explorer window sitting in it,
    // an editor or a virus scanner), and that EPERM would end the run before it
    // started.
    for(const folder of foldersToClean){
        if(!existsSync(folder)){
            mkdirSync(folder)
            continue
        }
        for(const entry of readdirSync(folder))
            rmSync(join(folder, entry), { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
    }
    // The database and input folders only when they are WerZatSong's own:
    // one set in .env (or the database folder in utils/consts.js) that is
    // missing may be on a drive that is not connected, or have a typo, and
    // the search says so.
    const foldersToCreate = [
        consts.PRECOMPUTED_FOLDER,
        consts.PROCESSED_FOLDER,
        consts.TEMP_FOLDER,
        ...(consts.DATABASE_FOLDER === consts.DEFAULT_DATABASE_FOLDER ? [consts.DATABASE_FOLDER] : []),
        ...(consts.INPUT_SETTING === '' ? [consts.INPUT_FOLDER] : []),
        consts.LOGS_FOLDER
    ]
    for(const folder of foldersToCreate){
        if(!existsSync(folder))
            mkdirSync(folder)
    }
    // The fingerprint cache persists across runs on purpose: it does not go
    // in foldersToClean. It is what makes repeat searches fast.
    if(!existsSync(CACHE_FOLDER))
        mkdirSync(CACHE_FOLDER, { recursive: true })
}

// The commands a .env without them (emptied, or written by hand) uses: the
// ones .env.example has.
const TOOL_COMMANDS = ['NODE_COMMAND', 'PYTHON_COMMAND', 'FFMPEG_COMMAND']
// The settings of .env that scripts/*.js and the audfprint code read.
const CHILD_SETTINGS = [...TOOL_COMMANDS, 'VERIFY_CHECKSUMS', 'FAST_INFLATE', 'DISK_PRIORITY']

// .env is read from WerZatSong's folder, where the setup writes it, wherever
// WerZatSong is started from.
function fetchEnvironment(){
    if(!existsSync(consts.ENV_FILE))
        copyFileSync(consts.EXAMPLE_ENV_FILE, consts.ENV_FILE)
    const { parsed } = dotenv.config({ path: consts.ENV_FILE })
    // dotenv.config has also put the settings the computer does not have
    // into the environment, line breaks and all (see consts.parseEnv).
    const env = parsed ? consts.parseEnv(readFileSync(consts.ENV_FILE)) : {}
    for(const [name, value] of Object.entries(parsed || {}))
        if(process.env[name] === value)
            process.env[name] = env[name]
    let defaults = {}
    try { defaults = consts.parseEnv(readFileSync(consts.EXAMPLE_ENV_FILE)) }
    catch { /* no .env.example: nothing to fill in from */ }
    const blank = value => String(value ?? '').trim() === ''
    for(const name of TOOL_COMMANDS){
        if(!blank(env[name]))
            continue
        env[name] = blank(process.env[name]) ? defaults[name] : process.env[name]
        if(blank(process.env[name]) && !blank(defaults[name]))
            process.env[name] = defaults[name]
    }
    // "python" is what .env.example says, but on macOS and many Linux
    // systems only "python3" is there.
    const runs = command => {
        const result = spawnSync(command, ['--version'], { stdio: 'ignore', timeout: 15 * 1000 })
        return !result.error && result.status === 0
    }
    if(String(env.PYTHON_COMMAND ?? '').trim() === 'python' && !runs('python') && runs('python3')){
        env.PYTHON_COMMAND = 'python3'
        process.env.PYTHON_COMMAND = 'python3'
    }
    // The scripts WerZatSong starts read these from the environment they get,
    // where a setting the computer already has would win over the one in .env.
    // They get the ones WerZatSong itself goes by.
    for(const name of CHILD_SETTINGS){
        if(!blank(env[name]))
            process.env[name] = env[name]
    }
    return env
}

// The modes of the search: each one typed (--shazam, or --shazam false to
// leave it out), otherwise set to true in .env (SHAZAM=true).
function parseModes(){
    const modes = Object.values(Mode).filter(mode => onOrOff(mode, MODE_SETTINGS[mode]))
    if(modes.length === 0)
        exit(t('choose_at_least_one_mode', { modes: Object.values(Mode).map(value => `--${value}`).join(', '), setting: MODE_SETTINGS[Mode.AUDFPRINT] }))
    return modes
}

// --no-song-limit, or NO_SONG_LIMIT=true in .env for every search: a search
// with Audfprint alone takes any number of files (see loadSamples).
const songLimitLifted = () => onOrOff('no-song-limit', 'NO_SONG_LIMIT')

// What the input folder holds, in it and in the folders inside it:
// audioFiles, the songs, and precomputedFiles, the fingerprint and peak
// files, each as its path from the input folder (see readInputFolder).
// searchNames gets the names they are searched by. The folders in skip are
// left out when they are inside the input folder.
// fingerprintsOnly: the folder holds .afpt and .afpk files and no songs. Such
// a search has no limit on the number of files, and neither has a search with
// Audfprint alone when the limit is lifted (see songLimitLifted). The limit
// is there for the songs, which every file adds work for before the matching
// stage, and for the other modes, which use up keys and wait between songs.
// Audfprint reads every database file once per search, so one search of many
// files is quicker than several of 30.
function loadSamples(modes, moveFolder){
    const skip = [moveFolder, consts.DATABASE_FOLDER, consts.CACHE_FOLDER, consts.LOGS_FOLDER, ...WIPED_FOLDERS]
    const { audio: audioFiles, afpts, afpks, names } = readInputFolder(inputFolder, skip)
    for(const [file, name] of names){
        if(name !== basename(file))
            searchNames.set(file, name)
    }
    const precomputedFiles = [...afpts, ...afpks]
    const otherModes = modes.some(mode => mode !== Mode.AUDFPRINT)
    const limited = otherModes || !songLimitLifted()
    if(otherModes && argv['no-song-limit'] === true)
        warning(t('song_limit_kept', { audfprint: Mode.AUDFPRINT, limit: MAX_FILES_PER_SEARCH }))
    if(otherModes && audioFiles.length === 0)
        exit(t('need_audio_file_for_modes', { audiotag: Mode.AUDIOTAG, musicbrainz: Mode.MUSICBRAINZ, shazam: Mode.SHAZAM, folder: inputFolder }))
    if(limited && audioFiles.length > MAX_FILES_PER_SEARCH)
        exit(t('too_many_audio_files', { audfprint: Mode.AUDFPRINT, limit: MAX_FILES_PER_SEARCH, count: audioFiles.length }))
    if(modes.includes(Mode.AUDFPRINT) && audioFiles.length === 0 && precomputedFiles.length === 0)
        exit(t('audfprint_need_audio_or_afpt', { audfprint: Mode.AUDFPRINT, folder: inputFolder }), Mode.AUDFPRINT)
    const fingerprintsOnly = audioFiles.length === 0 && precomputedFiles.length > 0
    const totalFiles = audioFiles.length + precomputedFiles.length
    if(modes.includes(Mode.AUDFPRINT) && !fingerprintsOnly && limited && totalFiles > MAX_FILES_PER_SEARCH)
        exit(t('too_many_files_audfprint', { audfprint: Mode.AUDFPRINT, limit: MAX_FILES_PER_SEARCH, count: totalFiles }), Mode.AUDFPRINT)
    return { audioFiles, precomputedFiles, originals: [...audioFiles, ...precomputedFiles], fingerprintsOnly }
}

/* ---------------------------------------------------------------------------
 * Query preparation (trim + precompute), parallel with caching
 * ------------------------------------------------------------------------ */

// Returns true on success. Failures are warnings (skip file), never fatal.
// The start of the song is copied as it is, so nothing is encoded again.
// originalPath: the song, or its copy (see COPIES_FOLDER).
async function trimFile(ffmpegCommand, filename, originalPath, seconds){
    const trimmedPath = join(consts.PROCESSED_FOLDER, searchName(filename))
    const cut = format => runTool(ffmpegCommand, ['-nostdin', '-hide_banner', '-loglevel', 'error', ...songInput(originalPath), '-t', String(seconds), ...TRIM_COPY, ...format, '-y', trimmedPath])
    try {
        try { await cut([]) }
        // The format the extension names cannot hold every audio: a file
        // named ".mp3" can hold AAC, say. Matroska holds them all, and every
        // search reads a file by what it holds, not by its name.
        catch { await cut(['-f', 'matroska']) }
        return true
    }
    catch(error){
        warning(t('trim_failed', { file: filename, error: String(error.stderr || error.message).trim().split('\n')[0] }))
        return false
    }
}

// Null when FFmpeg can read the audio of the file, otherwise the first line
// of what went wrong, without the tag FFmpeg may start it with
// ("[in#0 @ 0x55d0c1a2b3c0] "): a damaged file, or one without audio, is
// skipped with that error instead of failing in every search on its own.
// Only the first second is decoded, and nothing is written.
async function audioProblem(ffmpegCommand, path){
    try {
        await runTool(ffmpegCommand, ['-nostdin', '-hide_banner', '-loglevel', 'error', ...songInput(path), '-map', '0:a:0', '-t', '1', '-f', 'null', '-'])
        return null
    }
    catch(error){
        // An FFmpeg that does not start says nothing about the file, which is
        // then left to the searches themselves.
        if(typeof error.code !== 'number')
            return null
        if(/Format not on whitelist/i.test(error.stderr))
            return t('audio_format_refused')
        return String(error.stderr || '').split('\n').map(line => line.trim().replace(/^\[[^\]]* @ 0x[0-9a-f]+\]\s*/i, '')).find(Boolean)
            || String(error.message).split('\n')[0]
    }
}

// WZS-EVENT lines: results the bundled audfprint reports on a line of their
// own when WERZATSONG_EVENTS=1 (libs/audfprint/wzs_i18n.py), because its
// printed messages are in the run's language. Returns the parsed events.
const EVENT_PREFIX = 'WZS-EVENT '
function parseEvents(text){
    const events = []
    for(const line of String(text).split(/\r?\n/)){
        if(!line.startsWith(EVENT_PREFIX))
            continue
        try { events.push(JSON.parse(line.slice(EVENT_PREFIX.length))) }
        catch { /* not one of ours after all */ }
    }
    return events
}
const withEvents = () => ({ env: { ...process.env, WERZATSONG_EVENTS: '1' } })

// Runs audfprint precompute on sourcePath: a song, its start cut by --trim, or
// a peak file. Locates the produced .afpt (audfprint may mirror the input
// path under --precompdir), moves it to the top of the precomputed folder
// under the query's own basename, and returns that path, or null if the file
// was skipped.
// shown: the name the messages give the file.
async function precomputeFile(pythonCommand, sourcePath, shifts, shown){
    const afptName = `${trimExtension(basename(sourcePath))}.afpt`
    const targetPath = join(consts.PRECOMPUTED_FOLDER, afptName)
    try {
        const { stdout } = await runTool(pythonCommand, [
            consts.AUDFPRINT_PROGRAM,
            'precompute',
            '--precompdir', consts.PRECOMPUTED_FOLDER,
            '--shifts', String(shifts),
            sourcePath
        ], withEvents())
        // The English text too, for an audfprint that does not write events.
        if(parseEvents(stdout).some(event => event.event === 'zero_length') || stdout.includes('Zero length analysis')){
            warning(t('precompute_too_short', { file: shown, audfprint: Mode.AUDFPRINT }), Mode.AUDFPRINT)
            return null
        }
        if(existsSync(targetPath))
            return targetPath
        const produced = findFileRecursively(consts.PRECOMPUTED_FOLDER, afptName)
        if(produced){
            if(produced !== targetPath)
                copyFileSync(produced, targetPath)
            return targetPath
        }
        warning(t('precompute_missing_output', { file: shown, afpt: afptName }), Mode.AUDFPRINT)
        return null
    }
    catch(error){
        warning(t('precompute_failed', { file: shown, error: toolError(error) }), Mode.AUDFPRINT)
        return null
    }
}

// Written under a temporary name and renamed into place, so a run stopped
// mid-copy never leaves a half-written entry for later runs to reuse.
function storeInCache(source, cachedPath){
    const partial = `${cachedPath}.${process.pid}.partial`
    try {
        copyFileSync(source, partial)
        renameSync(partial, cachedPath)
    }
    catch {
        try { unlinkSync(partial) }
        catch { /* nothing was left behind */ }
    }
}

// recipe: utils/toolchain.js fingerprintRecipe(): python, numpy, scipy, the
// ffmpeg that decodes (and the one that trims) and the fingerprinting code.
// It is part of the cache key, so updating any of them makes old entries miss
// instead of mixing fingerprints made two different ways.
// Returns { afpts, songs, failed }: songs are the files the other modes read,
// each song itself or, with --trim, its start in processed/.
async function generateFiles(env, trimSeconds, shifts, modes, audioFiles, precomputedFiles, recipe){
    const filesToProcess = { afpts: [], songs: [], failed: [] }
    const wantAfpt = modes.includes(Mode.AUDFPRINT)
    const needSongs = modes.some(mode => mode !== Mode.AUDFPRINT)
    const trimming = !isNaN(Number(trimSeconds)) && trimSeconds > 0
    let skipped = 0
    let cacheHits = 0

    if(audioFiles?.length > 0){
        const concurrency = Math.max(1, Math.min(availableParallelism(), MAX_PREP_CONCURRENCY, audioFiles.length))
        if(audioFiles.length > 1)
            info(t('preparing_input_files', { count: audioFiles.length, concurrency }))

        const prepared = await runPool(audioFiles, concurrency, async audioFile => {
            const result = { name: audioFile, song: null, afpt: null, ok: true }
            const fileName = searchName(audioFile)
            let originalPath = inputPath(audioFile)
            if(fileName !== basename(audioFile) || originalPath.length >= LONG_PATH){
                const copy = join(COPIES_FOLDER, fileName)
                try {
                    mkdirSync(COPIES_FOLDER, { recursive: true })
                    copyFileSync(originalPath, copy)
                }
                catch(error){
                    warning(t('copy_failed', { file: audioFile, name: fileName, error: error.message }))
                    result.ok = false
                    return result
                }
                originalPath = copy
            }

            // Cache lookup happens against the original file's content, so a
            // hit skips both ffmpeg and precompute. The key includes
            // trim + shifts because either changes the fingerprint.
            let cachedPath = null
            let cacheHit = false
            if(wantAfpt){
                try {
                    const contentHash = await hashFile(originalPath)
                    cachedPath = join(CACHE_FOLDER, `${contentHash}-t${trimming ? trimSeconds : 0}-s${shifts}-r${recipe}.afpt`)
                    // A damaged entry counts as a miss, so it is recomputed and
                    // replaced instead of being handed to every shard.
                    cacheHit = existsSync(cachedPath) && fingerprintProblem(cachedPath) === null
                }
                catch { /* unreadable file: treat as cache miss, surface errors below */ }
            }

            // A fingerprint in the cache was made from these very bytes, so
            // they can be read.
            if(!cacheHit){
                const problem = await audioProblem(env.FFMPEG_COMMAND, originalPath)
                if(problem){
                    warning(t('audio_unreadable', { file: audioFile, error: problem }))
                    result.ok = false
                    return result
                }
            }

            // The file the other modes and audfprint precompute read: the song
            // itself or its copy, or with --trim its start, cut into
            // processed/<name>.
            let songPath = trimming ? null : originalPath
            const prepareSong = async () => {
                if(songPath)
                    return true
                if(!await trimFile(env.FFMPEG_COMMAND, audioFile, originalPath, trimSeconds))
                    return false
                songPath = join(consts.PROCESSED_FOLDER, fileName)
                return true
            }

            const needSong = needSongs || (wantAfpt && !cacheHit)
            if(needSong){
                if(!await prepareSong()){
                    result.ok = false
                    return result
                }
                if(needSongs)
                    result.song = songPath
            }

            if(wantAfpt){
                const query = trimExtension(fileName)
                const targetAfpt = join(consts.PRECOMPUTED_FOLDER, `${query}.afpt`)
                if(cacheHit){
                    try {
                        copyFileSync(cachedPath, targetAfpt)
                        result.afpt = targetAfpt
                        if(fileName !== `${query}.mp3`)
                            queryNames.set(query, fileName)
                        cacheHits += 1
                        return result
                    }
                    catch { /* unreadable cache entry: fall through and recompute */ }
                    // With --trim, the hit skipped cutting the start of the
                    // song, and precompute reads it.
                    if(!await prepareSong()){
                        result.ok = false
                        return result
                    }
                }
                const produced = await precomputeFile(env.PYTHON_COMMAND, songPath, shifts, audioFile)
                if(produced){
                    result.afpt = produced
                    if(fileName !== `${query}.mp3`)
                        queryNames.set(query, fileName)
                    // Only a well-formed fingerprint is worth keeping; a cache
                    // write failure is non-fatal.
                    if(cachedPath && fingerprintProblem(produced) === null)
                        storeInCache(produced, cachedPath)
                }
            }
            return result
        })

        for(const item of prepared){
            if(!item.ok){
                skipped += 1
                filesToProcess.failed.push(item.name)
                continue
            }
            if(item.song)
                filesToProcess.songs.push(item.song)
            if(item.afpt)
                filesToProcess.afpts.push(item.afpt)
            // Precompute failed and no other mode reads the file: it is not
            // searched at all.
            if(!item.song && !item.afpt)
                filesToProcess.failed.push(item.name)
        }
        if(cacheHits > 0)
            success(t('cache_reused', { hits: cacheHits, total: audioFiles.length }), Mode.AUDFPRINT)
        if(skipped > 0)
            warning(t('skipped_files_due_to_errors', { count: skipped }))
        // Nothing left to search: the fingerprints count only in Audfprint mode.
        if(skipped === audioFiles.length && (!precomputedFiles?.length || !wantAfpt))
            exit(t('all_files_failed_to_prepare'))
    }

    if(wantAfpt && precomputedFiles?.length > 0){
        // The peak files are turned into fingerprints side by side, as the
        // songs are above: a search of them alone can have any number.
        const peakCount = precomputedFiles.filter(file => extname(file).toLowerCase() === '.afpk').length
        const concurrency = Math.max(1, Math.min(availableParallelism(), MAX_PREP_CONCURRENCY, peakCount))
        const prepared = await runPool(precomputedFiles, concurrency, async precomputedFile => {
            const source = join(inputFolder, precomputedFile)
            const peaks = extname(precomputedFile).toLowerCase() === '.afpk'
            const problem = fingerprintProblem(source, peaks)
            if(problem){
                warning(t(peaks ? 'afpk_unusable' : 'afpt_unusable', { file: precomputedFile, problem }), Mode.AUDFPRINT)
                return null
            }
            // Always ".afpt" in lower case: audfprint reads a query as a
            // fingerprint only when its name ends in exactly that, and tries
            // to decode anything else, ".AFPT" included, as audio.
            const target = join(consts.PRECOMPUTED_FOLDER, `${trimExtension(searchName(precomputedFile))}.afpt`)
            const copyAs = path => {
                try {
                    copyFileSync(source, path)
                    return true
                }
                catch(error){
                    warning(t('copy_failed', { file: precomputedFile, name: basename(path), error: error.message }), Mode.AUDFPRINT)
                    return false
                }
            }
            if(peaks){
                // audfprint precompute names the fingerprint after the peak
                // file, and reads a file as peaks only when its name ends in
                // exactly ".afpk". So a peak file gets a copy under its search
                // name when its ending is written another way (".AFPK"), when
                // it is searched by another name or when its path is long
                // (see LONG_PATH).
                let peakFile = source
                if(extname(precomputedFile) !== '.afpk' || searchName(precomputedFile) !== basename(precomputedFile) || source.length >= LONG_PATH){
                    peakFile = join(consts.PROCESSED_FOLDER, `${trimExtension(searchName(precomputedFile))}.afpk`)
                    if(!copyAs(peakFile))
                        return null
                }
                if(await precomputeFile(env.PYTHON_COMMAND, peakFile, shifts, precomputedFile) === null)
                    return null
                info(t('afpk_converted', { file: precomputedFile, afpt: basename(target), audfprint: Mode.AUDFPRINT }), Mode.AUDFPRINT)
            }
            else if(!copyAs(target))
                return null
            return target
        })
        prepared.forEach((target, index) => {
            const precomputedFile = precomputedFiles[index]
            if(target === null){
                filesToProcess.failed.push(precomputedFile)
                return
            }
            queryNames.set(trimExtension(searchName(precomputedFile)), searchName(precomputedFile))
            filesToProcess.afpts.push(target)
        })
    }
    return filesToProcess
}

/* ---------------------------------------------------------------------------
 * Results logging
 * ------------------------------------------------------------------------ */

// The audfprint log of one query, written in pieces: with every candidate of
// a large search it can outgrow the longest string Node can hold (about
// 512 MB). The bytes are those of head + buildMatchReport(matches), in the
// layout of --log.
function createMatchLog(basename, matches, head){
    if(!existsSync(RESULTS_FOLDER))
        mkdirSync(RESULTS_FOLDER)
    const resultsFile = join(RESULTS_FOLDER, `${basename}.${Mode.AUDFPRINT}.txt`)
    const fd = openSync(resultsFile, 'w')
    try {
        let chunk = head
        for(let index = 0; index < matches.length; index++){
            chunk += `${index > 0 ? entrySeparator() : ''}${formatMatchEntry(matches[index])}`
            if(chunk.length >= 1 << 20){
                writeFileSync(fd, chunk)
                chunk = ''
            }
        }
        writeFileSync(fd, chunk)
    }
    finally {
        closeSync(fd)
    }
    return resultsFile
}

// The result file of a song in another mode, or null, with a warning, when it
// can't be written: the match still goes to the console and to Discord.
function createResultsLog(basename, mode, content){
    const resultsFile = join(RESULTS_FOLDER, `${basename}.${mode}.txt`)
    try {
        if(!existsSync(RESULTS_FOLDER))
            mkdirSync(RESULTS_FOLDER)
        writeFileSync(resultsFile, content)
        return resultsFile
    }
    catch(error){
        warning(t('result_log_write_failed', { mode, file: basename, error: error.message }), mode)
        return null
    }
}

// The folder of the database --folder or --merge names (see
// findSearchFolder in utils/database.js); exits saying why when there is none.
function searchFolder(folder){
    const database = consts.DATABASE_FOLDER
    if(!isFolder(database))
        exit(t('database_folder_missing', { database, file: consts.DATABASE_SETTING ? '.env' : 'utils/consts.js' }), Mode.AUDFPRINT)
    const found = findSearchFolder(database, folder)
    const asked = String(folder ?? '').trim()
    if(found.error === 'outside')
        exit(t('folder_outside_database', { folder: asked, database }), Mode.AUDFPRINT)
    if(found.error === 'ambiguous'){
        const shown = found.matches.map(path => `"${shownFolder(database, partsInside(database, path) || [])}"`)
        exit(t('folder_ambiguous', { folder: asked, folders: shown.join(', '), example: shown[0] }), Mode.AUDFPRINT)
    }
    if(found.error)
        exit(t('folder_not_found_in_database', { folder: asked, database }), Mode.AUDFPRINT)
    return found
}

// The PKLZ files of a folder of the database. `skipMerged`: leave out
// "<name>__merged" folders (--merge output). They hold copies of shards that
// are still in place, so a whole-database search that walked into them would
// search the same material twice and report every match from it twice.
// Searching one explicitly with --folder still works.
function fetchFingerprints(targetFolder, { skipMerged = false } = {}){
    const { files, unreadable } = listPklz(targetFolder, { skipMerged })
    if(unreadable.length > 0)
        warning(t('folders_unreadable_skipped', { count: unreadable.length, folders: unreadable.slice(0, 5).join(', ') + (unreadable.length > 5 ? ', ...' : '') }), Mode.AUDFPRINT)
    return files
}

function setupAudfprint(folder){
    const found = searchFolder(folder)
    const explicitMerged = found.parts.length > 0 && isMerged(found.parts[found.parts.length - 1])
    const pklzFiles = fetchFingerprints(found.path, { skipMerged: !explicitMerged })
    if(pklzFiles.length === 0){
        // A download that still has to be unzipped looks like an empty database.
        const { archives } = listPklz(found.path)
        exit(t(archives > 0 ? 'no_pklz_files_archives' : 'no_pklz_files_found', { folder: found.path, count: archives }), Mode.AUDFPRINT)
    }
    writeFileSync(consts.PKLZS_FILE, pklzFiles.join('\n'))
    return { count: pklzFiles.length, path: found.path, parts: found.parts, shown: shownFolder(consts.DATABASE_FOLDER, found.parts) }
}

/* ---------------------------------------------------------------------------
 * audfprint worker invocation
 * ------------------------------------------------------------------------ */

// The worker, started before there is something for it to search (--wait): see
// scripts/audfprint.js. If this process ends for any reason, the worker is
// stopped with it instead of matching on with nobody reading its results.
let audfprintWorker = null
function startAudfprint(env){
    // One that has ended since, by itself or stopped by the system, is replaced.
    if(audfprintWorker && audfprintWorker.child.exitCode === null && audfprintWorker.child.signalCode === null)
        return
    if(audfprintWorker)
        process.removeListener('exit', audfprintWorker.stop)
    const { exe, preArgs } = splitCommand(env.NODE_COMMAND)
    const child = spawn(exe, [...preArgs, consts.AUDFPRINT_SCRIPT, '--wait'], { windowsHide: true })
    const stop = () => {
        try { child.kill() }
        catch { /* already gone */ }
    }
    process.on('exit', stop)
    child.stdin.on('error', () => { /* it has ended; 'close' says so */ })
    audfprintWorker = { child, stop, launchError: new Promise(resolve => { child.on('error', resolve) }) }
}

// timeoutSeconds: how long one database file may take before its matcher is
// stopped, 0 for no limit. resumeFrom: a checkpoint of an earlier, unfinished attempt whose
// results the worker starts from (only the files it had not finished are in
// temp/_pklzs.txt then).
function audfprint(env, threads, { timeoutSeconds, resumeFrom = null } = {}){
    return new Promise((resolve, reject) => {
        startAudfprint(env)
        const { child: audfprintProcess, stop: stopWorker, launchError } = audfprintWorker
        audfprintWorker = null
        const stderrTail = []

        // Line-buffered reads: child stdout "data" events can split mid-line,
        // which would interleave and corrupt log lines under load.
        readline.createInterface({ input: audfprintProcess.stdout }).on('line', line => {
            if(line.trim() !== '')
                info(line.trim(), Mode.AUDFPRINT)
        })
        // stderr is not fatal. numpy/librosa/audfprint emit harmless
        // warnings and progress there; success is decided by the exit code.
        readline.createInterface({ input: audfprintProcess.stderr }).on('line', line => {
            const text = line.trim()
            if(text === '')
                return
            stderrTail.push(text)
            if(stderrTail.length > 40)
                stderrTail.shift()
            warning(t('worker_stderr', { text }), Mode.AUDFPRINT)
        })
        // The other modes may still be searching while this runs (see
        // runMatchingStage), so a failure here does not exit(): it is handed
        // to the caller as an error marked "fatal", which lets them finish
        // first.
        const fatal = message => Object.assign(new Error(message), { fatal: true })
        let launchFailed = false
        launchError.then(error => {
            launchFailed = true
            process.removeListener('exit', stopWorker)
            reject(fatal(t('audfprint_launch_failed', { audfprint: Mode.AUDFPRINT, error: error.message })))
        })
        audfprintProcess.stdin.write(`${JSON.stringify({ threads, timeout: timeoutSeconds, resumeFrom })}\n`)
        audfprintProcess.on('close', code => {
            process.removeListener('exit', stopWorker)
            if(launchFailed)
                return
            if(code === 0)
                return resolve()
            const tail = stderrTail.join('\n')
            if(tail.includes('MemoryError'))
                return reject(fatal(t('out_of_memory')))
            warning(t('audfprint_exit_error', { audfprint: Mode.AUDFPRINT, code }), Mode.AUDFPRINT)
            if(tail !== '')
                warning(t('last_worker_stderr', { tail }), Mode.AUDFPRINT)
            reject(new Error(t('audfprint_worker_exit_code', { code })))
        })
    })
}

/* ---------------------------------------------------------------------------
 * audfprint results: scoring, result logs, summary
 * ------------------------------------------------------------------------ */

// How many aligned hashes an unrelated pair with raw hashes in common
// reaches by chance, never more than raw itself (see the ladders above).
function chanceAligned(raw){
    const noise = CHANCE_BASE_HASHES + CHANCE_SQRT_FACTOR * Math.sqrt(Math.max(0, raw))
    return Math.max(1, raw > 0 ? Math.min(raw, noise) : noise)
}

const LABEL_RANK = { borderline: 0, probable: 1, strong: 2, 'very strong': 3 }

// Ladder 1, way (A).
function stepLabel(aligned, consistencyPct){
    if(consistencyPct < AUDFPRINT_MIN_SCORE)
        return null
    for(const step of AUDFPRINT_LADDER){
        if(aligned >= step.hashes && consistencyPct >= step.score)
            return step.label
    }
    return null
}

// Ladder 1, way (B): the lower of the sig step and the aligned hashes' step.
function chanceLabel(aligned, raw){
    const sig = aligned / chanceAligned(raw)
    if(sig < SIG_PROBABLE)
        return null
    const bySig = sig >= SIG_VERY_STRONG ? 'very strong' : sig >= SIG_STRONG ? 'strong' : 'probable'
    const byHashes = aligned >= LABEL_VERY_STRONG_HASHES ? 'very strong'
        : aligned >= LABEL_STRONG_HASHES ? 'strong'
        : aligned >= LABEL_PROBABLE_HASHES ? 'probable'
        : 'borderline'
    return LABEL_RANK[bySig] <= LABEL_RANK[byHashes] ? bySig : byHashes
}

// Ladder 1, way (C).
function marginLabel(aligned, second){
    const margin = aligned - second
    return margin >= SECOND_MARGIN_VERY_STRONG ? 'very strong'
        : margin >= SECOND_MARGIN_STRONG ? 'strong'
        : margin >= SECOND_MARGIN_PROBABLE ? 'probable'
        : null
}

// The ways of ladder 1 by their words in --ladder and LADDER, in the order of
// !summary, whether each one gives labels in this run, and whether ladder 2 is
// that of legacy (see ladderChoice).
const LADDER_WORDS = ['share', 'chance', 'separation']
const ladders = { share: true, chance: true, separation: true, legacy: false }

// The label each way of ladder 1 gives on its own, null for none, by its
// word in --ladder.
const ladderLabels = (aligned, consistencyPct, raw, second) => ({
    share: stepLabel(aligned, consistencyPct),
    chance: chanceLabel(aligned, raw),
    separation: marginLabel(aligned, second)
})

// The confidence label a match gets from the two ladders above: 'very
// strong', 'strong' and 'probable' are matches (ladder 1), 'borderline' is for
// a manual look (ladder 2), null is not worth listing as a match.
function classifyMatch(aligned, consistencyPct, raw, second){
    const own = ladderLabels(aligned, consistencyPct, raw, second)
    const labels = LADDER_WORDS.filter(word => ladders[word]).map(word => own[word]).filter(Boolean)
    if(labels.length > 0)
        return labels.reduce((best, label) => LABEL_RANK[label] > LABEL_RANK[best] ? label : best)
    if(ladders.legacy)
        return aligned >= (consistencyPct < AUDFPRINT_MIN_SCORE ? LEGACY_REVIEW_LOW_SCORE_ALIGNED : LEGACY_REVIEW_ALIGNED) ? 'borderline' : null
    if(aligned / chanceAligned(raw) >= SIG_REVIEW || (aligned >= REVIEW_MIN_ALIGNED && consistencyPct >= REVIEW_SHORT_CONS))
        return 'borderline'
    return null
}

const MATCH_LABELS = new Set(['very strong', 'strong', 'probable'])

// The confidence labels are kept in English inside the program (they are
// compared and sorted on); this is how one is shown.
const LABEL_KEYS = {
    'very strong': 'label_very_strong',
    'strong': 'label_strong',
    'probable': 'label_probable',
    'borderline': 'label_borderline',
    'no match': 'label_no_match'
}
function labelText(label){
    return t(LABEL_KEYS[label] || LABEL_KEYS['no match'])
}

// The legend at the top of the file of each song with --log verbose. With
// credits, entries have a third line, and the legend says what it means.
function logLegend(withCredits){
    return `${[
        t('legend_title'),
        entryFormat(withCredits),
        t('legend_labels_song', SUMMARY_TABLES),
        t('legend_numbers'),
        legendLadders('legend_thresholds_summary_top'),
        ...(withCredits ? [`${t('legend_credits')}\n${t('legend_credits_sheet', { url: CREDITS_SHEET })}`] : [])
    ].join('\n\n')}\n\n`
}

// The names the legends give the two tables.
const SUMMARY_TABLES = { high: '!summary_high_matches', low: '!summary_low_matches' }

// How an entry is laid out: one line with --log compact, otherwise two, or
// three with credits.
function entryFormat(withCredits, compact = false){
    if(compact)
        return `${t('legend_entry_one')}\n${t('summary_legend_format_compact')}`
    const credit = withCredits ? `\n    ${creditLineExample()}` : ''
    return `${t(withCredits ? 'legend_entry_three' : 'legend_entry_two')}\n${t('log_legend_format')}${credit}`
}

// How the label is chosen, then a line for each ladder --ladder leaves out.
const legendLadders = where => [t('legend_ladders', { thresholds: t(where) }), ...ladderNotes()].join('\n')

// A line for the legends for each way of ladder 1 left out by --ladder, and
// one for the ladder 2 of legacy.
const ladderNotes = () => [
    ...LADDER_WORDS.filter(word => !ladders[word]).map(word => t(`log_legend_ladder_off_${word}`)),
    ...(ladders.legacy ? [t('log_legend_ladder_legacy')] : [])
]

/* ---------------------------------------------------------------------------
 * Discord webhook rendering
 *
 * Results go into the message itself, inside a fenced code block, so they
 * can be read without opening an attachment. The fence keeps the columns
 * lined up: Discord renders the body in a monospace font and leaves the
 * markdown in file names and titles alone.
 * ------------------------------------------------------------------------ */

// Discord rejects a message whose content runs past 2000 characters.
const DISCORD_CONTENT_LIMIT = 2000
const FENCE = '```'

function fenceSafe(text){
    // A run of three backticks in the body would close the fence early and
    // spill the rest of the report out as prose. A zero-width space between
    // them looks identical and cannot terminate anything. It goes after every
    // backtick that starts a run of three, so longer runs ("````") are broken
    // up too; exactly three come out as before.
    return String(text).replace(/`(?=``)/g, '`​')
}

// Builds "header + fenced body", trimmed to fit. Returns whether it had to cut
// anything, so the caller can attach the full text rather than lose the tail.
// entries: the body is entries separated by blank lines (Audfprint matches), and
// a cut goes back to the end of the last whole entry, so no entry is shown
// without its credits or a song line without its match.
function codeBlockMessage(header, body, { entries = false } = {}){
    // Measured as it will be sent: postWebhook() puts an invisible zero-width
    // space after the "@" of every mention (@everyone, @here, <@123>) so a file
    // name cannot ping the server, and each one makes the text a character
    // longer. Doing it here first keeps the message within the limit; doing it
    // twice changes nothing.
    header = neutraliseMentions(header)
    const overhead = `${header}\n${FENCE}\n\n${FENCE}`.length
    const room = DISCORD_CONTENT_LIMIT - overhead
    const lines = fenceSafe(neutraliseMentions(String(body))).trimEnd().split('\n')
    let text = lines.join('\n')
    let truncated = false
    if(text.length > room){
        truncated = true
        // Cut whole lines, not mid-character, and end with how many lines
        // were left out.
        const kept = []
        let used = 0
        for(const line of lines){
            const notice = `\n${t('webhook_truncated_lines', { count: lines.length - kept.length })}`
            if(used + line.length + 1 + notice.length > room)
                break
            kept.push(line)
            used += line.length + 1
        }
        const lastBlank = entries ? kept.lastIndexOf('') : -1
        if(lastBlank > 0)
            kept.length = lastBlank
        if(kept.length === 0){
            // One line longer than the whole budget (a minified JSON blob
            // does this). Cutting on a line boundary would leave the message
            // with no body at all, so this one gets cut mid-line instead.
            const notice = `\n${t('webhook_truncated_one_line')}`
            // Never between the two halves of an emoji: Discord turns down a
            // message with one of them alone.
            kept.push(lines[0].slice(0, Math.max(0, room - notice.length)).replace(/[\uD800-\uDBFF]$/, ''))
            text = `${kept[0]}${notice}`
        }
        else
            text = `${kept.join('\n')}\n${t('webhook_truncated_lines', { count: lines.length - kept.length })}`
    }
    return { content: `${header}\n${FENCE}\n${text}\n${FENCE}`, truncated }
}

// "[mode]: `file name`": the file name in inline code, its own backticks
// taken out, so whatever markdown it holds shows as written. The rest of the
// header is escaped in case a translation brings markdown characters.
function webhookHeader(mode, fileBasename){
    const marker = '\u0000FILE\u0000'
    // A function, so a "$&" or "$'" in the file name stays as written.
    return escapeMarkdown(t('webhook_header', { mode, file: marker })).replace(marker, () => inlineCode(fileBasename))
}

// With --no-discord keep-match or keep-nomatch, the only kind of match
// message still sent: 'match' or 'nomatch'. null: all of them.
let keptPosts = null

// Every message waits WEBHOOK_SLEEP and goes out after the one before it, whoever
// sends it: modes that search at the same time can both have something to say.
let lastPost = Promise.resolve()
function postInTurn(url, content, file){
    const sent = lastPost.then(async () => {
        await sleep(WEBHOOK_SLEEP)
        return postWebhook(url, content, file)
    })
    lastPost = sent.catch(() => {})
    return sent
}

// One way in for every post, so rate limiting, formatting and failure
// reporting cannot drift between the four modes.
// announce: false leaves the console line out when all went well (the
// Audfprint summary at the end counts the match). song: what was found, when
// it fits on one line, so the console says it with or without Discord.
async function sendMatchWebhook(env, mode, fileBasename, report, fullReportFile = null, { announce = true, entries = false, song = null } = {}){
    if(announce && song)
        success(t('match_found_song', { file: fileBasename, song }), mode)
    // A run without Discord messages (--no-discord, or --no-prompt without a
    // webhook), or with only the "no match found" ones.
    if(!env.WEBHOOK_URL || keptPosts === 'nomatch'){
        if(announce && !song)
            success(t('match_found', { file: fileBasename, mode }), mode)
        return false
    }
    const { content, truncated } = codeBlockMessage(webhookHeader(mode, fileBasename), report, { entries })
    const sent = await postInTurn(env.WEBHOOK_URL, content,
        truncated ? fullReportFile : null)
    if(sent && announce)
        success(t(truncated ? 'match_found_webhook_sent_attached' : 'match_found_webhook_sent', { file: fileBasename, mode }), mode)
    else if(!sent)
        // postWebhook catches its own errors and returns false, so a try/catch
        // around it would never fire: the return value is what tells a failed
        // post from a successful one.
        warning(t('match_found_webhook_failed', { file: fileBasename, mode }), mode)
    return sent
}

// note: appended to the line, e.g. that part of the database was not searched.
async function sendNoMatchWebhook(env, mode, fileBasename, note = ''){
    if(!env.WEBHOOK_URL || keptPosts === 'match')
        return false
    const sent = await postInTurn(env.WEBHOOK_URL,
        `${webhookHeader(mode, fileBasename)}${escapeMarkdown(`${t('webhook_no_match_suffix')}${note}`)}`)
    if(!sent)
        warning(t('no_match_webhook_failed', { file: fileBasename, mode }), mode)
    return sent
}

// How a match is written, in the file of its song, in !summary and on
// Discord, so they always agree. layout (--log, see LOG_STYLES):
//   verbose  two lines, the numbers then the matched file with its path, and
//            a third with the credits when there are credits to show
//            (match.credit); a blank line between entries
//   compact  one line, [LABEL] [aligned/raw | cons% | xhits | #rank |
//            offset s | pklz]: name | path, then " | " and the credits, their
//            parts separated by "; ". | cannot be in a Windows file name, so
//            the line splits back into its parts, and both parts can hold
//            parentheses.
// Every entry ends with a line break. short: the credits as a Discord message
// shows them (see creditDetails).
function formatMatchEntry(match, { layout = logStyle, short = false } = {}){
    const label = labelText(match.confidence || 'no match').toUpperCase()
    if(layout === 'compact'){
        const numbers = `${match.aligned_hashes}/${match.raw_common_hashes} | ${match.consistency_pct.toFixed(2)}% | x${match.hits} | #${match.rank} | ${Number(match.offset_s).toFixed(2)}s | ${cleanText(match.source_pklz)}`
        const credits = match.credit !== undefined ? ` | ${formatCreditLine(match.credit, { short, separator: CREDIT_SEPARATOR_COMPACT })}` : ''
        return `[${label}] [${numbers}]: ${cleanText(match.matched_basename)} | ${cleanText(match.matched_file)}${credits}\n`
    }
    const header = t('format_match_entry', {
        label,
        aligned: match.aligned_hashes,
        raw: match.raw_common_hashes,
        cons: match.consistency_pct.toFixed(2),
        hits: match.hits,
        rank: match.rank,
        pklz: match.source_pklz,
        offset: match.offset_s
    })
    const credits = match.credit !== undefined ? `${formatCreditLine(match.credit, { short })}\n` : ''
    return `${header}\n${match.matched_basename} (${match.matched_file})\n${credits}`
}

// Between two entries: a blank line with --log verbose, nothing with compact.
const entrySeparator = (layout = logStyle) => layout === 'compact' ? '' : '\n'

function buildMatchReport(matches, options = {}){
    return matches.map(match => formatMatchEntry(match, options)).join(entrySeparator(options.layout))
}

// The candidate the end-of-run summary names: the most confident label first,
// then (matches being sorted that way) the most aligned hashes within it.
// matches[0] alone could be a 42-aligned / 0.06% non-match while a PROBABLE
// further down was the one posted.
const CONFIDENCE_ORDER = ['very strong', 'strong', 'probable', 'borderline']
function pickSummaryMatch(matches){
    for(const label of CONFIDENCE_ORDER){
        const found = matches.find(match => match.confidence === label)
        if(found)
            return found
    }
    return matches[0] || null
}

/*
 * ---- the search's results, song by song ----
 * temp/_results.ndjson (scripts/audfprint.js) has the matches of one database
 * file after another, and can be far bigger than the memory: it is read in
 * groups of songs, so only one group is ever held at once. A results file of
 * up to RESULT_GROUP_BYTES is one group; a bigger one is first spread over
 * temp/by_query, the matches of each song always in the same file of it.
 */
const RESULT_GROUP_BYTES = 64 * 2 ** 20
const RESULT_GROUPS_MAX = 4096
const RESULT_GROUPS_FOLDER = join(consts.TEMP_FOLDER, 'by_query')
const GROUP_BUFFER_BYTES = 64 * 2 ** 20  // what the spreading holds before it writes

// FNV-1a: the same group for a song on every run.
function groupOf(text, groups){
    let hash = 0x811c9dc5
    for(let i = 0; i < text.length; i++)
        hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193) >>> 0
    return hash % groups
}

// The files to read, one group each. unreadable: lines that are not a match
// (a run killed while it wrote can leave half a line at the end).
async function resultGroups(){
    const size = statSync(consts.RESULTS_FILE).size
    const groups = Math.min(RESULT_GROUPS_MAX, Math.ceil(size / RESULT_GROUP_BYTES))
    if(groups <= 1)
        return { files: [consts.RESULTS_FILE], unreadable: 0 }
    rmSync(RESULT_GROUPS_FOLDER, { recursive: true, force: true })
    mkdirSync(RESULT_GROUPS_FOLDER, { recursive: true })
    const files = Array.from({ length: groups }, (_, index) => join(RESULT_GROUPS_FOLDER, `${String(index).padStart(4, '0')}.ndjson`))
    const buffers = files.map(() => [])
    let buffered = 0
    let unreadable = 0
    const flush = () => {
        buffers.forEach((lines, index) => {
            if(lines.length === 0)
                return
            appendFileSync(files[index], lines.join(''), 'utf-8')
            lines.length = 0
        })
        buffered = 0
    }
    for await(const line of readLines(consts.RESULTS_FILE)){
        let record = null
        try { record = line.startsWith('{') ? JSON.parse(line) : null }
        catch { record = null }
        if(!record || typeof record.input_file !== 'string'){
            if(line.trim() !== '')
                unreadable += 1
            continue
        }
        buffers[groupOf(trimExtension(basename(record.input_file)), groups)].push(`${line}\n`)
        buffered += line.length + 1
        if(buffered >= GROUP_BUFFER_BYTES)
            flush()
    }
    flush()
    return { files: files.filter(file => existsSync(file)), unreadable }
}

// One group's matches, song by song, in name order.
async function readGroup(file){
    const songs = new Map()
    let unreadable = 0
    for await(const line of readLines(file)){
        let record = null
        try { record = line.startsWith('{') ? JSON.parse(line) : null }
        catch { record = null }
        if(!record || typeof record.input_file !== 'string'){
            if(line.trim() !== '')
                unreadable += 1
            continue
        }
        const song = trimExtension(basename(record.input_file))
        if(!songs.has(song))
            songs.set(song, [])
        songs.get(song).push(record)
    }
    return { songs: [...songs.entries()].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0), unreadable }
}

// The name of a matched file from its path, whichever system the database
// was made on: path.basename on Linux and macOS does not split the \ of a
// Windows path. A file name can't hold a \ on Windows, and seldom does
// elsewhere.
const fileNameOf = path => String(path).split(/[\\/]/).pop()

// A line of temp/_results.ndjson as a match to report.
function matchOf(record, query){
    const aligned = Number(record.common_hashes) || 0
    const rawCommon = Number(record.total_hashes) || 0
    // Field names: audfprint reports "<aligned> of <raw> common hashes".
    // The worker stores aligned as common_hashes and raw as total_hashes,
    // so their ratio is the consistency fraction.
    // Rounded to the two decimals it is printed with, so a label always
    // agrees with the percentage next to it: 40 / 2001 = 1.999% prints, and
    // counts, as 2.00%.
    const consistencyPct = rawCommon > 0 ? Number(((aligned / rawCommon) * 100).toFixed(2)) : 0
    // The name comes from the database file, which can be anyone's.
    const matchedFile = printable(record.matched_file)
    return {
        query,
        matched_file: matchedFile,
        matched_basename: fileNameOf(matchedFile),
        aligned_hashes: aligned,
        raw_common_hashes: rawCommon,
        consistency_pct: consistencyPct,
        hits: Number(record.counter) || 0,
        rank: parseNumericField(record.rank_position),
        offset_s: parseNumericField(record.match_time),
        // Where that database file is (scripts/audfprint.js).
        source_pklz: typeof record.pklz_path === 'string' ? basename(record.pklz_path) : 'unknown.pklz',
        source_pklz_path: typeof record.pklz_path === 'string' ? record.pklz_path : null,
        second_hashes: Number(record.second_hashes),
        confidence: classifyMatch(aligned, consistencyPct, rawCommon, Number(record.second_hashes))
    }
}

// The most aligned hashes first. The rest only makes the order the same on
// every run, whichever database file was searched first.
const byAligned = (a, b) =>
    b.aligned_hashes - a.aligned_hashes ||
    b.consistency_pct - a.consistency_pct ||
    (a.matched_file < b.matched_file ? -1 : a.matched_file > b.matched_file ? 1 : 0) ||
    (String(a.source_pklz_path) < String(b.source_pklz_path) ? -1 : String(a.source_pklz_path) > String(b.source_pklz_path) ? 1 : 0)

// How the Audfprint results are written and sent.
//   --log (LOG_STYLE in .env): the layout of each match, verbose or compact
//   (see formatMatchEntry), in the file of each song, in !summary and on
//   Discord.
//   --summary-order (SUMMARY_ORDER): song, the songs of !summary by name with
//   their matches under them, or strongest, every match of every song in one
//   list (see MatchSpool).
//   --webhook-style (WEBHOOK_STYLE): songs, a Discord message for each song,
//   or summary, one message when the search ends, with !summary attached.
//   With neither, songs for a search of up to MAX_FILES_PER_SEARCH songs and
//   summary for a bigger one.
const LOG_STYLES = ['verbose', 'compact']
const SUMMARY_ORDERS = ['song', 'strongest']
const WEBHOOK_STYLES = ['songs', 'summary']
let logStyle = LOG_STYLES[0]
let summaryOrder = SUMMARY_ORDERS[0]
// null: by the number of songs of the search, decided when the search
// starts (see settleWebhookStyle).
let webhookStyle = null
const webhookStyleFor = songs => webhookStyle ?? (songs > MAX_FILES_PER_SEARCH ? 'summary' : 'songs')

// Decides the Discord style of a search of songs songs (Audfprint queries),
// and says so when it is summary, as no message comes before the end.
function settleWebhookStyle(env, songs){
    const chosen = webhookStyle !== null
    webhookStyle = webhookStyleFor(songs)
    if(env.WEBHOOK_URL && webhookStyle === 'summary' && keptPosts !== 'nomatch')
        info(t(chosen ? 'webhook_style_summary' : 'webhook_style_summary_auto', { audfprint: Mode.AUDFPRINT, count: songs, limit: MAX_FILES_PER_SEARCH }), Mode.AUDFPRINT)
}

// The console names, one by one, only the songs whose best candidate has one
// of these labels; the others are counted (see printAudfprintSummary).
const CONSOLE_LABELS = new Set(['very strong', 'strong'])

/*
 * ---- the search's summary files ----
 * Every search writes three files in its folder of logs/:
 *   !summary_<time>.txt               what the search was and how to read its
 *                                     files, the matches of every song, the
 *                                     answers of the other modes, and which
 *                                     songs found nothing
 *   !summary_high_matches_<time>.txt  every match (very strong, strong,
 *                                     probable), one row each, for Excel
 *   !summary_low_matches_<time>.txt   every borderline candidate, the same way
 * Their heads are written when the search starts (see startSummaryFiles),
 * the other modes add their answers as they come, and the Audfprint part
 * waits in temp/ until every song is done (see SongSpool and MatchSpool):
 * the results file has the songs in no particular order.
 */
let summaryFiles = null
const SUMMARY_CHUNK_BYTES = 1 << 20
// The largest !summary sent to Discord as one file, within what Discord takes
// on a server without boosts. A bigger one goes in parts, one message each.
const DISCORD_FILE_BYTES = 8 * 2 ** 20

// Excel needs the byte order mark to read UTF-8 (names in Cyrillic and other
// scripts) when the file is opened with a double click.
const TSV_BOM = '﻿'
const TSV_COLUMNS = ['label', 'ladder_a', 'ladder_b', 'ladder_c', 'input_file', 'matched_basename', 'aligned_hashes', 'raw_common_hashes', 'consistency_pct', 'hits', 'rank', 'offset_s', 'matched_file', 'source_pklz', 'credits']
// A tab or a line break in a cell would start a new cell or row.
const cleanText = printable
// Excel reads a cell that starts with = + - or @ as a formula, and a file
// name like "-m828BrXeSc - ....mp3" becomes #NAME?. Only text cells get the
// apostrophe that stops it: a negative offset stays a number.
function tsvText(value){
    const text = cleanText(value)
    return /^[=+\-@]/.test(text) ? `'${text}` : text
}
// Decimals with a comma, for an Excel set to a language that writes them so.
// A program that reads these files needs decimal=',' (pandas) or the like.
function tsvNumber(value, decimals = 0){
    const number = Number(value) || 0
    return decimals > 0 ? number.toFixed(decimals).replace('.', ',') : String(number)
}
// What each ladder gives on its own, whether --ladder uses it or not, empty
// for no label.
function ladderCells(match){
    const own = ladderLabels(match.aligned_hashes, match.consistency_pct, match.raw_common_hashes, match.second_hashes)
    return LADDER_WORDS.map(word => own[word] ? tsvText(labelText(own[word])) : '')
}
function tsvRow(match){
    return `${[
        tsvText(labelText(match.confidence || 'no match')),
        ...ladderCells(match),
        tsvText(queryName(match.query)),
        tsvText(match.matched_basename),
        tsvNumber(match.aligned_hashes),
        tsvNumber(match.raw_common_hashes),
        tsvNumber(match.consistency_pct, 2),
        tsvNumber(match.hits),
        tsvNumber(match.rank),
        tsvNumber(match.offset_s, 2),
        tsvText(match.matched_file),
        tsvText(match.source_pklz),
        match.credit !== undefined ? tsvText(creditDetails(match.credit, { separator: CREDIT_SEPARATOR_COMPACT })) : ''
    ].join('\t')}\n`
}

// The thresholds of the ladders and of the review floor, a line each, as
// the head of !summary has them.
function ladderLines(){
    const numbers = ladderNumbers()
    return [
        t(ladders.share ? 'summary_head_ladder_a' : 'summary_head_ladder_a_off', numbers),
        t(ladders.chance ? 'summary_head_ladder_b' : 'summary_head_ladder_b_off', numbers),
        t(ladders.separation ? 'summary_head_ladder_c' : 'summary_head_ladder_c_off', numbers),
        t(ladders.legacy ? 'summary_head_review_legacy' : 'summary_head_review', numbers)
    ]
}

// The numbers of the ladders, for the texts that explain them.
function ladderNumbers(){
    return {
        steps: AUDFPRINT_LADDER.map(step => `${step.hashes}@${step.score}%`).join(', '),
        floor: AUDFPRINT_MIN_SCORE,
        base: CHANCE_BASE_HASHES,
        factor: CHANCE_SQRT_FACTOR,
        probable: SIG_PROBABLE,
        strong: SIG_STRONG,
        veryStrong: SIG_VERY_STRONG,
        capProbable: LABEL_PROBABLE_HASHES,
        capStrong: LABEL_STRONG_HASHES,
        capVeryStrong: LABEL_VERY_STRONG_HASHES,
        marginProbable: SECOND_MARGIN_PROBABLE,
        marginStrong: SECOND_MARGIN_STRONG,
        marginVeryStrong: SECOND_MARGIN_VERY_STRONG,
        review: SIG_REVIEW,
        reviewAligned: REVIEW_MIN_ALIGNED,
        reviewCons: REVIEW_SHORT_CONS,
        legacyAligned: LEGACY_REVIEW_ALIGNED,
        legacyLow: LEGACY_REVIEW_LOW_SCORE_ALIGNED
    }
}

// The time the head of !summary was written, with its distance from UTC.
function summaryDate(){
    const now = new Date()
    const minutes = -now.getTimezoneOffset()
    const two = number => String(number).padStart(2, '0')
    return `${now.toLocaleString('sv-SE')} (UTC${minutes < 0 ? '-' : '+'}${two(Math.floor(Math.abs(minutes) / 60))}:${two(Math.abs(minutes) % 60)})`
}

// The database folder of a search as the head of !summary names it: from the
// name of the database folder, never the whole path, as !summary can be sent
// to Discord. parts: the folders inside it (see setupAudfprint).
const summaryFolder = parts => [basename(consts.DATABASE_FOLDER), ...parts].join('/')

/*
 * The head of !summary: what the search was, then the legend of its files.
 * audfprint: { parts, pklzCount, shifts, trim, threads, songs } when the
 * search has Audfprint mode; resumed: { done, total, searching } for
 * --resume, analyzed: { done, total } for --analyze-only.
 */
function summaryHead({ modes, audfprint = null, tools = null, resumed = null, analyzed = null, discord }){
    const lines = [
        t('summary_head_title', { version: PROGRAM_VERSION, run: basename(RESULTS_FOLDER) }),
        t('summary_head_created', { date: summaryDate() }),
        t('summary_head_modes', { modes: modes.join(', ') })
    ]
    const discordParts = [t(discord ? 'summary_head_discord_on' : 'summary_head_discord_off')]
    if(discord && audfprint)
        discordParts.push(`--webhook-style ${webhookStyleFor(audfprint.songs)}`)
    if(discord && keptPosts)
        discordParts.push(`--no-discord keep-${keptPosts}`)
    lines.push(discordParts.join(' | '))
    if(audfprint){
        const trimming = Number(audfprint.trim) > 0
        lines.push(t('summary_head_audfprint', {
            folder: summaryFolder(audfprint.parts),
            count: audfprint.pklzCount,
            shifts: audfprint.shifts,
            trim: trimming ? `${audfprint.trim}s` : t('summary_head_trim_off'),
            threads: audfprint.threads ?? '-'
        }))
        lines.push(`${t('summary_head_reports')} --log ${logStyle} | --summary-order ${summaryOrder} | --ladder ${ladderText()}`)
        lines.push(...ladderLines())
        if(resumed)
            lines.push(t('summary_head_resumed', resumed))
        if(analyzed)
            lines.push(t('summary_head_analyzed', analyzed))
        lines.push(t('summary_head_results', { file: 'temp/_results.ndjson' }))
    }
    if(tools)
        lines.push(t('summary_head_tools', { tools: describeToolchain(tools) }))
    return `${lines.join('\n')}\n\n${summaryLegend()}\n`
}

// What every file of the search holds, and how to read it.
function summaryLegend(withCredits = true){
    const compact = logStyle === 'compact'
    // A file's name, then what it holds, lined up under one another.
    const file = (name, key) => t(key).split('\n')
        .map((line, i) => `  ${(i === 0 ? name : '').padEnd(FILE_NAME_WIDTH)}${line}`)
        .join('\n')
    return `${[
        t('legend_title'),
        [
            t('legend_files_title'),
            file('!summary_<time>.txt', `legend_file_summary_${summaryOrder}`),
            file('!summary_high_matches_<time>.txt', 'legend_file_high'),
            file('!summary_low_matches_<time>.txt', 'legend_file_low'),
            file(t('legend_file_song_name'), `legend_file_song_${logStyle}`),
            file('temp/_results.ndjson', 'legend_file_raw')
        ].join('\n'),
        `${entryFormat(withCredits, compact)}\n${t('legend_order')}${compact ? `\n${t('legend_separators')}` : ''}`,
        t('legend_labels_summary', SUMMARY_TABLES),
        t('legend_numbers'),
        legendLadders('legend_thresholds_above'),
        ...(withCredits ? [t('legend_credits')] : []),
        t('legend_tables'),
        t('legend_console')
    ].join('\n\n')}\n`
}
// The longest name in the list of files of the search, and the space after it.
const FILE_NAME_WIDTH = '!summary_high_matches_<time>.txt'.length + 3

// Writes the heads of the three summary files: see summaryHead.
function startSummaryFiles(options){
    if(!existsSync(RESULTS_FOLDER))
        mkdirSync(RESULTS_FOLDER, { recursive: true })
    const run = basename(RESULTS_FOLDER)
    const head = summaryHead(options)
    const tableHead = `${TSV_BOM}${TSV_COLUMNS.join('\t')}\n`
    summaryFiles = {
        summary: join(RESULTS_FOLDER, `!summary_${run}.txt`),
        high: join(RESULTS_FOLDER, `!summary_high_matches_${run}.txt`),
        low: join(RESULTS_FOLDER, `!summary_low_matches_${run}.txt`),
        headBytes: Buffer.byteLength(head, 'utf-8'),
        tableHeadBytes: Buffer.byteLength(tableHead, 'utf-8')
    }
    writeFileSync(summaryFiles.summary, head, 'utf-8')
    writeFileSync(summaryFiles.high, tableHead, 'utf-8')
    writeFileSync(summaryFiles.low, tableHead, 'utf-8')
    process.removeListener('exit', dropBareSummaries)
    process.on('exit', dropBareSummaries)
}

// A run that ends early (Ctrl+C, a crash) before anything is added to the
// heads of its summary files, such as an Audfprint search stopped before its
// results, takes the three files away, then its folder in logs if that leaves
// it empty.
function dropBareSummaries(code){
    if(code === 0 || !summaryFiles)
        return
    const sizeOf = file => {
        try { return statSync(file).size }
        catch { return -1 }
    }
    if(sizeOf(summaryFiles.summary) !== summaryFiles.headBytes
        || sizeOf(summaryFiles.high) !== summaryFiles.tableHeadBytes
        || sizeOf(summaryFiles.low) !== summaryFiles.tableHeadBytes)
        return
    for(const file of [summaryFiles.summary, summaryFiles.high, summaryFiles.low]){
        try { unlinkSync(file) }
        catch { /* already gone */ }
    }
    removeEmptyFolders(RESULTS_FOLDER, RESULTS_FOLDER)
}

function appendSummary(text){
    if(summaryFiles)
        appendFileSync(summaryFiles.summary, text, 'utf-8')
}

// !summary lists the answers of the other modes song by song, and those of a
// song in the order of the modes. They search at the same time and are not done
// in that order, so each search has its turn here: { mode, fileBasename, text,
// done }. An answer is written once every search before it is done, or when the
// run ends early.
const summaryTurns = []

function planSummaryTurns(songs, modes){
    for(const song of songs)
        for(const mode of modes)
            summaryTurns.push({ mode, fileBasename: basename(song), text: '', done: false })
    // Before dropBareSummaries looks at how much there is.
    process.prependListener('exit', () => writeSummaryTurns(true))
}

function writeSummaryTurns(all = false){
    while(summaryTurns.length > 0 && (all || summaryTurns[0].done)){
        const { mode, fileBasename, text } = summaryTurns.shift()
        try {
            if(text !== '')
                appendSummary(text)
        }
        catch(error){ warning(t('result_log_write_failed', { mode, file: fileBasename, error: error.message }), mode) }
    }
}

// The search a mode is on, or was on when done is given.
function summaryTurn(mode, { done = false } = {}){
    const turn = summaryTurns.find(turn => turn.mode === mode && !turn.done)
    if(turn && done){
        turn.done = true
        writeSummaryTurns()
    }
    return turn
}

// The answer of another mode for a song, in !summary as in its own file.
function summaryModeAnswer(mode, fileBasename, text, resultsFile){
    const ownFile = resultsFile ? `\n(${t('summary_results_file', { file: basename(resultsFile) })})\n` : ''
    const turn = summaryTurn(mode)
    if(turn)
        turn.text += `--- [${mode}] ${fileBasename} ---\n${String(text).trimEnd()}\n${ownFile}`
}

/*
 * Text kept song by song in temp/ and then written with the songs by name,
 * the way !summary and the two tables list them. The text of each song is
 * added in one go (the results come song by song), so only where each song
 * starts and ends is kept in memory.
 */
class SongSpool {
    constructor(key){
        this.path = join(consts.TEMP_FOLDER, `_${key}.spool`)
        this.fd = openSync(this.path, 'w+')
        this.size = 0
        this.songs = []
        this.current = null
        this.waiting = []
        this.waitingBytes = 0
    }

    add(song, text){
        if(text === '')
            return
        if(this.current?.song !== song){
            this.current = { song, offset: this.size + this.waitingBytes, length: 0 }
            this.songs.push(this.current)
        }
        const bytes = Buffer.from(text, 'utf-8')
        this.current.length += bytes.length
        this.waiting.push(bytes)
        this.waitingBytes += bytes.length
        if(this.waitingBytes >= SUMMARY_CHUNK_BYTES)
            this.flush()
    }

    flush(){
        const bytes = Buffer.concat(this.waiting)
        let written = 0
        while(written < bytes.length)
            written += writeSync(this.fd, bytes, written, bytes.length - written, this.size + written)
        this.size += bytes.length
        this.waiting = []
        this.waitingBytes = 0
    }

    // Adds the text of every song, songs by name, at the end of file.
    appendTo(file){
        this.flush()
        const songs = [...this.songs].sort((a, b) => a.song < b.song ? -1 : a.song > b.song ? 1 : a.offset - b.offset)
        const out = openSync(file, 'a')
        try {
            for(const { offset, length } of songs){
                for(let done = 0; done < length;){
                    const bytes = readBytes(this.fd, offset + done, Math.min(SUMMARY_CHUNK_BYTES, length - done))
                    if(bytes.length === 0)
                        break
                    writeSync(out, bytes)
                    done += bytes.length
                }
            }
        }
        finally {
            closeSync(out)
        }
    }

    remove(){
        try { closeSync(this.fd) }
        catch { /* already closed */ }
        dropTemp(this.path)
    }
}

function readBytes(fd, position, length){
    const bytes = Buffer.alloc(length)
    let read = 0
    while(read < length){
        const got = readSync(fd, bytes, read, length - read, position + read)
        if(got === 0)
            break
        read += got
    }
    return bytes.subarray(0, read)
}

/*
 * The matches of every song in one list, for --summary-order strongest:
 * most aligned hashes first, then the highest share, then the matched file
 * by its path (the order each song's own matches have, see byAligned), then
 * the pklz and the song. The entries wait in temp/; the memory holds the
 * numbers they are sorted on and where each one is. The rest of the key is
 * read back from the spool only for entries with the same numbers.
 */
class MatchSpool {
    constructor(key){
        this.path = join(consts.TEMP_FOLDER, `_${key}.spool`)
        this.fd = openSync(this.path, 'w+')
        this.size = 0
        this.aligned = []
        this.shares = []
        this.offsets = []
        this.keyLengths = []
        this.lengths = []
        this.waiting = []
        this.waitingBytes = 0
    }

    get count(){
        return this.aligned.length
    }

    add(song, match, text){
        const key = Buffer.from(`${match.matched_file}\u0000${match.source_pklz_path}\u0000${song}`, 'utf-8')
        const entry = Buffer.from(text, 'utf-8')
        this.aligned.push(match.aligned_hashes)
        this.shares.push(match.consistency_pct)
        this.offsets.push(this.size + this.waitingBytes)
        this.keyLengths.push(key.length)
        this.lengths.push(entry.length)
        this.waiting.push(key, entry)
        this.waitingBytes += key.length + entry.length
        if(this.waitingBytes >= SUMMARY_CHUNK_BYTES)
            this.flush()
    }

    flush(){
        const bytes = Buffer.concat(this.waiting)
        let written = 0
        while(written < bytes.length)
            written += writeSync(this.fd, bytes, written, bytes.length - written, this.size + written)
        this.size += bytes.length
        this.waiting = []
        this.waitingBytes = 0
    }

    key(index){
        return readBytes(this.fd, this.offsets[index], this.keyLengths[index]).toString('utf-8')
    }

    entry(index){
        return readBytes(this.fd, this.offsets[index] + this.keyLengths[index], this.lengths[index]).toString('utf-8')
    }

    order(){
        this.flush()
        const order = Array.from({ length: this.count }, (_, index) => index)
        order.sort((a, b) => this.aligned[b] - this.aligned[a] || this.shares[b] - this.shares[a] || a - b)
        for(let start = 0; start < order.length;){
            let end = start + 1
            while(end < order.length && this.aligned[order[end]] === this.aligned[order[start]] && this.shares[order[end]] === this.shares[order[start]])
                end++
            if(end - start > 1){
                const keys = new Map(order.slice(start, end).map(index => [index, this.key(index)]))
                const run = order.slice(start, end).sort((a, b) => keys.get(a) < keys.get(b) ? -1 : keys.get(a) > keys.get(b) ? 1 : a - b)
                for(const [at, index] of run.entries())
                    order[start + at] = index
            }
            start = end
        }
        return order
    }

    remove(){
        try { closeSync(this.fd) }
        catch { /* already closed */ }
        dropTemp(this.path)
    }
}

// A match in the strongest-first list of !summary, after the song it was
// found for.
function strongestEntry(song, match){
    return logStyle === 'compact'
        ? `${cleanText(song)} -> ${formatMatchEntry(match)}`
        : `${t('summary_song_line', { file: song })}\n${formatMatchEntry(match)}`
}

// The end of !summary: how much of the database the search covered, and the
// songs with no match. unsearched: { failed, total, lines, done } (done: the
// database files searched when the reports were written, see
// analyzeSearch); songs: [{ query, best }].
function summaryCoverage(unsearched, songs){
    const lines = ['', t('summary_coverage_title')]
    const { failed = 0, total = 0, lines: failedLines = [], done = null } = unsearched
    if(total > 0){
        if(done !== null && done < total)
            lines.push(t('summary_coverage_partial', { done, total }))
        if(failed > 0){
            lines.push(t('summary_coverage_failed', { failed, total }))
            for(const line of failedLines){
                const [path, reason] = line.split('\t')
                lines.push(t('failed_shard_line', { path: basename(path), reason: reason || t('unknown_error') }).trimStart())
            }
            lines.push(t('summary_coverage_failed_scope', { searched: total - failed, total }))
        }
        else
            lines.push(t('summary_coverage_ok', { total }))
    }
    const byName = (a, b) => a < b ? -1 : a > b ? 1 : 0
    const silent = songs.filter(({ best }) => !best).map(({ query }) => query).sort(byName)
    const weak = songs.filter(({ best }) => best && !MATCH_LABELS.has(best.confidence)).map(({ query }) => query).sort(byName)
    const none = `  ${t('summary_coverage_none')}`
    lines.push('', t('summary_coverage_silent', { count: silent.length }), ...(silent.length > 0 ? silent.map(query => `  ${query}`) : [none]))
    lines.push('', t('summary_coverage_weak', { count: weak.length }), ...(weak.length > 0 ? weak.map(query => `  ${query}`) : [none]))
    return `${lines.join('\n')}\n\n`
}

// The best match of a song, as the summary message and the console show it.
const slimMatch = match => match && {
    confidence: match.confidence,
    aligned_hashes: match.aligned_hashes,
    raw_common_hashes: match.raw_common_hashes,
    consistency_pct: match.consistency_pct,
    matched_basename: match.matched_basename,
    matched_file: match.matched_file,
    source_pklz: match.source_pklz
}

// Songs by their best match, the most aligned hashes first (see byAligned).
const byBest = (a, b) =>
    b.best.aligned_hashes - a.best.aligned_hashes ||
    b.best.consistency_pct - a.best.consistency_pct ||
    (a.best.matched_file < b.best.matched_file ? -1 : a.best.matched_file > b.best.matched_file ? 1 : 0) ||
    (a.query < b.query ? -1 : a.query > b.query ? 1 : 0)

// !summary as Discord takes it: the file itself, or, when it is bigger than
// DISCORD_FILE_BYTES, parts of it in temp/. A part ends between two blocks
// (each block starts with a "--- [" line: a song, a mode, the list of every
// match). A block bigger than a part is cut between whole entries: at a
// blank line with --log verbose, at any line with compact, where each entry
// is a line.
async function summaryAttachments(path){
    if(statSync(path).size <= DISCORD_FILE_BYTES)
        return [path]
    const parts = []
    const name = parse(path).name
    let part = []
    let bytes = 0
    let entry = []
    let entryBytes = 0
    // The block being read, entry by entry, until it is known to fit in a
    // part; once it is too big for one, its entries go out one by one.
    let block = []
    let blockBytes = 0
    let cutting = false
    const save = () => {
        const file = join(consts.TEMP_FOLDER, `${name}_part${parts.length + 1}.txt`)
        writeFileSync(file, part.join(''), 'utf-8')
        parts.push(file)
        part = []
        bytes = 0
    }
    const add = (lines, size) => {
        if(bytes > 0 && bytes + size > DISCORD_FILE_BYTES)
            save()
        part.push(...lines)
        bytes += size
    }
    const endEntry = () => {
        if(entry.length === 0)
            return
        if(cutting)
            add(entry, entryBytes)
        else {
            block.push({ lines: entry, size: entryBytes })
            blockBytes += entryBytes
            if(blockBytes > DISCORD_FILE_BYTES){
                cutting = true
                block.forEach(({ lines, size }) => add(lines, size))
                block = []
                blockBytes = 0
            }
        }
        entry = []
        entryBytes = 0
    }
    const endBlock = () => {
        if(block.length > 0)
            add(block.flatMap(({ lines }) => lines), blockBytes)
        block = []
        blockBytes = 0
        cutting = false
    }
    for await(const line of readLines(path)){
        const blockStart = line.startsWith('--- [')
        if(blockStart){
            endEntry()
            endBlock()
        }
        entry.push(`${line}\n`)
        entryBytes += Buffer.byteLength(line) + 1
        if((logStyle === 'compact' && !blockStart) || line === '')
            endEntry()
    }
    endEntry()
    endBlock()
    if(part.length > 0)
        save()
    return parts
}

// The summary style's Discord message: how many songs have a match, the best
// match of each one, the most aligned hashes first, as many as fit, with
// !summary attached. A !summary of more than DISCORD_FILE_BYTES goes in
// parts, one message each. With no match, a message that says so.
async function sendSummaryWebhook(env, songs, total){
    if(!env.WEBHOOK_URL || !summaryFiles)
        return
    const failed = () => warning(t('summary_webhook_failed', { mode: Mode.AUDFPRINT, file: summaryFiles.summary }), Mode.AUDFPRINT)
    const matched = songs.filter(({ best }) => MATCH_LABELS.has(best?.confidence)).sort(byBest)
    if(matched.length === 0){
        if(keptPosts === 'match')
            return
        if(!await postInTurn(env.WEBHOOK_URL, escapeMarkdown(t('webhook_summary_none', { mode: Mode.AUDFPRINT, total }))))
            failed()
        return
    }
    if(keptPosts === 'nomatch')
        return
    const labels = CONFIDENCE_ORDER.filter(label => MATCH_LABELS.has(label))
        .map(label => ({ label, count: matched.filter(({ best }) => best.confidence === label).length }))
        .filter(({ count }) => count > 0)
        .map(({ label, count }) => t('webhook_summary_label_count', { count, label: labelText(label) }))
        .join(', ')
    const header = escapeMarkdown(t('webhook_summary_header', { mode: Mode.AUDFPRINT, matched: matched.length, total, labels }))
    const blocks = matched.map(({ query, best }) => `${labelText(best.confidence).toUpperCase()}  ${queryName(query)}\n    ${best.matched_basename}`)
    const bodyOf = shown => [...blocks.slice(0, shown), ...(shown < blocks.length ? [t('webhook_summary_more', { count: blocks.length - shown })] : [])].join('\n\n')
    let shown = 0
    while(shown < blocks.length && !codeBlockMessage(header, bodyOf(shown + 1)).truncated)
        shown++
    const attachments = await summaryAttachments(summaryFiles.summary)
    let sent = 0
    for(const [index, file] of attachments.entries()){
        const content = index === 0
            ? codeBlockMessage(header, bodyOf(Math.max(1, shown)), { entries: true }).content
            : escapeMarkdown(t('webhook_summary_part', { mode: Mode.AUDFPRINT, part: index + 1, parts: attachments.length }))
        if(await postInTurn(env.WEBHOOK_URL, content, file))
            sent += 1
        if(file !== summaryFiles.summary)
            dropTemp(file)
    }
    if(sent === attachments.length)
        success(t('summary_webhook_sent', { mode: Mode.AUDFPRINT, count: matched.length }), Mode.AUDFPRINT)
    else
        failed()
}

// unsearched: { failed, total, lines, done }: the database files that could
// not be searched, which a "no match" then does not cover (see
// reportFailedShards), and with --analyze-only of a stopped search how many
// had been searched.
// Returns { songs: [{ query, best }], total, files }.
async function createAudfprintLogs(env, queryFiles = [], unsearched = { failed: 0, total: 0, lines: [] }){
    const gapNote = unsearched.failed > 0
        ? t('unsearched_gap_note', { failed: unsearched.failed, total: unsearched.total })
        : ''
    const nothing = { songs: [], total: 0, files: null }
    if(!existsSync(consts.RESULTS_FILE)){
        warning(t('no_audfprint_results_file', { audfprint: Mode.AUDFPRINT }), Mode.AUDFPRINT)
        return nothing
    }
    // A message for each song, or, without Discord, the console line of
    // each song that one would come with.
    const perSong = !env.WEBHOOK_URL || webhookStyleFor(queryFiles.length) === 'songs'
    let groups
    try { groups = await resultGroups() }
    catch(error){
        warning(t('could_not_parse_results', { audfprint: Mode.AUDFPRINT, error: error.message }), Mode.AUDFPRINT)
        return nothing
    }
    let unreadable = groups.unreadable

    // Who made each source pklz and who suggested it. null: the credits map
    // could not be read, and entries have no credits.
    const credits = statSync(consts.RESULTS_FILE).size > 0 ? await prepareCredits() : null
    const withCredits = Boolean(credits)
    // The legend heads the file of each song with --log verbose; compact
    // files are the entries alone.
    const legend = logStyle === 'verbose' ? logLegend(withCredits) : ''
    let looked = 0
    let found = 0
    // Entries whose credits miss who made the pklz or who suggested it (who
    // scraped it, for a ReverbNation pklz, whose rows suggest nothing).
    let missingCredits = 0
    const giveCredits = match => {
        if(!credits)
            return
        match.credit = credits.lookup({ pklzPath: match.source_pklz_path, pklzName: match.source_pklz, matchedFile: match.matched_file })
        looked += 1
        if(match.credit.found)
            found += 1
        const { credit } = match
        const missing = credit.reverbnation ? credit.scrapers.length === 0 : (credit.fingerprinters.length === 0 || credit.suggesters.length === 0)
        if(!credit.found || credit.possibly || missing)
            missingCredits += 1
    }

    const summary = []
    const searched = new Set()
    const spools = {
        songs: summaryOrder === 'song' ? new SongSpool('summary_songs') : null,
        strongest: summaryOrder === 'strongest' ? new MatchSpool('summary_strongest') : null,
        high: new SongSpool('summary_high'),
        low: new SongSpool('summary_low')
    }
    try {
        for(const file of groups.files){
            const group = await readGroup(file)
            unreadable += group.unreadable
            for(const [inputBasename, records] of group.songs){
                searched.add(inputBasename)
                const matches = records.map(record => matchOf(record, inputBasename)).sort(byAligned)
                const song = queryName(inputBasename)
                for(const match of matches)
                    giveCredits(match)
                // A file that can't be written costs that file: the song is still
                // counted and posted, and so are the songs after it.
                let logFile = `${inputBasename}.${Mode.AUDFPRINT}.txt`
                try { logFile = createMatchLog(inputBasename, matches, legend) }
                catch(error){ warning(t('result_log_write_failed', { mode: Mode.AUDFPRINT, file: inputBasename, error: error.message }), Mode.AUDFPRINT) }
                const high = matches.filter(match => MATCH_LABELS.has(match.confidence))
                if(high.length > 0 && spools.songs){
                    spools.songs.add(inputBasename, `--- [${Mode.AUDFPRINT}] ${cleanText(song)} ---\n`)
                    for(let start = 0; start < high.length; start += 1000)
                        spools.songs.add(inputBasename, `${buildMatchReport(high.slice(start, start + 1000))}${start + 1000 < high.length ? entrySeparator() : ''}`)
                    spools.songs.add(inputBasename, `\n${t('summary_song_count', { count: high.length, file: basename(logFile) })}\n`)
                }
                else if(spools.strongest)
                    for(const match of high)
                        spools.strongest.add(song, match, strongestEntry(song, match))
                for(const match of high)
                    spools.high.add(inputBasename, tsvRow(match))
                for(const match of matches.filter(match => match.confidence === 'borderline'))
                    spools.low.add(inputBasename, tsvRow(match))
                const best = pickSummaryMatch(matches)
                summary.push({ query: inputBasename, best: slimMatch(best) })
                if(!perSong)
                    continue
                if(high.length > 0){
                    const tempFile = join(consts.TEMP_FOLDER, `${inputBasename}.webhook.txt`)
                    // The attachment has every entry (and the legend with
                    // --log verbose), and is only sent when the message had
                    // to be cut. The message itself carries the entries alone:
                    // the legend would crowd out the matches inside 2000
                    // characters. It stays in the file of the song either way.
                    let attachment = tempFile
                    try { writeFileSync(tempFile, `${legend}${buildMatchReport(high)}`, 'utf-8') }
                    catch(error){
                        attachment = null
                        warning(t('report_attachment_write_failed', { file: inputBasename, error: error.message }), Mode.AUDFPRINT)
                    }
                    await sendMatchWebhook(env, Mode.AUDFPRINT, song,
                        buildMatchReport(high, { short: true }), attachment,
                        { announce: CONSOLE_LABELS.has(best.confidence), entries: logStyle === 'verbose' })
                    dropTemp(tempFile)
                }
                else
                    // Candidates came back, but none cleared the confidence
                    // bar: counted in the summary at the end.
                    await sendNoMatchWebhook(env, Mode.AUDFPRINT, song, gapNote)
            }
        }
        dropTemp(RESULT_GROUPS_FOLDER)
        if(unreadable > 0)
            warning(t('results_lines_unreadable', { count: unreadable, file: basename(consts.RESULTS_FILE) }), Mode.AUDFPRINT)

        // Inputs audfprint returned nothing at all for never appear in the
        // results file, so they would otherwise go unreported in both
        // directions.
        for(const afpt of queryFiles){
            const inputBasename = trimExtension(basename(afpt))
            if(searched.has(inputBasename))
                continue
            searched.add(inputBasename)
            summary.push({ query: inputBasename, best: null })
            if(perSong)
                await sendNoMatchWebhook(env, Mode.AUDFPRINT, queryName(inputBasename), gapNote)
        }
        if(credits && looked > 0)
            info(t('credits_lookup_done', { found, total: looked }), Mode.AUDFPRINT)

        if(!summaryFiles)
            startSummaryFiles({ modes: [Mode.AUDFPRINT], discord: Boolean(env.WEBHOOK_URL) })
        // A file that can't be added to (a table open in Excel, say) leaves the
        // others and the summary message as they are.
        const addTo = (file, add) => {
            try { add(file) }
            catch(error){ warning(t('summary_file_write_failed', { file: basename(file), error: error.message }), Mode.AUDFPRINT) }
        }
        addTo(summaryFiles.summary, file => {
            if(spools.songs)
                spools.songs.appendTo(file)
            else if(spools.strongest.count > 0){
                const fd = openSync(file, 'a')
                try {
                    let chunk = `--- [${Mode.AUDFPRINT}] ${t('summary_strongest_title', { count: spools.strongest.count })} ---\n`
                    spools.strongest.order().forEach((index, at) => {
                        chunk += `${at > 0 ? entrySeparator() : ''}${spools.strongest.entry(index)}`
                        if(chunk.length >= SUMMARY_CHUNK_BYTES){
                            writeFileSync(fd, chunk)
                            chunk = ''
                        }
                    })
                    writeFileSync(fd, chunk)
                }
                finally {
                    closeSync(fd)
                }
            }
            appendSummary(summaryCoverage(unsearched, summary))
        })
        addTo(summaryFiles.high, file => spools.high.appendTo(file))
        addTo(summaryFiles.low, file => spools.low.appendTo(file))
        const total = summary.length
        if(!perSong)
            await sendSummaryWebhook(env, summary, total)
        // The sheet is only downloaded when asked: say how, now that it might help.
        if(missingCredits > 0)
            info(t('credits_update_hint', { count: missingCredits, launcher: UPDATE_LAUNCHER }), Mode.AUDFPRINT)
        return {
            songs: summary.sort((a, b) => a.query < b.query ? -1 : a.query > b.query ? 1 : 0),
            total,
            files: summaryFiles
        }
    }
    finally {
        for(const spool of Object.values(spools))
            spool?.remove()
    }
}

// Shards audfprint.js could not search (corrupt/truncated .pklz, out of memory,
// deleted mid-run). The run still completes without them, so they are
// reported with a warning: "no match" means less when part of the database
// was never searched.
// Returns the lines of temp/_failed_pklzs.txt: path, tab, reason.
async function reportFailedShards(env, pklzCount){
    let lines = []
    try { lines = readFileSync(FAILED_PKLZS_FILE, 'utf-8').split('\n').filter(line => line.trim() !== '') }
    catch { return [] }
    if(lines.length === 0)
        return []
    warning(t('failed_shards_header', { count: lines.length, total: pklzCount }), Mode.AUDFPRINT)
    for(const line of lines.slice(0, 20)){
        const [path, reason] = line.split('\t')
        warning(t('failed_shard_line', { path, reason: reason || t('unknown_error') }), Mode.AUDFPRINT)
    }
    if(lines.length > 20)
        warning(t('failed_shards_more', { count: lines.length - 20, file: FAILED_PKLZS_FILE }), Mode.AUDFPRINT)
    // An out-of-memory shard does not stop the run, which carries on without
    // it, so the advice for it comes from here.
    const outOfMemory = lines.some(line => /MemoryError|Unable to allocate/i.test(line))
    if(outOfMemory)
        warning(t('failed_shards_oom_hint'), Mode.AUDFPRINT)
    const listing = lines.map(line => {
        const [path, reason] = line.split('\t')
        return t('failed_shard_line', { path: basename(path), reason: reason || t('unknown_error') }).trimStart()
    }).join('\n')
    const { content, truncated } = codeBlockMessage(escapeMarkdown(t('failed_shards_webhook', {
        mode: Mode.AUDFPRINT,
        count: lines.length,
        reason: t(outOfMemory ? 'failed_shards_reason_oom' : 'failed_shards_reason_corrupt')
    })), listing)
    if(env.WEBHOOK_URL){
        if(!await postInTurn(env.WEBHOOK_URL, content, truncated ? FAILED_PKLZS_FILE : null))
            warning(t('failed_shards_webhook_failed'), Mode.AUDFPRINT)
    }
    return lines
}

// The end of the report: the songs whose best candidate is very strong or
// strong (CONSOLE_LABELS), by name, then how many songs got each of the
// other answers, then where every match and borderline candidate is.
function summaryDescription(best){
    return t('summary_description', {
        aligned: best.aligned_hashes,
        cons: best.consistency_pct.toFixed(2),
        file: best.matched_basename,
        pklz: best.source_pklz
    })
}

function printAudfprintSummary({ songs, total, files }){
    if(total === 0)
        return
    const shown = songs.filter(({ best }) => CONSOLE_LABELS.has(best?.confidence))
    info(t('audfprint_summary_header', { shown: shown.length, total }), Mode.AUDFPRINT)
    for(const { query, best } of shown)
        success(t('confident_match', { query, confidence: labelText(best.confidence).toUpperCase(), description: summaryDescription(best) }), Mode.AUDFPRINT)
    const songsWith = test => songs.filter(({ best }) => test(best)).length
    info(t('audfprint_summary_tally', {
        probable: songsWith(best => best?.confidence === 'probable'),
        borderline: songsWith(best => best?.confidence === 'borderline'),
        weak: songsWith(best => best !== null && best.confidence === null),
        silent: songsWith(best => best === null)
    }), Mode.AUDFPRINT)
    if(files)
        info(t('audfprint_summary_files', { summary: basename(files.summary), high: basename(files.high), low: basename(files.low) }), Mode.AUDFPRINT)
}

/* ---------------------------------------------------------------------------
 * Database consolidation (--merge)
 * ------------------------------------------------------------------------ */

// Resolves { ok, dropped, sources }. dropped is the % of hashes the merged
// table lost to full buckets, from the WZS-EVENT line audfprint writes when it
// saves (libs/audfprint/hash_table.py; its "Saved fprints ... (x% dropped)"
// message is in the run's language). An audfprint without events still has
// its English line read. sources: which tracks each database file brought in
// (for the credits, utils/credits.js).
function runMergeShard(env, shardPath, listFile){
    return new Promise(resolve => {
        const { exe, preArgs } = splitCommand(env.PYTHON_COMMAND)
        const child = spawn(exe, [
            ...preArgs,
            consts.AUDFPRINT_PROGRAM,
            'newmerge',
            '--dbase', shardPath,
            '--list',
            listFile
        ], { windowsHide: true, ...withEvents() })
        const stderrTail = []
        const sources = []
        let dropped = null
        let droppedFromEvent = false
        readline.createInterface({ input: child.stdout }).on('line', line => {
            if(line.trim() === '')
                return
            const [event] = parseEvents(line)
            if(event){
                if(event.event === 'saved' && typeof event.dropped === 'number' && Number.isFinite(event.dropped)){
                    dropped = event.dropped
                    droppedFromEvent = true
                }
                else if(event.event === 'merge_source' && typeof event.pklz === 'string' && Array.isArray(event.names))
                    sources.push({ pklz: event.pklz, names: event.names })
                return
            }
            info(`  ${line.trim()}`, Mode.AUDFPRINT)
            const saved = line.match(/^Saved fprints .*\(([\d.]+)% dropped\)/)
            if(saved && !droppedFromEvent)
                dropped = parseFloat(saved[1])
        })
        readline.createInterface({ input: child.stderr }).on('line', line => {
            if(line.trim() === '')
                return
            stderrTail.push(line.trim())
            if(stderrTail.length > 20)
                stderrTail.shift()
        })
        child.on('error', error => {
            warning(t('shard_launch_failed', { error: error.message }), Mode.AUDFPRINT)
            resolve({ ok: false, dropped, sources })
        })
        child.on('close', code => {
            if(code === 0)
                return resolve({ ok: true, dropped, sources })
            warning(t('shard_merge_failed', { code }), Mode.AUDFPRINT)
            if(stderrTail.length > 0)
                warning(t('shard_last_output', { output: stderrTail.join('\n') }), Mode.AUDFPRINT)
            resolve({ ok: false, dropped, sources })
        })
    })
}

async function mergeDatabase(env, folderArg, shardFilesArg, maxDroppedArg){
    const maxDropped = (!isNaN(maxDroppedArg) && maxDroppedArg >= 0) ? Number(maxDroppedArg) : DEFAULT_MERGE_MAX_DROPPED
    const found = searchFolder(folderArg)
    // Previous merge output is left out, so re-running does not double-count.
    const pklzFiles = fetchFingerprints(found.path, { skipMerged: true })
    if(pklzFiles.length === 0)
        exit(t('no_pklz_files_to_merge', { folder: found.path }), Mode.AUDFPRINT)
    const perShard = (!isNaN(shardFilesArg) && shardFilesArg > 0) ? Math.floor(shardFilesArg) : DEFAULT_MERGE_SHARD_FILES
    // Next to the folder it merges: "genres/indie-rock" -> "genres/indie-rock__merged".
    const mergedParts = found.parts.length > 0 ? [...found.parts.slice(0, -1), `${found.parts[found.parts.length - 1]}__merged`] : ['all__merged']
    const mergedName = mergedParts.join('/')
    const outDir = join(consts.DATABASE_FOLDER, ...mergedParts)
    if(!existsSync(outDir))
        mkdirSync(outDir, { recursive: true })

    info(t('merging_pklz_info', { count: pklzFiles.length, perShard }), Mode.AUDFPRINT)
    info(t('merge_why_it_helps'), Mode.AUDFPRINT)
    warning(t('merge_capacity_warning', { maxDropped }), Mode.AUDFPRINT)

    const startedAt = Date.now()
    let merged = 0
    let failed = 0
    let rejected = 0
    let shardIndex = 0
    for(let start = 0; start < pklzFiles.length; start += perShard){
        shardIndex += 1
        const shard = pklzFiles.slice(start, start + perShard)
        const shardName = `merged-${String(shardIndex).padStart(3, '0')}.pklz`
        const shardPath = join(outDir, shardName)
        const listFile = join(consts.TEMP_FOLDER, `merge-shard-${shardIndex}.txt`)
        writeFileSync(listFile, shard.join('\n'))
        info(t('merging_shard_progress', { index: shardIndex, total: Math.ceil(pklzFiles.length / perShard), count: shard.length, name: shardName }), Mode.AUDFPRINT)
        // One left by an earlier merge would describe another shard.
        try { unlinkSync(mergeSourcesFile(shardPath)) } catch { /* none */ }
        const { ok, dropped, sources } = await runMergeShard(env, shardPath, listFile)
        if(!ok)
            failed += 1
        else if(dropped === null || dropped > maxDropped){
            // A lossy shard searches faster and finds less. Not worth keeping.
            rejected += 1
            try { unlinkSync(shardPath) } catch { /* best effort */ }
            warning(t('shard_discarded', { index: shardIndex, share: dropped === null ? t('dropped_unknown_share') : `${dropped}%`, limit: maxDropped }), Mode.AUDFPRINT)
        }
        else {
            merged += 1
            // Which pklz each track came from, for the credits. Without it the
            // shard still works; its matches just get fewer credits.
            if(sources.length > 0)
                try { writeMergeSources(shardPath, sources, consts.DATABASE_FOLDER) } catch { /* best effort */ }
        }
        try { unlinkSync(listFile) } catch { /* best effort */ }
    }

    info(t('merge_finished', {
        duration: formatSeconds(Date.now() - startedAt),
        merged,
        rejectedSuffix: rejected > 0 ? t('merge_rejected_suffix', { count: rejected }) : '',
        failedSuffix: failed > 0 ? t('merge_failed_suffix', { count: failed }) : '',
        name: mergedName
    }), Mode.AUDFPRINT)
    if(merged > 0){
        success(t('merge_usage_hint', { audfprint: Mode.AUDFPRINT, name: mergedName }), Mode.AUDFPRINT)
        warning(t('merge_whole_database_note'), Mode.AUDFPRINT)
    }
    if(failed > 0 || rejected > 0)
        warning(t('merge_failed_shards_skipped'), Mode.AUDFPRINT)
}

/* ---------------------------------------------------------------------------
 * Other search modes
 * ------------------------------------------------------------------------ */

// The line of a failed program's error output that says what went wrong. The
// last line often doesn't: a Node.js script that crashed ends with its
// version, and when fpcalc's workers are stopped after one failed, what they
// print comes after the error. FFmpeg, Node.js and Python name their errors
// "Error", "TypeError: ...", "ValueError: ..." and so on, Python's packages
// with where they come from ("aiohttp.client_exceptions.ClientConnectorError").
const ERROR_LINE = /^(\[[^\]]*\]\s*)?(\w+\.)*\w*(Error|Exception)\b/
function toolError(error){
    // FFmpeg starts its lines with a tag like "[in#0 @ 0x55d0c1a2b3c0] ", left out.
    const lines = String(error?.stderr || error?.message || error).split('\n').map(line => line.trim().replace(/^\[[^\]]* @ 0x[0-9a-f]+\]\s*/i, '')).filter(Boolean)
    return lines.find(line => ERROR_LINE.test(line))
        || lines.filter(line => !/^Node\.js v\d/.test(line)).pop()
        || String(error?.message || error)
}

// The modes that got an answer for each input file, by its name without the
// extension, in lower case: "song.flac", its start cut by --trim and its
// fingerprint all stand for it. A mode answers with a match or with no
// match; an error, a search cut short or a mode stopped for the run is no
// answer.
const answers = new Map()

// files is one file or a list of them (all the queries of an Audfprint
// search, which can be tens of thousands of .afpt files), and ANSWERS_FILE is
// written once per call.
function noteAnswer(files, mode){
    for(const file of [files].flat()){
        const name = trimExtension(basename(file)).toLowerCase()
        answers.set(name, new Set([...(answers.get(name) || []), mode]))
    }
    const saved = Object.fromEntries([...answers].map(([key, modes]) => [key, [...modes]]))
    try { writeFileSync(ANSWERS_FILE, JSON.stringify(saved), 'utf-8') }
    catch { /* only --move-searched after --resume depends on it */ }
}

const answersFor = file => answers.get(trimExtension(basename(file)).toLowerCase()) || new Set()

// Written in the results folder whatever MusicBrainz finds: one line per song,
// and every answer from AcoustID as it came.
const MUSICBRAINZ_ACTIVITY_LOG = '_musicbrainz_activity.jsonl'
const MUSICBRAINZ_DEBUG_LOG = '_musicbrainz_debug.jsonl'

// Set when AcoustID has turned down every key: the rest of the run skips
// MusicBrainz.
let musicbrainzStopped = false
// The key of ACOUSTID_KEY the next song starts with: the one the last song
// ended with, or the first after a song no key could answer (see
// scripts/musicbrainz.js).
let musicbrainzKeyIndex = 0

// A line of scripts/musicbrainz.js shown as it comes: how many lookups the
// search makes at most, how many are done, a key AcoustID turned down, left
// out for the rest of the run, or a switch to the next key. A key shows only
// as its last 4 characters: the terminal's text may be pasted into a bug
// report.
function announceMusicbrainz(env, line, file){
    if(!['{"plan"', '{"progress"', '{"dropped"', '{"switched"'].some(start => line.startsWith(start)))
        return
    let entry
    try { entry = JSON.parse(line) }
    catch { return }
    if(entry.plan){
        const { searches, fingerprints, extension, durations, min, max, interval } = entry.plan
        info(t('musicbrainz_plan', { file, searches, fingerprints, extension, durations, min, max, time: formatSeconds(searches * interval * 1000) }), Mode.MUSICBRAINZ)
        return
    }
    if(entry.progress){
        info(t('musicbrainz_progress', { file, done: entry.progress.done, searches: entry.progress.searches, time: formatSeconds(entry.progress.left * 1000) }), Mode.MUSICBRAINZ)
        return
    }
    if(entry.switched){
        warning(t('acoustid_key_switch', { file, error: entry.switched.error, from: entry.switched.from, to: entry.switched.to }), Mode.MUSICBRAINZ)
        return
    }
    env.ACOUSTID_KEY = acoustidKeys(env.ACOUSTID_KEY).filter(key => key !== entry.dropped).join(',')
    process.env.ACOUSTID_KEY = env.ACOUSTID_KEY
    if(entry.left > 0)
        warning(t('acoustid_key_dropped', { key: maskKey(entry.dropped), count: entry.left }), Mode.MUSICBRAINZ)
    else
        warning(t('acoustid_key_rejected', { key: maskKey(entry.dropped) }), Mode.MUSICBRAINZ)
}

// The milliseconds between two lookups, as the last song left them: AcoustID can
// ask for fewer (0 before the first song: the script's own).
let musicbrainzInterval = 0

// The fingerprints of a song, for scripts/musicbrainz.js, in temp/<name>.json.
// Those of the next song are made while AcoustID is asked about this one.
const fingerprintsAhead = new Map()
function fingerprintSong(env, file, extension){
    const ahead = fingerprintsAhead.get(file)
    fingerprintsAhead.delete(file)
    // "--name=value", not "--name value": yargs takes a value that starts
    // with "-" for an option of its own, so an input file whose name starts
    // with one ("-abc.mp3") would arrive as --file true and crash the script.
    return ahead || runTool(env.NODE_COMMAND, [consts.FPCALC_SCRIPT, `--file=${file}`, `--extension=${extension}`])
}

function fingerprintAhead(env, file, next, extension){
    // Two songs with one name ("a.mp3" and "a.flac") have one file in temp/.
    const name = path => trimExtension(basename(path)).toLowerCase()
    if(!next || name(next) === name(file))
        return
    const ahead = fingerprintSong(env, next, extension)
    ahead.catch(() => { /* said when it is this song's turn */ })
    fingerprintsAhead.set(next, ahead)
}

// next: the song after this one, if there is one.
async function musicbrainz(env, file, extension, duration, next){
    const fileBasename = basename(file)
    const searched = { file: fileBasename, extension: Number(extension), durations: duration }
    try {
        await fingerprintSong(env, file, extension)
        fingerprintAhead(env, file, next, extension)
        const answer = await scriptAnswer(runToolLines(env.NODE_COMMAND, [consts.MUSICBRAINZ_SCRIPT, `--file=${fileBasename}`, `--duration=${duration}`,
            `--min-score=${MUSICBRAINZ_MIN_SCORE}`, `--key-index=${musicbrainzKeyIndex}`, `--interval=${musicbrainzInterval}`, `--log=${searchLog(MUSICBRAINZ_DEBUG_LOG)}`],
        line => announceMusicbrainz(env, line, fileBasename)), 'matches')
        musicbrainzKeyIndex = answer.keyIndex
        musicbrainzInterval = answer.interval
        if(answer.noKeysLeft)
            musicbrainzStopped = true
        const found = answer.matches.length > 0
        // Nothing answered, or the search stopped before every lookup was
        // made: not the same as nothing found.
        const allFailed = answer.failed === answer.searches && (answer.searches > 0 || Boolean(answer.lastError))
        const unfinished = !found && (allFailed || answer.cutShort !== null || answer.noKeysLeft)
        appendLogLine(searchLog(MUSICBRAINZ_ACTIVITY_LOG), {
            ...searched,
            key: answer.keysUsed.length === 1 ? answer.keysUsed[0] : answer.keysUsed,
            resultStatus: unfinished ? 'error' : found ? 'found' : 'not_found',
            searches: answer.searches,
            requests: answer.requests,
            failed: answer.failed,
            lastError: answer.lastError,
            ...(answer.cutShort ? { cutShort: answer.cutShort } : {}),
            matches: answer.matches.map(match => ({ ...match, link: `${consts.ACOUSTID_TRACK_ENDPOINT}/${match.trackId}` })),
            belowMinimum: answer.belowMinimum
        })
        if(found || (!unfinished && answer.failed === 0))
            noteAnswer(file, Mode.MUSICBRAINZ)
        if(found){
            const results = answer.matches.map(result => `[${result.score}% | EXT-${result.extension} | DUR-${result.duration}]: ${consts.ACOUSTID_TRACK_ENDPOINT}/${result.trackId}`)
            const resultsFile = createResultsLog(trimExtension(fileBasename), Mode.MUSICBRAINZ, `${results.join('\n')}\n`)
            summaryModeAnswer(Mode.MUSICBRAINZ, fileBasename, results.join('\n'), resultsFile)
            await sendMatchWebhook(env, Mode.MUSICBRAINZ, fileBasename, results.join('\n'), resultsFile)
            return
        }
        // With no key left, the message about the last one says so. A search
        // AcoustID did not fully answer is not the same as a clean "nothing
        // matched", so it does not get a no-match webhook.
        if(answer.noKeysLeft)
            return
        if(answer.cutShort === 'keys'){
            warning(t('musicbrainz_every_key_failed', { file: fileBasename, error: answer.lastError }), Mode.MUSICBRAINZ)
            return
        }
        if(allFailed){
            warning(t('search_failed', { mode: Mode.MUSICBRAINZ, file: fileBasename, error: answer.lastError }), Mode.MUSICBRAINZ)
            return
        }
        if(answer.cutShort === 'errors'){
            warning(t('musicbrainz_cut_short', { file: fileBasename, searches: answer.searches, error: answer.lastError }), Mode.MUSICBRAINZ)
            return
        }
        if(answer.failed > 0)
            warning(t('musicbrainz_some_failed', { failed: answer.failed, searches: answer.searches, file: fileBasename, error: answer.lastError }), Mode.MUSICBRAINZ)
        if(answer.belowMinimum.length > 0){
            const best = Math.max(...answer.belowMinimum.map(result => Number(result.score)))
            info(t('musicbrainz_below_minimum', { file: fileBasename, min: MUSICBRAINZ_MIN_SCORE, score: best.toFixed(2) }), Mode.MUSICBRAINZ)
        }
        empty(t('no_match_found', { file: fileBasename, mode: Mode.MUSICBRAINZ }), Mode.MUSICBRAINZ)
        await sendNoMatchWebhook(env, Mode.MUSICBRAINZ, fileBasename)
    }
    catch(error){
        const reason = toolError(error)
        appendLogLine(searchLog(MUSICBRAINZ_ACTIVITY_LOG), { ...searched, resultStatus: 'error', error: reason })
        warning(t('search_failed', { mode: Mode.MUSICBRAINZ, file: fileBasename, error: reason }), Mode.MUSICBRAINZ)
    }
}

// Written in the results folder whatever Audiotag finds: one line per song,
// and every answer from Audiotag's server as it came.
const AUDIOTAG_ACTIVITY_LOG = '_audiotag_activity.jsonl'
const AUDIOTAG_DEBUG_LOG = '_audiotag_debug.jsonl'

const AUDIOTAG_ERROR_MESSAGES = {
    TOO_SHORT: 'audiotag_error_too_short',
    BAD_AUDIO: 'audiotag_error_bad_audio',
    SERVER: 'audiotag_error_server',
    TOKEN: 'audiotag_error_token'
}

// AUDIOTAG_KEY holds one key or several, used one at a time: the search
// starts with the key at audiotagKeyIndex and keeps it while it can search.
// A key Audiotag turns down, or whose account has no credit left, is left out
// for the rest of the run, since every later song would get the same answer.
// Set when no key is left: the rest of the run skips Audiotag.
let audiotagStopped = false
// The key the next song starts with: the one the last song ended with, or the
// first after a song no key could search.
let audiotagKeyIndex = 0
// Errors about the key, and errors about the file, which another key would
// get too. Any other error, or no result in time, moves the song on to the
// next key.
const AUDIOTAG_KEY_ERRORS = new Set(['NO_CREDIT', 'KEY_REJECTED'])
const AUDIOTAG_FILE_ERRORS = new Set(['TOO_SHORT', 'BAD_AUDIO'])

function searchLog(name){
    try { mkdirSync(RESULTS_FOLDER, { recursive: true }) }
    catch { /* appendLogLine leaves out what it can't write */ }
    return join(RESULTS_FOLDER, name)
}

// Audiotag's server turns down uploads over 2 MiB: "no file received", and
// "invalid command or parameter" over 8 MiB. Its engine listens to every song
// as 16-bit 8 kHz mono (section 4.3 of its API documentation) and converts
// whatever it gets into that, so a song is sent in that format, as lossless
// FLAC, with as many of the first AUDIOTAG_SECONDS seconds as fit. An MP3
// under the limit is sent as it is. A song shorter than
// AUDIOTAG_MIN_SECONDS (15 by default) is played over until it lasts that
// long: Audiotag turns down clips that are too short. The free seconds of the
// account go down by what it is sent.
const AUDIOTAG_UPLOAD_FOLDER = join(consts.TEMP_FOLDER, 'audiotag')
const AUDIOTAG_MAX_UPLOAD = 2000000 // bytes, a little under 2 MiB
const AUDIOTAG_NATIVE = ['-map', '0:a:0', '-vn', '-ac', '1', '-ar', '8000', '-sample_fmt', 's16', '-c:a', 'flac', '-compression_level', '12']

// How many songs each key has searched, kept across searches for the pause,
// since one search has at most 30 songs. Keys are stored as a hash.
const AUDIOTAG_USAGE_FILE = join(consts.LOGS_FOLDER, '_audiotag_usage.json')

let audiotagSettings = null
let audiotagSearched = 0

function wholeNumber(value, min, max){
    const text = value === undefined || value === null ? null : String(value).trim()
    const number = Number(text)
    return { text, valid: text !== null && text !== '' && Number.isInteger(number) && number >= min && number <= max, number }
}

// Each setting comes from its option when the command has one (the name in
// lower case with dashes: --audiotag-seconds for AUDIOTAG_SECONDS), otherwise
// from .env, otherwise its default. A value of .env that cannot be used is
// reported when the option does not take its place.
function readAudiotagSettings(env, { report = false } = {}){
    const settings = {}
    for(const [name, { fallback, min, max }] of Object.entries(AUDIOTAG_SETTINGS)){
        const fromEnv = wholeNumber(env[name], min, max)
        const option = name.toLowerCase().replace(/_/g, '-')
        const fromOption = wholeNumber(argv[option], min, max)
        if(report && fromEnv.text && !fromEnv.valid && !fromOption.valid)
            warning(t('env_number_invalid', { name, value: fromEnv.text, min, max, fallback }), Mode.AUDIOTAG)
        const base = fromEnv.valid ? fromEnv.number : fallback
        if(report && fromOption.text !== null && !fromOption.valid)
            warning(t('option_number_invalid', { option, value: fromOption.text, min, max, fallback: base }), Mode.AUDIOTAG)
        settings[name] = fromOption.valid ? fromOption.number : base
    }
    settings.AUDIOTAG_COOLDOWN_MAX = Math.max(settings.AUDIOTAG_COOLDOWN_MIN, settings.AUDIOTAG_COOLDOWN_MAX)
    return settings
}

const audiotagKeyId = key => crypto.createHash('sha256').update(String(key)).digest('hex').slice(0, 16)

function readAudiotagUsage(){
    try { return JSON.parse(readFileSync(AUDIOTAG_USAGE_FILE, 'utf-8')) || {} }
    catch { return {} }
}

function audiotagSongsSearched(key){
    return Number(readAudiotagUsage()[audiotagKeyId(key)]?.songs) || 0
}

function countAudiotagSong(key){
    const usage = readAudiotagUsage()
    const id = audiotagKeyId(key)
    usage[id] = { songs: (Number(usage[id]?.songs) || 0) + 1 }
    try { writeFileSync(AUDIOTAG_USAGE_FILE, `${JSON.stringify(usage, null, 2)}\n`, 'utf-8') }
    catch { /* the pause only depends on it */ }
}

async function spreadAudiotagSearches(key, settings){
    if(audiotagSearched > 0){
        const { AUDIOTAG_COOLDOWN_MIN: low, AUDIOTAG_COOLDOWN_MAX: high } = settings
        const wait = low + Math.random() * (high - low)
        if(wait > 0)
            await sleep(wait)
    }
    const songs = audiotagSongsSearched(key)
    if(settings.AUDIOTAG_PAUSE_AFTER > 0 && songs > 0 && songs % settings.AUDIOTAG_PAUSE_AFTER === 0){
        info(t('audiotag_pause', { count: songs, key: maskKey(key), seconds: settings.AUDIOTAG_PAUSE_SECONDS }), Mode.AUDIOTAG)
        await sleep(settings.AUDIOTAG_PAUSE_SECONDS)
    }
}

function ffmpegDuration(text){
    const match = String(text || '').match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/)
    return match ? Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]) : null
}

// The length of the song in seconds (null when FFmpeg cannot tell), and
// whether it holds MP3 audio. FFmpeg reads the length from the file's
// header, which is not always the length of its audio: a format that has
// none there, like raw AAC (.aac), only gets an estimate from its bitrate,
// and the start of a FLAC cut by --trim keeps the length of the whole song.
// Those are decoded to measure them.
async function probeAudio(env, file){
    let text
    // With no output file FFmpeg only describes the input, and exits with an error.
    try { text = (await runTool(env.FFMPEG_COMMAND, ['-nostdin', '-hide_banner', ...songInput(file)])).stderr }
    catch(error){ text = error.stderr }
    text = String(text || '')
    const mp3 = /Input #0, mp3,/.test(text)
    const cut = resolve(dirname(file)) === resolve(consts.PROCESSED_FOLDER)
    if(!cut && !/Estimating duration from bitrate/i.test(text))
        return { duration: ffmpegDuration(text), mp3 }
    try {
        const { stderr } = await runTool(env.FFMPEG_COMMAND, ['-nostdin', '-hide_banner', ...songInput(file), '-map', '0:a:0', '-f', 'null', '-'])
        const last = [...String(stderr).matchAll(/time=\s*(\d+):(\d+):(\d+(?:\.\d+)?)/g)].pop()
        if(last)
            return { duration: Number(last[1]) * 3600 + Number(last[2]) * 60 + Number(last[3]), mp3 }
    }
    catch { /* the header is all there is */ }
    return { duration: ffmpegDuration(text), mp3 }
}

async function audiotagUpload(env, file, settings){
    const { AUDIOTAG_SECONDS: seconds, AUDIOTAG_MIN_SECONDS: shortest } = settings
    const { duration, mp3 } = await probeAudio(env, file)
    const looped = duration !== null && duration < shortest
    const whole = Math.min(seconds, Math.ceil(duration ?? seconds))
    // Audiotag tells the format by the extension, so an MP3 goes as it is only
    // when its name says so.
    if(!looped && mp3 && extname(file).toLowerCase() === '.mp3' && statSync(file).size <= AUDIOTAG_MAX_UPLOAD)
        return { upload: file, duration, looped, sent: whole }
    mkdirSync(AUDIOTAG_UPLOAD_FOLDER, { recursive: true })
    const upload = join(AUDIOTAG_UPLOAD_FOLDER, `${trimExtension(basename(file))}.flac`)
    const encode = length => runTool(env.FFMPEG_COMMAND, ['-nostdin', '-hide_banner', '-loglevel', 'error',
        ...(looped ? ['-stream_loop', '-1'] : []), ...songInput(file), '-t', String(length), ...AUDIOTAG_NATIVE, '-y', upload])
    let sent = looped ? shortest : whole
    // A song played over gets a second more than is searched: resampling it
    // leaves the copy a few hundredths of a second short.
    const extra = looped ? 1 : 0
    await encode(sent + extra)
    // Noisy audio packs worse, so the seconds that fit are worked out from the
    // size of the first try, a little on the safe side.
    for(let tries = 0; tries < 3 && statSync(upload).size > AUDIOTAG_MAX_UPLOAD; tries++){
        sent = Math.max(shortest, Math.floor(sent * AUDIOTAG_MAX_UPLOAD / statSync(upload).size * 0.98))
        await encode(sent + extra)
    }
    return { upload, duration, looped, sent }
}

async function showAudiotagAccount(env){
    audiotagSettings = readAudiotagSettings(env, { report: true })
    const seconds = audiotagSettings.AUDIOTAG_SECONDS
    for(const key of audiotagKeys(env.AUDIOTAG_KEY)){
        const stat = await getAudiotagStat(key, searchLog(AUDIOTAG_DEBUG_LOG))
        if(!stat)
            continue
        const free = Number(stat.identification_free_sec_remainder)
        info(t('audiotag_account', {
            key: maskKey(key),
            credits: stat.current_credit_balance ?? '?',
            free: Number.isFinite(free) ? free : '?',
            songs: Number.isFinite(free) ? Math.floor(free / seconds) : '?',
            seconds,
            queries: stat.queries_count ?? '?'
        }), Mode.AUDIOTAG)
    }
}

// The message for a search with no match and no answer either: an error, or
// no result in time.
function audiotagFailure(response, file){
    if(response.status === 'timeout')
        warning(t('audiotag_timeout', { file }), Mode.AUDIOTAG)
    else
        warning(t(AUDIOTAG_ERROR_MESSAGES[response.errorGroup] || 'audiotag_error_unknown', { file, error: response.rawError || '' }), Mode.AUDIOTAG)
}

async function audiotag(env, file){
    const fileBasename = basename(file)
    let upload = null
    try {
        const settings = audiotagSettings || readAudiotagSettings(env)
        const prepared = await audiotagUpload(env, file, settings)
        upload = prepared.upload
        if(prepared.looped)
            info(t('audiotag_looped', { file: fileBasename, duration: prepared.duration.toFixed(1), seconds: settings.AUDIOTAG_MIN_SECONDS }), Mode.AUDIOTAG)
        // The keys that could not search the song, as the activity log shows
        // them, and how many of those failed one after the other.
        const failedKeys = []
        let failedInARow = 0
        let everyKeyFailed = false
        let key = null
        let response = null
        while(true){
            const keys = audiotagKeys(env.AUDIOTAG_KEY)
            if(keys.length === 0){
                audiotagStopped = true
                break
            }
            audiotagKeyIndex = Math.min(audiotagKeyIndex, keys.length - 1)
            key = keys[audiotagKeyIndex]
            await spreadAudiotagSearches(key, settings)
            audiotagSearched += 1
            response = await searchWithAudiotag(key, upload, { logFile: searchLog(AUDIOTAG_DEBUG_LOG), seconds: prepared.sent })
            countAudiotagSong(key)
            if(response.status === 'found' || response.status === 'not_found')
                break
            const failure = { key: maskKey(key), resultStatus: response.status, errorCode: response.errorGroup, rawError: response.rawError }
            if(AUDIOTAG_KEY_ERRORS.has(response.errorGroup)){
                failedKeys.push(failure)
                const left = keys.filter(other => other !== key)
                env.AUDIOTAG_KEY = left.join(',')
                audiotagKeyIndex = left.length > 0 ? audiotagKeyIndex % left.length : 0
                const noCredit = response.errorGroup === 'NO_CREDIT'
                if(left.length > 0)
                    warning(t(noCredit ? 'audiotag_no_credit_dropped' : 'audiotag_key_dropped', { key: maskKey(key), error: response.rawError, count: left.length }), Mode.AUDIOTAG)
                else
                    warning(t(noCredit ? 'audiotag_no_credit' : 'audiotag_key_rejected', { key: maskKey(key), error: response.rawError }), Mode.AUDIOTAG)
                continue
            }
            if(AUDIOTAG_FILE_ERRORS.has(response.errorGroup))
                break
            if(keys.length > 1 && failedInARow + 1 < keys.length){
                failedKeys.push(failure)
                failedInARow += 1
                const next = (audiotagKeyIndex + 1) % keys.length
                if(response.status === 'timeout')
                    warning(t('audiotag_key_switch_timeout', { file: fileBasename, from: maskKey(key), to: maskKey(keys[next]) }), Mode.AUDIOTAG)
                else
                    warning(t('audiotag_key_switch', { file: fileBasename, from: maskKey(key), to: maskKey(keys[next]), error: response.rawError || '' }), Mode.AUDIOTAG)
                audiotagKeyIndex = next
                continue
            }
            everyKeyFailed = keys.length > 1
            if(everyKeyFailed)
                audiotagKeyIndex = 0
            break
        }
        appendLogLine(searchLog(AUDIOTAG_ACTIVITY_LOG), {
            file: fileBasename,
            key: audiotagStopped ? null : maskKey(key),
            durationSeconds: prepared.duration,
            sentSeconds: prepared.sent,
            sentFile: { format: extname(upload).slice(1).toLowerCase(), bytes: statSync(upload).size },
            looped: prepared.looped,
            resultStatus: audiotagStopped ? 'error' : response.status,
            errorCode: audiotagStopped ? null : response.errorGroup,
            rawError: audiotagStopped ? null : response.rawError,
            match: audiotagStopped ? null : response.match,
            ...(failedKeys.length > 0 ? { failedKeys } : {})
        })
        // With no key left, the message about the last one says so. A failed
        // search is not the same as a clean "nothing matched", so it does not
        // get a no-match webhook.
        if(audiotagStopped)
            return
        if(response.status === 'found' || response.status === 'not_found')
            noteAnswer(file, Mode.AUDIOTAG)
        if(response.match){
            const resultsFile = createResultsLog(trimExtension(fileBasename), Mode.AUDIOTAG, `${JSON.stringify(response.match)}\n`)
            summaryModeAnswer(Mode.AUDIOTAG, fileBasename, JSON.stringify(response.match, null, 2), resultsFile)
            // Pretty-printed for the message: one long JSON line is unreadable
            // in a code block, and the raw form is still what hits the log.
            await sendMatchWebhook(env, Mode.AUDIOTAG, fileBasename,
                JSON.stringify(response.match, null, 2), resultsFile)
        }
        else if(response.status === 'error' || response.status === 'timeout'){
            audiotagFailure(response, fileBasename)
            if(everyKeyFailed)
                warning(t('audiotag_every_key_failed', { file: fileBasename }), Mode.AUDIOTAG)
        }
        else {
            empty(t('no_match_found', { file: fileBasename, mode: Mode.AUDIOTAG }), Mode.AUDIOTAG)
            await sendNoMatchWebhook(env, Mode.AUDIOTAG, fileBasename)
        }
    }
    catch(error){
        warning(t('search_failed', { mode: Mode.AUDIOTAG, file: fileBasename, error: toolError(error) }), Mode.AUDIOTAG)
    }
    finally {
        if(upload && upload !== file)
            dropTemp(upload)
    }
}

// scripts/shazam.py reads a 16 kHz mono WAV, cuts it into 12-second windows
// and answers with one line of JSON at the end, after a line for each pause
// and each long wait it makes (see announceShazam).
const SHAZAM_FOLDER = join(consts.TEMP_FOLDER, 'shazam')
const SHAZAM_WINDOW_SECONDS = 12

// Like Audiotag's: one line per song with what every window got, and every
// answer from Shazam's server as it came.
const SHAZAM_ACTIVITY_LOG = '_shazam_activity.jsonl'
const SHAZAM_DEBUG_LOG = '_shazam_debug.jsonl'

// Set when Shazam still limits the searches or
// gives no answer after every pause: every later song would fail the same way.
let shazamStopped = false
let shazamSettings = null

// Each setting comes from its option when the command has one
// (--shazam-max-windows for SHAZAM_MAX_WINDOWS), otherwise from .env,
// otherwise it is null and scripts/shazam.py works it out from the length of
// each song. A value that cannot be used is reported when the next one in
// line does not take its place, as with the Audiotag settings.
function readShazamSettings(env, { report = false } = {}){
    const settings = {}
    const byLength = t('shazam_by_length')
    for(const [name, { min, max }] of Object.entries(SHAZAM_SETTINGS)){
        const fromEnv = wholeNumber(env[name], min, max)
        const option = name.toLowerCase().replace(/_/g, '-')
        const fromOption = wholeNumber(argv[option], min, max)
        if(report && fromEnv.text && !fromEnv.valid && !fromOption.valid)
            warning(t('env_number_invalid', { name, value: fromEnv.text, min, max, fallback: byLength }), Mode.SHAZAM)
        const base = fromEnv.valid ? fromEnv.number : null
        if(report && fromOption.text !== null && !fromOption.valid)
            warning(t('option_number_invalid', { option, value: fromOption.text, min, max, fallback: base ?? byLength }), Mode.SHAZAM)
        settings[name] = fromOption.valid ? fromOption.number : base
    }
    return settings
}

// The seconds in which scripts/shazam.py sends Shazam at most 3 windows, as
// the last song left them: they grow each time Shazam limits the searches and
// last for the run (0 before the first song: the script's own). The times of
// the last windows sent are kept in consts.SHAZAM_SENT_FILE, so the next song,
// and the next run, wait their turn too.
let shazamSpan = 0

// A line of scripts/shazam.py shown as it comes: a pause, with how long it
// lasts and what comes after it if Shazam fails again, or a wait before the
// next window.
function announceShazam(line, file){
    if(!line.startsWith('{"pause"') && !line.startsWith('{"wait"'))
        return
    let entry
    try { entry = JSON.parse(line) }
    catch { return }
    if(entry.wait !== undefined){
        info(t('shazam_wait', { file, seconds: entry.wait, parts: entry.burst, span: entry.span }), Mode.SHAZAM)
        return
    }
    const then = entry.next.length > 0
        ? t('shazam_pause_then', { pauses: entry.next.map(seconds => `${seconds} s`).join(', ') })
        : t('shazam_pause_last')
    const text = { 'rate limited': 'shazam_pause_limited', unreachable: 'shazam_pause_unreachable' }[entry.reason] || 'shazam_pause_no_answer'
    const span = Number.isFinite(entry.span) ? ` ${t('shazam_span', { parts: entry.burst, span: entry.span })}` : ''
    warning(t(text, { file, seconds: entry.pause, timeout: entry.timeout, then }) + span, Mode.SHAZAM)
}

// scripts/shazam.py --serve, started once and asked about one song after the
// other: Python and shazamio take about a second to load. It is started before
// the first song is ready, and answers with the version of shazamio first.
let shazamHelper = null

function startShazam(env){
    const { exe, preArgs } = splitCommand(env.PYTHON_COMMAND)
    const helper = { child: null, stderr: '', asked: null, version: null }
    let tellVersion
    helper.version = new Promise(resolve => { tellVersion = resolve })
    const answered = (error, answer) => {
        const { asked } = helper
        helper.asked = null
        if(asked && error)
            asked.reject(error)
        else if(asked)
            asked.resolve(answer)
    }
    const ended = error => {
        process.removeListener('exit', stopShazam)
        if(shazamHelper === helper)
            shazamHelper = null
        tellVersion(null)
        answered(Object.assign(error, { stderr: helper.stderr }))
    }
    shazamHelper = helper
    process.on('exit', stopShazam)
    helper.child = spawn(exe, [...preArgs, consts.SHAZAM_SCRIPT, '--serve'], { windowsHide: true })
    helper.child.stderr.setEncoding('utf8')
    helper.child.stderr.on('data', chunk => { helper.stderr = (helper.stderr + chunk).slice(-4096) })
    helper.child.stdin.on('error', () => { /* it has ended; 'close' says so */ })
    helper.child.on('error', ended)
    helper.child.on('close', code => ended(new Error(t('python_exited', { code }))))
    readline.createInterface({ input: helper.child.stdout }).on('line', line => {
        let entry
        try { entry = JSON.parse(line) }
        catch { return }
        if(entry.ready !== undefined)
            tellVersion(entry.ready)
        else if(entry.failed !== undefined)
            answered(Object.assign(new Error(entry.failed), { stderr: entry.failed }))
        // Only the answer has the windows, not the lines before it.
        else if(entry.windows !== undefined)
            answered(null, entry)
        else if(helper.asked)
            helper.asked.onLine(line.trim())
    })
    return helper
}

// It has nothing left to do once a song is answered, so it can be stopped at
// any time between two songs.
function stopShazam(){
    if(!shazamHelper)
        return
    const { child } = shazamHelper
    shazamHelper = null
    try { child.kill() }
    catch { /* already gone */ }
}

// One song at a time. Resolves to the answer; rejects when it has none.
function askShazam(env, request, onLine){
    return new Promise((resolve, reject) => {
        const helper = shazamHelper || startShazam(env)
        helper.asked = { resolve, reject, onLine }
        helper.child.stdin.write(`${JSON.stringify(request)}\n`)
    })
}

async function shazam(env, file){
    const fileBasename = basename(file)
    const wav = join(SHAZAM_FOLDER, `${trimExtension(fileBasename)}.wav`)
    try {
        mkdirSync(SHAZAM_FOLDER, { recursive: true })
        await runTool(env.FFMPEG_COMMAND, ['-nostdin', '-hide_banner', '-loglevel', 'error', ...songInput(file), '-map', '0:a:0', '-vn', '-ac', '1', '-ar', '16000', '-c:a', 'pcm_s16le', '-y', wav])
        const { SHAZAM_MAX_WINDOWS: maxWindows, SHAZAM_GIVE_UP_AFTER: giveUpAfter } = shazamSettings || readShazamSettings(env)
        const answer = await askShazam(env, {
            file: wav, log: searchLog(SHAZAM_DEBUG_LOG), name: fileBasename, sent: consts.SHAZAM_SENT_FILE,
            span: shazamSpan, max_windows: maxWindows, give_up_after: giveUpAfter
        }, line => announceShazam(line, fileBasename))
        if(Number.isFinite(answer.span))
            shazamSpan = answer.span
        appendLogLine(searchLog(SHAZAM_ACTIVITY_LOG), {
            file: fileBasename,
            resultStatus: answer.confirmed ? 'found' : answer.song ? 'found_once' : answer.stopped === 'rate limited' ? 'rate_limited' : answer.stopped ? 'no_answer' : 'not_found',
            song: answer.song,
            link: answer.link,
            youtube: answer.youtube,
            skew: answer.skew,
            seconds: answer.seconds,
            maxWindows: answer.max_windows,
            giveUpAfter: answer.give_up_after,
            windows: answer.windows
        })
        if(answer.confirmed || !answer.stopped)
            noteAnswer(file, Mode.SHAZAM)
        // Looked up by the names of the song and the artist, so it is there to
        // compare by ear and proves nothing (see scripts/shazam.py).
        const video = answer.youtube
            ? t('shazam_youtube', { link: answer.youtube.link, title: answer.youtube.title || answer.song })
            : null
        const song = [answer.song, answer.link, video].filter(Boolean).join('\n')
        const where = { found: answer.at.length, tried: answer.tried, seconds: SHAZAM_WINDOW_SECONDS }
        if(answer.song && answer.confirmed){
            // Confirmed by a single part only when the song is too short for
            // two parts side by side.
            const note = answer.at.length === 1 ? t('shazam_found_short', where) : t('shazam_found_in', where)
            const resultsFile = createResultsLog(trimExtension(fileBasename), Mode.SHAZAM, `${song}\n${note}\n`)
            summaryModeAnswer(Mode.SHAZAM, fileBasename, song, resultsFile)
            await sendMatchWebhook(env, Mode.SHAZAM, fileBasename, song, resultsFile, { song: answer.song })
            if(video)
                info(video, Mode.SHAZAM)
        }
        else if(answer.song){
            // Found in one window only: kept for a look, not posted.
            createResultsLog(trimExtension(fileBasename), Mode.SHAZAM, `${song}\n${t('shazam_found_once', where)}\n`)
            info(t('shazam_unconfirmed', { file: fileBasename, song: answer.song, tried: answer.tried }), Mode.SHAZAM)
            if(video)
                info(video, Mode.SHAZAM)
            await sendNoMatchWebhook(env, Mode.SHAZAM, fileBasename)
        }
        // A song Shazam stopped answering about is not one it doesn't know,
        // so it gets no no-match webhook.
        else if(!answer.stopped){
            empty(t('no_match_found', { file: fileBasename, mode: Mode.SHAZAM }), Mode.SHAZAM)
            await sendNoMatchWebhook(env, Mode.SHAZAM, fileBasename)
        }
        if(answer.stopped){
            shazamStopped = true
            const text = { 'rate limited': 'shazam_rate_limited', unreachable: 'shazam_stopped_unreachable' }[answer.stopped] || 'shazam_stopped_no_answer'
            warning(t(text, { file: fileBasename, seconds: answer.waited, timeout: answer.timeout }), Mode.SHAZAM)
        }
    }
    catch(error){
        appendLogLine(searchLog(SHAZAM_ACTIVITY_LOG), { file: fileBasename, resultStatus: 'error', error: toolError(error) })
        warning(t('search_failed', { mode: Mode.SHAZAM, file: fileBasename, error: toolError(error) }), Mode.SHAZAM)
    }
    finally {
        dropTemp(wav)
    }
}

/* ---------------------------------------------------------------------------
 * Pre-flight: tools, memory, disk space
 * ------------------------------------------------------------------------ */

const gigabytes = bytes => (bytes / 2 ** 30).toFixed(1)

// The node, python and ffmpeg this run will really use (utils/toolchain.js),
// checked before any work is done. Stops with every problem listed when one
// that is needed is missing or too old; returns the probe for the recipe.
// meanwhile: work to do while the tools are being asked.
async function checkTools(env, needs, meanwhile = () => {}){
    const checking = checkToolchain({
        node: splitCommand(env.NODE_COMMAND),
        python: splitCommand(env.PYTHON_COMMAND),
        ffmpeg: splitCommand(env.FFMPEG_COMMAND)
    }, needs)
    meanwhile()
    const result = await checking
    info(t('tools_line', { tools: describeToolchain(result) }))
    for(const note of result.notes)
        warning(note)
    if(result.problems.length > 0)
        exit(t('tools_problems', { problems: result.problems.map(problem => `  - ${problem}`).join('\n') }))
    return result
}

// Each matching thread holds one database table, and while it loads one it
// needs about matcherPeakBytes(). When memory is short, fewer threads: better
// than shards failing with MemoryError or Windows paging for hours.
// On macOS, freemem() counts only the memory nothing has used yet, often
// under 1 GB however much the system can hand back: every search would get
// one thread. availableMemory() also counts what macOS gives back as soon as
// it is asked (inactive and purgeable memory), like Activity Monitor.
// Windows and Linux report the memory available in freemem() already.
function availableMemoryBytes(){
    if(process.platform === 'darwin' && typeof process.availableMemory === 'function'){
        const available = process.availableMemory()
        if(Number.isFinite(available) && available > 0)
            return available
    }
    return freemem()
}

// The most threads --threads and THREADS can ask for: the processor's threads.
function threadsAllowed(){
    return availableParallelism()
}

// The processor's time so far, in ms: { at, busy, all, own }, own being what
// this program used of it.
function processorTimes(){
    const { user, system } = process.cpuUsage()
    return cpus().reduce((sum, { times: { user, nice, sys, irq, idle } }) => {
        sum.busy += user + nice + sys + irq
        sum.all += user + nice + sys + irq + idle
        return sum
    }, { at: performance.now(), busy: 0, all: 0, own: (user + system) / 1000 })
}

// How many processor threads the other programs keep busy: the share of
// processor time that was not idle since WerZatSong started, without its own,
// times the processor's threads, rounded. Asked once per run, before
// WerZatSong starts any other program; the start itself usually takes about as
// long as BUSY_SAMPLE_MS, so there is little left to wait for. When that says
// more than BUSY_FEW, it may only have been a moment (a virus scanner looks at
// what starts, too), so the processor is watched once more and the lower number
// counts.
let busyThreadsSeen = null
function busyThreads(){
    const busySince = before => {
        const left = BUSY_SAMPLE_MS - (performance.now() - before.at)
        if(left > 0)
            Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, left)
        const now = processorTimes()
        const all = now.all - before.all
        const others = Math.max(0, now.busy - before.busy - (now.own - before.own))
        return all > 0 ? Math.round(others / all * availableParallelism()) : 0
    }
    if(busyThreadsSeen === null){
        busyThreadsSeen = busySince(processorAtStart)
        if(busyThreadsSeen > BUSY_FEW)
            busyThreadsSeen = Math.min(busyThreadsSeen, busySince(processorTimes()))
    }
    return busyThreadsSeen
}

// The processor threads a search without --threads or THREADS leaves to the
// other programs: as many as they keep busy, and at least THREADS_LEFT_FREE.
function threadsLeftFree(){
    return Math.max(THREADS_LEFT_FREE, busyThreads())
}

// THREADS in .env when it is a whole number from 1 to threadsAllowed(),
// otherwise the processor's threads but threadsLeftFree(), at least 1: the
// threads a search asks for without --threads.
function defaultThreads(setting){
    const fromEnv = wholeNumber(setting, 1, threadsAllowed())
    return fromEnv.valid ? fromEnv.number : Math.max(1, availableParallelism() - threadsLeftFree())
}

// The threads a search asks for, before fitThreadsToMemory: --threads,
// otherwise THREADS in .env, otherwise the processor's threads but those left
// to the other programs (see defaultThreads), which a line then explains. A
// THREADS that cannot be used gets a warning when --threads does not take its
// place.
function threadsAsked(env){
    const most = threadsAllowed()
    if(!isNaN(argv.threads) && argv.threads > 0)
        return Math.min(most, argv.threads)
    const fromEnv = wholeNumber(env.THREADS, 1, most)
    if(fromEnv.text && !fromEnv.valid)
        warning(t('env_number_invalid', { name: 'THREADS', value: fromEnv.text, min: 1, max: most, fallback: defaultThreads('') }), Mode.AUDFPRINT)
    const threads = defaultThreads(env.THREADS)
    if(!fromEnv.valid)
        info(t('threads_left_free', { threads, total: most, left: most - threads, busy: busyThreads() }), Mode.AUDFPRINT)
    return threads
}

// What one matching thread is counted for: MATCHER_BASE_BYTES, plus the
// largest database file of the search, plus the file read ahead while it is
// matched (as large, up to READ_AHEAD_MAX_BYTES), plus the query fingerprints
// kept (up to QUERY_CACHE_BYTES). The files are the ones in temp/_pklzs.txt.
function matcherPeakBytes(){
    let largest = 0
    for(const path of readFileSync(consts.PKLZS_FILE, 'utf8').split('\n')){
        if(path === '')
            continue
        try { largest = Math.max(largest, statSync(path).size) }
        catch {}
    }
    return MATCHER_BASE_BYTES + largest + Math.min(largest, READ_AHEAD_MAX_BYTES) + QUERY_CACHE_BYTES
}

function fitThreadsToMemory(threads, env){
    const { fallback, min, max } = MEMORY_KEPT_FREE
    const setting = wholeNumber(env.MEMORY_KEPT_FREE_GB, min, max)
    if(setting.text && !setting.valid)
        warning(t('env_number_invalid', { name: 'MEMORY_KEPT_FREE_GB', value: setting.text, min, max, fallback }), Mode.AUDFPRINT)
    const kept = setting.valid ? setting.number : fallback
    const free = availableMemoryBytes()
    const perThread = matcherPeakBytes()
    const fits = Math.floor((free - kept * 2 ** 30) / perThread)
    if(fits >= threads)
        return threads
    const reduced = Math.max(1, fits)
    if(reduced < threads)
        warning(t(fits < 1 ? 'threads_minimum_memory' : 'threads_reduced_memory', { free: gigabytes(free), perThread: gigabytes(perThread), kept, reduced, threads }), Mode.AUDFPRINT)
    return reduced
}

// temp/ (match output, results), logs/ (the reports) and the fingerprint cache
// are all written to; a full drive loses the run's results at the very end.
function checkDiskSpace(){
    const drives = new Map()
    for(const folder of [consts.TEMP_FOLDER, consts.LOGS_FOLDER, CACHE_FOLDER, consts.PRECOMPUTED_FOLDER]){
        const drive = parse(resolve(folder)).root.toUpperCase()
        if(drives.has(drive))
            continue
        try {
            const { bavail, bsize } = statfsSync(folder)
            drives.set(drive, Number(bavail) * Number(bsize))
        }
        catch { drives.set(drive, null) }
    }
    for(const [drive, free] of drives){
        if(free !== null && free < DISK_WARN_BYTES)
            warning(t('low_disk_space', { free: gigabytes(free), drive }))
    }
}

// Between a minute and a day (the worker enforces the same range: longer
// overflows Node's timers, which then fire at once). 0, no time limit, without
// --shard-timeout in a search of more than MAX_FILES_PER_SEARCH files or of
// .afpt and .afpk files alone: the time a database file takes grows with the
// number of files searched, which such a search does not limit (see
// loadSamples).
function shardTimeoutSeconds(unlimited = false){
    const minutes = searchOption('shard-timeout')
    const typed = !isNaN(minutes) && minutes > 0
    if(unlimited && !typed)
        return 0
    const chosen = typed ? minutes : DEFAULT_SHARD_TIMEOUT
    return Math.round(60 * Math.min(Math.max(chosen, 1), 24 * 60))
}

/* ---------------------------------------------------------------------------
 * Resuming a stopped search
 *
 * The matching stage of a whole-database search takes hours. Before it starts,
 * temp/_run.json records the search (folder, shifts, each query fingerprint
 * with a hash of it, how many database files) and temp/_pklzs_all.txt the full
 * list of database files, while scripts/audfprint.js adds a line to
 * temp/_checkpoint.ndjson for every file it finishes, with the length of
 * temp/_results.ndjson after that file's matches. When the run is
 * stopped (a crash, a cancel), `--resume` searches only the files not
 * finished yet and then reports everything as a normal run would. A normal
 * start wipes temp/, so it always starts over.
 * ------------------------------------------------------------------------ */

const RUN_STATE_VERSION = 1

function hashFileSync(path){
    return crypto.createHash('sha1').update(readFileSync(path)).digest('hex')
}

// The checkpoint: a first line { "version": 3 }, then one line for each
// database file finished, { fingerprint, error, ndjsonBytes }, ndjsonBytes
// being the length of temp/_results.ndjson after that file's matches (see
// scripts/audfprint.js). Lines are only added, so a stop can leave half a line
// at the end: reading stops at the first line that is not whole, as the
// worker's does. Returns null when there is no checkpoint, { version } alone
// for another version (temp/_checkpoint.json is the one of 3.2.0 and
// earlier), { unreadable: true } when the first line cannot be read, and
// otherwise { version, done, ndjsonBytes }.
const CHECKPOINT_VERSION = 3
function readCheckpoint(){
    if(!existsSync(CHECKPOINT_FILE))
        return existsSync(OLD_CHECKPOINT_FILE) ? { version: 0 } : null
    let bytes
    try { bytes = readFileSync(CHECKPOINT_FILE) }
    catch { return { unreadable: true } }
    let end = bytes.indexOf(0x0a)
    let head = null
    try { head = end < 0 ? null : JSON.parse(bytes.toString('utf-8', 0, end)) }
    catch { head = null }
    if(!Number.isSafeInteger(head?.version))
        return { unreadable: true }
    if(head.version !== CHECKPOINT_VERSION)
        return { version: head.version }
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
    return { version: CHECKPOINT_VERSION, done, ndjsonBytes }
}

function readJsonFile(path){
    try { return JSON.parse(readFileSync(path, 'utf-8')) }
    catch { return null }
}

function saveRunState(state){
    const partial = `${RUN_STATE_FILE}.partial`
    writeFileSync(partial, JSON.stringify(state, null, 2), 'utf-8')
    renameSync(partial, RUN_STATE_FILE)
}

// Called before a normal start wipes temp/: says so when it held a search
// that never finished.
function noteUnfinishedSearch(){
    const state = readJsonFile(RUN_STATE_FILE)
    if(!state || state.finished)
        return
    const done = readCheckpoint()?.done?.length || 0
    info(t('previous_search_unfinished', { startedAt: state.startedAt, done, total: state.total }), Mode.AUDFPRINT)
}

// The matching stage and its reports; shared by normal runs and --resume.
// total: database files of the whole search; searching: how many this attempt
// searches (fewer when resuming).
// otherModes: { label, finished, done } when the other modes are searching at
// the same time (see searchOtherModes in init), else null.
// fingerprintsOnly: the search has .afpt and .afpk files and no songs. It and
// a search of more than MAX_FILES_PER_SEARCH files have no time limit per
// database file by default (see shardTimeoutSeconds).
async function runMatchingStage(env, { threads, queries, total, searching, resumeFrom = null, otherModes = null, fingerprintsOnly = false }){
    const matchStartedAt = Date.now()
    try {
        await audfprint(env, threads, { timeoutSeconds: shardTimeoutSeconds(fingerprintsOnly || queries.length > MAX_FILES_PER_SEARCH), resumeFrom })
    }
    catch(error){
        // When the matching stage came second, the other modes had finished
        // and posted before it could fail. They still do.
        if(otherModes && !otherModes.finished){
            warning(t('audfprint_failed_other_modes_finish', { audfprint: Mode.AUDFPRINT, modes: otherModes.label }), Mode.AUDFPRINT)
            await otherModes.done
        }
        if(error.fatal)
            exit(error.message, Mode.AUDFPRINT)
        throw error
    }
    info(t('audfprint_search_completed', { audfprint: Mode.AUDFPRINT, duration: formatSeconds(Date.now() - matchStartedAt), rate: (searching / Math.max(1, (Date.now() - matchStartedAt) / 1000)).toFixed(2) }), Mode.AUDFPRINT)
    // The other modes' posts come before the audfprint reports, whichever
    // finished first.
    if(otherModes && !otherModes.finished){
        info(t('waiting_other_modes', { modes: otherModes.label, audfprint: Mode.AUDFPRINT }), Mode.AUDFPRINT)
        await otherModes.done
    }
    // Unsearched database files are reported first: a "no match found"
    // below means less when part of the database was never looked at.
    const failed = await reportFailedShards(env, total)
    const summary = await createAudfprintLogs(env, queries, { failed: failed.length, total, lines: failed })
    printAudfprintSummary(summary)
    // The search reached its end: every song has its answer, the database
    // files that failed being listed above.
    noteAnswer(queries, Mode.AUDFPRINT)
    // Reported, so there is nothing left to resume.
    const state = readJsonFile(RUN_STATE_FILE)
    if(state)
        saveRunState({ ...state, finished: true, finishedAt: new Date().toLocaleString('sv-SE') })
}

/*
 * The folder --move-searched moves the files into, checked and made before
 * a search that may take hours: a drive that is not connected, a name the
 * system does not allow or a folder nothing can be written to stops the run
 * before it starts. If nothing ends up moved into it, it is taken away again
 * when WerZatSong exits. given: the folder as typed, or '' for a new one
 * inside the input folder.
 */
function prepareMoveFolder(input, given){
    const named = folderFromArgument(given)
    if(named !== null){
        if(existsSync(named) && !isFolder(named))
            exit(t('move_target_not_folder', { folder: named }))
        if(WIPED_FOLDERS.some(wiped => isInside(wiped, named)))
            exit(t('move_target_reserved', { folder: named }))
        if(isInside(named, input) && isInside(input, named))
            exit(t('move_target_is_input', { folder: named }))
    }
    const folder = moveTarget(input, given, basename(RESULTS_FOLDER))
    let made = null
    try { made = makeFolder(folder) }
    catch(error){ exit(t('move_target_unusable', { folder, error: error.message })) }
    if(made !== null)
        process.on('exit', () => removeEmptyFolders(folder, made))
    return folder
}

// The modes --move-searched waits for, from its words and the modes of the
// command, said once before the search with the folder the files go into.
function moveRule(words, commandModes, runningModes, folder){
    const { modes, unused } = moveModes(words, commandModes, runningModes)
    for(const word of unused)
        warning(t('move_word_unused', { word, mode: word.replace(/^with-/, '') }))
    info(t('move_rule', { modes: modes.join(', '), folder }))
    return modes
}

/*
 * After a search that ended: moves the files of files (names in the input
 * folder) that have an answer from every mode of modes, and says which ones
 * stay.
 */
function moveAnswered({ input, files, modes, folder }){
    const ready = files.filter(name => readyToMove(name, answersFor(searchName(name)), modes))
    const kept = files.filter(name => !ready.includes(name) && existsSync(join(input, name)))
    const { folder: movedTo, moved, failed: notMoved } = moveSearched(input, ready, folder)
    for(const { name, as } of moved.filter(({ name, as }) => name !== as))
        info(t('moved_as', { file: name, as, folder: movedTo }))
    for(const { name, error } of notMoved)
        warning(t('move_failed', { file: name, folder: movedTo, error }))
    if(moved.length > 0)
        success(t('moved_searched', { count: moved.length, folder: movedTo }))
    if(kept.length > 0)
        info(t('move_kept', { count: kept.length, modes: modes.join(', '), files: kept.join(', ') }))
}

async function resumeSearch(env, moveChoice){
    const state = readJsonFile(RUN_STATE_FILE)
    if(!state || state.version !== RUN_STATE_VERSION)
        exit(t('nothing_to_resume'), Mode.AUDFPRINT)
    if(state.finished)
        exit(t('nothing_to_resume_finished', { startedAt: state.startedAt }), Mode.AUDFPRINT)
    for(const name of ['folder', 'shifts', 'trim', 'input', 'no-song-limit'].filter(option => argv[option] !== undefined))
        warning(t('resume_option_ignored', { name }))
    if(['audiotag', 'musicbrainz', 'shazam'].some(mode => argv[mode]))
        info(t('resume_only_audfprint'))
    // --move-searched of the stopped search, or the one typed now, which
    // takes its place. The answers the other modes gave before the stop
    // count: they do not search again.
    let move = null
    // --move-searched false: nothing is moved.
    if(moveChoice === false)
        move = null
    else if(moveChoice !== null && !state.search)
        warning(t('resume_move_unknown'))
    else if(moveChoice !== null){
        const folder = prepareMoveFolder(state.search.input, moveChoice.folder)
        move = { modes: moveRule(moveChoice.words, state.search.modes, state.search.running, folder), folder }
    }
    else if(state.move && state.search){
        const folder = prepareMoveFolder(state.search.input, state.move.folder)
        info(t('move_rule', { modes: state.move.modes.join(', '), folder }))
        move = { modes: state.move.modes, folder }
    }
    for(const [name, modes] of Object.entries(readJsonFile(ANSWERS_FILE) || {}))
        answers.set(name, new Set(modes))
    for(const [file, name] of Object.entries(state.search?.names || {}))
        searchNames.set(file, name)
    // The other modes search while the matching stage runs, so a run stopped
    // part-way can have left some files unsearched by them.
    const unsearched = readJsonFile(OTHER_MODES_FILE)
    if(Array.isArray(unsearched?.pending) && unsearched.pending.length > 0)
        warning(t('resume_other_modes_unsearched', { modes: unsearched.modes, count: unsearched.pending.length, files: unsearched.pending.join(', ') }))
    // The very fingerprints the stopped search used, unchanged.
    for(const query of state.queries){
        if(!existsSync(query.path) || hashFileSync(query.path) !== query.sha1)
            exit(t('resume_query_changed', { file: basename(query.path) }), Mode.AUDFPRINT)
        const name = trimExtension(basename(query.path))
        if(typeof query.name === 'string' && query.name !== `${name}.mp3`)
            queryNames.set(name, query.name)
    }
    let all
    try { all = readFileSync(ALL_PKLZS_FILE, 'utf-8').split('\n').map(line => line.trim()).filter(Boolean) }
    catch { exit(t('resume_list_gone'), Mode.AUDFPRINT) }
    const checkpoint = readCheckpoint()
    if(checkpoint?.unreadable)
        exit(t('resume_checkpoint_unreadable'), Mode.AUDFPRINT)
    if(checkpoint && checkpoint.version !== CHECKPOINT_VERSION)
        exit(t('resume_checkpoint_old'), Mode.AUDFPRINT)
    // The results file has to hold at least what the checkpoint names, or
    // the files it lists as finished would be missing from the reports.
    const resultsSize = existsSync(consts.RESULTS_FILE) ? statSync(consts.RESULTS_FILE).size : 0
    if(checkpoint && resultsSize < checkpoint.ndjsonBytes)
        exit(t('resume_from_failed', { file: CHECKPOINT_FILE, error: t('resume_results_shorter', { file: basename(consts.RESULTS_FILE), size: resultsSize, expected: checkpoint.ndjsonBytes }) }), Mode.AUDFPRINT)
    const done = new Set((checkpoint?.done || []).map(entry => entry.fingerprint))
    const remaining = all.filter(path => !done.has(path))
    info(t('resuming_search', { startedAt: state.startedAt, folder: state.folder, shifts: state.shifts, done: done.size, total: all.length, remaining: remaining.length }), Mode.AUDFPRINT)

    // What the files being matched at the stop left behind.
    for(const entry of readdirSync(consts.TEMP_FOLDER)){
        if(entry.endsWith('.match.txt') || entry.endsWith('.partial'))
            rmSync(join(consts.TEMP_FOLDER, entry), { force: true })
    }
    writeFileSync(consts.PKLZS_FILE, remaining.join('\n'))
    writeFileSync(consts.AFPTS_FILE, state.queries.map(query => query.path).join('\n'))

    const tools = await checkTools(env, { workerNode: true, python: true, pythonModules: true, decoder: false, trimmer: false })
    const threads = fitThreadsToMemory(threadsAsked(env), env)
    checkDiskSpace()
    settleWebhookStyle(env, state.queries.length)
    startSummaryFiles({
        modes: [Mode.AUDFPRINT],
        audfprint: { parts: stateParts(state), pklzCount: all.length, shifts: state.shifts, trim: state.trim, threads },
        tools,
        resumed: { done: done.size, total: all.length, searching: remaining.length },
        discord: Boolean(env.WEBHOOK_URL)
    })
    info(t('using_threads', { count: threads }), Mode.AUDFPRINT)
    await runMatchingStage(env, {
        threads,
        queries: state.queries.map(query => query.path),
        total: all.length,
        searching: remaining.length,
        resumeFrom: checkpoint ? CHECKPOINT_FILE : null,
        fingerprintsOnly: state.fingerprintsOnly === true
    })
    return move ? { input: state.search.input, files: state.search.files, ...move } : null
}

// --analyze-only: the reports of the last Audfprint search written again
// from temp/_results.ndjson, without searching, in this run's log style. The
// search is left as it is, so one that stopped part-way can still be resumed.
async function analyzeSearch(env){
    const state = readJsonFile(RUN_STATE_FILE)
    if(!state || state.version !== RUN_STATE_VERSION)
        exit(t('nothing_to_analyze', { audfprint: Mode.AUDFPRINT }), Mode.AUDFPRINT)
    if(!existsSync(consts.RESULTS_FILE))
        exit(t('nothing_to_analyze_results', { audfprint: Mode.AUDFPRINT, file: basename(consts.RESULTS_FILE) }), Mode.AUDFPRINT)
    for(const name of ['resume', 'folder', 'shifts', 'trim', 'input', 'threads', 'move-searched', 'no-song-limit'].filter(option => argv[option] !== undefined))
        warning(t('analyze_option_ignored', { name }))
    if(['audiotag', 'musicbrainz', 'shazam'].some(mode => argv[mode]))
        info(t('analyze_only_audfprint', { audfprint: Mode.AUDFPRINT }))
    const queries = Array.isArray(state.queries) ? state.queries : []
    for(const query of queries){
        const name = trimExtension(basename(query.path))
        if(typeof query.name === 'string' && query.name !== `${name}.mp3`)
            queryNames.set(name, query.name)
    }
    const total = Number(state.total) || 0
    info(t('analyzing_search', { startedAt: state.startedAt, folder: state.folder }), Mode.AUDFPRINT)
    let done = total
    if(!state.finished){
        const checkpoint = readCheckpoint()
        done = checkpoint?.version === CHECKPOINT_VERSION ? checkpoint.done.length : 0
        // What comes after the length the checkpoint names is from files
        // still being matched at the stop: --resume cuts it off and searches
        // those files again, so the reports leave it out too.
        if(checkpoint?.version === CHECKPOINT_VERSION && statSync(consts.RESULTS_FILE).size > checkpoint.ndjsonBytes)
            truncateSync(consts.RESULTS_FILE, checkpoint.ndjsonBytes)
        warning(t('analyze_search_unfinished', { done, total }), Mode.AUDFPRINT)
    }
    settleWebhookStyle(env, queries.length)
    startSummaryFiles({
        modes: [Mode.AUDFPRINT],
        audfprint: { parts: stateParts(state), pklzCount: total, shifts: state.shifts, trim: state.trim, threads: null },
        analyzed: { done, total },
        discord: Boolean(env.WEBHOOK_URL)
    })
    const failed = await reportFailedShards(env, total)
    const summary = await createAudfprintLogs(env, queries.map(query => query.path), { failed: failed.length, total, lines: failed, done })
    printAudfprintSummary(summary)
}

// The folders inside the database a stopped search went through (see
// setupAudfprint), from its temp/_run.json.
function stateParts(state){
    if(Array.isArray(state.parts))
        return state.parts.map(String)
    const folder = String(state.folder ?? '')
    return folder === '' || folder === consts.DATABASE_FOLDER ? [] : folder.split('/')
}

function reportWhereResultsAre(){
    if(existsSync(RESULTS_FOLDER) && readdirSync(RESULTS_FOLDER).some(file => ['.txt', '.jsonl'].includes(extname(file))))
        info(t('execution_complete_with_results', { folder: RESULTS_FOLDER }))
    else
        info(t('execution_complete_no_results'))
}

/* ---------------------------------------------------------------------------
 * Main
 * ------------------------------------------------------------------------ */

async function init(){
    checkOptionValues()
    const { merge } = argv
    // --analyze-only goes before --resume: both keep the search in temp/, and
    // the first only writes its reports.
    const analyzing = Boolean(argv['analyze-only']) && merge === undefined
    const resuming = Boolean(argv.resume) && merge === undefined && !analyzing
    // A word that is the name of an option, with one - (in any case, as the
    // options are) or none, was most likely meant as that option (after
    // --help, which shows options, such words never get here). Other words
    // that go with no option, such as one after --audfprint or after --, are
    // not used by anything.
    const optionMeant = word => {
        const name = /^-[^-]/.test(word) ? knownOption(word.slice(1), [...OPTION_NAMES]) : OPTION_NAMES.has(word) ? word : null
        return name === null ? null : `--${name}`
    }
    // A word that names the option it is the value of ("folder" in --folder
    // zz space folder) is part of the value.
    const longName = option => option === '-l' ? '--language' : option
    // A folder of --move-searched can have the name of a mode, such as
    // shazam: its words are with-shazam and the like.
    const modeName = (option, word) => option === '--move-searched' && Object.values(Mode).includes(word.toLowerCase())
    for(const { option, value, words } of typedWords.values)
        for(const word of new Set(words))
            if(optionMeant(word) !== null && optionMeant(word) !== longName(option) && !modeName(option, word))
                warning(t('option_in_value', { option: optionMeant(word), owner: option, value }))
    // The value of any other option that takes one, like --webhook-link audfprint.
    const yesNoOptions = new Set(parser.getOptions().boolean)
    for(let index = 0; index < commandArgs.length && commandArgs[index] !== '--'; index++){
        const arg = commandArgs[index]
        const equals = arg.indexOf('=')
        const option = equals === -1 ? arg : arg.slice(0, equals)
        const name = option.slice(2)
        if(!option.startsWith('--') || !OPTION_NAMES.has(name) || yesNoOptions.has(name) || SPACED_VALUES.includes(option))
            continue
        const next = commandArgs[index + 1]
        const value = equals !== -1 ? arg.slice(equals + 1) : next !== undefined && !next.startsWith('-') ? next : undefined
        if(value !== undefined && optionMeant(value) !== null && optionMeant(value) !== option)
            warning(t('option_in_value', { option: optionMeant(value), owner: option, value }))
    }
    // The fork after --update from-fork goes with it (see updateRepository).
    const repository = updateRepository(commandArgs)
    const unusedWords = [...typedWords.dropped, ...argv._.map(String)]
    if(repository !== null && unusedWords.includes(repository))
        unusedWords.splice(unusedWords.indexOf(repository), 1)
    const strayWords = []
    for(const word of unusedWords){
        if(optionMeant(word) !== null)
            warning(t('option_ignored', { option: optionMeant(word), word }))
        else
            strayWords.push(word)
    }
    if(strayWords.length > 0)
        warning(t('stray_words', { words: strayWords.map(word => `"${word}"`).join(', ') }))
    // Like --help and --version, --update, --check and --folders do their job
    // and stop, whatever else the command has: no folder emptied, no search.
    // The first one in the command is the one that runs.
    const job = standalone ?? (argv.update !== undefined ? 'update' : argv.check ? 'check' : argv.folders ? 'folders' : null)
    if(job !== null){
        // The word after --update, and the fork after it if there is one;
        // typed twice, the last one that has a word.
        const updateWord = [].concat(argv.update ?? []).map(String).filter(word => word.trim() !== '').pop() ?? ''
        const updateWords = [updateWord, repository].filter(word => word !== null && word !== '').join(' ')
        const done = job === 'update' ? await require('./scripts/update').runUpdate({ noPrompt: onOrOff(RUN_OPTIONS.prompt, 'NO_PROMPT'), word: updateWords })
            : job === 'check' ? await runCheck({ splitCommand })
            : listDatabaseFolders()
        process.exitCode = done ? 0 : 1
        return
    }
    info(t('welcome_message', { version: PROGRAM_VERSION }))
    readSearchSettings()
    let duration = searchOption('duration')
    let extension = searchOption('extension')
    let shifts = searchOption('shifts')
    let threads
    const folder = searchOption('folder')
    const trim = searchOption('trim')
    // A folder given with --input is never made: a typo would make an empty one.
    // --merge, --resume and --analyze-only search no songs, so they leave it alone.
    const searchingSongs = merge === undefined && !resuming && !analyzing
    inputFolder = (searchingSongs ? inputFolderOf(argv) : null) ?? consts.INPUT_FOLDER
    if(argv.input !== undefined && searchingSongs){
        if(inputFolderOf(argv) === null)
            exit(t('input_folder_needed'))
        // setupFolders() empties these, the songs with them, whether they
        // are there yet or not.
        if(WIPED_FOLDERS.some(wiped => isInside(wiped, inputFolder)))
            exit(t('input_folder_reserved', { folder: inputFolder }))
        if(!existsSync(inputFolder))
            exit(t('input_folder_missing', { folder: inputFolder }))
        if(!isFolder(inputFolder))
            exit(t('input_folder_not_folder', { folder: inputFolder }))
    }
    // INPUT_FOLDER in .env, checked the same way, and never made either.
    else if(consts.INPUT_SETTING !== '' && searchingSongs){
        if(WIPED_FOLDERS.some(wiped => isInside(wiped, inputFolder)))
            exit(t('input_setting_reserved', { folder: inputFolder }))
        if(!existsSync(inputFolder))
            exit(t('input_setting_missing', { folder: inputFolder }))
        if(!isFolder(inputFolder))
            exit(t('input_setting_not_folder', { folder: inputFolder }))
    }
    // --move-searched or MOVE_SEARCHED: its words, then its folder, which is
    // made now (see prepareMoveFolder). With --resume, the folder goes by the
    // input folder of the stopped search (see resumeSearch), and only a
    // --move-searched typed now takes the place of the stopped search's own.
    const moveChoice = merge === undefined && !analyzing ? moveChoiceOf({ fromSetting: !resuming }) : null
    const moveTyped = moveChoice || null
    for(const { word, given } of moveTyped?.meant || [])
        warning(t('move_word_meant', { word, given }))
    if(moveTyped?.inside.length > 0)
        warning(t('move_word_inside', { words: moveTyped.inside.join(', '), folder: moveTyped.folder }))
    if(moveTyped?.twice.length > 0)
        warning(t('move_word_twice', { words: moveTyped.twice.join(', '), folder: moveTyped.folder }))
    const moveFolder = moveTyped !== null && searchingSongs ? prepareMoveFolder(inputFolder, moveTyped.folder) : null
    // Before anything touches temp/, precomputed/ or processed/: setupFolders()
    // wipes them, which destroys a run already in progress.
    const lock = runLock.acquire(merge !== undefined ? 'werzatsong.js --merge' : analyzing ? 'werzatsong.js --analyze-only' : resuming ? 'werzatsong.js --resume' : 'werzatsong.js')
    if(!lock.acquired){
        console.error(`[${t('tag_busy')}]: ${t('busy_message', { holder: runLock.describe(lock.holder) })}`)
        process.exit(BUSY_EXIT_CODE)
    }
    process.on('exit', lock.release)
    if(lock.inherited)
        info(t('running_under_inherited_lock'))
    if(!resuming && !analyzing && merge === undefined)
        noteUnfinishedSearch()
    setupFolders({ keepSearchState: resuming || analyzing })
    const env = fetchEnvironment()

    // Standalone database-maintenance mode: merge and exit. Runs before any
    // webhook/API validation because none of that is needed for merging.
    if(merge !== undefined){
        await mergeDatabase(env, merge, argv['shard-files'], argv['max-dropped'])
        return
    }

    // --resume and --analyze-only only go on with Audfprint. Only what this
    // run needs is asked for, and nothing with --no-prompt.
    let modes = resuming || analyzing ? [Mode.AUDFPRINT] : parseModes()
    // The modes of the command, before any is left out: --move-searched waits
    // for those it names even when they cannot run (see moveModes).
    const commandModes = [...modes]
    const noDiscord = noDiscordOf()
    // A webhook link that cannot be used, after --webhook-link or in .env,
    // gets a warning and nothing is posted, as with --no-discord (see
    // planSetup). With --no-discord alone nothing is posted, so neither is
    // looked at.
    const linkChoice = noDiscord === 'all' ? {} : webhookLinkChoice(argv[RUN_OPTIONS.webhookLink])
    if(linkChoice.problem)
        warning(linkChoice.problem, 'discord')
    else if(noDiscord !== 'all' && linkChoice.link === undefined && webhookSetting(env.WEBHOOK_URL) === 'invalid')
        warning(t('webhook_env_invalid', { value: env.WEBHOOK_URL }), 'discord')
    // The keys of --audiotag-key and --musicbrainz-key come first, then those
    // of .env, each key once: when one cannot search a song, the next takes
    // over (see audiotag and musicbrainz). The option's keys are not saved.
    // Values that are not keys are left out: the service would turn a typo
    // down. A .env setting with no key at all counts as not set, as a
    // placeholder such as <your_key> does, and is asked for further on.
    const keySettings = [
        { option: RUN_OPTIONS.audiotagKey, mode: Mode.AUDIOTAG, setting: 'AUDIOTAG_KEY', service: 'Audiotag', search: 'Audiotag', keysIn: audiotagKeys, notKeysIn: notAudiotagKeys },
        { option: RUN_OPTIONS.musicbrainzKey, mode: Mode.MUSICBRAINZ, setting: 'ACOUSTID_KEY', service: 'AcoustID', search: 'MusicBrainz', keysIn: acoustidKeys, notKeysIn: notAcoustidKeys }
    ]
    for(const { option, mode, setting, service, search, keysIn, notKeysIn } of keySettings){
        const choice = keyOptionChoice(option, argv[option])
        if(!modes.includes(mode)){
            if(Object.keys(choice).length > 0)
                warning(t('key_option_unused', { option, mode }), mode)
            continue
        }
        if(choice.missing)
            warning(t(`${mode}_key_option_missing`), mode)
        else if(choice.invalid !== undefined)
            warning(t(`${mode}_key_option_invalid`, { value: splitKeys(choice.invalid).map(maskKey).join(', ') || maskKey('') }), mode)
        else if(choice.leftOut?.length > 0)
            warning(t('key_option_left_out', { option, service, search, count: choice.leftOut.length, keys: choice.leftOut.map(maskKey).join(', ') }), mode)
        const fromEnv = keysIn(env[setting])
        const notKeys = notKeysIn(env[setting])
        if(fromEnv.length > 0 && notKeys.length > 0)
            warning(t('env_keys_left_out', { setting, service, search, count: notKeys.length, keys: notKeys.map(maskKey).join(', ') }), mode)
        env[setting] = [...new Set([...(choice.keys || []), ...fromEnv])].join(',')
    }
    const setup = planSetup({
        env,
        modes,
        noDiscord,
        noPrompt: onOrOff(RUN_OPTIONS.prompt, 'NO_PROMPT'),
        webhookLink: linkChoice.link,
        badLink: Boolean(linkChoice.problem),
        given: WEBHOOK_OPTIONS.filter(option => argv[option] !== undefined)
    })
    for(const mode of setup.skippedModes)
        warning(t(`${mode}_skipped_no_key`, { mode }), mode)
    modes = modes.filter(mode => !setup.skippedModes.includes(mode))
    if(modes.length === 0)
        exit(t('no_modes_left'))
    if(modes.includes(Mode.AUDFPRINT)){
        logStyle = wordChoice('log', 'LOG_STYLE', LOG_STYLES, LOG_STYLES[0])
        summaryOrder = wordChoice('summary-order', 'SUMMARY_ORDER', SUMMARY_ORDERS, SUMMARY_ORDERS[0])
        webhookStyle = wordChoice('webhook-style', 'WEBHOOK_STYLE', WEBHOOK_STYLES, null, t('webhook_style_by_count', { limit: MAX_FILES_PER_SEARCH }))
        ladderChoice()
    }
    else
        for(const option of ['log', 'summary-order', 'webhook-style', 'ladder'].filter(option => argv[option] !== undefined))
            warning(t('option_unused_audfprint', { option: `--${option}`, audfprint: Mode.AUDFPRINT }))
    if(setup.discordOff){
        env.WEBHOOK_URL = ''
        info(t({ option: 'discord_off', link: 'discord_link_unusable', env: 'discord_link_unusable', missing: 'discord_skipped' }[setup.discordOff]), 'discord')
        for(const option of setup.unusedOptions)
            warning(t('webhook_option_unused', { option }), 'discord')
    }
    else {
        // Before the first message, the welcome message included.
        const identity = webhookIdentity({ env, name: argv[RUN_OPTIONS.webhookName], avatar: argv[RUN_OPTIONS.webhookAvatar] })
        for(const note of identity.notes)
            warning(note, 'discord')
        const picture = await pictureInUse(identity.pictures)
        for(const note of picture.notes)
            warning(note, 'discord')
        setIdentity({
            name: identity.name,
            avatar: picture.avatar,
            onTurnedDown: ({ field, value, reason }) => warning(t(`webhook_${field}_turned_down`, { value, reason: reason || 'HTTP 400', fallback: postWebhook.DEFAULT_NAME }), 'discord')
        })
        // The link of --webhook-link is for this run only: with it, nothing
        // is asked and nothing is saved in .env.
        if(linkChoice.link !== undefined)
            env.WEBHOOK_URL = linkChoice.link
        const validatedWebhook = await validateWebhook(env.WEBHOOK_URL)
        if(validatedWebhook){
            env.WEBHOOK_URL = validatedWebhook
            success(t('webhook_set_successfully'), 'discord')
        }
        // Enter instead of a webhook: this run posts nothing.
        const declined = validatedWebhook === ''
        if(declined){
            env.WEBHOOK_URL = ''
            info(t('discord_declined'), 'discord')
        }
        keptPosts = declined ? null : setup.keptPosts
        if(keptPosts)
            info(t(`discord_keep_${keptPosts}`), 'discord')
    }
    if(analyzing){
        await analyzeSearch(env)
        reportWhereResultsAre()
        return
    }
    if(resuming){
        const move = await resumeSearch(env, moveChoice)
        reportWhereResultsAre()
        if(move)
            moveAnswered(move)
        return
    }
    if(modes.includes(Mode.AUDIOTAG)){
        const validatedAudiotag = await validateAudiotag(env.AUDIOTAG_KEY)
        if(validatedAudiotag){
            env.AUDIOTAG_KEY = validatedAudiotag
            success(t('audiotag_key_set_successfully'), Mode.AUDIOTAG)
        }
        if(env.AUDIOTAG_KEY)
            await showAudiotagAccount(env)
    }
    if(modes.includes(Mode.MUSICBRAINZ)){
        const validatedMusicbrainz = await validateMusicbrainz(env.ACOUSTID_KEY)
        if(validatedMusicbrainz){
            env.ACOUSTID_KEY = validatedMusicbrainz
            success(t('acoustid_key_set_successfully'), Mode.MUSICBRAINZ)
        }
        // scripts/musicbrainz.js reads the keys from its environment, which
        // still has what .env held at the start: a key pasted just now, or
        // one of --musicbrainz-key, would otherwise not reach it.
        process.env.ACOUSTID_KEY = env.ACOUSTID_KEY
        extension = validateExtension(extension)
        duration = validateDuration(duration)
    }

    // Query-side shifts: robustness vs. speed knob, see file header.
    shifts = (!isNaN(shifts) && shifts >= 1 && shifts <= 8) ? Math.floor(shifts) : DEFAULT_QUERY_SHIFTS

    let pklzCount = 0
    let searched = null
    if(modes.includes(Mode.AUDFPRINT)){
        threads = threadsAsked(env)
        searched = setupAudfprint(folder)
        pklzCount = searched.count
        // --merge is only suggested, not urged: many PKLZ files already hold
        // 7-10 million hashes and drop ~1% of them to full buckets on their
        // own; merging 64 of them into one table of the same size would throw
        // most hashes away, and --merge refuses shards that lose too much.
        if(pklzCount > 50)
            info(t('many_pklz_files_hint', { count: pklzCount }), Mode.AUDFPRINT)
    }

    const { audioFiles, precomputedFiles, originals, fingerprintsOnly } = loadSamples(modes, moveFolder)
    const trimming = !isNaN(Number(trim)) && trim > 0
    const audfprintMode = modes.includes(Mode.AUDFPRINT)
    // Beside the other tools: loading shazamio takes Python about a second.
    const shazamioAsked = modes.includes(Mode.SHAZAM) ? startShazam(env).version : null
    const tools = await checkTools(env, {
        workerNode: audfprintMode || modes.includes(Mode.MUSICBRAINZ),
        python: audfprintMode || modes.includes(Mode.SHAZAM),
        pythonModules: audfprintMode,
        decoder: audfprintMode && audioFiles.length > 0,
        // MusicBrainz too: scripts/fpcalc.js puts silence before the song
        // with it for every --extension.
        trimmer: (trimming && audioFiles.length > 0) || modes.some(mode => mode !== Mode.AUDFPRINT),
        fpcalc: modes.includes(Mode.MUSICBRAINZ)
    }, () => {
        if(!audfprintMode)
            return
        startAudfprint(env)
        // The results need them, and there is nothing else to do right now.
        readCreditsAhead()
    })
    // Checked once: without shazamio, or with one too old, every song would
    // fail the same way.
    if(modes.includes(Mode.SHAZAM)){
        const shazamio = shazamioStatus(await shazamioAsked)
        if(!shazamio.recent){
            stopShazam()
            const reason = shazamio.version ? t('shazam_too_old', { version: shazamio.version }) : t('shazam_missing', { command: env.PYTHON_COMMAND })
            if(modes.length === 1)
                exit(reason, Mode.SHAZAM)
            warning(reason, Mode.SHAZAM)
            modes = modes.filter(mode => mode !== Mode.SHAZAM)
        }
        // Read once, so a value that can't be used is reported once.
        else
            shazamSettings = readShazamSettings(env, { report: true })
    }
    const moveModesChosen = moveFolder !== null ? moveRule(moveChoice.words, commandModes, modes, moveFolder) : null
    const recipe = fingerprintRecipe(tools, dirname(consts.AUDFPRINT_PROGRAM), trimming, TRIM_COPY.join(' '))
    if(audfprintMode)
        threads = fitThreadsToMemory(threads, env)
    checkDiskSpace()
    if(audfprintMode)
        settleWebhookStyle(env, audioFiles.length + precomputedFiles.length)
    startSummaryFiles({
        modes,
        audfprint: audfprintMode ? { parts: searched.parts, pklzCount, shifts, trim, threads } : null,
        tools,
        discord: Boolean(env.WEBHOOK_URL)
    })
    const prepStartedAt = Date.now()
    const { afpts, songs } = await generateFiles(env, trim, shifts, modes, audioFiles, precomputedFiles, recipe)
    if(audioFiles.length > 0)
        info(t('input_preparation_took', { duration: formatSeconds(Date.now() - prepStartedAt) }))

    let otherModes = null
    if(modes.some(mode => mode !== Mode.AUDFPRINT)){
        const songModes = modes.filter(mode => mode !== Mode.AUDFPRINT)
        info(t(songModes.length > 1 ? 'searching_files_with_modes' : 'searching_files_with_mode', { count: songs.length, modes: songModes.join(', ') }))
        if(trim > 0)
            info(t('audio_files_trim_notice', { trim }))
        if(modes.includes(Mode.MUSICBRAINZ)){
            const [minDuration, maxDuration] = duration.split(':').map(Number)
            info(t('musicbrainz_duration_range_notice', { musicbrainz: Mode.MUSICBRAINZ, min: minDuration, max: maxDuration }), Mode.MUSICBRAINZ)
            info(t('musicbrainz_extension_notice', { musicbrainz: Mode.MUSICBRAINZ, extension }), Mode.MUSICBRAINZ)
        }
        // The other modes run alongside the matching stage: see the top of the file.
        // sideBySide: this loop runs while the matching stage does, and
        // temp/_other_modes.json says which files it has not searched yet, for
        // --resume to mention if the run is stopped.
        const sequential = ['on', '1', 'yes', 'true'].includes(String(env.SEQUENTIAL_MODES || '').trim().toLowerCase())
        const searchOtherModes = async sideBySide => {
            const searches = {
                [Mode.MUSICBRAINZ]: { stopped: () => musicbrainzStopped, search: (song, next) => musicbrainz(env, song, extension, duration, next) },
                [Mode.AUDIOTAG]: { stopped: () => audiotagStopped, search: song => audiotag(env, song) },
                [Mode.SHAZAM]: { stopped: () => shazamStopped, search: song => shazam(env, song) }
            }
            const services = Object.keys(searches).filter(mode => modes.includes(mode))
            planSummaryTurns(songs, services)
            // How many services have not searched each song yet.
            const left = songs.map(() => services.length)
            const notePending = () => {
                if(!sideBySide)
                    return
                const pending = songs.filter((_, index) => left[index] > 0).map(song => basename(song))
                try { writeFileSync(OTHER_MODES_FILE, JSON.stringify({ modes: songModes.join(', '), pending }), 'utf-8') }
                catch { /* only --resume's note depends on it */ }
            }
            notePending()
            const searchOne = async (mode, index) => {
                if(!searches[mode].stopped()){
                    info(t('searching_file_with_mode', { file: basename(songs[index]), mode }), mode)
                    await searches[mode].search(songs[index], songs[index + 1])
                }
                summaryTurn(mode, { done: true })
                left[index] -= 1
                if(left[index] === 0)
                    notePending()
            }
            if(sequential){
                for(const index of songs.keys())
                    for(const mode of services)
                        await searchOne(mode, index)
            }
            else {
                // All of them get to their end, even if one stops unexpectedly.
                const ends = await Promise.allSettled(services.map(async mode => {
                    for(const index of songs.keys())
                        await searchOne(mode, index)
                }))
                const broken = ends.find(({ status }) => status === 'rejected')
                if(broken)
                    throw broken.reason
            }
            stopShazam()
        }
        const reservedName = songs.some(song => RESERVED_TEMP_NAMES.has(trimExtension(basename(song)).toLowerCase()))
        if(modes.includes(Mode.AUDFPRINT) && afpts.length > 0 && songs.length > 0 && !sequential && !reservedName){
            info(t('other_modes_side_by_side', { modes: songModes.join(', '), audfprint: Mode.AUDFPRINT }))
            otherModes = { label: songModes.join(', '), finished: false, done: null }
            // Never rejects: the matching stage awaits it at its own pace.
            otherModes.done = searchOtherModes(true)
                .catch(error => warning(t('other_modes_stopped_unexpectedly', { modes: otherModes.label, error: error?.stack || error })))
                .then(() => { otherModes.finished = true })
        }
        else
            await searchOtherModes(false)
    }

    // With other modes, they have searched by now: their results are kept and
    // reported, and only Audfprint mode is left out.
    if(modes.includes(Mode.AUDFPRINT) && afpts.length === 0){
        if(modes.length === 1)
            exit(t('audfprint_need_afpt', { audfprint: Mode.AUDFPRINT }), Mode.AUDFPRINT)
        warning(t('audfprint_need_afpt', { audfprint: Mode.AUDFPRINT }), Mode.AUDFPRINT)
    }
    else if(modes.includes(Mode.AUDFPRINT)){
        writeFileSync(consts.AFPTS_FILE, afpts.join('\n'))
        info(t('searching_precomputed_files', { count: afpts.length, audfprint: Mode.AUDFPRINT, shifts }), Mode.AUDFPRINT)
        info(t('loaded_pklz_total', { count: pklzCount, folder: searched.path }), Mode.AUDFPRINT)
        info(t('using_threads', { count: threads }), Mode.AUDFPRINT)
        // Parallelism lives in the worker (one process per thread). Raising
        // audfprint's own --ncores inside the worker as well would run
        // threads x ncores processes and overload CPU and RAM, so only one
        // level is used.
        // What --resume needs if this search is stopped part-way.
        copyFileSync(consts.PKLZS_FILE, ALL_PKLZS_FILE)
        saveRunState({
            version: RUN_STATE_VERSION,
            startedAt: new Date().toLocaleString('sv-SE'),
            folder: searched.shown,
            parts: searched.parts,
            shifts,
            trim: Number(trim) > 0 ? Number(trim) : 0,
            total: pklzCount,
            queries: afpts.map(path => ({ path, sha1: hashFileSync(path), name: queryName(trimExtension(basename(path))) })),
            // For --move-searched after --resume: the files of the search,
            // and what this one waits for.
            search: { input: inputFolder, modes: commandModes, running: modes, files: originals, names: Object.fromEntries(searchNames) },
            move: moveModesChosen ? { modes: moveModesChosen, folder: moveFolder } : null,
            // --resume keeps its time limit (see shardTimeoutSeconds).
            fingerprintsOnly,
            finished: false
        })
        await runMatchingStage(env, { threads, queries: afpts, total: pklzCount, searching: pklzCount, otherModes, fingerprintsOnly })
    }

    reportWhereResultsAre()
    // A file the search could not prepare, or one a mode did not get to, has
    // no answer from it and stays.
    if(moveModesChosen)
        moveAnswered({ input: inputFolder, files: originals, modes: moveModesChosen, folder: moveFolder })
}

// --folders: the folders of the database --folder takes, with the PKLZ files
// a search of each goes through. false when there is no database folder.
function listDatabaseFolders(){
    const database = consts.DATABASE_FOLDER
    if(!isFolder(database)){
        warning(t('folders_missing', { folder: database }))
        return false
    }
    const folders = databaseFolders(database)
    if(folders.length === 0){
        info(t('folders_none', { folder: database }))
        return true
    }
    const whole = folders.find(({ folder }) => folder === '')
    info(t('folders_title', { folder: database, count: whole ? whole.count : 0 }))
    for(const { folder, count } of folders.filter(({ folder }) => folder !== ''))
        console.log(`  ${folder} (${count})`)
    return true
}

init().catch(error => {
    // Without this an unexpected throw is an unhandled rejection: Node prints a
    // bare stack and exits, and nothing says which phase failed.
    console.error(`[${t('tag_error')}]: ${t('stopped_unexpectedly', { error: error?.stack || error })}`)
    process.exit(1)
})