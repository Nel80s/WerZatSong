'use strict'

/*
 * --check: whether everything a search needs is there, without changing or
 * searching anything. .env is only read, never created. Broken tools are
 * problems; a missing database, webhook or key is only a note, because a
 * search can do without them.
 */

const { spawnSync } = require('node:child_process')
const { existsSync, readFileSync } = require('node:fs')
const { join } = require('node:path')
const consts = require('./consts')
const { isFolder, listPklz } = require('./database')
const { t } = require('./i18n')
const { isInside } = require('./input')
const { info, success, warning } = require('./messages')
const { checkToolchain, shazamioVersion } = require('./toolchain')
const { hasAcoustidKey, hasAudiotagKey, hasWebhook, pictureInUse, webhookIdentity, webhookSetting } = require('./validators')

const TOOL_COMMANDS = ['NODE_COMMAND', 'PYTHON_COMMAND', 'FFMPEG_COMMAND']
const CREDITS_FILE = join(__dirname, '..', 'resources', 'credits', 'pklz-credits.tsv')

const parsed = path => {
    try { return consts.parseEnv(readFileSync(path)) }
    catch { return null }
}
const blank = value => String(value ?? '').trim() === ''

// .env as a search would read it, without writing anything.
function readSettings(){
    const env = parsed(consts.ENV_FILE)
    const defaults = parsed(consts.EXAMPLE_ENV_FILE) || {}
    const settings = { ...(env || {}) }
    for(const name of TOOL_COMMANDS)
        if(blank(settings[name]))
            settings[name] = blank(process.env[name]) ? defaults[name] || '' : process.env[name]
    const runs = command => {
        const result = spawnSync(command, ['--version'], { stdio: 'ignore', timeout: 15 * 1000 })
        return !result.error && result.status === 0
    }
    if(String(settings.PYTHON_COMMAND).trim() === 'python' && !runs('python') && runs('python3'))
        settings.PYTHON_COMMAND = 'python3'
    return { settings, hasEnv: env !== null }
}

// splitCommand: how werzatsong.js turns a command from .env into a program
// and its first arguments.
async function runCheck({ splitCommand }){
    const { settings, hasEnv } = readSettings()
    let problems = 0
    const good = (name, detail) => success(t('check_line', { name, detail }))
    const note = (name, detail) => info(t('check_line', { name, detail }))
    const bad = text => {
        problems += 1
        warning(text)
    }
    info(t('check_start'))

    const python = splitCommand(settings.PYTHON_COMMAND)
    const tools = await checkToolchain({
        node: splitCommand(settings.NODE_COMMAND),
        python,
        ffmpeg: splitCommand(settings.FFMPEG_COMMAND)
    }, { workerNode: true, python: true, pythonModules: true, decoder: true, trimmer: true, fpcalc: true })
    good('Node.js', tools.node)
    if(tools.workerNode && tools.workerNode !== tools.node)
        good(`Node.js (${t('tool_label_worker_node')})`, tools.workerNode)
    if(tools.python){
        good('Python', `${tools.python.version} (${tools.python.executable})`)
        const modules = Object.entries(tools.python.modules).map(([name, version]) => `${name} ${version}`)
        if(modules.length > 0 && tools.python.missing.length === 0)
            good(t('check_python_packages'), modules.join(', '))
    }
    if(tools.decoder?.version)
        good(`FFmpeg (${t('tool_label_decoder')})`, tools.decoder.version.replace(/ Copyright.*$/, ''))
    if(tools.trimmer)
        good('FFmpeg', tools.trimmer.replace(/ Copyright.*$/, ''))
    // Only where the system's own is used: the copies in libs/fpcalc come
    // with WerZatSong.
    if(tools.fpcalc)
        good('fpcalc', t('check_fpcalc_system', { version: tools.fpcalc }))
    for(const problem of tools.problems)
        bad(problem)
    for(const remark of tools.notes)
        warning(remark)

    if(tools.python){
        const { version, recent } = await shazamioVersion(python)
        if(!version)
            bad(t('check_line', { name: 'Shazam', detail: t('check_shazam_missing') }))
        else if(!recent)
            bad(t('check_line', { name: 'Shazam', detail: t('check_shazam_old', { version }) }))
        else
            good('Shazam', t('check_shazam_ok', { version }))
    }

    const database = consts.DATABASE_FOLDER
    if(!isFolder(database))
        note(t('check_database_label'), t('check_database_missing', { folder: database }))
    else {
        const { files, archives } = listPklz(database, { skipMerged: true })
        const count = files.length
        if(count > 0)
            good(t('check_database_label'), t('check_database_count', { count, folder: database }))
        else
            note(t('check_database_label'), t(archives > 0 ? 'check_database_archives' : 'check_database_empty', { folder: database, count: archives }))
    }

    // INPUT_FOLDER in .env: a search without --input stops when it is one of
    // the folders every search empties, or not a folder. WerZatSong's own
    // input folder is made by the search.
    if(consts.INPUT_SETTING !== ''){
        const folder = consts.INPUT_FOLDER
        const line = detail => bad(t('check_line', { name: t('check_input_label'), detail: t(detail, { folder }) }))
        if([consts.PRECOMPUTED_FOLDER, consts.PROCESSED_FOLDER, consts.TEMP_FOLDER].some(wiped => isInside(wiped, folder)))
            line('check_input_reserved')
        else if(!isFolder(folder))
            line('check_input_missing')
        else
            good(t('check_input_label'), t('check_input_ok', { folder }))
    }

    if(!hasEnv)
        info(t('check_env_missing'))
    else {
        const setting = (name, set, missing) => set ? good(name, t('check_setting_ok')) : note(name, t(missing))
        setting('Discord', hasWebhook(settings.WEBHOOK_URL), webhookSetting(settings.WEBHOOK_URL) === 'invalid' ? 'check_webhook_invalid' : 'check_webhook_missing')
        // A name or picture that cannot be used only gives way to
        // WerZatSong's own, so it is not a problem.
        if(hasWebhook(settings.WEBHOOK_URL)){
            const identity = webhookIdentity({ env: settings })
            for(const remark of [...identity.notes, ...(await pictureInUse(identity.pictures)).notes])
                warning(remark, 'discord')
        }
        setting('Audiotag', hasAudiotagKey(settings.AUDIOTAG_KEY), 'check_audiotag_missing')
        setting('AcoustID', hasAcoustidKey(settings.ACOUSTID_KEY), 'check_acoustid_missing')
    }

    if(existsSync(CREDITS_FILE))
        good(t('check_credits_label'), t('check_credits_ok'))
    else
        bad(t('check_line', { name: t('check_credits_label'), detail: t('check_credits_missing') }))

    if(problems === 0)
        success(t('check_ready'))
    else
        warning(t('check_not_ready', { count: problems }))
    return problems === 0
}

module.exports = { readSettings, runCheck }
