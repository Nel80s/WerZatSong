/*
 * Which node, python and ffmpeg a WerZatSong run really uses, whether they are
 * recent enough, and a short "recipe" tag for everything that shapes a query
 * fingerprint, so a cached fingerprint is not reused after one of them changed.
 *
 * Two ffmpegs can be involved, and they need not be the same program:
 *   - the decoder: audfprint turns audio into samples with whatever "ffmpeg"
 *     Python finds (libs/audfprint/audio_read.py runs ['ffmpeg', ...]; it never
 *     sees FFMPEG_COMMAND). So it is probed from inside Python, the same way;
 *   - the trimmer: --trim cuts the start of the input with FFMPEG_COMMAND from
 *     .env, without encoding it again.
 * The node that runs the worker is NODE_COMMAND, which can differ from the
 * node running werzatsong.js itself, so both are checked.
 *
 * Node's version does not change a fingerprint and is not part of the recipe;
 * python, numpy, scipy, the decoder (and the trimmer when trimming) and the
 * fingerprinting code itself are.
 */

const { execFile } = require('node:child_process')
const crypto = require('node:crypto')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const { promisify } = require('node:util')
const consts = require('./consts')
const { t } = require('./i18n')

const execFileP = promisify(execFile)

const MIN_NODE = [18, 15, 0]    // os.availableParallelism() needs 18.14, fs.statfsSync() 18.15
const MIN_PYTHON = [3, 8, 0]
// What requirements.txt installs for audfprint. A search loads numpy and docopt.
// The others are only for things audfprint can do that WerZatSong does not use:
// they are looked for but not loaded, which would take longer than all the rest
// of the check.
const PYTHON_MODULES = ['numpy', 'docopt', 'scipy', 'psutil', 'joblib']
const PYTHON_MODULES_LOADED = ['numpy', 'docopt']
// The code that turns audio into a query fingerprint: audfprint.py (option
// defaults such as --density, and precompute itself), the analyzer, the
// decoder wrapper and the spectrogram.
const FINGERPRINT_CODE = ['audfprint.py', 'audfprint_analyze.py', 'audio_read.py', 'stft.py']
const RECIPE_VERSION = 1
const PROBE_TIMEOUT_MS = 120_000

const PYTHON_PROBE = `
import importlib, importlib.util, json, shutil, subprocess, sys, threading
decoder = {"path": shutil.which("ffmpeg"), "version": None}
def ask_decoder():
    try:
        done = subprocess.run(["ffmpeg", "-version"], capture_output=True, timeout=60)
        lines = done.stdout.decode("utf-8", "replace").splitlines()
        if done.returncode == 0 and lines:
            decoder["version"] = lines[0].strip()
        else:
            decoder["error"] = "exit code %d" % done.returncode
    except Exception as error:
        decoder["error"] = "%s: %s" % (type(error).__name__, error)
asking = threading.Thread(target=ask_decoder)
asking.start()
def installed_version(name):
    if importlib.util.find_spec(name) is None:
        raise ModuleNotFoundError(name)
    from importlib.metadata import version
    return version(name)
info = {"version": sys.version.split()[0], "executable": sys.executable, "modules": {}, "missing": []}
for name in ${JSON.stringify(PYTHON_MODULES)}:
    try:
        found = None
        if name not in ${JSON.stringify(PYTHON_MODULES_LOADED)}:
            try:
                found = installed_version(name)
            except ModuleNotFoundError:
                pass
        if not found:
            found = getattr(importlib.import_module(name), "__version__", "unknown")
        info["modules"][name] = str(found)
    except Exception as error:
        info["missing"].append("%s (%s)" % (name, type(error).__name__))
asking.join()
info["decoder"] = decoder
sys.stdout.write(json.dumps(info))
`

function parseVersion(text){
    const found = String(text || '').match(/(\d+)\.(\d+)(?:\.(\d+))?/)
    return found ? [Number(found[1]), Number(found[2]), Number(found[3] || 0)] : null
}

function atLeast(version, minimum){
    for(let i = 0; i < 3; i++){
        if(version[i] !== minimum[i])
            return version[i] > minimum[i]
    }
    return true
}

const showVersion = version => version.join('.')

async function run({ exe, preArgs }, args){
    const { stdout } = await execFileP(exe, [...preArgs, ...args], {
        encoding: 'utf8', timeout: PROBE_TIMEOUT_MS, windowsHide: true, maxBuffer: 4 * 1024 * 1024
    })
    return stdout
}

const firstLine = text => String(text || '').split(/\r?\n/)[0].trim()

/*
 * commands: { node, python, ffmpeg } as { exe, preArgs } (werzatsong.js's
 * splitCommand of NODE_COMMAND, PYTHON_COMMAND, FFMPEG_COMMAND).
 * needs: { workerNode, python, pythonModules, decoder, trimmer, fpcalc } -
 * which of them this run cannot do without. Anything missing that is not
 * needed is only noted.
 */
async function checkToolchain(commands, needs){
    const result = { problems: [], notes: [], node: process.version, workerNode: null, python: null, decoder: null, trimmer: null, fpcalc: null }
    const report = (needed, text) => (needed ? result.problems : result.notes).push(text)

    const running = parseVersion(process.version)
    if(!running || !atLeast(running, MIN_NODE))
        result.problems.push(t('tool_node_too_old', { version: process.version, minimum: showVersion(MIN_NODE) }))

    // All started at once and looked at one after the other, so what is wrong is
    // always reported in the same order. A failure waits for its turn.
    const start = asked => { asked.catch(() => {}); return asked }
    const asked = {
        node: start(run(commands.node, ['--version'])),
        python: needs.python || needs.pythonModules || needs.decoder ? start(run(commands.python, ['-c', PYTHON_PROBE])) : null,
        trimmer: needs.trimmer ? start(run(commands.ffmpeg, ['-version'])) : null
    }

    try {
        const version = firstLine(await asked.node)
        result.workerNode = version
        const parsed = parseVersion(version)
        if(!parsed || !atLeast(parsed, MIN_NODE))
            report(needs.workerNode, t('tool_worker_node_too_old', { version: version || t('tool_unknown_version'), minimum: showVersion(MIN_NODE) }))
    }
    catch(error){
        report(needs.workerNode, t('tool_worker_node_cannot_run', { command: commands.node.exe, error: error.message.split('\n')[0] }))
    }

    if(asked.python){
        try {
            const info = JSON.parse(await asked.python)
            result.python = info
            result.decoder = info.decoder
            const parsed = parseVersion(info.version)
            if(!parsed || !atLeast(parsed, MIN_PYTHON))
                report(needs.python, t('tool_python_too_old', { version: info.version, minimum: showVersion(MIN_PYTHON) }))
            if(info.missing.length > 0)
                report(needs.pythonModules, t('tool_python_missing_modules', { executable: info.executable, modules: info.missing.join(', ') }))
            if(!info.decoder.version)
                report(needs.decoder, info.decoder.path
                    ? t('tool_decoder_cannot_run', { path: info.decoder.path, error: info.decoder.error })
                    : t('tool_decoder_missing'))
        }
        catch(error){
            report(needs.python || needs.pythonModules, t('tool_python_cannot_run', { command: commands.python.exe, error: error.message.split('\n')[0] }))
        }
    }

    if(needs.trimmer){
        try {
            result.trimmer = firstLine(await asked.trimmer)
        }
        catch(error){
            result.problems.push(t('tool_trimmer_cannot_run', { command: commands.ffmpeg.exe, error: error.message.split('\n')[0] }))
        }
        if(result.trimmer && result.decoder?.version && result.trimmer !== result.decoder.version)
            result.notes.push(t('tool_trimmer_differs', { trimmer: result.trimmer, decoder: result.decoder.version }))
    }

    // The system's own fpcalc, on a system WerZatSong has no copy of it for
    // (utils/consts.js). The copies in libs/fpcalc come with it.
    if(needs.fpcalc && !consts.FPCALC_BUNDLED){
        try {
            result.fpcalc = firstLine(await run({ exe: consts.FPCALC_PROGRAM, preArgs: [] }, ['-version']))
        }
        catch(error){
            result.problems.push(t('tool_fpcalc_missing', { system: `${process.platform} ${process.arch}`, error: error.message.split('\n')[0] }))
        }
    }
    return result
}

// The shazamio Shazam mode runs on (scripts/shazam.py): { version, recent },
// version being null when python cannot load it.
const MIN_SHAZAMIO = [0, 9, 0]
const SHAZAMIO_PROBE = 'import shazamio; from importlib.metadata import version; print(version("shazamio"))'
async function shazamioVersion(python){
    let version = null
    try { version = firstLine(await run(python, ['-c', SHAZAMIO_PROBE])) || null }
    catch { /* not installed, or it does not load */ }
    return shazamioStatus(version)
}

function shazamioStatus(version){
    const parsed = parseVersion(version)
    return { version, recent: Boolean(parsed && atLeast(parsed, MIN_SHAZAMIO)) }
}

function describeToolchain(result){
    const parts = [`node ${result.node}`]
    if(result.workerNode && result.workerNode !== result.node)
        parts.push(`${t('tool_label_worker_node')} ${result.workerNode}`)
    if(result.python){
        const modules = ['numpy', 'scipy'].filter(name => result.python.modules[name]).map(name => `${name} ${result.python.modules[name]}`)
        parts.push(`python ${result.python.version}${modules.length ? ` (${modules.join(', ')})` : ''}`)
    }
    if(result.decoder?.version)
        parts.push(`${t('tool_label_decoder')} ${result.decoder.version.replace(/ Copyright.*$/, '')}${result.decoder.path ? ` [${result.decoder.path}]` : ''}`)
    if(result.trimmer)
        parts.push(`${t('tool_label_trimmer')} ${result.trimmer.replace(/ Copyright.*$/, '')}`)
    if(result.fpcalc)
        parts.push(result.fpcalc)
    return parts.join(' | ')
}

// Short tag for everything that shapes a query fingerprint besides the input
// itself, --trim and --shifts (those are in the cache key already).
// trimEncoding: the FFmpeg settings --trim cuts its copy with. The cache key
// is made from the file before it is cut, so a fingerprint of a copy made
// another way (encoded to MP3, say) is not reused.
function fingerprintRecipe(result, audfprintDir, trimming, trimEncoding = null){
    const code = {}
    for(const name of FINGERPRINT_CODE){
        try { code[name] = crypto.createHash('sha1').update(readFileSync(join(audfprintDir, name))).digest('hex') }
        catch { code[name] = 'unreadable' }
    }
    const recipe = {
        recipe: RECIPE_VERSION,
        python: result.python?.version || null,
        numpy: result.python?.modules?.numpy || null,
        scipy: result.python?.modules?.scipy || null,
        decoder: result.decoder?.version || null,
        trimmer: trimming ? (result.trimmer || null) : null,
        code
    }
    // Only when trimming, so the fingerprints of untrimmed files made before
    // stay usable.
    if(trimming && trimEncoding)
        recipe.trimEncoding = trimEncoding
    return crypto.createHash('sha1').update(JSON.stringify(recipe)).digest('hex').slice(0, 10)
}

module.exports = { MIN_NODE, MIN_PYTHON, checkToolchain, describeToolchain, fingerprintRecipe, shazamioStatus, shazamioVersion }
