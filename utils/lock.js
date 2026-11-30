/*
 * One WerZatSong run per install.
 *
 * Every run wipes temp/, precomputed/ and processed/ on start and works out of
 * the shared input/ folder, so two overlapping runs destroy each other's work.
 * Two runs can overlap (started from two terminals, say), so the rule has to
 * live in the one place every run passes through: werzatsong.js itself, plus
 * this file for a program that has to hold the lock for longer than the run.
 *
 * The lock is <install>/werzatsong.lock, created with O_EXCL:
 *   { pid, token, owner, startedAt, command }
 * A program that already holds the lock can start a run under it by passing
 * its token in WERZATSONG_LOCK_TOKEN; that run then proceeds under the
 * parent's lock.
 * A lock whose pid is gone (or now belongs to some unrelated program) is stale
 * and is taken over.
 */

const { execFileSync } = require('node:child_process')
const crypto = require('node:crypto')
const { closeSync, openSync, readFileSync, statSync, unlinkSync, writeSync } = require('node:fs')
const { join } = require('node:path')
const { t } = require('./i18n')

const LOCK_FILE = join(__dirname, '..', 'werzatsong.lock')
const TOKEN_ENV = 'WERZATSONG_LOCK_TOKEN'
// Processes that can legitimately own the lock. Anything else holding a
// recycled pid means the real owner is long gone.
const OWNER_IMAGES = new Set(['node.exe', 'node', 'nodejs', 'powershell.exe', 'pwsh.exe', 'pwsh'])

const FRESH_LOCK_MS = 10_000

function fileAgeMs(){
    try { return Date.now() - statSync(LOCK_FILE).mtimeMs }
    catch { return Infinity }
}

function readLock(){
    try {
        const lock = JSON.parse(readFileSync(LOCK_FILE, 'utf-8'))
        return lock && typeof lock === 'object' ? lock : null
    }
    catch {
        return null
    }
}

// The name of the program running as pid, in lower case; null when it can't
// be found out. On Linux and macOS too: after a restart, the pid of a run that
// was stopped is soon taken by some other program, and the lock would then
// keep every run out.
function imageName(pid){
    try {
        if(process.platform === 'win32'){
            const out = execFileSync('tasklist', ['/FI', `PID eq ${pid}`, '/FO', 'CSV', '/NH'], { encoding: 'utf-8', windowsHide: true, timeout: 10_000 })
            const match = out.match(/^"([^"]+)"/m)
            return match ? match[1].toLowerCase() : null
        }
        // macOS gives the program's path, Linux its name.
        const out = execFileSync('ps', ['-p', String(pid), '-o', 'comm='], { encoding: 'utf-8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 10_000 })
        const name = out.trim().split('/').pop()
        return name ? name.toLowerCase() : null
    }
    catch {
        return null
    }
}

// Is the process recorded in this lock still the one that took it?
function isHeld(lock){
    const pid = Number(lock?.pid)
    if(!Number.isInteger(pid) || pid <= 0)
        return false
    try {
        process.kill(pid, 0)
    }
    catch(error){
        if(error.code !== 'EPERM') // EPERM: exists, just not ours to signal
            return false
    }
    const image = imageName(pid)
    return image === null ? true : OWNER_IMAGES.has(image)
}

function describe(lock){
    if(!lock)
        return t('lock_another_run')
    const owner = lock.owner || t('lock_a_run')
    return lock.startedAt
        ? t('lock_holder_since', { owner, pid: lock.pid, since: new Date(lock.startedAt).toLocaleString() })
        : t('lock_holder', { owner, pid: lock.pid })
}

/*
 * Returns one of
 *   { acquired: true, token, inherited, release() }
 *   { acquired: false, holder }        - someone else is running
 * `owner` is a short label ("werzatsong.js", "my-script", ...).
 */
function acquire(owner, { token: inheritToken = process.env[TOKEN_ENV], command = process.argv.join(' ') } = {}){
    if(inheritToken){
        const current = readLock()
        if(current && current.token === inheritToken && isHeld(current))
            return { acquired: true, token: inheritToken, inherited: true, release(){} }
    }

    const token = crypto.randomBytes(16).toString('hex')
    const body = JSON.stringify({ pid: process.pid, token, owner, startedAt: new Date().toISOString(), command }, null, 2)
    let tookOverStale = false
    for(let attempt = 0; attempt < 3; attempt++){
        try {
            const fd = openSync(LOCK_FILE, 'wx')
            try { writeSync(fd, body) }
            finally { closeSync(fd) }
        }
        catch(error){
            if(error.code !== 'EEXIST')
                throw error
            const holder = readLock()
            if(holder && isHeld(holder))
                return { acquired: false, holder }
            // Unreadable and brand new: its owner is between creating and
            // writing it. Not stale, just not readable yet.
            if(!holder && fileAgeMs() < FRESH_LOCK_MS)
                return { acquired: false, holder: null }
            // Stale (dead owner, or an old unreadable file): clear it and try again.
            try { unlinkSync(LOCK_FILE) }
            catch { /* someone else cleared it first */ }
            tookOverStale = true
            continue
        }
        // Two processes clearing the same stale lock can each delete the
        // other's fresh one. Only the one whose token survives proceeds.
        if(tookOverStale){
            const start = Date.now()
            while(Date.now() - start < 250) { /* brief settle, sync on purpose */ }
            const now = readLock()
            if(!now || now.token !== token)
                return { acquired: false, holder: now }
        }
        let released = false
        const release = () => {
            if(released)
                return
            released = true
            const current = readLock()
            if(current && current.token === token){
                try { unlinkSync(LOCK_FILE) }
                catch { /* best effort */ }
            }
        }
        return { acquired: true, token, inherited: false, release }
    }
    return { acquired: false, holder: readLock() }
}

module.exports = { LOCK_FILE, TOKEN_ENV, acquire, describe, isHeld, readLock }
