'use strict'

const { createHash } = require('crypto')
const { closeSync, openSync, readFileSync, readSync, readdirSync, realpathSync, statSync, writeFileSync } = require('fs')
const { basename, dirname, join, relative, resolve, isAbsolute } = require('path')
const { isAppleDouble, listPklz } = require('./database')

/*
 * Credit files
 *
 * A credit file (.wzsc) comes with a package of pklz and says who
 * fingerprinted them and who suggested their source. It is a UTF-8 JSON file:
 *
 *   {
 *     "wzsCredits": 1,
 *     "fingerprintedBy": ["Person #1"],
 *     "suggestedBy": ["Person #2"],
 *     "files": [
 *       { "name": "pack-1.pklz", "bytes": 1048576, "sha256": "<64 hex digits>" },
 *       { "name": "pack-2.pklz", "bytes": 2097152, "sha256": "<64 hex digits>", "fingerprintedBy": ["Person #3"] }
 *     ]
 *   }
 *
 * A listed pklz is found by its name and size in the credit file's folder
 * and the folders inside it, then anywhere in the database by its size and
 * SHA-256, so a renamed pklz or a credit file in another folder still finds
 * its files. The package's names cover the pklz it does not list too, but only
 * in its folder and the folders inside it. A file's own names come before the
 * package's, and what neither gives is left to the other credits. The credit
 * file nearest to a pklz comes first. With several credit files in one
 * folder, a pklz takes the credits of the first one in name order that lists
 * it, and a pklz none of them lists takes the package names they all agree
 * on.
 */

const CREDIT_FILE_EXTENSION = '.wzsc'

const cleanNames = value => Array.isArray(value)
    ? [...new Set(value.map(name => String(name ?? '').replace(/\s+/g, ' ').trim()).filter(Boolean))]
    : []
// A file name to compare: one form for accented letters (macOS often stores
// "é" as "e" and an accent, other systems and credit files as one letter)
// and no difference between upper and lower case.
const nameKey = name => String(name).normalize('NFC').toLowerCase()
// A list with at least one name, or null: an empty or missing list says nothing.
const namesGiven = value => {
    const list = cleanNames(value)
    return list.length > 0 ? list : null
}

function parseCreditFile(text){
    const data = JSON.parse(String(text).replace(/^﻿/, ''))
    if(!data || typeof data !== 'object' || Array.isArray(data) || !Number.isInteger(data.wzsCredits) || data.wzsCredits < 1)
        throw new Error('not a WerZatSong credit file')
    const files = (Array.isArray(data.files) ? data.files : [])
        .filter(file => file && typeof file === 'object')
        .map(file => ({
            name: typeof file.name === 'string' && file.name.trim() !== '' ? file.name.trim().split(/[\\/]/).pop() : null,
            bytes: Number.isSafeInteger(file.bytes) && file.bytes >= 0 ? file.bytes : null,
            sha256: typeof file.sha256 === 'string' && /^[0-9a-f]{64}$/i.test(file.sha256.trim()) ? file.sha256.trim().toLowerCase() : null,
            fingerprinters: namesGiven(file.fingerprintedBy),
            suggesters: namesGiven(file.suggestedBy)
        }))
        .filter(file => file.name || file.sha256)
    const byName = new Map()
    for(const file of files.filter(file => file.name)){
        const key = nameKey(file.name)
        byName.set(key, [...(byName.get(key) || []), file])
    }
    return { fingerprinters: namesGiven(data.fingerprintedBy), suggesters: namesGiven(data.suggestedBy), files, byName }
}

// A folder's real path, so a folder reached through a link and the same
// folder reached directly are one folder.
const realOf = path => {
    try { return realpathSync(path) }
    catch { return resolve(path) }
}

/*
 * The credit files of a database and where its pklz are. Each folder's credit
 * files are read in name order, and creditFiles has them by the folder's real
 * path. Folders and files linked into the database are followed, each real
 * folder once, as listPklz (utils/database.js) follows them for the search.
 * unreadable: the credit files that are not valid JSON in this format.
 * around and said: what creditFilesSay has found out so far.
 */
function scanDatabase(root){
    const scan = { root: root ? resolve(root) : null, creditFiles: new Map(), pklz: new Map(), unreadable: [], around: new Map(), said: new Map() }
    if(!scan.root)
        return scan
    const seen = new Set()
    const walk = folder => {
        const real = realOf(folder)
        if(seen.has(real))
            return
        seen.add(real)
        let entries
        try { entries = readdirSync(folder, { withFileTypes: true }) }
        catch { return }
        entries.sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0)
        for(const entry of entries){
            const path = join(folder, entry.name)
            let kind = entry.isDirectory() ? 'dir' : entry.isFile() ? 'file' : null
            if(entry.isSymbolicLink()){
                const stat = statOf(path)
                kind = stat?.isDirectory() ? 'dir' : stat?.isFile() ? 'file' : null
            }
            if(kind === 'dir'){
                walk(path)
                continue
            }
            // The "._name" copies macOS leaves on drives formatted for
            // Windows are neither credit files nor PKLZ files.
            if(kind !== 'file' || isAppleDouble(entry.name))
                continue
            const lower = nameKey(entry.name)
            if(lower.endsWith(CREDIT_FILE_EXTENSION)){
                try {
                    const list = scan.creditFiles.get(real) || []
                    list.push({ path, ...parseCreditFile(readFileSync(path, 'utf-8')) })
                    scan.creditFiles.set(real, list)
                }
                catch { scan.unreadable.push(path) }
            }
            else if(lower.endsWith('.pklz')){
                const list = scan.pklz.get(lower) || []
                list.push(path)
                scan.pklz.set(lower, list)
            }
        }
    }
    walk(scan.root)
    // The listed files with a checksum, by size.
    scan.bySize = new Map()
    for(const creditFiles of scan.creditFiles.values())
        for(const creditFile of creditFiles)
            for(const file of creditFile.files)
                if(file.sha256 && file.bytes !== null){
                    const list = scan.bySize.get(file.bytes) || []
                    list.push({ creditFile, file })
                    scan.bySize.set(file.bytes, list)
                }
    return scan
}

// SHA-256 of a file, kept while its size and time stay the same.
const hashes = new Map()
function sha256Of(path, stat){
    const key = `${path}\u0000${stat.size}\u0000${stat.mtimeMs}`
    if(hashes.has(key))
        return hashes.get(key)
    const hash = createHash('sha256')
    const buffer = Buffer.alloc(1 << 20)
    const handle = openSync(path, 'r')
    try {
        let read
        while((read = readSync(handle, buffer, 0, buffer.length, null)) > 0)
            hash.update(buffer.subarray(0, read))
    }
    finally { closeSync(handle) }
    const digest = hash.digest('hex')
    hashes.set(key, digest)
    return digest
}

const statOf = path => {
    try { return statSync(path) }
    catch { return null }
}

// The entry of a credit file about the pklz at path, by its name and size.
function entryFor(creditFile, path, stat){
    const sameSize = file => file.bytes === null || stat === null || file.bytes === stat.size
    return (creditFile.byName.get(nameKey(basename(path))) || []).find(sameSize) || null
}

// A listed file anywhere in the database with this pklz's size and SHA-256.
function entryBySum(scan, path, stat){
    const candidates = stat ? scan.bySize.get(stat.size) || [] : []
    if(candidates.length === 0)
        return null
    let digest
    try { digest = sha256Of(path, stat) }
    catch { return null }
    return candidates.find(({ file }) => file.sha256 === digest) || null
}

const sameList = (a, b) => JSON.stringify(a) === JSON.stringify(b)

const entryCredits = (creditFile, entry) => ({
    fingerprinters: entry.fingerprinters || creditFile.fingerprinters,
    suggesters: entry.suggesters || creditFile.suggesters
})

// What the package credits of one folder's credit files say about a pklz none
// of them lists.
function packageSays(creditFiles){
    const agreed = field => {
        const lists = creditFiles.map(creditFile => creditFile[field])
        return lists.every(list => list && sameList(list, lists[0])) ? lists[0] : null
    }
    return { fingerprinters: agreed('fingerprinters'), suggesters: agreed('suggesters') }
}

const inside = (folder, root) => {
    const way = relative(root, folder)
    return way === '' || (!way.startsWith('..') && !isAbsolute(way))
}

// The credit files of a folder and of the folders around it, nearest first, by
// the folders' real paths (see scanDatabase).
function creditFilesAround(scan, folder){
    if(!scan.around.has(folder)){
        const own = scan.creditFiles.get(realOf(folder))
        const outer = folder === scan.root || dirname(folder) === folder ? [] : creditFilesAround(scan, dirname(folder))
        scan.around.set(folder, own ? [own, ...outer] : outer)
    }
    return scan.around.get(folder)
}

/*
 * What the credit files say about a pklz, by its path or, when only its name
 * is known, by where a pklz of that name is in the database:
 * { fingerprinters, suggesters }, each null when they say nothing.
 * Looked up once for each pklz: a search asks for every match, and an answer
 * takes several looks at the disk.
 */
function creditFilesSay(scan, { pklzPath = null, pklzName = null } = {}){
    if(!scan || scan.creditFiles.size === 0)
        return { fingerprinters: null, suggesters: null }
    const key = `${pklzPath || ''}\u0000${pklzName || ''}`
    if(!scan.said.has(key))
        scan.said.set(key, lookUpCreditFiles(scan, pklzPath, pklzName))
    return scan.said.get(key)
}

function lookUpCreditFiles(scan, pklzPath, pklzName){
    const found = { fingerprinters: null, suggesters: null }
    // By name only when the database has one pklz of that name. A path that
    // is not a full one is inside the database (credits:report lists them so).
    const named = pklzName ? scan.pklz.get(nameKey(basename(String(pklzName)))) || [] : []
    const path = pklzPath ? resolve(scan.root, pklzPath) : named.length === 1 ? named[0] : null
    if(!path || !inside(dirname(path), scan.root))
        return found
    const add = said => {
        found.fingerprinters = found.fingerprinters || said.fingerprinters
        found.suggesters = found.suggesters || said.suggesters
    }
    const stat = statOf(path)
    const around = creditFilesAround(scan, dirname(path))
    // Listed by name in its own package first, then by checksum anywhere.
    for(const creditFiles of around){
        const listed = creditFiles.map(creditFile => [creditFile, entryFor(creditFile, path, stat)]).find(([, entry]) => entry)
        if(listed){
            add(entryCredits(...listed))
            break
        }
    }
    if(!found.fingerprinters || !found.suggesters){
        const bySum = entryBySum(scan, path, stat)
        if(bySum)
            add(entryCredits(bySum.creditFile, bySum.file))
    }
    for(const creditFiles of around){
        if(found.fingerprinters && found.suggesters)
            break
        add(packageSays(creditFiles))
    }
    return found
}

// A path that ends in a separator, so it names a folder even before the
// folder is there. A backslash is one only on Windows: elsewhere it can be
// part of a name.
const endsInSeparator = (path, platform = process.platform) => (platform === 'win32' ? /[\\/]$/ : /\/$/).test(String(path).trim())

// Where a credit file for the package in folder goes. output: nothing (the
// package's own folder), a folder, or a file, which gets the extension when
// it lacks it, since only .wzsc files are read as credit files.
function creditFileTarget(folder, output = null){
    const name = `${basename(resolve(folder)) || 'credits'}${CREDIT_FILE_EXTENSION}`
    if(!output)
        return join(folder, name)
    const stat = statOf(output)
    if(stat?.isDirectory() || endsInSeparator(output))
        return join(output, name)
    return String(output).toLowerCase().endsWith(CREDIT_FILE_EXTENSION) ? resolve(output) : `${resolve(output)}${CREDIT_FILE_EXTENSION}`
}

/*
 * Writes a credit file for the package in folder, listing every pklz in it
 * and in the folders inside it with its size and SHA-256. Returns the data,
 * where it was written (see creditFileTarget) and perFile.
 *
 * The package's names cover every pklz in the credit file's folder and the
 * folders inside it, listed or not. So when the file goes outside the
 * package (perFile), the names are written on each listed file instead, and
 * they cover those files alone, not everything else in that folder.
 */
function writeCreditFile(folder, { fingerprinters = [], suggesters = [], output = null } = {}){
    const target = creditFileTarget(folder, output)
    const perFile = !inside(dirname(target), resolve(folder))
    const names = {}
    if(cleanNames(fingerprinters).length > 0)
        names.fingerprintedBy = cleanNames(fingerprinters)
    if(cleanNames(suggesters).length > 0)
        names.suggestedBy = cleanNames(suggesters)
    const data = { wzsCredits: 1, ...(perFile ? {} : names) }
    data.files = listPklz(folder, { skipMerged: true }).files.map(path => {
        const stat = statSync(path)
        return { name: basename(path), bytes: stat.size, sha256: sha256Of(path, stat), ...(perFile ? names : {}) }
    })
    writeFileSync(target, `${JSON.stringify(data, null, 2)}\n`, 'utf-8')
    return { data, output: target, perFile }
}

module.exports = {
    CREDIT_FILE_EXTENSION,
    creditFileTarget,
    creditFilesSay,
    endsInSeparator,
    parseCreditFile,
    scanDatabase,
    sha256Of,
    writeCreditFile
}
