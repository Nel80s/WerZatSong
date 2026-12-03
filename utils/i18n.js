/*
 * The language of WerZatSong's texts.
 *
 * Chosen with --language on the command line, or LANGUAGE in .env (English
 * when neither is set).
 * The value is compared without case or accents, so "italian", "Italiano" and
 * "ITALIANO" all work, as do "francais" and "Portugues". An unknown value is
 * reported in English by werzatsong.js and the run carries on in English.
 *
 * The scripts werzatsong.js starts (scripts/*.js, the audfprint Python code)
 * never see --language; they get the language through WERZATSONG_LANGUAGE,
 * which is set here and inherited by every child process.
 *
 * Texts live in localizations/console_strings_<language>.json, and every
 * such file is a language: adding one is all it takes. A key missing from a
 * translation falls back to the English text, and a key missing from that to
 * the key itself, so a gap never stops a run.
 */

const { readFileSync, readdirSync } = require('node:fs')
const { join } = require('node:path')

const LOCALIZATIONS_FOLDER = join(__dirname, '..', 'localizations')
const ENV_FILE = join(__dirname, '..', '.env')
const LANGUAGE_ENV = 'WERZATSONG_LANGUAGE'
const DEFAULT_LANGUAGE = 'English'
const STRINGS_FILE = /^console_strings_(.+)\.json$/

function fold(text){
    return String(text ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase()
}

const asciiCode = text => fold(text).replace(/[^a-z0-9_-]/g, '')

function readJson(path){
    try {
        const parsed = JSON.parse(readFileSync(path, 'utf-8'))
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null
    }
    catch {
        return null
    }
}

/*
 * The languages of a localizations folder, English first. For each one:
 * names: what --language accepts (the file's own <language>, then the
 * "language_names" it lists, such as "Italiano, Italian"). code: what child
 * processes get in WERZATSONG_LANGUAGE ("language_code", plain ASCII). yargs:
 * the locale of yargs' own texts ("yargs_locale"). file: the file itself,
 * spelled as the folder has it.
 */
function findLanguages(folder = LOCALIZATIONS_FOLDER){
    let files = []
    try { files = readdirSync(folder) }
    catch {}
    const found = new Map()
    for(const file of files.sort()){
        const match = STRINGS_FILE.exec(file)
        const strings = match ? readJson(join(folder, file)) : null
        if(!strings)
            continue
        const language = match[1].normalize('NFC')
        const listed = String(strings.language_names ?? '').split(',').map(name => name.trim()).filter(Boolean)
        const code = asciiCode(strings.language_code || language) || asciiCode(language)
        if(found.has(language) || [...found.values()].some(known => known.code === code))
            continue
        found.set(language, { names: [...new Set([language, ...listed])], code, yargs: String(strings.yargs_locale || code), file: join(folder, file) })
    }
    if(!found.has(DEFAULT_LANGUAGE))
        found.set(DEFAULT_LANGUAGE, { names: [DEFAULT_LANGUAGE], code: 'en', yargs: 'en', file: join(folder, `console_strings_${DEFAULT_LANGUAGE}.json`) })
    const order = [...found.keys()].sort((a, b) => a === DEFAULT_LANGUAGE ? -1 : b === DEFAULT_LANGUAGE ? 1 : fold(a).localeCompare(fold(b)))
    return Object.fromEntries(order.map(language => [language, found.get(language)]))
}

const LANGUAGES = findLanguages()

// The language a --language value stands for, by name or by its code
// ("Italiano", "Italian", "it"), or null.
function resolveLanguage(value){
    const wanted = fold(value)
    if(wanted === '')
        return null
    for(const [language, { names, code }] of Object.entries(LANGUAGES)){
        if(code === wanted || names.some(name => fold(name) === wanted))
            return language
    }
    return null
}

function languageFromCode(code){
    const wanted = fold(code)
    return Object.keys(LANGUAGES).find(language => LANGUAGES[language].code === wanted) || null
}

// The value given with --language, '' when it has none, undefined when the
// option is not there. Read straight from the arguments because the texts are
// needed before yargs runs (its --help is translated too). The last one wins,
// as it does in yargs.
function languageFromArgv(args){
    let found
    // After --help, a -l with no language is the name of the option to show.
    let afterHelp = false
    for(let i = 0; i < args.length; i++){
        const arg = String(args[i])
        if(arg === '--')
            break
        if(arg === '--help' || /^-[hvul]*h[hvul]*$/.test(arg))
            afterHelp = true
        if(arg === '--language' || arg === '-l'){
            const next = args[i + 1]
            if(next !== undefined && !String(next).startsWith('-'))
                found = String(next)
            else if(!afterHelp)
                found = ''
        }
        else if(arg.startsWith('--language='))
            found = arg.slice('--language='.length)
        else if(arg.startsWith('-l='))
            found = arg.slice('-l='.length)
    }
    return found
}

// LANGUAGE in WerZatSong's own .env, read from the file and not from the
// environment: on Linux, LANGUAGE is often set for the system's own use.
function languageFromEnvFile(file = ENV_FILE){
    try {
        const value = String(require('dotenv').parse(readFileSync(file)).LANGUAGE ?? '').trim()
        return value === '' ? undefined : value
    }
    catch {
        return undefined
    }
}

// --language first, then the language of the program that started this one,
// then LANGUAGE in .env. A --language without a value counts as left out,
// and missing says it was there.
function pickLanguage(args = process.argv.slice(2), env = process.env, envFile = ENV_FILE){
    const given = languageFromArgv(args)
    const missing = given !== undefined && given.trim() === ''
    const requested = missing ? undefined : given
    const fromParent = languageFromCode(env[LANGUAGE_ENV])
    const wanted = requested !== undefined ? requested : fromParent ? undefined : languageFromEnvFile(envFile)
    if(wanted !== undefined){
        const language = resolveLanguage(wanted)
        return language ? { language, unsupported: null, missing } : { language: DEFAULT_LANGUAGE, unsupported: wanted, missing }
    }
    return { language: fromParent || DEFAULT_LANGUAGE, unsupported: null, missing }
}

function stringsFile(language){
    return LANGUAGES[language]?.file || join(LOCALIZATIONS_FOLDER, `console_strings_${language}.json`)
}

function loadStrings(language){
    try {
        const parsed = JSON.parse(readFileSync(stringsFile(language), 'utf-8'))
        return parsed && typeof parsed === 'object' ? parsed : {}
    }
    catch {
        return {}
    }
}

// {name} is replaced by vars.name in one pass, so a value that itself holds
// "{something}" (a file name, say) is never replaced a second time. A
// placeholder without a value is left as it is.
function fill(template, vars = {}){
    return String(template).replace(/\{(\w+)\}/g, (whole, name) =>
        Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : whole)
}

const { language, unsupported, missing } = pickLanguage()
const english = loadStrings(DEFAULT_LANGUAGE)
const strings = language === DEFAULT_LANGUAGE ? english : loadStrings(language)
process.env[LANGUAGE_ENV] = LANGUAGES[language].code

function has(key){
    return Object.prototype.hasOwnProperty.call(strings, key) || Object.prototype.hasOwnProperty.call(english, key)
}

// A number with decimals filled into a text is written with the mark of the
// language, decimal_separator in its file: 1.5 GB in English, 1,5 GB in
// Italian. Versions (3.1.1, or a two-part one) are left as they are.
const DECIMAL_NUMBER = /^-?\d+\.\d+$/
function localNumbers(vars){
    const mark = strings.decimal_separator ?? '.'
    if(mark === '.')
        return vars
    const local = {}
    for(const [name, value] of Object.entries(vars)){
        const decimal = (typeof value === 'number' && Number.isFinite(value) && !Number.isInteger(value))
            || (typeof value === 'string' && DECIMAL_NUMBER.test(value))
        local[name] = decimal && !/version|online|current/i.test(name) ? String(value).replace('.', mark) : value
    }
    return local
}

function t(key, vars = {}){
    const template = strings[key] ?? english[key] ?? key
    return fill(template, localNumbers(vars))
}

// The English text, whatever the language: for the few messages that have to
// be readable before the language is known to be valid.
function tEnglish(key, vars = {}){
    return fill(english[key] ?? key, vars)
}

const supportedLanguageNames = Object.values(LANGUAGES).flatMap(({ names }) => names)
const supportedLanguageCodes = Object.values(LANGUAGES).map(({ code }) => code)

module.exports = {
    DEFAULT_LANGUAGE,
    LANGUAGE_ENV,
    LANGUAGES,
    LOCALIZATIONS_FOLDER,
    asciiCode,
    fill,
    findLanguages,
    has,
    language,
    languageFromArgv,
    languageMissing: missing,
    languageFromEnvFile,
    loadStrings,
    pickLanguage,
    resolveLanguage,
    stringsFile,
    supportedLanguageCodes,
    supportedLanguageNames,
    t,
    tEnglish,
    unsupportedLanguage: unsupported,
    yargsLocale: LANGUAGES[language].yargs
}
