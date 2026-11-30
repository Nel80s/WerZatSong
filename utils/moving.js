const { extname } = require('node:path')

/*
 * --move-searched: which modes a file needs an answer from (a match or no
 * match) before it is moved, and where it goes. The words of MOVE_WORDS, in
 * any case, go before the folder, after it or both: "with-shazam D:\done"
 * and "D:\done with-shazam" are the same. A word typed a second time is part
 * of the folder, so a folder can have the name of one: "with-shazam
 * with-shazam" moves the files Shazam answered for into a folder named
 * with-shazam, as ".\with-shazam" does. With no word, the files wait for
 * Audfprint mode, or for every mode of the search when Audfprint mode is not
 * in it.
 */
const MOVE_WORDS = {
    all: null,
    'with-audfprint': 'audfprint',
    'with-audiotag': 'audiotag',
    'with-musicbrainz': 'musicbrainz',
    'with-shazam': 'shazam'
}

// The fewest letters added, taken away or changed that turn a into b.
function editDistance(a, b){
    let previous = Array.from({ length: b.length + 1 }, (_, index) => index)
    for(let i = 1; i <= a.length; i++){
        const row = [i]
        for(let j = 1; j <= b.length; j++)
            row[j] = Math.min(previous[j] + 1, row[j - 1] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
        previous = row
    }
    return previous[b.length]
}

const isMoveWord = text => Object.hasOwn(MOVE_WORDS, text.toLowerCase())
const isWithWord = text => isMoveWord(text) && text.toLowerCase() !== 'all'

// The with- word a part of the folder most likely stands for: one letter
// away from it, as with-shazm, with_shazam or withshazam are. Anything else
// is a folder name like any other, shazam, al or with-shazam/ among them.
function meantWord(text){
    const lower = text.toLowerCase()
    if(/[\\/]/.test(lower))
        return null
    return Object.keys(MOVE_WORDS).find(word => word !== 'all' && editDistance(lower, word) === 1) || null
}

// The words of an item written with commas between them
// (with-shazam,with-audiotag, as PowerShell can pass them), once each, in
// lower case, or null when it is not only words.
function wordGroup(item){
    const parts = item.split(',').map(part => part.trim()).filter(Boolean)
    return parts.length > 0 && parts.every(isMoveWord) ? [...new Set(parts.map(part => part.toLowerCase()))] : null
}

/*
 * The words typed after --move-searched, as the terminal passed them (a
 * folder in quotes is one of them, spaces and all), split into { words,
 * folder, meant, inside, twice }:
 * - words: those of MOVE_WORDS at the start and at the end, each once, in
 *   lower case. Words written with commas between them count one by one.
 * - folder: the rest, as typed, joined by spaces ('' when there is none).
 * - meant: [{ word, given }] for the parts of the folder one letter away
 *   from a with- word.
 * - inside: the with- words in the middle of the folder, typed only there,
 *   which are part of its name.
 * - twice: the words typed a second time that are part of the folder, when
 *   the folder is more than that one word.
 */
function moveWords(typed){
    const items = typed.map(String).filter(item => item.trim() !== '')
    const before = []
    const after = []
    // An item at either end is words when each of its words is new.
    const takes = item => {
        const group = wordGroup(item)
        return group !== null && group.every(word => !before.includes(word) && !after.includes(word)) ? group : null
    }
    let start = 0
    for(let group; start < items.length && (group = takes(items[start])) !== null; start++)
        before.push(...group)
    let end = items.length
    for(let group; end > start && (group = takes(items[end - 1])) !== null; end--)
        after.unshift(...group)
    const words = [...before, ...after]
    const middle = items.slice(start, end)
    const parts = middle.flatMap(item => item.split(/[\s,]+/)).filter(Boolean)
    const once = list => [...new Map(list.map(part => [part.toLowerCase(), part])).values()]
    return {
        words,
        folder: middle.join(' ').trim(),
        meant: once(parts.filter(part => meantWord(part) !== null)).map(part => ({ word: meantWord(part), given: part })),
        inside: once(parts.filter(part => isWithWord(part) && !words.includes(part.toLowerCase()))),
        twice: middle.length === 1 && isMoveWord(middle[0]) ? [] : once(parts.filter(part => isMoveWord(part) && words.includes(part.toLowerCase())))
    }
}

// The words of the last --move-searched of the command, as typed: from the
// values groupArguments (utils/helpers.js) found, or else split from the
// value yargs read.
function typedMoveWords(values, value){
    const typed = values.filter(({ option }) => option === '--move-searched').pop()
    if(typed)
        return typed.words
    return value === true || value === undefined || value === null ? [] : String(Array.isArray(value) ? value[value.length - 1] : value).split(/\s+/)
}

/*
 * The modes a file needs an answer from, in the order of the command. The
 * with- words count when their mode is in the command, even one that could
 * not start; "all", whatever else is there, stands for the modes that run,
 * and so does no word at all when Audfprint mode is not among them, Audfprint
 * mode alone otherwise. unused: the words whose mode is not in the command,
 * left aside.
 */
function moveModes(words, commandModes, runningModes = commandModes){
    if(words.includes('all'))
        return { modes: [...runningModes], unused: [] }
    const unused = words.filter(word => !commandModes.includes(MOVE_WORDS[word]))
    const chosen = commandModes.filter(mode => words.some(word => MOVE_WORDS[word] === mode))
    if(chosen.length > 0)
        return { modes: chosen, unused }
    return { modes: runningModes.includes('audfprint') ? ['audfprint'] : [...runningModes], unused }
}

// Whether a file has an answer from every mode it needs. A fingerprint
// (.afpt) or a peak file (.afpk) is searched by Audfprint mode only: it needs
// that one, and when that is not among the modes, it is not moved.
function readyToMove(name, answered, modes){
    const need = ['.afpt', '.afpk'].includes(extname(name).toLowerCase()) ? modes.filter(mode => mode === 'audfprint') : modes
    return need.length > 0 && need.every(mode => answered.has(mode))
}

module.exports = { MOVE_WORDS, editDistance, meantWord, moveModes, moveWords, readyToMove, typedMoveWords }
