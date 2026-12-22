const { createReadStream } = require('node:fs')

const CHUNK_BYTES = 2 ** 20 // read at a time

/*
 * The lines of a text file of any size, one by one. A line ends at \n or \r\n
 * and nowhere else. Node's readline also ends one at U+2028 and U+2029, two
 * characters the name of a song can have in it and JSON leaves as they are: a
 * match with such a name would come out as two halves that are not JSON.
 */
async function* readLines(path){
    let rest = ''
    for await(const chunk of createReadStream(path, { encoding: 'utf-8', highWaterMark: CHUNK_BYTES })){
        const lines = chunk.split('\n')
        lines[0] = rest + lines[0]
        rest = lines.pop()
        for(const line of lines)
            yield line.endsWith('\r') ? line.slice(0, -1) : line
    }
    if(rest !== '')
        yield rest
}

module.exports = { readLines }
