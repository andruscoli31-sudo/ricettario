/** Dal catalogo ai file letti dall'app: un indice leggero e una scheda per ricetta. */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { caricaCatalogo, RADICE } from './catalogo.ts'
import { righeRicetta } from '../src/logica/testo.ts'
import type { Indice, SchedaRicetta } from '../src/modello/schema.ts'

const c = caricaCatalogo()
if (c.errori.length) { console.error(c.errori.join('\n')); process.exit(1) }
const uscita = join(RADICE, 'public', 'dati')
rmSync(uscita, { recursive: true, force: true })
mkdirSync(join(uscita, 'ricette'), { recursive: true })

const pubblicate = c.ricette.filter((r) => r.stato !== 'bozza')
const base = new Map(c.basi.map((b) => [b.id, b]))
const indice: Indice = {
  cucine: c.cucine.filter((x) => pubblicate.some((r) => r.cucine.includes(x.id))),
  ricette: pubblicate.map((r) => ({
    id: r.id, nome: r.nome, nomeOriginale: r.nomeOriginale, nomiAlternativi: r.nomiAlternativi, descrizione: r.descrizione,
    portate: r.portate, cucine: r.cucine, tempi: r.tempi, difficolta: r.difficolta, tecniche: r.tecniche,
    porzioni: r.porzioni, stato: r.stato, immagine: r.immagine,
    ingredienti: [...new Set(righeRicetta(r).flatMap((x) => {
      const forma = c.forme[x.forma]!
      const b = base.get(forma.base)!
      return [forma.nome, b.nome, ...b.sinonimi]
    }))],
  })),
}
writeFileSync(join(uscita, 'indice.json'), JSON.stringify(indice))
for (const r of pubblicate) {
  const scheda: SchedaRicetta = {
    ricetta: r,
    forme: Object.fromEntries(righeRicetta(r).map((x) => [x.forma, c.forme[x.forma]!])),
    cucine: c.cucine.filter((x) => r.cucine.includes(x.id)),
  }
  writeFileSync(join(uscita, 'ricette', `${r.id}.json`), JSON.stringify(scheda))
}
console.log(`Generati indice e ${pubblicate.length} schede`)
