/*
 * Updates WerZatSong to the newest version (node werzatsong.js --update,
 * update-werzatsong.cmd on Windows, ./update-werzatsong.sh on Linux and
 * macOS, or node scripts/update.js). It asks before changing anything,
 * unless --no-prompt is given.
 *
 *  - A folder cloned with Git is updated with Git: git fetch, then a merge
 *    that only goes ahead when it is a fast-forward, so Git stops before it
 *    would overwrite a file changed in the folder.
 *  - Any other folder gets the files of the main branch on GitHub, as a
 *    .tar.gz: the files that are new or different are written, werzatsong.js
 *    last, so an update cut short is finished by running it again. .env, the
 *    database, the results and the other folders WerZatSong makes are never
 *    written to, and a database folder set in utils/consts.js is kept.
 *
 * Only a version newer than the one in the folder counts, and none older than
 * 3.1.1. When package.json or requirements.txt changes, the packages are
 * installed again.
 */

const { spawnSync } = require('node:child_process')
const { chmodSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } = require('node:fs')
const { dirname, join, posix } = require('node:path')
const { gunzipSync } = require('node:zlib')
// Before anything reads the arguments (utils/i18n.js does, for --language).
// Option names can be typed in any case (see utils/helpers.js).
const { normalizeOptionNames, repairArguments, splitCommand } = require('../utils/helpers')
const argumentsSure = repairArguments(process.argv)
normalizeOptionNames(process.argv, ['no-prompt', 'language'], 'l')
const { t } = require('../utils/i18n')
const runLock = require('../utils/lock')
const { exit, info, success, warning } = require('../utils/messages')

const ROOT = join(__dirname, '..')
// The main branch of the repository the README links to.
const ARCHIVE_URL = 'https://github.com/Nel80s/WerZatSong/archive/refs/heads/main.tar.gz'
// For tests: another .tar.gz to update from, as a link or a file.
const ARCHIVE_SOURCE = process.env.WERZATSONG_UPDATE_ARCHIVE || ARCHIVE_URL
const DOWNLOAD_TIMEOUT_MS = 10 * 60 * 1000
const OLDEST_VERSION = 'v3.1.1'
// What the files of a new version never replace: the settings, the database,
// the results and the folders WerZatSong makes while it runs.
const KEPT_FOLDERS = new Set(['.git', '.venv', 'cache', 'database', 'input', 'logs', 'node_modules', 'precomputed', 'processed', 'temp'])
const KEPT_FILES = new Set(['.env', 'credits-overrides.tsv', 'werzatsong.lock'])
const VERSION_PATTERN = /const PROGRAM_VERSION = '([^']+)'/
const DATABASE_FOLDER_PATTERN = /^(\s*DATABASE_FOLDER:\s*)(['"])(.*?)\2/m
const PACKAGE_FILES = ['package.json', 'requirements.txt']

const versionOf = text => VERSION_PATTERN.exec(String(text))?.[1] ?? null

// -1, 0 or 1, comparing "v3.1.10" and "3.2" number by number.
function compareVersions(one, other){
    const parts = version => String(version).replace(/^v/i, '').split(/[.-]/).map(part => Number.parseInt(part, 10) || 0)
    const [a, b] = [parts(one), parts(other)]
    for(let i = 0; i < Math.max(a.length, b.length); i++){
        const difference = (a[i] || 0) - (b[i] || 0)
        if(difference !== 0)
            return Math.sign(difference)
    }
    return 0
}

// A version online counts when it is newer than the one here and not older
// than OLDEST_VERSION.
const isNewer = (online, current) => online !== null && compareVersions(online, OLDEST_VERSION) >= 0 && (current === null || compareVersions(online, current) > 0)

function readText(path){
    try { return readFileSync(path, 'utf-8') }
    catch { return null }
}

function readBytes(path){
    try { return readFileSync(path) }
    catch { return null }
}

/*
 * The files of a .tar archive: [{ path, mode, data }]. Folders, links and
 * other entries are left out. Long names come from pax headers (GitHub's
 * archives use them) or from GNU long-name entries.
 */
function readTar(buffer){
    const files = []
    let offset = 0
    let longName = null
    const text = (bytes) => bytes.toString('utf-8').replace(/\0[\s\S]*$/, '')
    while(offset + 512 <= buffer.length){
        const header = buffer.subarray(offset, offset + 512)
        if(header.every(byte => byte === 0))
            break
        const field = (start, length) => text(header.subarray(start, start + length))
        const size = Number.parseInt(field(124, 12).trim() || '0', 8)
        const mode = Number.parseInt(field(100, 8).trim() || '0', 8)
        const type = field(156, 1) || '0'
        const prefix = field(345, 155)
        const name = prefix ? `${prefix}/${field(0, 100)}` : field(0, 100)
        const data = buffer.subarray(offset + 512, offset + 512 + size)
        offset += 512 + Math.ceil(size / 512) * 512
        if(type === 'x'){
            // Records of the form "<length> <key>=<value>\n".
            for(const record of data.toString('utf-8').split('\n')){
                const match = /^\d+ path=(.*)$/.exec(record)
                if(match)
                    longName = match[1]
            }
            continue
        }
        if(type === 'L'){
            longName = text(data)
            continue
        }
        const path = longName ?? name
        longName = null
        if(type === '0' || type === '7')
            files.push({ path, mode, data })
    }
    return files
}

/*
 * The files of a WerZatSong archive, with paths inside WerZatSong's folder:
 * the archive's own top folder is taken off, and a path that would lead out
 * of the folder makes the whole archive unusable. null when it is not a copy
 * of WerZatSong.
 */
function archiveFiles(buffer){
    let entries
    try { entries = readTar(gunzipSync(buffer)) }
    catch { return null }
    const files = new Map()
    let top = null
    for(const { path, mode, data } of entries){
        const parts = path.replace(/\\/g, '/').split('/')
        top ??= parts[0]
        if(parts[0] !== top || parts.length < 2)
            return null
        const inside = parts.slice(1).join('/')
        if(inside === '' || posix.isAbsolute(inside) || inside.split('/').some(part => part === '..' || part === ''))
            return null
        files.set(inside, { mode, data })
    }
    return files.has('werzatsong.js') && files.has('package.json') ? files : null
}

const isKept = path => KEPT_FILES.has(path) || KEPT_FOLDERS.has(path.split('/')[0])

async function download(source){
    if(!/^https?:\/\//i.test(source))
        return readFileSync(source)
    const response = await fetch(source, { signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS) })
    if(!response.ok)
        throw new Error(`HTTP ${response.status}`)
    return Buffer.from(await response.arrayBuffer())
}

// Whether to go ahead: "y", or the first letter of "yes" in the language in
// use. null when nothing can be read from the console.
async function confirmed(noPrompt){
    if(noPrompt)
        return true
    const { requestValue } = require('../utils/validators')
    const answer = await requestValue(t('update_question'))
    if(answer === null){
        warning(t('update_no_input'))
        return null
    }
    const letter = answer.trim().toLowerCase().charAt(0)
    return letter !== '' && (letter === 'y' || letter === t('update_yes_letter').toLowerCase())
}

function git(args, options = {}){
    return spawnSync('git', ['-C', ROOT, ...args], { encoding: 'utf-8', windowsHide: true, ...options })
}

// The packages of package.json and requirements.txt, installed again when the
// update changed either file.
function installPackages(before){
    let ok = true
    if(readText(join(ROOT, 'package.json')) !== before['package.json']){
        info(t('update_installing_node'))
        // npm is npm.cmd on Windows, which only starts through the shell.
        const result = spawnSync('npm', ['install'], { cwd: ROOT, stdio: 'inherit', shell: process.platform === 'win32' })
        if(result.status !== 0){
            warning(t('update_install_failed', { command: 'npm install' }))
            ok = false
        }
    }
    if(readText(join(ROOT, 'requirements.txt')) !== before['requirements.txt']){
        info(t('update_installing_python'))
        const { readSettings } = require('../utils/check')
        const { exe, preArgs } = splitCommand(readSettings().settings.PYTHON_COMMAND || 'python')
        const result = spawnSync(exe, [...preArgs, '-m', 'pip', 'install', '-r', 'requirements.txt'], { cwd: ROOT, stdio: 'inherit' })
        if(result.status !== 0){
            warning(t('update_install_failed', { command: 'pip install -r requirements.txt' }))
            ok = false
        }
    }
    return ok
}

async function updateWithGit(current, noPrompt){
    info(t('update_git'))
    const version = git(['--version'])
    if(version.error || version.status !== 0){
        warning(t('update_git_missing', { error: version.error?.message || version.stderr.trim() }))
        return false
    }
    if(git(['rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{u}']).status !== 0){
        warning(t('update_git_no_upstream'))
        return false
    }
    if(git(['fetch'], { stdio: ['ignore', 'inherit', 'inherit'] }).status !== 0){
        warning(t('update_git_fetch_failed'))
        return false
    }
    const count = Number(git(['rev-list', '--count', 'HEAD..@{u}']).stdout.trim()) || 0
    const online = versionOf(git(['show', '@{u}:werzatsong.js']).stdout)
    if(count === 0 || !isNewer(online, current)){
        success(t('update_up_to_date', { version: current }))
        return true
    }
    info(t('update_git_available', { online, count }))
    const answer = await confirmed(noPrompt)
    if(answer !== true){
        if(answer === false)
            info(t('update_declined'))
        return answer === false
    }
    const before = Object.fromEntries(PACKAGE_FILES.map(name => [name, readText(join(ROOT, name))]))
    if(git(['merge', '--ff-only', '@{u}'], { stdio: ['ignore', 'inherit', 'inherit'] }).status !== 0){
        warning(t('update_git_merge_failed'))
        return false
    }
    success(t('update_done_git', { version: current, online }))
    return installPackages(before)
}

async function updateFromArchive(current, noPrompt){
    info(t('update_downloading'))
    let files
    try { files = archiveFiles(await download(ARCHIVE_SOURCE)) }
    catch(error){
        warning(t('update_download_failed', { error: error.cause?.message || error.message }))
        return false
    }
    if(files === null){
        warning(t('update_archive_invalid'))
        return false
    }
    const online = versionOf(files.get('werzatsong.js').data)
    if(!isNewer(online, current)){
        success(t('update_up_to_date', { version: current }))
        return true
    }
    // The database folder of utils/consts.js stays the one set here.
    const consts = files.get('utils/consts.js')
    const kept = DATABASE_FOLDER_PATTERN.exec(readText(join(ROOT, 'utils', 'consts.js')) || '')
    let keptFolder = null
    if(consts && kept && DATABASE_FOLDER_PATTERN.exec(consts.data.toString('utf-8'))?.[3] !== kept[3]){
        const text = consts.data.toString('utf-8').replace(DATABASE_FOLDER_PATTERN, (whole, start, quote) => `${start}${quote}${kept[3]}${quote}`)
        files.set('utils/consts.js', { ...consts, data: Buffer.from(text, 'utf-8') })
        keptFolder = kept[3]
    }
    // package.json and requirements.txt come next to last and werzatsong.js
    // last: an update cut short still says the old version, so running it
    // again writes the rest.
    const order = path => path === 'werzatsong.js' ? 2 : PACKAGE_FILES.includes(path) ? 1 : 0
    const changed = [...files.keys()]
        .filter(path => !isKept(path))
        .filter(path => !readBytes(join(ROOT, path))?.equals(files.get(path).data))
        .sort((a, b) => order(a) - order(b))
    info(t('update_available', { online, count: changed.length }))
    const answer = await confirmed(noPrompt)
    if(answer !== true){
        if(answer === false)
            info(t('update_declined'))
        return answer === false
    }
    const before = Object.fromEntries(PACKAGE_FILES.map(name => [name, readText(join(ROOT, name))]))
    for(const path of changed){
        const target = join(ROOT, ...path.split('/'))
        const temporary = `${target}.update`
        try {
            mkdirSync(dirname(target), { recursive: true })
            writeFileSync(temporary, files.get(path).data)
            // A file that could be run before still can.
            if(process.platform !== 'win32'){
                let runnable = 0
                try { runnable = statSync(target).mode & 0o111 }
                catch {}
                chmodSync(temporary, ((files.get(path).mode & 0o777) || 0o644) | runnable)
            }
            renameSync(temporary, target)
        }
        catch(error){
            try { rmSync(temporary, { force: true }) }
            catch {}
            warning(t('update_write_failed', { file: path, error: error.message }))
            // The package lists already written get their packages now, since
            // running the update again finds them unchanged.
            installPackages(before)
            return false
        }
    }
    if(keptFolder !== null)
        info(t('update_database_folder_kept', { folder: keptFolder }))
    success(t('update_done', { version: current, online, count: changed.length }))
    return installPackages(before)
}

/*
 * The update, start to finish. noPrompt: update without asking.
 * -> true when WerZatSong is up to date or the update was turned down, false
 * when something went wrong.
 */
async function runUpdate({ noPrompt = false } = {}){
    const lock = runLock.acquire('werzatsong.js --update')
    if(!lock.acquired){
        warning(t('busy_message', { holder: runLock.describe(lock.holder) }))
        return false
    }
    try {
        const current = versionOf(readText(join(ROOT, 'werzatsong.js')))
        info(t('update_start', { version: current }))
        return existsSync(join(ROOT, '.git'))
            ? await updateWithGit(current, noPrompt)
            : await updateFromArchive(current, noPrompt)
    }
    finally {
        lock.release()
    }
}

module.exports = { archiveFiles, compareVersions, isNewer, readTar, runUpdate }

if(require.main === module){
    if(!argumentsSure)
        exit(t('arguments_backslash_quote'))
    runUpdate({ noPrompt: process.argv.slice(2).includes('--no-prompt') })
        .then(ok => { process.exitCode = ok ? 0 : 1 })
        .catch(error => exit(t('stopped_unexpectedly', { error: error?.message || t('unknown_error') })))
}
