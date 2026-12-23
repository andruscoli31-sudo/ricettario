import { expect, it } from 'vitest'
import { caricaCatalogo, controllaRicetta } from '../script/catalogo.ts'

const c = caricaCatalogo()

it('il catalogo è valido', () => expect(c.errori).toEqual([]))

it('nessuna ricetta è "provata" senza che una persona l’abbia cucinata', () =>
  expect(c.ricette.filter((r) => r.stato === 'provata')).toEqual([]))

it('i controlli trovano davvero gli errori', () => {
  const r = structuredClone(c.ricette[0]!)
  r.passaggi = r.passaggi.slice(1)
  r.tempi.totale += 1
  r.passaggi[0]!.testo += ' Aggiungi 200 g di farina.'
  const errori: string[] = []
  controllaRicetta(r, c.forme, new Set(c.cucine.map((x) => x.id)), errori, [])
  expect(errori.join('\n')).toMatch(/non è usato/)
  expect(errori.join('\n')).toMatch(/tempo totale/)
  expect(errori.join('\n')).toMatch(/scritta a mano/)
})
