/*
 * Updates WerZatSong (node werzatsong.js --update, update-werzatsong.cmd on
 * Windows, ./update-werzatsong.sh on Linux and macOS, or node
 * scripts/update.js). It asks before changing anything, unless --no-prompt
 * is given.
 *
 * The word after --update, or after the launcher, says where from (see
 * SOURCES):
 *  - none: the original repository (consts.UPDATE_REPOSITORY), when its
 *    version is newer than the one in the folder;
 *  - from-fork: the fork (consts.UPDATE_FORK_REPOSITORY), the same way;
 *  - force and from-fork-force: the latest commit of either one, whatever its
 *    version, so that changes made without a new version number arrive too.
 * from-fork and from-fork-force can take another fork after them, as
 * account/name or as its GitHub link (see sourceOfWords).
 *
 *  - A folder cloned with Git is updated with Git: git fetch, then a merge
 *    that only goes ahead when it is a fast-forward, so Git stops before it
 *    would overwrite a file changed in the folder. Git fetches the branch the
 *    folder's branch follows, or with from-fork the fork's main branch. The
 *    new commits it finds are what force brings in.
 *  - Any other folder gets the files of the main branch on GitHub, as a
 *    .tar.gz: the files that are new or different are written, werzatsong.js
 *    last, so an update cut short is finished by running it again. .env, the
 *    database, the results and the other folders WerZatSong makes are never
 *    written to, and a database folder set in utils/consts.js is kept. That
 *    archive is the latest commit, so its files that differ from the folder's
 *    are what force brings in.
 *
 * Without force, only a version newer than the one in the folder counts. No
 * version older than 3.1.1 is ever installed from an archive. When
 * package.json, package-lock.json or requirements.txt changes, the packages
 * are installed again.
 */

const { spawnSync } = require('node:child_process')
const { chmodSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } = require('node:fs')
const { dirname, join, posix } = require('node:path')
const { gunzipSync } = require('node:zlib')
// Before anything reads the arguments (utils/i18n.js does, for --language).
// Option names can be typed in any case (see utils/helpers.js).
const { normalizeOptionNames, repairArguments, splitCommand } = require('../utils/helpers')
const argumentsSure = repairArguments(process.argv)
normalizeOptionNames(process.argv, ['no-prompt', 'language', 'update'], 'lu')
const consts = require('../utils/consts')
const { t } = require('../utils/i18n')
const runLock = require('../utils/lock')
const { exit, info, success, warning } = require('../utils/messages')

const ROOT = join(__dirname, '..')
const archiveOf = repository => `https://github.com/${repository}/archive/refs/heads/main.tar.gz`
// Where an update comes from: the main branch of the original repository, or
// of the fork. git: what Git fetches the fork's main branch from (a folder
// cloned with Git updates from its own branch otherwise). For tests,
// WERZATSONG_UPDATE_ARCHIVE and WERZATSONG_UPDATE_FORK_ARCHIVE give another
// .tar.gz to update from, as a link or a file, and WERZATSONG_UPDATE_FORK_GIT
// another Git repository for the fork.
const ORIGINAL = {
    repository: consts.UPDATE_REPOSITORY,
    archive: process.env.WERZATSONG_UPDATE_ARCHIVE || archiveOf(consts.UPDATE_REPOSITORY),
    git: null
}
const forkOf = repository => ({
    repository,
    archive: process.env.WERZATSONG_UPDATE_FORK_ARCHIVE || archiveOf(repository),
    git: process.env.WERZATSONG_UPDATE_FORK_GIT || `https://github.com/${repository}.git`
})
const FORK = forkOf(consts.UPDATE_FORK_REPOSITORY)
// The words --update takes, and what each one updates from. force: the latest
// commit, whatever its version. word: the one that brings in the changes
// that come without a new version number.
const SOURCES = {
    '': { from: ORIGINAL, force: false, word: 'force' },
    'from-fork': { from: FORK, force: false, word: 'from-fork-force' },
    'force': { from: ORIGINAL, force: true },
    'from-fork-force': { from: FORK, force: true }
}
const SOURCE_WORDS = Object.keys(SOURCES).filter(word => word !== '')
// The source a word stands for, in any case; null when it is none of them.
const sourceOf = word => SOURCES[String(word ?? '').trim().toLowerCase()] ?? null
// A GitHub repository typed after from-fork or from-fork-force, as
// account/name: account/name itself, or its link, with or without https://,
// www. and .git. null when it is none of these.
function repositoryOf(text){
    const match = /^(?:(?:https?:\/\/)?(?:www\.)?github\.com\/)?([A-Za-z0-9][A-Za-z0-9-]{0,38})\/([A-Za-z0-9._-]{1,100}?)(?:\.git)?\/?$/i.exec(String(text).trim())
    if(match === null || match[2] === '.' || match[2] === '..')
        return null
    return `${match[1]}/${match[2]}`
}
const DOWNLOAD_TIMEOUT_MS = 10 * 60 * 1000
const OLDEST_VERSION = 'v3.1.1'
// What the files of a new version never replace: the settings, the database,
// the results and the folders WerZatSong makes while it runs.
const KEPT_FOLDERS = new Set(['.git', '.venv', 'cache', 'database', 'input', 'logs', 'node_modules', 'precomputed', 'processed', 'temp'])
const KEPT_FILES = new Set(['.env', 'credits-overrides.tsv', 'werzatsong.lock'])
const VERSION_PATTERN = /const PROGRAM_VERSION = '([^']+)'/
const DATABASE_FOLDER_PATTERN = /^(\s*DATABASE_FOLDER:\s*)(['"])(.*?)\2/m
const NODE_PACKAGE_FILES = ['package.json', 'package-lock.json']
const PACKAGE_FILES = [...NODE_PACKAGE_FILES, 'requirements.txt']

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

// A version online can be installed from an archive when it is not older
// than OLDEST_VERSION, and counts without force when it is also newer than
// the one here.
const installable = online => online !== null && compareVersions(online, OLDEST_VERSION) >= 0
const isNewer = (online, current) => installable(online) && (current === null || compareVersions(online, current) > 0)
// Changes online that come with the same version number as the one here:
// only force brings them in, and the update says so.
const sameVersion = (online, current) => online !== null && current !== null && compareVersions(online, current) === 0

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

// The packages of package.json (in the versions of package-lock.json) and of
// requirements.txt, installed again when the update changed their files.
function installPackages(before){
    let ok = true
    if(NODE_PACKAGE_FILES.some(name => readText(join(ROOT, name)) !== before[name])){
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

// source: one of SOURCES.
async function updateWithGit(current, noPrompt, source){
    const { from, force } = source
    info(from.git === null ? t('update_git') : t('update_git_from', { repository: from.repository }))
    const version = git(['--version'])
    if(version.error || version.status !== 0){
        warning(t('update_git_missing', { error: version.error?.message || version.stderr.trim() }))
        return false
    }
    // What the merge goes to: the branch this one follows, or the fork's main
    // branch, which git fetch leaves in FETCH_HEAD.
    let target = '@{u}'
    if(from.git !== null)
        target = 'FETCH_HEAD'
    else if(git(['rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{u}']).status !== 0){
        warning(t('update_git_no_upstream'))
        return false
    }
    if(git(['fetch', ...(from.git !== null ? [from.git, 'main'] : [])], { stdio: ['ignore', 'inherit', 'inherit'] }).status !== 0){
        warning(t('update_git_fetch_failed'))
        return false
    }
    const count = Number(git(['rev-list', '--count', `HEAD..${target}`]).stdout.trim()) || 0
    const online = versionOf(git(['show', `${target}:werzatsong.js`]).stdout)
    if(count === 0){
        success(t(force ? 'update_git_no_commits' : 'update_up_to_date', { version: current }))
        return true
    }
    if(!force && !isNewer(online, current)){
        success(t('update_up_to_date', { version: current }))
        if(sameVersion(online, current))
            info(t('update_git_force_hint', { count, word: source.word }))
        return true
    }
    info(force ? t('update_git_available_force', { online: online ?? '?', version: current, count }) : t('update_git_available', { online, count }))
    const answer = await confirmed(noPrompt)
    if(answer !== true){
        if(answer === false)
            info(t('update_declined'))
        return answer === false
    }
    const before = Object.fromEntries(PACKAGE_FILES.map(name => [name, readText(join(ROOT, name))]))
    if(git(['merge', '--ff-only', target], { stdio: ['ignore', 'inherit', 'inherit'] }).status !== 0){
        warning(t('update_git_merge_failed'))
        return false
    }
    success(force ? t('update_done_git_force', { version: current, online: online ?? '?' }) : t('update_done_git', { version: current, online }))
    return installPackages(before)
}

// source: one of SOURCES.
async function updateFromArchive(current, noPrompt, source){
    const { from, force } = source
    info(t('update_downloading', { repository: from.repository }))
    let files
    try { files = archiveFiles(await download(from.archive)) }
    catch(error){
        warning(t('update_download_failed', { error: error.cause?.message || error.message }))
        return false
    }
    if(files === null){
        warning(t('update_archive_invalid'))
        return false
    }
    const online = versionOf(files.get('werzatsong.js').data)
    if(force && !installable(online)){
        warning(t('update_force_too_old', { repository: from.repository, online: online ?? '?', oldest: OLDEST_VERSION }))
        return false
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
    // The package lists come next to last and werzatsong.js last: an update
    // cut short still says the old version, so running it again writes the
    // rest.
    const order = path => path === 'werzatsong.js' ? 2 : PACKAGE_FILES.includes(path) ? 1 : 0
    const changed = [...files.keys()]
        .filter(path => !isKept(path))
        .filter(path => !readBytes(join(ROOT, path))?.equals(files.get(path).data))
        .sort((a, b) => order(a) - order(b))
    if(!force && !isNewer(online, current)){
        success(t('update_up_to_date', { version: current }))
        if(changed.length > 0 && sameVersion(online, current))
            info(t('update_force_hint', { count: changed.length, word: source.word }))
        return true
    }
    if(force && changed.length === 0){
        success(t('update_force_up_to_date', { repository: from.repository, version: current }))
        return true
    }
    info(force ? t('update_available_force', { repository: from.repository, online, version: current, count: changed.length }) : t('update_available', { online, count: changed.length }))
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
    success(force ? t('update_done_force', { version: current, online, repository: from.repository, count: changed.length }) : t('update_done', { version: current, online, count: changed.length }))
    return installPackages(before)
}

/*
 * What the words typed after --update or the launcher update from: one of
 * SOURCES, or, for from-fork and from-fork-force followed by a repository
 * (a word with a /), the same with that fork. A warning and null when the
 * words are none of these.
 */
function sourceOfWords(text){
    const words = String(text ?? '').trim().split(/\s+/).filter(word => word !== '')
    let source = words.length <= 1 ? sourceOf(words[0] ?? '') : null
    if(words.length === 2 && words[1].includes('/') && sourceOf(words[0])?.from === FORK){
        const repository = repositoryOf(words[1])
        if(repository === null){
            warning(t('update_repository_invalid', { value: words[1], example: consts.UPDATE_FORK_REPOSITORY }))
            return null
        }
        const known = sourceOf(words[0])
        source = { ...known, from: forkOf(repository), word: known.word && `${known.word} ${repository}` }
    }
    if(source === null)
        warning(t('update_source_unknown', { value: words.join(' '), words: SOURCE_WORDS.join(', ') }))
    return source
}

/*
 * The update, start to finish. noPrompt: update without asking. word: the
 * words typed after --update or the launcher, '' for none (see SOURCES and
 * sourceOfWords). -> true when WerZatSong is up to date or the update was
 * turned down, false when something went wrong.
 */
async function runUpdate({ noPrompt = false, word = '' } = {}){
    const source = sourceOfWords(word)
    if(source === null)
        return false
    const lock = runLock.acquire('werzatsong.js --update')
    if(!lock.acquired){
        warning(t('busy_message', { holder: runLock.describe(lock.holder) }))
        return false
    }
    try {
        const current = versionOf(readText(join(ROOT, 'werzatsong.js')))
        info(t(source.force ? 'update_start_force' : 'update_start', { version: current }))
        return existsSync(join(ROOT, '.git'))
            ? await updateWithGit(current, noPrompt, source)
            : await updateFromArchive(current, noPrompt, source)
    }
    finally {
        lock.release()
    }
}

// The words of the command that are not options (nor the language after
// --language or -l), as update-werzatsong passes them on: the first one says
// where to update from. --update and -u can be typed before it as well.
function typedWords(args){
    const words = []
    for(let index = 0; index < args.length; index++){
        const arg = String(args[index])
        if(arg === '--')
            break
        if(arg === '--language' || arg === '-l'){
            if(index + 1 < args.length && !String(args[index + 1]).startsWith('-'))
                index += 1
            continue
        }
        if(arg.startsWith('--update=') || arg.startsWith('-u='))
            words.push(arg.slice(arg.indexOf('=') + 1))
        else if(!arg.startsWith('-'))
            words.push(arg)
    }
    return words
}

module.exports = { SOURCE_WORDS, archiveFiles, compareVersions, isNewer, readTar, repositoryOf, runUpdate, sourceOf }

if(require.main === module){
    if(!argumentsSure)
        exit(t('arguments_backslash_quote'))
    const words = typedWords(process.argv.slice(2))
    runUpdate({ noPrompt: process.argv.slice(2).includes('--no-prompt'), word: words.join(' ') })
        .then(ok => { process.exitCode = ok ? 0 : 1 })
        .catch(error => exit(t('stopped_unexpectedly', { error: error?.message || t('unknown_error') })))
}
