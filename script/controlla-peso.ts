/** Il JavaScript caricato all'avvio deve restare sotto 200 KB compressi. */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { RADICE } from './catalogo.ts'

const dist = join(RADICE, 'dist')
const html = readFileSync(join(dist, 'index.html'), 'utf8')
const iniziali = [...html.matchAll(/(?:src|href)="[^"]*\/(assets\/[^"]+\.js)"/g)].map((m) => m[1]!)
const kb = (f: string) => gzipSync(readFileSync(join(dist, f))).length / 1024
const totale = iniziali.reduce((s, f) => s + kb(f), 0)
console.log(`JavaScript iniziale: ${totale.toFixed(1)} KB compressi (limite 200)`)
if (totale > 200) process.exit(1)
