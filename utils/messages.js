const { cyan, gray, greenBright, redBright, yellow } = require('chalk')
const { t } = require('./i18n')

const Message = {
    EMPTY: gray,
    ERROR: redBright,
    INFO: cyan,
    SUCCESS: greenBright,
    WARNING: yellow
}

// "[INFO]", "[INFO] [SHAZAM]" for a message about one search mode, or
// "[INFO] [DISCORD]" for one about Discord that concerns no single search. The
// kind of message is translated; the second tag is the same in every language.
function tags(kind, mode){
    return `[${t(kind)}]${mode ? ` [${String(mode).toUpperCase()}]` : ''}`
}

// Control characters are left out, except line breaks and tabs: a message can
// have names in it that WerZatSong did not write (see printable in
// utils/helpers.js).
const shown = message => String(message).replace(/[\x00-\x08\x0b-\x1f\x7f-\x9f]+/g, '')

function empty(message, mode){
    console.log(Message.EMPTY(`${tags('tag_empty', mode)}: ${shown(message)}`))
}

function exit(message, mode){
    console.error(Message.ERROR(`${tags('tag_error', mode)}: ${shown(message)}`))
    process.exit(1)
}

function info(message, mode){
    console.log(Message.INFO(`${tags('tag_info', mode)}: ${shown(message)}`))
}

function success(message, mode){
    console.log(Message.SUCCESS(`${tags('tag_success', mode)}: ${shown(message)}`))
}

function warning(message, mode){
    console.log(Message.WARNING(`${tags('tag_warning', mode)}: ${shown(message)}`))
}

module.exports = { empty, exit, info, success, warning }
