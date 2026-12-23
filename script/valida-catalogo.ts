import { caricaCatalogo } from './catalogo.ts'

const c = caricaCatalogo()
if (process.argv.includes('--avvisi')) for (const a of c.avvisi) console.warn(`avviso  ${a}`)
for (const e of c.errori) console.error(`ERRORE  ${e}`)
console.log(`${c.ricette.length} ricette, ${c.basi.length} ingredienti, ${Object.keys(c.forme).length} forme — ${c.errori.length} errori, ${c.avvisi.length} avvisi`)
if (c.errori.length) process.exit(1)
