const { appendFileSync, existsSync } = require('node:fs')
const consts = require('./consts')

// The date and time on this computer, as "2026-11-25_14-03-51": the name of
// each run's results folder.
function generateUnique(){
    const now = new Date()
    const two = number => String(number).padStart(2, '0')
    return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}_${two(now.getHours())}-${two(now.getMinutes())}-${two(now.getSeconds())}`
}

// One JSON object per line, with the time first. A log that can't be written
// never stops a search.
function appendLogLine(logFile, entry){
    if(!logFile)
        return
    try {
        appendFileSync(logFile, `${JSON.stringify({ timestamp: new Date().toISOString(), ...entry })}
`, 'utf-8')
    }
    catch { /* the search goes on without the log */ }
}

// Only the last 4 characters of a key ever reach a log file, and none of a
// value shorter than 8, which would show most of it.
function maskKey(key){
    return key && key.length >= 8 ? `****${key.slice(-4)}` : '****'
}

function sleep(seconds) {
    return new Promise(resolve => setTimeout(resolve, seconds * 1000))
}

// Text without control characters. A name from a database file or from a
// search service can hold codes that make a terminal erase lines, change its
// title or show lines WerZatSong never wrote.
function printable(text){
    return String(text ?? '').replace(/[\x00-\x1f\x7f-\x9f]+/g, ' ')
}

// What goes before a song in an FFmpeg command: see consts.SONG_FORMATS.
function songInput(file){
    return ['-format_whitelist', consts.SONG_FORMATS, '-i', file]
}

function trimExtension(filename){
    return filename.split('.').slice(0, -1).join('.')
}

// Split an env-provided command like "python3" / "C:\Python\python.exe" /
// "py -3" into executable + leading args, so it can be used with execFile
// and spawn (argument arrays, no shell). If the whole string is an existing
// file path (may contain spaces), it is used as-is.
function splitCommand(command){
    const trimmed = (command || '').trim()
    if(trimmed === '')
        return { exe: trimmed, preArgs: [] }
    if(existsSync(trimmed))
        return { exe: trimmed, preArgs: [] }
    const parts = trimmed.split(/\s+/)
    return { exe: parts[0], preArgs: parts.slice(1) }
}

/*
 * On Windows, a quoted path that ends in a backslash ("D:\my songs\") reaches
 * the program as D:\my songs" followed by everything typed after it, all in
 * one argument: the Command Prompt and Windows PowerShell 5.1 both pass it
 * that way. A Windows path can never hold a ", so an argument whose first "
 * ends it or comes before a space is split back there, with its backslash
 * put back. Changes args (an argv array) in place, from its third item on.
 *
 * That is exact only while the joined argument runs to the end of the line:
 * it does when nothing after the path was in quotes with a space in it. When
 * something was ("D:\my songs\" --move-searched "D:\done here"), Windows has
 * already lost which spaces were inside the quotes, and a guess could move
 * files into the wrong folder. Returns false then, and true when the
 * arguments are sure.
 */
function repairArguments(args = process.argv, platform = process.platform){
    if(platform !== 'win32')
        return true
    const items = args.slice(2)
    const repaired = []
    let sure = true
    items.forEach((arg, index) => {
        const text = String(arg)
        const at = text.indexOf('"')
        if(at === -1 || !/^(\s|$)/.test(text.slice(at + 1))){
            repaired.push(arg)
            return
        }
        if(index < items.length - 1 && /\S/.test(text.slice(at + 1)))
            sure = false
        repaired.push(`${text.slice(0, at)}\\`)
        for(const rest of text.slice(at + 1).split(/\s+/))
            if(rest.replace(/"/g, '') !== '')
                repaired.push(rest.replace(/"/g, ''))
    })
    args.splice(2, args.length - 2, ...repaired)
    return sure
}

// An option name without its case, dashes and underscores: Move_Searched,
// moveSearched and MOVE-SEARCHED are all movesearched.
const squashed = name => String(name).toLowerCase().replace(/[-_]/g, '')

// The name in names (long options, without the --) that a typed name stands
// for, in any case and with or without its dashes, or null.
function knownOption(name, names){
    const typed = squashed(name)
    return typed === '' ? null : names.find(known => squashed(known) === typed) ?? null
}

/*
 * Option names ignore case, and the dashes and underscores inside them:
 * --AUDFPRINT, --auDFprInT, --Move_Searched and --moveSearched are
 * --audfprint and --move-searched. names: the long options of the command,
 * without the --; a name that is none of them stays as it was typed.
 * shortLetters: its one-letter options, so that -H and -L are -h and -l.
 * switches: the options of names that are on or off. A true or false after
 * one of them, typed after a space or an =, is written in lower case, the
 * only case in which it is read as the option's value (--Shazam FALSE is
 * --shazam false). Every other word, such as a folder, stays as it was
 * typed. Nothing after -- is an option. Changes args (an argv array) in
 * place, from its third item on.
 */
function normalizeOptionNames(args, names, shortLetters = SHORT_LETTERS, switches = []){
    const end = args.indexOf('--', 2)
    const shortOptions = new RegExp(`^-[${shortLetters}]+$`, 'i')
    for(let index = 2; index < (end === -1 ? args.length : end); index++){
        const arg = String(args[index])
        const equals = arg.indexOf('=')
        const name = equals === -1 ? arg : arg.slice(0, equals)
        const rest = equals === -1 ? '' : arg.slice(equals)
        const known = /^--[^-]/.test(name) ? knownOption(name.slice(2), names) : null
        const trueFalse = word => /^(true|false)$/i.test(word) ? word.toLowerCase() : word
        if(known !== null && switches.includes(known)){
            args[index] = `--${known}${rest === '' ? '' : `=${trueFalse(rest.slice(1))}`}`
            if(rest === '' && index + 1 < (end === -1 ? args.length : end))
                args[index + 1] = trueFalse(String(args[index + 1]))
        }
        else if(known !== null)
            args[index] = `--${known}${rest}`
        else if(shortLetters !== '' && shortOptions.test(name))
            args[index] = `${name.toLowerCase()}${rest}`
    }
}

// The options of werzatsong.js whose value can have spaces: a name, a folder,
// a language, API keys written "key1, key2", or ladders written "share, chance".
const SPACED_VALUES = ['--webhook-name', '--input', '--folder', '--move-searched', '--merge', '--language', '-l', '--audiotag-key', '--musicbrainz-key', '--ladder']
// The one-letter options of werzatsong.js: -h, -v, -u and -l.
const SHORT_LETTERS = 'hvul'
// The long options of werzatsong.js, without the --, for normalizeOptionNames:
// it runs before yargs knows them. Each .option() of werzatsong.js is here.
const WERZATSONG_OPTIONS = [
    'help', 'version', 'update', 'check', 'folders',
    'audfprint', 'audiotag', 'musicbrainz', 'shazam',
    'language', 'trim', 'input', 'move-searched',
    'no-discord', 'no-prompt', 'webhook-link', 'webhook-name', 'webhook-avatar',
    'musicbrainz-key', 'duration', 'extension',
    'audiotag-key', 'audiotag-seconds', 'audiotag-min-seconds', 'audiotag-cooldown-min', 'audiotag-cooldown-max', 'audiotag-pause-after', 'audiotag-pause-seconds',
    'shazam-max-windows', 'shazam-give-up-after',
    'folder', 'threads', 'shifts', 'shard-timeout', 'no-song-limit', 'resume', 'log', 'summary-order', 'ladder', 'webhook-style', 'analyze-only',
    'merge', 'shard-files', 'max-dropped'
]
// The options of WERZATSONG_OPTIONS that are on or off, for normalizeOptionNames.
const WERZATSONG_SWITCHES = ['check', 'folders', 'audfprint', 'audiotag', 'musicbrainz', 'shazam', 'no-prompt', 'no-song-limit', 'resume', 'analyze-only']

/*
 * Groups the words of a command before anything reads them. An option is a
 * word that starts with --, or a - followed by one-letter options only (-h,
 * -hv, -l=it). Any other word that starts with one - is a plain word, such as
 * -audfprint or the - of "Artist - Album"; a word like -1 is left for the
 * options that take a number. -- ends the options.
 *
 * A value typed without quotes (--webhook-name Night Shift) arrives one word
 * at a time. After an option of SPACED_VALUES, in either form (--input or
 * --input=), the words up to the next option are joined into one value, with
 * a space between them; empty words, such as a "" next to other words, add
 * nothing. A value that starts with - is passed on as --option=value, the
 * only form in which it is read as a value. Anywhere else, a plain word that
 * starts with - is taken out: it would be read as a row of one-letter options
 * (-audfprint as -a -u -d and so on, -u among them).
 *
 * The words after --help or -h are the names of the options to show, so
 * they stay as they are.
 *
 * Changes args (an argv array) in place, from its third item on. Returns the
 * values, each with its option and its words (none for an option of
 * SPACED_VALUES typed without a value), the words taken out, and the words
 * after --help (null without it).
 */
function groupArguments(args = process.argv){
    const items = args.slice(2).map(String)
    const shortOptions = new RegExp(`^-[${SHORT_LETTERS}]+(=|$)`)
    const isOption = arg => arg.startsWith('--') || shortOptions.test(arg)
    const isHelp = arg => arg === '--help' || new RegExp(`^-[${SHORT_LETTERS}]*h[${SHORT_LETTERS}]*$`).test(arg)
    const grouped = []
    const values = []
    const dropped = []
    let help = null
    let index = 0
    while(index < items.length){
        const arg = items[index++]
        if(arg === '--' || isHelp(arg)){
            if(arg !== '--')
                help = items.slice(index)
            grouped.push(arg, ...items.slice(index))
            break
        }
        if(/^-[^\d-]/.test(arg) && !isOption(arg)){
            dropped.push(arg)
            continue
        }
        const equals = arg.indexOf('=')
        const name = equals === -1 ? arg : arg.slice(0, equals)
        if(!isOption(arg) || !SPACED_VALUES.includes(name)){
            grouped.push(arg)
            continue
        }
        const words = equals === -1 ? [] : [arg.slice(equals + 1)]
        while(index < items.length && !isOption(items[index]))
            words.push(items[index++])
        if(words.length === 0){
            values.push({ option: name, value: '', words })
            grouped.push(arg)
            continue
        }
        const value = words.length === 1 ? words[0] : words.filter(word => word !== '').join(' ')
        values.push({ option: name, value, words })
        grouped.push(...(equals === -1 && !value.startsWith('-') ? [name, value] : [`${name}=${value}`]))
    }
    args.splice(2, args.length - 2, ...grouped)
    return { values, dropped, help }
}

module.exports = { SPACED_VALUES, WERZATSONG_OPTIONS, WERZATSONG_SWITCHES, appendLogLine, generateUnique, groupArguments, knownOption, maskKey, normalizeOptionNames, printable, repairArguments, sleep, songInput, splitCommand, trimExtension }
