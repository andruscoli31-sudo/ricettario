/** Dal catalogo ai file letti dall'app: un indice leggero, una scheda per ricetta, il catalogo degli ingredienti. */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { caricaCatalogo, RADICE } from './catalogo.ts'
import { valoriPerFiltri } from '../src/logica/nutrienti.ts'
import { righeRicetta } from '../src/logica/testo.ts'
import type { ElencoFile, Indice, SchedaRicetta, VoceIndice } from '../src/modello/schema.ts'

const c = caricaCatalogo()
if (c.errori.length) { console.error(c.errori.join('\n')); process.exit(1) }
const uscita = join(RADICE, 'public', 'dati')
rmSync(uscita, { recursive: true, force: true })
mkdirSync(join(uscita, 'ricette'), { recursive: true })

const file: ElencoFile = { schede: [], foto: [], dati: [] }
const scrivi = (nome: string, dati: unknown) => {
  const testo = JSON.stringify(dati)
  writeFileSync(join(uscita, nome), testo)
  return { byte: Buffer.byteLength(testo), versione: createHash('sha256').update(testo).digest('hex').slice(0, 8) }
}

const pubblicate = c.ricette.filter((r) => r.stato !== 'bozza').sort((a, b) => a.nome.localeCompare(b.nome, 'it'))
const base = new Map(c.basi.map((b) => [b.id, b]))
const ricette = pubblicate.map((r): VoceIndice => {
  const righe = righeRicetta(r)
  const scheda: SchedaRicetta = {
    ricetta: r,
    forme: Object.fromEntries(righe.map((x) => [x.forma, c.forme[x.forma]!])),
    cucine: c.cucine.filter((x) => r.cucine.includes(x.id)),
  }
  const { byte, versione } = scrivi(`ricette/${r.id}.json`, scheda)
  file.schede.push([`dati/ricette/${r.id}.json?v=${versione}`, byte])
  if (r.immagine) for (const f of [r.immagine.file, r.immagine.file.replace('.webp', '-p.webp')]) {
    if (existsSync(join(RADICE, 'public', f))) file.foto.push([f, statSync(join(RADICE, 'public', f)).size])
  }
  const forme = [...new Set(righe.map((x) => x.forma))].filter((f) => f !== 'acqua-potabile')
  return {
    id: r.id, nome: r.nome, nomeOriginale: r.nomeOriginale, nomiAlternativi: r.nomiAlternativi, descrizione: r.descrizione,
    portate: r.portate, cucine: r.cucine, tempi: r.tempi, difficolta: r.difficolta, tecniche: r.tecniche,
    paesi: [...new Set(r.origini.flatMap((o) => o.paese ?? []))],
    porzioni: r.porzioni, stato: r.stato, immagine: r.immagine, ...(r.disegno ? { disegno: r.disegno } : {}),
    ingredienti: [...new Set(righe.filter((x) => x.forma !== 'acqua-potabile').flatMap((x) => {
      const b = base.get(c.forme[x.forma]!.base)!
      return [c.forme[x.forma]!.nome, b.nome, ...b.sinonimi]
    }))],
    numeroIngredienti: forme.length, forme, versione, ...valoriPerFiltri(r, scheda.forme),
    facoltative: forme.filter((f) => righe.every((x) => x.forma !== f || x.ruolo === 'facoltativo')),
  }
})

const ordinate = [...c.basi].sort((a, b) => a.nome.localeCompare(b.nome, 'it'))
const forme = Object.values(c.forme)
const aggiungi = (nome: string, dati: unknown) => {
  const { byte, versione } = scrivi(`${nome}.json`, dati)
  file.dati.push([`dati/${nome}.json?v=${versione}`, byte])
  return versione
}
const dati = {
  ingredienti: aggiungi('ingredienti', { categorie: c.categorie, basi: ordinate, forme: forme.map(({ nutrienti: _, ...f }) => f) }),
  nutrienti: aggiungi('nutrienti', Object.fromEntries(forme.flatMap((f) => (f.nutrienti ? [[f.id, f.nutrienti]] : [])))),
}
scrivi('file.json', file)
const indice: Indice = { categorie: c.categorie, cucine: c.cucine.filter((x) => pubblicate.some((r) => r.cucine.includes(x.id))), ricette, dati }
console.log(`Generati indice (${Math.round(scrivi('indice.json', indice).byte / 1024)} KB), ${pubblicate.length} schede e il catalogo degli ingredienti`)
