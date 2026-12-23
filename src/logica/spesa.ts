import type { Unita } from '../modello/schema.ts'
import { normalizza } from './unita.ts'

export type RigaSpesa = { ricetta: string; forma: string; quantita: number | null; unita: Unita }
export type VoceSpesa = {
  forma: string
  /** Più quantità nella stessa voce quando le unità non si possono sommare. */
  quantita: { valore: number; unita: Unita }[]
  aPiacere: boolean
  ricette: string[]
}

/** Somma solo la stessa forma con unità compatibili. L'interfaccia arriva nella fase 2. */
export function sommaSpesa(righe: RigaSpesa[]): VoceSpesa[] {
  const voci = new Map<string, VoceSpesa>()
  for (const r of righe) {
    const voce = voci.get(r.forma) ?? { forma: r.forma, quantita: [], aPiacere: false, ricette: [] }
    voci.set(r.forma, voce)
    if (!voce.ricette.includes(r.ricetta)) voce.ricette.push(r.ricetta)
    if (r.quantita === null || r.unita === 'qb') { voce.aPiacere = true; continue }
    const q = normalizza(r.quantita, r.unita) ?? { valore: r.quantita, unita: r.unita }
    const stessa = voce.quantita.find((x) => x.unita === q.unita)
    if (stessa) stessa.valore += q.valore
    else voce.quantita.push({ ...q })
  }
  return [...voci.values()]
}
