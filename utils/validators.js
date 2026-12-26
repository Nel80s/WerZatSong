const { readFileSync, writeFileSync } = require('node:fs')
const readline = require('node:readline')
const consts = require('./consts')
const { t } = require('./i18n')
const { exit, warning } = require('./messages')
const { maskKey } = require('./helpers')
const postWebhook = require('./webhook')
const { postAudiotag } = require('../scripts/audiotag')

const ACOUSTID_KEY_REGEX = /^[a-zA-Z0-9_.-]{10}$/
const AUDIOTAG_KEY_REGEX = /^[a-z0-9]{32}$/
const DEFAULT_DURATION = '140:360' // min:max
const DEFAULT_EXTENSION = 10 // seconds
const DURATION_REGEX = /^\d+:\d+$/
const MAX_DURATION_ALLOWED = 600 // seconds
const MIN_DURATION_ALLOWED = 30 // seconds
const MAX_EXTENSION_ALLOWED = 25 // seconds
const MIN_EXTENSION_ALLOWED = 1 // seconds
// Every form Discord hands out: discord.com or the older discordapp.com, the
// ptb. and canary. clients, an optional API version (/api/v10/...), and an
// optional query string such as ?thread_id=... to post into a thread.
const WEBHOOK_REGEX = /^https:\/\/(?:(?:ptb|canary)\.)?discord(?:app)?\.com\/api\/(?:v\d+\/)?webhooks\/\d+\/[a-zA-Z0-9_.-]+\/?(?:\?[^\s#]*)?$/

// Lines that came in together with an answer (pasted or piped in all at
// once): they are the answers to the next questions.
const pendingAnswers = []
let inputEnded = false

// One answer from the console. null when nothing more can be read from it
// (input closed or redirected from an empty file): asking again would never
// end, so the caller stops instead.
async function requestValue(request){
    if(pendingAnswers.length > 0){
        process.stdout.write(`${request}\n`)
        return pendingAnswers.shift().trim()
    }
    if(inputEnded)
        return null
    // On Windows the console reads the line itself, so Ctrl+V, right-click,
    // the arrow keys and F7 work as in any Command Prompt line. readline's own
    // line editing puts the console in raw mode, where Ctrl+V pastes nothing.
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout,
        terminal: process.platform === 'win32' ? false : undefined
    })
    return await new Promise(resolve => {
        let answer = null
        rl.on('line', line => {
            if(answer !== null){
                pendingAnswers.push(line)
                return
            }
            answer = line
            // Closed once the rest of what arrived with it has been read, so
            // an open console does not keep WerZatSong running afterwards.
            setImmediate(() => rl.close())
        })
        rl.on('close', () => {
            if(answer === null)
                inputEnded = true
            resolve(answer === null ? null : answer.trim())
        })
        rl.setPrompt(request)
        rl.prompt()
    })
}

// What was pasted, without the quotes a copied value sometimes comes with.
async function requestCleanValue(request){
    const rawInput = await requestValue(request)
    if(rawInput === null)
        exit(t('setup_input_closed'))
    return rawInput.replace(/^["']|["']$/g, '').trim()
}

// Sets NAME=value in .env: the line that is there is replaced, or one is
// added. Written with a function, so a "$" in the value stays as it is.
function saveEnvValue(name, value){
    const envContent = readFileSync(consts.ENV_FILE, 'utf-8')
    const line = new RegExp(`^${name}=.*$`, 'm')
    const updatedEnv = line.test(envContent)
        ? envContent.replace(line, () => `${name}=${value}`)
        : `${envContent.trim()}\n${name}=${value}\n`
    writeFileSync(consts.ENV_FILE, updatedEnv)
}

// AUDIOTAG_KEY and ACOUSTID_KEY hold one key, or several separated by commas,
// semicolons or spaces: a key has none of them.
const splitKeys = value => String(value || '').split(/[\s,;]+/).filter(Boolean)
const audiotagKeys = value => [...new Set(splitKeys(value).filter(key => AUDIOTAG_KEY_REGEX.test(key)))]
const notAudiotagKeys = value => splitKeys(value).filter(key => !AUDIOTAG_KEY_REGEX.test(key))
const acoustidKeys = value => [...new Set(splitKeys(value).filter(key => ACOUSTID_KEY_REGEX.test(key)))]
const notAcoustidKeys = value => splitKeys(value).filter(key => !ACOUSTID_KEY_REGEX.test(key))

// Until keys Audiotag accepts are given: on the first run, a typo costs a
// second try, not the whole setup.
async function validateAudiotag(key){
    if(audiotagKeys(key).length > 0)
        return null
    warning(t('audiotag_key_missing_warning'), 'audiotag')
    while(true){
        const keys = audiotagKeys(await requestCleanValue(t('audiotag_key_prompt')))
        if(keys.length === 0){
            warning(t('audiotag_key_invalid'), 'audiotag')
            continue
        }
        const turnedDown = []
        for(const keyInput of keys){
            let keyValidated = false
            try {
                const { success } = await postAudiotag('info', true, keyInput)
                keyValidated = Boolean(success)
            }
            catch { /* no answer from Audiotag counts as a key it did not accept */ }
            if(!keyValidated)
                turnedDown.push(keyInput)
        }
        if(turnedDown.length === 0){
            const joinedKeys = keys.join(',')
            saveEnvValue('AUDIOTAG_KEY', joinedKeys)
            return joinedKeys
        }
        warning(t('audiotag_keys_not_accepted', { keys: turnedDown.map(maskKey).join(', ') }), 'audiotag')
    }
}

// The shortest length has to come first: "300:200" would search one length
// and call that the range.
function validateDuration(duration){
    if(typeof duration === 'string' && duration.length > 0 && DURATION_REGEX.test(duration.trim())){
        const [min, max] = duration.split(':').map(Number)
        return (min >= MIN_DURATION_ALLOWED && max <= MAX_DURATION_ALLOWED && min < max) ? duration.trim() : DEFAULT_DURATION
    }
    return DEFAULT_DURATION
}

function validateExtension(extension){
    if(typeof extension === 'number')
        return (extension <= MAX_EXTENSION_ALLOWED && extension >= MIN_EXTENSION_ALLOWED) ? extension : DEFAULT_EXTENSION
    return DEFAULT_EXTENSION
}

async function validateMusicbrainz(key){
    if(acoustidKeys(key).length === 0){
        warning(t('acoustid_key_missing_warning'), 'musicbrainz')
        while(true){
            const keyInput = await requestCleanValue(t('acoustid_key_prompt'))
            const validKeys = acoustidKeys(keyInput)
            if(validKeys.length > 0){
                const joinedKeys = validKeys.join(',')
                saveEnvValue('ACOUSTID_KEY', joinedKeys)
                return joinedKeys
            }
            warning(t('acoustid_key_invalid'), 'musicbrainz')
        }
    }
    return null
}

// The welcome message, with who translated WerZatSong when it isn't English.
function welcomeMessage(){
    return [t('webhook_welcome_message'), t('webhook_translation_credit')].filter(Boolean).join(' ')
}

// A URL is only kept once the welcome message has really been posted with it.
// null: nothing had to be asked. '': Enter alone, to go on without Discord.
async function validateWebhook(webhook){
    if(!webhook || !WEBHOOK_REGEX.test(webhook)){
        warning(t('webhook_missing_warning'), 'discord')
        while(true){
            const webhookInput = await requestCleanValue(t('webhook_prompt'))
            if(webhookInput === '')
                return ''
            if(WEBHOOK_REGEX.test(webhookInput) && await postWebhook(webhookInput, welcomeMessage())){
                saveEnvValue('WEBHOOK_URL', webhookInput)
                return webhookInput
            }
            warning(t('webhook_invalid'), 'discord')
        }
    }
    return null
}

// What .env has, as the checks above see it.
const hasWebhook = value => WEBHOOK_REGEX.test(value || '')
// WEBHOOK_URL in .env: 'unset' when empty or still a placeholder such as the
// <your_webhook> of .env.example, 'valid', or 'invalid' for anything else.
function webhookSetting(value){
    const text = String(value ?? '').trim()
    if(text === '' || /^<[^<>]*>$/.test(text))
        return 'unset'
    return hasWebhook(value) ? 'valid' : 'invalid'
}
const hasAudiotagKey = value => audiotagKeys(value).length > 0
const hasAcoustidKey = value => acoustidKeys(value).length > 0

// --no-discord: nothing is posted on Discord this run. --no-prompt: nothing
// is asked; the run goes with what .env and the command have. The
// --webhook-* options stand in for WEBHOOK_URL, WEBHOOK_NAME and
// WEBHOOK_AVATAR in .env for one run, and the two key options for
// AUDIOTAG_KEY and ACOUSTID_KEY.
const RUN_OPTIONS = {
    discord: 'no-discord',
    prompt: 'no-prompt',
    webhookLink: 'webhook-link',
    webhookName: 'webhook-name',
    webhookAvatar: 'webhook-avatar',
    audiotagKey: 'audiotag-key',
    musicbrainzKey: 'musicbrainz-key'
}
const WEBHOOK_OPTIONS = [RUN_OPTIONS.webhookLink, RUN_OPTIONS.webhookName, RUN_OPTIONS.webhookAvatar]

// yargs gives an option that appears twice as a list of both values.
const lastValue = value => Array.isArray(value) ? value[value.length - 1] : value

// The longest name Discord takes for a webhook message.
const WEBHOOK_NAME_MAX = 80

// The length of a name without the spaces around it, in Unicode characters:
// String.length would count many emoji twice.
const nameLength = value => [...String(value).trim()].length

// The picture links Discord shows: a server icon, an application icon or a
// profile picture on its own servers, in .webp format.
const isPictureLink = value => /^https:\/\/cdn\.discordapp\.com\/(?:icons|app-icons|avatars)\/[^\s?#]+\.webp$/i.test(value)

// A picture link as it is used: without the part from a ? or a # on, such as
// a size, and with .png, .jpg or .jpeg at the end changed to .webp.
const pictureLink = value => value.replace(/[?#][\s\S]*$/, '').replace(/\.(?:png|jpe?g)$/i, '.webp')

/*
 * The name and the picture of the Discord messages: --webhook-name and
 * --webhook-avatar first (the last one when an option appears twice), then
 * WEBHOOK_NAME and WEBHOOK_AVATAR in .env, then WerZatSong's own. A blank
 * setting in .env counts as not set. A picture link is used as pictureLink
 * gives it. A value that cannot be used is passed over, with a note that says
 * what is used instead.
 *
 * env: what .env has. name, avatar: the values of the two options (undefined
 * when not given).
 * -> { name, avatar, pictures: [the picture links that can be used, from
 *   the option and from .env, in that order], notes: [texts to show as
 *   warnings] }
 */
function webhookIdentity({ env = {}, name, avatar } = {}){
    const notes = []
    let usedName = postWebhook.DEFAULT_NAME
    const envName = String(env.WEBHOOK_NAME ?? '').trim()
    if(envName !== ''){
        if(nameLength(envName) <= WEBHOOK_NAME_MAX)
            usedName = envName
        else
            notes.push(t('webhook_name_env_invalid', { count: nameLength(envName), max: WEBHOOK_NAME_MAX, fallback: usedName }))
    }
    if(name !== undefined){
        const optionName = String(lastValue(name)).trim()
        const length = nameLength(optionName)
        if(length >= 1 && length <= WEBHOOK_NAME_MAX)
            usedName = optionName
        else
            notes.push(t('webhook_name_option_invalid', { count: length, max: WEBHOOK_NAME_MAX, fallback: usedName }))
    }
    let usedAvatar = postWebhook.DEFAULT_AVATAR
    let avatarFrom = 'webhook_picture_own'
    const pictures = []
    const envAvatar = String(env.WEBHOOK_AVATAR ?? '').trim()
    if(envAvatar !== ''){
        if(isPictureLink(pictureLink(envAvatar))){
            usedAvatar = pictureLink(envAvatar)
            pictures.unshift({ link: usedAvatar, from: 'env' })
            avatarFrom = 'webhook_picture_env'
        }
        else
            notes.push(t('webhook_avatar_env_invalid', { value: envAvatar }))
    }
    if(avatar !== undefined){
        const optionAvatar = String(lastValue(avatar)).trim()
        if(isPictureLink(pictureLink(optionAvatar))){
            usedAvatar = pictureLink(optionAvatar)
            pictures.unshift({ link: usedAvatar, from: 'option' })
        }
        else
            notes.push(t('webhook_avatar_option_invalid', { value: optionAvatar, fallback: t(avatarFrom) }))
    }
    return { name: usedName, avatar: usedAvatar, pictures, notes }
}

/*
 * The first of the pictures of webhookIdentity that its server really has.
 * One that leads to no picture is passed over, with a note; one that cannot
 * be checked, with no answer from its server, is kept, with a note.
 * -> { avatar, notes: [texts to show as warnings] }
 */
async function pictureInUse(pictures){
    const notes = []
    for(const [index, { link }] of pictures.entries()){
        const status = await postWebhook.pictureStatus(link)
        if(status.found)
            return { avatar: link, notes }
        if(status.found === null){
            notes.push(t('webhook_avatar_unchecked', { value: link, reason: status.reason }))
            return { avatar: link, notes }
        }
        const fallback = index + 1 < pictures.length ? 'webhook_picture_env' : 'webhook_picture_own'
        notes.push(t('webhook_avatar_not_found', { value: link, reason: status.reason, fallback: t(fallback) }))
    }
    return { avatar: postWebhook.DEFAULT_AVATAR, notes }
}

// The value of --webhook-link, checked: { link } when it can be used,
// { problem } with the text that says why when it cannot, and {} when the
// option is not given. When it appears twice, the last one counts.
function webhookLinkChoice(value){
    if(value === undefined)
        return {}
    const link = String(lastValue(value)).trim()
    if(link === '')
        return { problem: t('webhook_link_missing') }
    if(!WEBHOOK_REGEX.test(link))
        return { problem: t('webhook_link_invalid', { value: link }) }
    return { link }
}

// The value of --audiotag-key or --musicbrainz-key, checked like the one of
// --webhook-link: {} when the option is not given, { missing: true } when it
// has no value, { invalid } with the value when it holds no key, and { keys }
// when it can be used, with leftOut for the values that are not keys. Both
// take several keys, as AUDIOTAG_KEY and ACOUSTID_KEY do. When the option
// appears twice, the last one counts.
function keyOptionChoice(option, value){
    if(value === undefined)
        return {}
    const text = String(lastValue(value)).trim()
    if(text === '')
        return { missing: true }
    const audiotag = option === RUN_OPTIONS.audiotagKey
    const keys = audiotag ? audiotagKeys(text) : acoustidKeys(text)
    return keys.length > 0 ? { keys, leftOut: audiotag ? notAudiotagKeys(text) : notAcoustidKeys(text) } : { invalid: text }
}

// The values --no-discord takes: all (the same as --no-discord alone, no
// messages), keep-match (only the "match found" messages) and keep-nomatch
// (only the "no match found" messages).
const NO_DISCORD_VALUES = ['all', 'keep-match', 'keep-nomatch']

// The value --no-discord was given -> one of NO_DISCORD_VALUES; null when it
// was not given, undefined for a value it does not know.
function noDiscordChoice(value){
    if(value === undefined || value === null || value === false)
        return null
    const text = value === true ? '' : String(value).trim().toLowerCase()
    if(text === '')
        return 'all'
    return NO_DISCORD_VALUES.includes(text) ? text : undefined
}

/*
 * What a run does about the Discord webhook and the two API keys, before
 * anything is asked. The webhook is the one of --webhook-link, otherwise the
 * one in .env, and it is used unless --no-discord leaves out every message; a
 * key only when its mode is in the command. Whatever is missing is asked for,
 * unless --no-prompt is given: then a missing webhook means no Discord
 * messages, and a missing key means its mode does not run. A --webhook-link
 * that cannot be used, or a WEBHOOK_URL in .env that is not a webhook link
 * when the command has no --webhook-link, also means no Discord messages,
 * and nothing is asked: the webhook in .env never stands in for the link.
 *
 * env: what .env has. modes: the modes of the run. noDiscord: the value of
 * --no-discord (see noDiscordChoice; true is 'all'). noPrompt: whether
 * --no-prompt was given. webhookLink: the link of --webhook-link, already
 * checked (see webhookLinkChoice), undefined when not given. badLink:
 * whether --webhook-link was given a value that cannot be used. given: the
 * --webhook-* options in the command.
 * -> {
 *   discordOff: null, 'option' (--no-discord), 'link' (a --webhook-link that
 *     cannot be used), 'env' (a WEBHOOK_URL in .env that is not a webhook
 *     link, with no --webhook-link) or 'missing' (no webhook, with
 *     --no-prompt),
 *   keptPosts: null, 'match' or 'nomatch', the only kind of match message
 *     still sent (keep-match, keep-nomatch),
 *   unusedOptions: [the --webhook-* options of a run without Discord
 *     messages, but for a --webhook-link that cannot be used],
 *   skippedModes: [modes that will not run]
 * }
 */
function planSetup({ env = {}, modes = [], noDiscord = null, noPrompt = false, webhookLink, badLink = false, given = [] }){
    const choice = noDiscord === true ? 'all' : noDiscord || null
    const missing = {
        audiotag: !hasAudiotagKey(env.AUDIOTAG_KEY),
        musicbrainz: !hasAcoustidKey(env.ACOUSTID_KEY)
    }
    const webhook = webhookLink !== undefined ? webhookLink : env.WEBHOOK_URL
    const discordOff = choice === 'all' ? 'option'
        : badLink ? 'link'
        : webhookLink === undefined && webhookSetting(env.WEBHOOK_URL) === 'invalid' ? 'env'
        : noPrompt && !hasWebhook(webhook) ? 'missing'
        : null
    const kept = { 'keep-match': 'match', 'keep-nomatch': 'nomatch' }
    return {
        discordOff,
        keptPosts: discordOff === null ? kept[choice] || null : null,
        unusedOptions: discordOff === null ? [] : WEBHOOK_OPTIONS.filter(option => given.includes(option) && !(badLink && option === RUN_OPTIONS.webhookLink)),
        skippedModes: noPrompt ? modes.filter(mode => missing[mode]) : []
    }
}

module.exports = {
    ACOUSTID_KEY_REGEX,
    AUDIOTAG_KEY_REGEX,
    DEFAULT_EXTENSION,
    MAX_DURATION_ALLOWED,
    MAX_EXTENSION_ALLOWED,
    MIN_DURATION_ALLOWED,
    MIN_EXTENSION_ALLOWED,
    NO_DISCORD_VALUES,
    RUN_OPTIONS,
    noDiscordChoice,
    WEBHOOK_NAME_MAX,
    WEBHOOK_OPTIONS,
    WEBHOOK_REGEX,
    acoustidKeys,
    audiotagKeys,
    hasAcoustidKey,
    notAcoustidKeys,
    notAudiotagKeys,
    hasAudiotagKey,
    hasWebhook,
    keyOptionChoice,
    webhookSetting,
    planSetup,
    requestValue,
    saveEnvValue,
    splitKeys,
    validateAudiotag,
    validateDuration,
    validateExtension,
    validateMusicbrainz,
    validateWebhook,
    pictureInUse,
    webhookIdentity,
    webhookLinkChoice
}
