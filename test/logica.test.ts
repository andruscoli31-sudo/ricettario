import { describe, expect, it } from 'vitest'
import type { FormaCompleta, ProfiloNutrienti, RigaIngrediente, VoceIndice } from '../src/modello/schema.ts'
import { allergeniRicetta } from '../src/logica/allergeni.ts'
import { leggiDisegno } from '../src/logica/disegno.ts'
import { calcolaNutrienti, carboidratiDisponibili, saleDaSodio } from '../src/logica/nutrienti.ts'
import { cambioGrande, fattorePorzioni, porzioniDaIngrediente, scala } from '../src/logica/porzioni.ts'
import { distanza, filtra, NESSUN_FILTRO } from '../src/logica/ricerca.ts'
import { sommaSpesa } from '../src/logica/spesa.ts'
import { componiPassaggio } from '../src/logica/testo.ts'
import { formattaMinuti, formattaQuantita, inGrammi } from '../src/logica/unita.ts'

const riga = (x: Partial<RigaIngrediente>): RigaIngrediente => ({
  id: 'r', forma: 'f', testoOriginale: 'x', quantita: 100, unita: 'g', ruolo: 'indispensabile', scala: 'lineare',
  peso: 'netto', normalizzata: null, conversione: null, ...x,
})
const forma = (id: string, valori: ProfiloNutrienti['valori'] | null, x: Partial<FormaCompleta> = {}): FormaCompleta => ({
  id, base: id, nome: id, categoria: 'legumi', densita: null, parteEdibile: null, allergeni: { verificati: true, contiene: [] }, equivalenze: [],
  collegamento: valori && { fonte: 'prova', idFonte: id, corrispondenza: 'esatta' },
  nutrienti: valori && { fonte: 'prova', idFonte: id, nomeFonte: id, valori }, ...x,
})
const v = (valore: number) => ({ stato: 'valore' as const, valore })
const N = ['proteine', 'fibre'] as const
const calcola = (righe: RigaIngrediente[], forme: Record<string, FormaCompleta>, porzioni = 2, resa: number | null = null) =>
  calcolaNutrienti({ porzioni, resa: resa ? { grammi: resa, origine: 'pesata' } : null, gruppi: [{ righe }] }, forme, N)

describe('porzioni', () => {
  it('passa da 2 a 5 porzioni', () => {
    const f = fattorePorzioni(2, 5)
    expect(scala(riga({ quantita: 180 }), f).valore).toBe(450)
    expect(scala(riga({ quantita: 0.5, unita: 'kg' }), f).valore).toBe(1.25)
  })
  it('parte sempre dall’originale: tornare indietro ridà il valore esatto', () => {
    const r = riga({ quantita: 7 })
    scala(r, fattorePorzioni(3, 4))
    expect(scala(r, fattorePorzioni(3, 3)).valore).toBe(7)
  })
  it('ricalcola da un ingrediente', () => {
    expect(porzioniDaIngrediente(4, riga({ quantita: 200 }), 300)).toBe(6)
    expect(porzioniDaIngrediente(4, riga({ quantita: null, unita: 'qb' }), 300)).toBeNull()
  })
  it('i pezzi non diventano mai 0,333', () => {
    const uova = riga({ quantita: 1, unita: 'pezzo', scala: 'a_pezzi' })
    const q = scala(uova, 1 / 3)
    expect(q.valore).toBe(0.5)
    expect(q.arrotondataMolto).toBe(true)
    expect(scala({ ...uova, quantita: 6 }, 9 / 4).valore).toBe(14)
  })
  it('q.b. resta q.b.', () => {
    const q = scala(riga({ quantita: null, unita: 'qb' }), 2.5)
    expect(q.valore).toBeNull()
    expect(formattaQuantita(q.valore, 'qb')).toBe('q.b.')
  })
  it('le quantità fisse non cambiano', () => expect(scala(riga({ quantita: 30, scala: 'fisso' }), 3).valore).toBe(30))
  it('avvisa solo per cambi grandi', () => {
    expect(cambioGrande(1.25)).toBe(false)
    expect(cambioGrande(2)).toBe(true)
    expect(cambioGrande(0.5)).toBe(true)
  })
  it('rifiuta porzioni non valide', () => expect(() => fattorePorzioni(2, 0)).toThrow())
})

describe('unità', () => {
  const nuda = { densita: null, equivalenze: [] }
  it('non converte senza densità o equivalenza', () => {
    expect(inGrammi(100, 'ml', nuda)).toBeNull()
    expect(inGrammi(1, 'cucchiaio', nuda)).toBeNull()
    expect(inGrammi(1.5, 'kg', nuda)).toEqual({ grammi: 1500, conversione: 'dichiarata' })
  })
  it('usa la densità della forma', () =>
    expect(inGrammi(100, 'ml', { ...nuda, densita: { valore: 0.9, nota: 'x' } })).toEqual({ grammi: 90, conversione: 'da_tabella' }))
  it('scrive quantità e tempi in italiano', () => {
    expect(formattaQuantita(1250, 'g')).toBe('1,25 kg')
    expect(formattaQuantita(0.5, 'cucchiaino')).toBe('½ cucchiaino')
    expect(formattaQuantita(2.25, 'cucchiaio')).toBe('2¼ cucchiai')
    expect(formattaQuantita(1, 'pezzo', { singolare: 'uovo', plurale: 'uova' })).toBe('1 uovo')
    expect(formattaMinuti(95)).toBe('1 h 35 min')
  })
})

describe('nutrienti', () => {
  it('somma e divide per porzione', () => {
    const r = calcola([riga({ quantita: 200 })], { f: forma('f', { proteine: v(20), fibre: v(5) }) })
    expect(r.ricetta.proteine.valore).toBe(40)
    expect(r.porzione.proteine.valore).toBe(20)
    expect(r.affidabilita).toBe('buona')
  })
  it('un nutriente assente non diventa zero e abbassa la copertura', () => {
    const r = calcola([riga({ quantita: 100 }), riga({ id: 'g', forma: 'g', quantita: 100 })], {
      f: forma('f', { proteine: v(10), fibre: { stato: 'assente' } }),
      g: forma('g', { proteine: { stato: 'zero' }, fibre: v(4) }),
    })
    expect(r.ricetta.fibre).toMatchObject({ valore: 4, copertura: 0.5 })
    expect(r.ricetta.proteine).toMatchObject({ valore: 10, copertura: 1 })
    expect(r.affidabilita).toBe('incompleta')
    expect(calcola([riga({})], { f: forma('f', { proteine: v(1) }) }).ricetta.fibre.valore).toBeNull()
  })
  it('distingue le tracce', () =>
    expect(calcola([riga({})], { f: forma('f', { proteine: { stato: 'tracce' }, fibre: { stato: 'zero' } }) }).ricetta)
      .toMatchObject({ proteine: { valore: 0, tracce: true }, fibre: { valore: 0, tracce: false } }))
  it('senza resa niente valori per 100 g', () => {
    const f = { f: forma('f', { proteine: v(20), fibre: v(5) }) }
    expect(calcola([riga({ quantita: 200 })], f).per100g).toBeNull()
    expect(calcola([riga({ quantita: 200 })], f, 2, 400).per100g?.proteine.valore).toBe(10)
  })
  it('dell’olio di frittura conta solo la parte consumata', () => {
    const r = calcola([riga({ quantita: 1000, quotaConsumata: { valore: 0.1, nota: 'stima' } })], { f: forma('f', { proteine: v(1), fibre: v(1) }) })
    expect(r.ricetta.proteine.valore).toBe(1)
    expect(r.affidabilita).toBe('stimata')
  })
  it('un ingrediente non convertibile o non collegato rende il calcolo incompleto', () => {
    const f = { f: forma('f', { proteine: v(1), fibre: v(1) }), g: forma('g', null) }
    expect(calcola([riga({}), riga({ id: 'c', unita: 'cucchiaio', quantita: 1 })], f).affidabilita).toBe('incompleta')
    expect(calcola([riga({}), riga({ id: 'g', forma: 'g' })], f).affidabilita).toBe('incompleta')
  })
  it('senza dati per meno dell’1% del peso il valore è stimato, non incompleto', () => {
    const f = { f: forma('f', { proteine: v(1), fibre: v(1) }), g: forma('g', null) }
    const r = calcola([riga({ quantita: 1000 }), riga({ id: 'g', forma: 'g', quantita: 5 })], f)
    expect(r.affidabilita).toBe('stimata')
    expect(r.motivi.join()).toContain('meno dell’1% del peso: g')
  })
  it('applica la parte edibile solo al peso lordo', () => {
    const f = { f: forma('f', { proteine: v(10), fibre: v(1) }, { parteEdibile: 0.5 }) }
    expect(calcola([riga({ peso: 'lordo' })], f).ricetta.proteine.valore).toBe(5)
    expect(calcola([riga({ peso: 'netto' })], f).ricetta.proteine.valore).toBe(10)
  })
  it('toglie le fibre dai carboidrati USDA, solo se le conosce', () => {
    expect(carboidratiDisponibili(62.95, 12.2)).toBe(50.75)
    expect(carboidratiDisponibili(62.95, null)).toBeNull()
  })
  it('ricava il sale dal sodio', () => expect(saleDaSodio(400)).toBe(1))
})

describe('spesa', () => {
  const s = (forma: string, quantita: number | null, unita: RigaIngrediente['unita'], ricetta = 'a') => ({ ricetta, forma, quantita, unita })
  it('somma la stessa forma, tiene separati secchi e in scatola', () => {
    const r = sommaSpesa([s('ceci-secchi', 150, 'g'), s('ceci-secchi', 0.2, 'kg', 'b'), s('ceci-in-scatola', 240, 'g')])
    expect(r).toHaveLength(2)
    expect(r[0]).toMatchObject({ quantita: [{ valore: 350, unita: 'g' }], ricette: ['a', 'b'] })
  })
  it('mostra due quantità se le unità non si sommano', () =>
    expect(sommaSpesa([s('aglio', 2, 'spicchio'), s('aglio', 10, 'g'), s('aglio', null, 'qb')])[0]).toMatchObject({
      quantita: [{ valore: 2, unita: 'spicchio' }, { valore: 10, unita: 'g' }], aPiacere: true,
    }))
})

describe('testo e allergeni', () => {
  it('le quantità nei passaggi seguono le porzioni', () => {
    const t = componiPassaggio({ testo: 'Versa {{r}} e poi {{r|0.5}}.' }, [riga({ quantita: 6 })], { f: {} }, 2)
    expect(t.map((p) => p.testo).join('')).toBe('Versa 12 g e poi 6 g.')
  })
  it('segnala gli allergeni non verificati', () => {
    const f = forma('f', null, { allergeni: { verificati: false, contiene: ['soia'] } })
    expect(allergeniRicetta({ gruppi: [{ nome: null, righe: [riga({})] }] }, { f })).toEqual({ contiene: ['soia'], nonVerificati: ['f'] })
  })
})

describe('ricerca', () => {
  const voce = (nome: string, x: object = {}) => ({
    id: nome, nome, nomeOriginale: null, nomiAlternativi: [], ingredienti: [], portate: ['primo'], cucine: ['italia'], paesi: ['Italia'],
    tecniche: ['padella'], tempi: { totale: 30 }, difficolta: 'facile', numeroIngredienti: 6, ...x,
  }) as unknown as VoceIndice
  const ricette = [
    voce('Parmigiana di melanzane', { ingredienti: ['melanzane', 'mozzarella'], portate: ['secondo'], tempi: { totale: 90 } }),
    voce('Caffè', { ingredienti: ['zucchero'], portate: ['bevanda'], numeroIngredienti: 2 }),
    voce('Ceci speziati', { nomeOriginale: { lingua: 'hi', testo: 'चना मसाला', traslitterazione: 'canā masālā' }, ingredienti: ['ceci in scatola', 'garbanzo'], cucine: ['india'], paesi: ['India'] }),
    voce('Hummus di ceci', { ingredienti: ['ceci secchi', 'tahina'], cucine: ['levante'], paesi: ['Libano'], tecniche: ['bollitura'] }),
  ]
  const cerca = (testo: string, x = {}) => filtra(ricette, { ...NESSUN_FILTRO, ...x, testo }).map((r) => r.nome)
  it('non bada a maiuscole, accenti e parole vuote', () => {
    expect(cerca('CAFFE')).toEqual(['Caffè'])
    expect(cerca('zucch caf')).toEqual(['Caffè'])
    expect(cerca('la parmigiana con le melanzane')).toEqual(['Parmigiana di melanzane'])
    expect(cerca('tè')).toEqual([])
  })
  it('perdona i refusi', () => {
    for (const t of ['parmiggiana', 'melenzane', 'parmigina', 'mozzarela']) expect(cerca(t)).toEqual(['Parmigiana di melanzane'])
    expect(cerca('humus')).toEqual(['Hummus di ceci'])
    expect(distanza('hummus', 'humums', 2)).toBe(1)
  })
  it('trova nomi originali, traslitterazioni e sinonimi', () => {
    for (const t of ['चना', 'cana masala', 'garbanzo']) expect(cerca(t)).toEqual(['Ceci speziati'])
  })
  it('mette prima chi ha la parola nel nome', () => expect(cerca('ceci tahina')[0]).toBe('Hummus di ceci'))
  it('combina i filtri', () => {
    expect(cerca('', { portata: 'primo', tempo: 45, tecnica: 'bollitura' })).toEqual(['Hummus di ceci'])
    expect(cerca('', { paese: 'India', ingredienti: 5 })).toEqual([])
    expect(cerca('', { solo: new Set(['Caffè']) })).toEqual(['Caffè'])
  })
  it('resta veloce con 1.000 ricette', () => {
    const parole = ['pomodoro', 'melanzane', 'zenzero', 'lenticchie rosse', 'coriandolo', 'parmigiano', 'latte di cocco', 'peperoncino', 'basilico', 'cipolla']
    const mille = Array.from({ length: 1000 }, (_, i) => voce(`${parole[i % 10]} con ${parole[(i * 7 + 3) % 10]} ${i}`, { ingredienti: Array.from({ length: 12 }, (_, k) => parole[(i + k * 3) % 10]!) }))
    filtra(mille, { ...NESSUN_FILTRO, testo: 'cocco' })
    const inizio = performance.now()
    for (const testo of ['pom', 'pomodro', 'coriandlo cocco', 'lenticie']) filtra(mille, { ...NESSUN_FILTRO, testo })
    expect((performance.now() - inizio) / 4).toBeLessThan(50)
  })
})

describe('disegni', () => {
  it('legge la descrizione e rifiuta gli errori', () => {
    expect(leggiDisegno('ciotola:#fff:#000000|cubi#fff/#c00*3@.5')).toMatchObject({ stoviglia: 'ciotola', strati: [{ tipo: 'cubi', secondo: '#c00', quanti: 3, scala: 0.5 }] })
    expect(() => leggiDisegno('vaso:#fff:#000')).toThrow()
    expect(() => leggiDisegno('piatto:#fff:#000|stelle#fff')).toThrow()
  })
})
