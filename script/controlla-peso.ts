/** Il JavaScript caricato all'avvio deve restare sotto 200 KB compressi. */
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { RADICE } from './catalogo.ts'

const dist = join(RADICE, 'dist')
const html = readFileSync(join(dist, 'index.html'), 'utf8')
const iniziali = [...html.matchAll(/(?:src|href)="[^"]*\/(assets\/[^"]+\.js)"/g)].map((m) => m[1]!)
const kb = (f: string) => gzipSync(readFileSync(join(dist, f))).length / 1024
const avvio = iniziali.reduce((s, f) => s + kb(f), 0)
// La proposta scelta si carica subito dopo: conta la più pesante.
const proposta = Math.max(...readdirSync(join(dist, 'assets')).filter((f) => f.endsWith(".js") && !iniziali.includes(`assets/${f}`)).map((f) => kb(`assets/${f}`)), 0)
const totale = avvio + proposta
console.log(`JavaScript iniziale: ${totale.toFixed(1)} KB compressi (limite 200)`)
if (totale > 200) process.exit(1)
