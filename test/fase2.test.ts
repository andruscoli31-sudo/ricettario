import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { caricaCatalogo } from '../script/catalogo.ts'
import { serveBackup } from '../src/logica/backup.ts'
import { realizzabili, suggerisci, vociCercabili, type Cercabile } from '../src/logica/dispensa.ts'
import { aBozza, bozzaVuota, controlla, daBozza, nomiRiferimento, voceDa } from '../src/logica/personale.ts'
import { ancoraPresa, daComprare, perLaSpesa, righeDaComprare, sommaSpesa, type RicettaInSpesa } from '../src/logica/spesa.ts'
import { righeRicetta } from '../src/logica/testo.ts'
import { FileRicettario } from '../src/modello/file.ts'
import type { FormaCompleta, SchedaRicetta, VoceIndice } from '../src/modello/schema.ts'

const c = caricaCatalogo()
const scheda = (id: string): SchedaRicetta => {
  const ricetta = c.ricette.find((r) => r.id === id)!
  return { ricetta, cucine: [], forme: Object.fromEntries(righeRicetta(ricetta).map((r) => [r.forma, c.forme[r.forma]!])) }
}
const aggiungi = (id: string, porzioni: number) => { const s = scheda(id); return perLaSpesa(s.ricetta, s.forme, porzioni) }
const somma = (r: RicettaInSpesa[]) => sommaSpesa(righeDaComprare(r), Object.assign({}, ...r.map((x) => x.forme)))

describe('spesa da più ricette', () => {
  const DIECI = ['hummus', 'falafel', 'chana-masala', 'pasta-e-fagioli', 'minestrone-di-verdure', 'crepes-dolci', 'pancakes', 'tortilla-de-patatas', 'mapo-tofu', 'crema-pasticcera'].filter((id) => c.ricette.some((r) => r.id === id))

  it('dieci ricette danno gli stessi totali di un calcolo separato', () => {
    expect(DIECI).toHaveLength(10)
    const lista = DIECI.map((id, i) => aggiungi(id, 2 + (i % 5)))
    // Calcolo indipendente: tutto in grammi, dai dati grezzi, senza usare le funzioni dell'app.
    const CUCCHIAI: Record<string, number> = { cucchiaio: 15, cucchiaino: 5, tazza: 240, ml: 1, l: 1000 }
    const grammi = (q: number, u: string, f: FormaCompleta): number | null => {
      if (u === 'g') return q
      if (u === 'kg') return q * 1000
      const e = f.equivalenze.find((x) => x.unita === u)
      if (e) return q * e.grammi
      return CUCCHIAI[u] && f.densita ? q * CUCCHIAI[u] * f.densita.valore : null
    }
    const attesi = new Map<string, number | null>()
    DIECI.forEach((id, i) => {
      const r = c.ricette.find((x) => x.id === id)!
      for (const g of r.gruppi) for (const x of g.righe) {
        if (x.quantita === null || x.forma === 'acqua-potabile') continue
        const p = grammi((x.quantita * (2 + (i % 5))) / r.porzioni, x.unita, c.forme[x.forma]!)
        const prima = attesi.get(x.forma)
        attesi.set(x.forma, p === null || prima === null ? null : (prima ?? 0) + p)
      }
    })
    const voci = somma(lista)
    expect(new Set(voci.map((v) => v.forma)).size).toBe(voci.length)
    let confrontate = 0
    for (const [forma, atteso] of attesi) {
      const v = voci.find((x) => x.forma === forma)!
      expect(v, forma).toBeDefined()
      if (atteso === null) continue
      const ottenuto = v.quantita.reduce((s, q) => s + grammi(q.valore, q.unita, c.forme[forma]!)!, 0)
      expect(ottenuto, forma).toBeCloseTo(atteso, 4)
      expect(v.quantita, forma).toHaveLength(1)
      confrontate++
    }
    expect(confrontate).toBeGreaterThan(40)
  })
  it('l’acqua non si compra e ogni voce dice da quali ricette viene', () => {
    const voci = somma([aggiungi('hummus', 4), aggiungi('falafel', 4)])
    expect(voci.some((v) => v.forma === 'acqua-potabile')).toBe(false)
    expect(voci.find((v) => v.forma === 'ceci-secchi')!.ricette).toEqual(['hummus', 'falafel'])
  })
  it('toglie quello che c’è in casa solo nella stessa unità', () => {
    expect(daComprare([{ valore: 350, unita: 'g' }], { valore: 100, unita: 'g' })).toEqual([{ valore: 250, unita: 'g' }])
    expect(daComprare([{ valore: 350, unita: 'g' }], { valore: 400, unita: 'g' })).toEqual([])
    expect(daComprare([{ valore: 350, unita: 'g' }], { valore: 2, unita: 'pezzo' })).toEqual([{ valore: 350, unita: 'g' }])
  })
  it('una voce presa torna da prendere se ne serve di più, non se ne serve di meno', () => {
    const presa = [{ valore: 200, unita: 'g' as const }]
    expect(ancoraPresa([{ valore: 150, unita: 'g' }], presa)).toBe(true)
    expect(ancoraPresa([{ valore: 300, unita: 'g' }], presa)).toBe(false)
    expect(ancoraPresa([{ valore: 1, unita: 'pezzo' }], presa)).toBe(false)
    expect(ancoraPresa(presa, null)).toBe(false)
  })
})

describe('in casa', () => {
  const r = (id: string, forme: string[], facoltative: string[] = []) => ({ id, nome: id, forme, facoltative }) as unknown as VoceIndice
  const baseDi = (f: string) => f.split('-')[0]!
  const casa = [{ forma: 'ceci-scatola', base: 'ceci' }, { forma: 'riso-bianco', base: 'riso' }]
  it('prima le ricette possibili, gli indispensabili pesano più dei facoltativi', () => {
    const x = realizzabili([r('due', ['riso-bianco', 'uova-x', 'latte-x']), r('facoltativi', ['riso-bianco', 'a-x', 'b-x', 'd-x'], ['a-x', 'b-x', 'd-x']), r('uno', ['riso-bianco', 'uova-x']), r('ok', ['riso-bianco', 'sale-fino'])], casa, new Set(['sale']), baseDi)
    expect(x.map((y) => y.ricetta.id)).toEqual(['ok', 'facoltativi', 'uno', 'due'])
    expect(x[1]!.mancanti).toHaveLength(3)
  })
  it('una forma diversa si segnala ma non vale come presente', () => {
    const [x] = realizzabili([r('hummus', ['ceci-secchi'])], casa, new Set(), baseDi)
    expect(x!.indispensabili).toBe(1)
    expect(x!.mancanti[0]!.altre).toEqual(['ceci-scatola'])
  })
  it('suggerisce anche con un refuso', () => {
    const voci: Cercabile[] = [{ id: 'm', base: 'm', nome: 'Melanzana', uso: 1, nomeBase: ['melanzana'], parole: [['melanzana']] }, { id: 'r', base: 'r', nome: 'Riso', uso: 1, nomeBase: ['riso'], parole: [['riso']] }]
    expect(suggerisci('melanzzana', voci)[0]?.id).toBe('m')
    expect(suggerisci('', voci)).toEqual([])
  })
  it('con parole comuni propone per primo l’ingrediente giusto', () => {
    const basi = JSON.parse(readFileSync(new URL('../catalogo/ingredienti.json', import.meta.url), 'utf8'))
    const ricette = c.ricette.map((r) => ({ forme: [...new Set(righeRicetta(r).map((x) => x.forma))] })) as unknown as VoceIndice[]
    const voci = vociCercabili(basi, Object.values(c.forme), ricette)
    const attesi: Record<string, RegExp> = {
      latte: /^latte /, riso: /^riso /, farina: /^farina .*(00|0|grano|frumento)/, pasta: /^pasta corta/, burro: /^burro$/, uova: /^uova$/, pane: /^pane /, peperoncino: /^peperoncino /, pollo: /poll[oi]/,
      prezemolo: /^prezzemolo/, 'ceci in scatola': /^ceci in scatola/, limone: /limone/, zucchero: /^zucchero semolato$/, aglio: /^aglio$/, pomodori: /^pomodor/,
    }
    for (const [testo, atteso] of Object.entries(attesi)) expect(suggerisci(testo, voci, 1)[0]?.nome, testo).toMatch(atteso)
  })
})

describe('ricette personali', () => {
  it('copiare una ricetta e salvarla senza cambiarla conserva dosi e passaggi, per tutto il catalogo', () => {
    for (const { id } of c.ricette) {
      const s = scheda(id)
      const b = aBozza(s, true)
      expect(controlla(b), id).toEqual({})
      const nuova = daBozza(b, s.forme, '2026-12-23')
      expect(righeRicetta(nuova.ricetta).map((x) => [x.id, x.forma, x.quantita, x.unita, x.scala]), id).toEqual(righeRicetta(s.ricetta).map((x) => [x.id, x.forma, x.quantita, x.unita, x.scala]))
      expect(nuova.ricetta.passaggi.map((p) => p.testo), id).toEqual(s.ricetta.passaggi.map((p) => p.testo))
      expect(nuova.ricetta.id).toMatch(/^mia-/)
      expect(nuova.ricetta.stato).toBe('da_provare')
      // Un file con questa ricetta deve poter essere riletto.
      const file = FileRicettario.safeParse(JSON.parse(JSON.stringify({ formato: 'ricettario', versione: 1, creato: 1, tipo: 'ricetta', scheda: nuova })))
      expect(file.error?.issues ?? [], id).toEqual([])
      expect(voceDa(nuova).forme.length).toBeGreaterThan(0)
    }
  })
  const scritta = () => {
    const b = bozzaVuota()
    b.nome = 'Riso di casa'; b.porzioni = '2'
    b.righe = [{ ...b.righe[0]!, nome: 'Spezia della nonna', quantita: '1,5', unita: 'cucchiaino' }, { ...b.righe[0]!, chiave: 'due', nome: 'Sale', quantita: '' }]
    b.passi = [{ ...b.passi[0]!, testo: 'Unisci {spezia della nonna|0.5} e {Sale}.' }]
    return b
  }
  it('un ingrediente scritto a mano resta senza valori e con allergeni non verificati', () => {
    const s = daBozza(scritta(), {}, '2026-12-23')
    const [spezia, sale] = righeRicetta(s.ricetta)
    expect(spezia!.quantita).toBe(1.5)
    expect(s.forme[spezia!.forma]).toMatchObject({ nutrienti: null, collegamento: null, allergeni: { verificati: false, contiene: [] } })
    expect(sale).toMatchObject({ quantita: null, unita: 'qb' })
    expect(s.ricetta.passaggi[0]!.testo).toBe(`Unisci {{${spezia!.id}|0.5}} e {{due}}.`)
  })
  it('spiega che cosa manca', () => {
    expect(Object.keys(controlla(bozzaVuota())).sort()).toEqual(['nome', 'passi', 'righe'])
    const b = scritta()
    b.passi[0]!.testo = 'Unisci {pepe}.'
    expect(controlla(b).passi).toContain('{pepe}')
    expect(controlla({ ...scritta(), porzioni: '0' }).porzioni).toBeTruthy()
    expect(nomiRiferimento([{ nome: 'Sale' }, { nome: 'sale' }])).toEqual(['Sale', 'sale 2'])
  })
  it('un file con link pericolosi o righe senza ingrediente viene rifiutato', () => {
    const file = (cambia: (s: SchedaRicetta) => void) => {
      const s = JSON.parse(JSON.stringify(daBozza(aBozza(scheda('hummus'), true), scheda('hummus').forme, '2026-12-23'))) as SchedaRicetta
      cambia(s)
      return FileRicettario.safeParse({ formato: 'ricettario', versione: 1, creato: 1, tipo: 'ricetta', scheda: s }).success
    }
    expect(file(() => {})).toBe(true)
    expect(file((s) => { s.ricetta.fonte.link = 'javascript:alert(1)' })).toBe(false)
    expect(file((s) => { s.ricetta.immagine!.link = 'javascript:alert(1)' })).toBe(false)
    expect(file((s) => { s.ricetta.immagine!.file = 'https://esempio.it/x.webp' })).toBe(false)
    expect(file((s) => { s.ricetta.disegno = 'rotto:' })).toBe(false)
    expect(file((s) => { s.forme = {} })).toBe(false)
    expect(file((s) => { s.ricetta.id = 'hummus' })).toBe(false)
  })
})

describe('avviso per la copia', () => {
  const G = 86_400_000, ora = 100 * G
  const s = { dati: 10, ultimo: undefined, primo: ora - 8 * G, rimandato: undefined }
  it('avvisa dopo 7 giorni senza copia, poi ogni 30, e rispetta "più tardi"', () => {
    expect(serveBackup(s, ora)).toBe('mai')
    expect(serveBackup({ ...s, dati: 2 }, ora)).toBeNull()
    expect(serveBackup({ ...s, primo: ora - G }, ora)).toBeNull()
    expect(serveBackup({ ...s, ultimo: ora - 20 * G }, ora)).toBeNull()
    expect(serveBackup({ ...s, ultimo: ora - 31 * G }, ora)).toBe('vecchio')
    expect(serveBackup({ ...s, rimandato: ora - 2 * G }, ora)).toBeNull()
  })
})
