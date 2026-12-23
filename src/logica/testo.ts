import type { Forma, Passaggio, Ricetta, RigaIngrediente } from '../modello/schema.ts'
import { scala } from './porzioni.ts'
import { formattaQuantita } from './unita.ts'

export type Pezzo = { tipo: 'testo'; testo: string } | { tipo: 'quantita'; testo: string; riga: string }

const RIFERIMENTO = /\{\{([a-z0-9-]+)(?:\|(0?\.\d+))?\}\}/g

export function riferimenti(testo: string): string[] {
  return [...testo.matchAll(RIFERIMENTO)].map((m) => m[1]!)
}

export function righeRicetta(ricetta: Pick<Ricetta, 'gruppi'>): RigaIngrediente[] {
  return ricetta.gruppi.flatMap((g) => g.righe)
}

/** Sostituisce {{riga}} con la quantità già adattata alle porzioni. */
export function componiPassaggio(
  passaggio: Pick<Passaggio, 'testo'>, righe: RigaIngrediente[], forme: Record<string, Pick<Forma, 'pezzo'>>, fattore: number,
): Pezzo[] {
  const pezzi: Pezzo[] = []
  let fine = 0
  for (const m of passaggio.testo.matchAll(RIFERIMENTO)) {
    if (m.index > fine) pezzi.push({ tipo: 'testo', testo: passaggio.testo.slice(fine, m.index) })
    const riga = righe.find((r) => r.id === m[1])
    if (!riga) throw new Error(`Riferimento sconosciuto: ${m[1]}`)
    const parte = m[2] ? Number(m[2]) : 1
    const q = scala(parte === 1 || riga.quantita === null ? riga : { ...riga, quantita: riga.quantita * parte }, fattore)
    pezzi.push({ tipo: 'quantita', riga: riga.id, testo: formattaQuantita(q.valore, riga.unita, forme[riga.forma]?.pezzo) })
    fine = m.index + m[0].length
  }
  if (fine < passaggio.testo.length) pezzi.push({ tipo: 'testo', testo: passaggio.testo.slice(fine) })
  return pezzi
}
