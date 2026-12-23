import { describe, expect, it } from 'vitest'
import { caricaCatalogo } from '../script/catalogo.ts'
import { etichette } from '../src/logica/etichette-nutrizionali.ts'
import { calcolaNutrienti, valoriPerFiltri, type RisultatoNutrienti, type Totale } from '../src/logica/nutrienti.ts'
import { filtra, NESSUN_FILTRO } from '../src/logica/ricerca.ts'
import type { VoceIndice } from '../src/modello/schema.ts'

const t = (valore: number | null, copertura = 1): Totale => ({ valore, copertura, tracce: false })
const r = (porzione: Record<string, Totale>, per100g: Record<string, Totale> | null, affidabilita: RisultatoNutrienti['affidabilita'] = 'buona') =>
  ({ porzione, ricetta: porzione, per100g, affidabilita, motivi: [] }) as unknown as RisultatoNutrienti
const nomi = (x: RisultatoNutrienti, liquido = false) => etichette(x, liquido).map((e) => e.nome)
const poche = { energia_kcal: t(100), proteine: t(1) }

describe('etichette nutrizionali', () => {
  it('rispetta le soglie dei solidi, comprese quelle esatte', () => {
    expect(nomi(r(poche, { grassi: t(3), zuccheri: t(5), fibre: t(3) }))).toEqual(['Pochi grassi', 'Pochi zuccheri', 'Fonte di fibre'])
    expect(nomi(r(poche, { grassi: t(3.1), zuccheri: t(5.1), fibre: t(2.9) }))).toEqual([])
    expect(nomi(r(poche, { grassi: t(10), zuccheri: t(10), fibre: t(6) }))).toEqual(['Ricca di fibre'])
  })
  it('per i liquidi usa soglie più basse', () => {
    expect(nomi(r(poche, { grassi: t(2), zuccheri: t(4), fibre: t(0) }), true)).toEqual([])
    expect(nomi(r(poche, { grassi: t(1), zuccheri: t(2), fibre: t(0) }), true)).toEqual(['Pochi grassi', 'Pochi zuccheri'])
  })
  it('senza resa resta solo la quota di energia dalle proteine', () => {
    expect(nomi(r({ energia_kcal: t(100), proteine: t(3) }, null))).toEqual(['Fonte di proteine'])
    expect(nomi(r({ energia_kcal: t(100), proteine: t(5) }, null))).toEqual(['Ricca di proteine'])
    expect(nomi(r({ energia_kcal: t(100), proteine: t(2.9) }, null))).toEqual([])
  })
  it('niente etichette con valori incompleti o dati mancanti', () => {
    expect(nomi(r({ energia_kcal: t(100), proteine: t(9) }, null, 'incompleta'))).toEqual([])
    expect(nomi(r(poche, { grassi: t(1, 0.8), zuccheri: t(null, 0), fibre: t(9, 0.5) }))).toEqual([])
  })
})

describe('filtri nutrizionali', () => {
  const c = caricaCatalogo()
  it('una ricetta incompleta non riceve valori e non passa i filtri', () => {
    for (const x of c.ricette) {
      const { valori } = valoriPerFiltri(x, c.forme), { affidabilita } = calcolaNutrienti(x, c.forme)
      if (affidabilita === 'incompleta') expect(valori, x.id).toBeUndefined()
    }
    const voci = [{ id: 'a', valori: [500, 25, 40, 10, 6] }, { id: 'b', valori: [200, 5, 10, 3, 1] }, { id: 'c' }] as unknown as VoceIndice[]
    const f = (valori: (string | null)[]) => filtra(voci, { ...NESSUN_FILTRO, valori }).map((x) => x.id)
    expect(f([])).toEqual(['a', 'b', 'c'])
    expect(f([null, 'min20'])).toEqual(['a'])
    expect(f(['max200'])).toEqual(['b'])
    expect(f(['max600', 'min20', null, null, 'min10'])).toEqual([])
    expect(f(['strano'])).toEqual(['a', 'b', 'c'])
  })
})

describe('catalogo della fase 3', () => {
  const c = caricaCatalogo()
  it('circa 100 ricette e 300 forme collegate, con tutte le portate principali', () => {
    expect(c.ricette.length).toBeGreaterThanOrEqual(100)
    expect(Object.values(c.forme).filter((f) => f.collegamento).length).toBeGreaterThanOrEqual(300)
    expect(new Set(c.ricette.flatMap((x) => x.portate)).size).toBeGreaterThanOrEqual(11)
  })
})
