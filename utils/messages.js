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

function empty(message, mode){
    console.log(Message.EMPTY(`${tags('tag_empty', mode)}: ${message}`))
}

function exit(message, mode){
    console.error(Message.ERROR(`${tags('tag_error', mode)}: ${message}`))
    process.exit(1)
}

function info(message, mode){
    console.log(Message.INFO(`${tags('tag_info', mode)}: ${message}`))
}

function success(message, mode){
    console.log(Message.SUCCESS(`${tags('tag_success', mode)}: ${message}`))
}

function warning(message, mode){
    console.log(Message.WARNING(`${tags('tag_warning', mode)}: ${message}`))
}

module.exports = { empty, exit, info, success, warning }
