import {readFileSync} from 'node:fs'
import {verifyReplay} from '../engine/replay.mjs'
console.log(verifyReplay(JSON.parse(readFileSync(process.argv[2],'utf8'))))
