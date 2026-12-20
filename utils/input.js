'use strict'

/*
 * The songs to search and what happens to them around a search.
 *
 * The input folder holds audio files, which every mode reads in their own
 * format, audfprint fingerprints (.afpt) and audfprint peak files (.afpk),
 * which are turned into fingerprints, directly or in folders inside it. The
 * files there are never changed. Only Audfprint mode searches .afpt and
 * .afpk files.
 * After a search, --move-searched moves the files it searched into a new
 * "searched/<run>" folder inside the input folder, or into the folder it
 * names, each one in the folders it was in.
 */

const { constants, copyFileSync, existsSync, mkdirSync, readdirSync, realpathSync, renameSync, rmdirSync, statSync, unlinkSync, writeFileSync } = require('node:fs')
const { basename, dirname, extname, isAbsolute, join, relative, resolve, sep } = require('node:path')
const { homedir } = require('node:os')
const { isMerged, listPklz } = require('./database')
const { trimExtension } = require('./helpers')

// The audio formats a search takes.
const AUDIO_EXTENSIONS = new Set(['.aac', '.aif', '.aiff', '.flac', '.m4a', '.mp3', '.ogg', '.opus', '.wav', '.wma'])
const SEARCHED_FOLDER = 'searched'

const isFile = path => {
    try { return statSync(path).isFile() }
    catch { return false }
}
const isFolder = path => {
    try { return statSync(path).isDirectory() }
    catch { return false }
}

// A folder given on the command line: "~" is the home folder, and a relative
// path starts from where WerZatSong was started. Quotes around it are taken
// off, and so is the one the Windows console leaves at the end of a quoted
// path that ends in a backslash ("D:\songs\" arrives as D:\songs").
function folderFromArgument(value, base = process.cwd()){
    let text = String(value ?? '').trim().replace(/^(["'])(.*)\1$/, '$2').trim()
    if(process.platform === 'win32')
        text = text.replace(/"+$/, '').trim()
    if(text === '')
        return null
    const expanded = text === '~' || /^~[\\/]/.test(text) ? join(homedir(), text.slice(1)) : text
    return resolve(base, expanded)
}

// A path as the disk sees it, to compare with others: links are followed,
// and on Windows and macOS, whose disks normally ignore the case of letters,
// so does the comparison.
function diskPath(path){
    let real
    try { real = realpathSync.native(path) }
    catch { real = resolve(path) }
    return process.platform === 'linux' ? real : real.toLowerCase()
}

// Whether path is folder or inside it (see diskPath).
function isInside(folder, path){
    const inside = relative(diskPath(folder), diskPath(path))
    return inside === '' || (inside.split(/[\\/]/)[0] !== '..' && !isAbsolute(inside))
}

/*
 * What the input folder holds, in it and in the folders inside it at any
 * depth, each file as its path from the input folder with "/" between the
 * folders ("live/song.mp3"):
 * - audio: audio files.
 * - afpts: fingerprint files.
 * - afpks: peak files.
 * - names: the name each of them is searched by (see searchNames).
 * Left out: files and folders whose names start with a dot, every folder
 * named "searched" in any case (where --move-searched puts the files), the
 * folders of skip and folders that cannot be read.
 */
function readInputFolder(folder, skip = []){
    const skipped = new Set(skip.filter(Boolean).map(diskPath))
    const seen = new Set([diskPath(folder)])
    const names = []
    const read = (at, prefix) => {
        // Not names that start with a dot: macOS leaves "._<name>" copies of
        // every file on drives formatted for Windows, with the same extension.
        for(const name of readdirSync(at).filter(name => !name.startsWith('.'))){
            const path = join(at, name)
            if(isFile(path)){
                names.push(`${prefix}${name}`)
                continue
            }
            // A folder that links lead to more than once is read once.
            const key = diskPath(path)
            if(name.toLowerCase() === SEARCHED_FOLDER || skipped.has(key) || seen.has(key) || !isFolder(path))
                continue
            seen.add(key)
            try { read(path, `${prefix}${name}/`) }
            catch { /* a folder that cannot be read is left out */ }
        }
    }
    read(folder, '')
    const kind = name => {
        const extension = extname(name).toLowerCase()
        return extension === '.afpt' ? 'afpt' : extension === '.afpk' ? 'afpk' : AUDIO_EXTENSIONS.has(extension) ? 'audio' : null
    }
    const audio = names.filter(name => kind(name) === 'audio')
    const afpts = names.filter(name => kind(name) === 'afpt')
    const afpks = names.filter(name => kind(name) === 'afpk')
    return { audio, afpts, afpks, names: searchNames([...audio, ...afpts, ...afpks]) }
}

// The longest name, in bytes, that searchNames makes by putting folders in
// front of a file name: every name for the disk can have 255, and Windows
// programs can fail on whole paths of more than 260 characters.
const NAME_BYTES = 100

/*
 * The name each file of files (paths from the input folder) is searched by.
 * Its fingerprint, copies, results and answers are named after it without the
 * extension, so no two names can be the same, whatever their capital letters
 * (on Windows and macOS "a.mp3" and "A.mp3" are the same file):
 * - a file whose name no other file has keeps it;
 * - otherwise, a file directly in the input folder keeps it, and one in a
 *   folder gets its folders in front, the nearest first, as many as fit in
 *   NAME_BYTES ("live/song.mp3" is "live - song.mp3"); when even the nearest
 *   one does not fit, it is cut short;
 * - a name still taken gets a number ("song (2).flac").
 */
function searchNames(files){
    const key = name => trimExtension(name).toLowerCase()
    const shared = new Map()
    for(const file of files)
        shared.set(key(basename(file)), (shared.get(key(basename(file))) || 0) + 1)
    const names = new Map()
    const taken = new Set()
    for(const file of files.filter(file => shared.get(key(basename(file))) === 1)){
        names.set(file, basename(file))
        taken.add(key(basename(file)))
    }
    const rest = files.filter(file => !names.has(file))
    const fits = name => Buffer.byteLength(name) <= NAME_BYTES
    for(const file of [...rest.filter(file => !file.includes('/')), ...rest.filter(file => file.includes('/'))]){
        const own = basename(file)
        let name = own
        for(const folder of file.split('/').slice(0, -1).reverse()){
            if(fits(`${folder} - ${name}`)){
                name = `${folder} - ${name}`
                continue
            }
            if(name === own){
                const letters = Array.from(folder)
                while(letters.length > 0 && !fits(`${letters.join('').trimEnd()} - ${own}`))
                    letters.pop()
                if(letters.join('').trim() !== '')
                    name = `${letters.join('').trimEnd()} - ${own}`
            }
            break
        }
        const extension = extname(name)
        const base = name.slice(0, name.length - extension.length)
        for(let number = 2; taken.has(key(name)); number++)
            name = `${base} (${number})${extension}`
        names.set(file, name)
        taken.add(key(name))
    }
    return names
}

// Where --move-searched puts the files: the folder it names, or a new
// searched/<run> folder inside the input folder when it names none.
function moveTarget(inputFolder, given, run){
    const named = folderFromArgument(given === true ? '' : given)
    return named === null ? join(inputFolder, SEARCHED_FOLDER, run) : named
}

/*
 * Makes folder and the missing folders above it, one at a time from the top.
 * Node's own mkdirSync(folder, { recursive: true }) never returns on a file
 * system that answers "no such file" for a folder whose parent is there, as
 * Linux's /proc does, and the run would hang without a word. Returns the
 * topmost folder it made, or null when the folder was already there. Throws
 * when one cannot be made, after taking away whatever it made.
 */
function makeFolders(folder){
    const missing = []
    for(let at = resolve(folder); !existsSync(at); at = dirname(at)){
        missing.unshift(at)
        if(dirname(at) === at)
            break
    }
    const created = []
    try {
        for(const path of missing){
            try {
                mkdirSync(path)
                created.push(path)
            }
            catch(error){
                // There after all, only not visible to existsSync (no
                // permission to look): the next folder says whether it can
                // be made.
                if(error.code !== 'EEXIST')
                    throw error
            }
        }
    }
    catch(error){
        // Exactly the folders made here, the deepest first.
        for(const path of created.reverse()){
            try { rmdirSync(path) }
            catch { break }
        }
        throw error
    }
    return created.length > 0 ? created[0] : null
}

// Makes folder like makeFolders, and checks that a file can be written into
// it. Returns the topmost folder it made, or null when the folder was already
// there. Throws when it cannot be made or written to, after taking away
// whatever it made.
function makeFolder(folder){
    const made = makeFolders(folder)
    const probe = join(folder, `.werzatsong-${process.pid}.tmp`)
    try {
        writeFileSync(probe, '')
        unlinkSync(probe)
    }
    catch(error){
        if(made !== null)
            removeEmptyFolders(folder, made)
        throw error
    }
    return made
}

// Takes folder away when it is empty, then the empty folders above it, up to
// and including top. A folder with anything in it is never touched, and one
// that was never made is skipped.
function removeEmptyFolders(folder, top){
    for(let at = resolve(folder); ; at = dirname(at)){
        try { rmdirSync(at) }
        catch(error){
            if(error.code !== 'ENOENT')
                return
        }
        if(at === resolve(top) || dirname(at) === at)
            return
    }
}

// A name not taken in folder: "song (2).flac", "song (3).flac", ... when
// "song.flac" is. On Windows and macOS the check ignores case, like the disk.
function freeName(folder, name){
    if(!existsSync(join(folder, name)))
        return name
    const extension = extname(name)
    const base = name.slice(0, name.length - extension.length)
    for(let number = 2; ; number++){
        const candidate = `${base} (${number})${extension}`
        if(!existsSync(join(folder, candidate)))
            return candidate
    }
}

/*
 * Moves one file, never over another one. To another drive, where it cannot
 * just be renamed, it is copied, the copy is checked, and the original is
 * deleted only then; if the original cannot be deleted, the copy is, so the
 * file is never left in both places.
 */
function moveFile(from, to, { rename = renameSync } = {}){
    try {
        rename(from, to)
        return
    }
    catch(error){
        if(error.code !== 'EXDEV')
            throw error
    }
    copyFileSync(from, to, constants.COPYFILE_EXCL)
    try {
        if(statSync(to).size !== statSync(from).size)
            throw new Error(`the copy of ${from} is incomplete`)
        unlinkSync(from)
    }
    catch(error){
        try { unlinkSync(to) }
        catch { /* the error below says what happened */ }
        throw error
    }
}

/*
 * Moves the files a search searched from the input folder into folder,
 * making it when needed. A file from a folder inside the input folder goes
 * into the same folders there ("live/song.mp3" into "<folder>/live"), and
 * the folders it leaves empty in the input folder are taken away. Returns
 * { folder, moved: [{ name, as }], failed: [{ name, error }] }; as is the
 * name the file has there.
 */
function moveSearched(inputFolder, names, folder, { rename = renameSync } = {}){
    const moved = []
    const failed = []
    for(const name of names){
        const from = join(inputFolder, name)
        if(!existsSync(from))
            continue
        try {
            const as = freeName(folder, name)
            makeFolders(dirname(join(folder, as)))
            moveFile(from, join(folder, as), { rename })
            moved.push({ name, as })
        }
        catch(error){
            failed.push({ name, error: error.message })
            continue
        }
        if(name.includes('/'))
            removeEmptyFolders(dirname(from), join(inputFolder, name.split('/')[0]))
    }
    return { folder, moved, failed }
}

/*
 * The folders of a database that hold PKLZ files, at any depth, as --folder
 * takes them: [{ folder: 'genres/indie-rock', count }], count being the PKLZ
 * files a search of that folder goes through. As in a search, the
 * "<name>__merged" folders --merge makes are counted only when they are the
 * folder searched, since they hold copies of files that are still in place.
 * The database folder itself is the empty path.
 */
function databaseFolders(database){
    const { files } = listPklz(database)
    const counts = new Map()
    for(const file of files){
        const parts = relative(database, file).split(sep).slice(0, -1)
        for(let depth = parts.length; depth >= 0; depth--){
            const folder = parts.slice(0, depth).join('/')
            counts.set(folder, (counts.get(folder) || 0) + 1)
            if(depth > 0 && isMerged(parts[depth - 1]))
                break
        }
    }
    return [...counts.entries()].map(([folder, count]) => ({ folder, count })).sort((a, b) => a.folder < b.folder ? -1 : a.folder > b.folder ? 1 : 0)
}

module.exports = { AUDIO_EXTENSIONS, SEARCHED_FOLDER, databaseFolders, folderFromArgument, freeName, isFile, isInside, makeFolder, makeFolders, moveFile, moveSearched, moveTarget, readInputFolder, removeEmptyFolders }
