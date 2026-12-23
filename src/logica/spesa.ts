import type { FormaCompleta, Ricetta, Unita } from '../modello/schema.ts'
import { righeRicetta } from './testo.ts'
import { inGrammi, normalizza } from './unita.ts'

/** Quello che serve della forma per comprare e sommare: resta nella lista anche senza rete. */
export type FormaSpesa = Pick<FormaCompleta, 'nome' | 'categoria' | 'pezzo' | 'densita' | 'equivalenze'>
export type RigaSpesa = { ricetta: string; forma: string; quantita: number | null; unita: Unita }
export type Quantita = { valore: number; unita: Unita }
export type VoceSpesa = {
  forma: string
  /** Più quantità nella stessa voce quando le unità non si possono sommare. */
  quantita: Quantita[]
  aPiacere: boolean
  /** Vero se per sommare è servita la densità o un'equivalenza. */
  convertita: boolean
  ricette: string[]
}

/** Una ricetta nella lista: righe con le quantità originali, così cambiare le porzioni non accumula arrotondamenti. */
export type RicettaInSpesa = {
  ricetta: string; nome: string; porzioniBase: number; porzioni: number; aggiunta: number
  righe: { forma: string; quantita: number | null; unita: Unita }[]
  forme: Record<string, FormaSpesa>
}

/** L'acqua del rubinetto non si compra. */
const DA_NON_COMPRARE = new Set(['acqua-potabile'])

export function perLaSpesa(ricetta: Ricetta, forme: Record<string, FormaCompleta>, porzioni: number): RicettaInSpesa {
  const righe = righeRicetta(ricetta).filter((r) => !DA_NON_COMPRARE.has(r.forma))
  return {
    ricetta: ricetta.id, nome: ricetta.nome, porzioniBase: ricetta.porzioni, porzioni, aggiunta: Date.now(),
    righe: righe.map((r) => ({ forma: r.forma, quantita: r.quantita, unita: r.unita })),
    forme: Object.fromEntries(righe.map((r) => {
      const { nome, categoria, pezzo, densita, equivalenze } = forme[r.forma]!
      return [r.forma, { nome, categoria, ...(pezzo ? { pezzo } : {}), densita, equivalenze }]
    })),
  }
}

export function righeDaComprare(ricette: RicettaInSpesa[]): RigaSpesa[] {
  return ricette.flatMap((r) => r.righe.map((x) => ({
    ...x, ricetta: r.ricetta, quantita: x.quantita === null ? null : (x.quantita * r.porzioni) / r.porzioniBase,
  })))
}

/** Porta tutte le quantità alla stessa unità, solo se la forma lo permette. In ml se la forma si misura già in ml. */
function unisci(quantita: Quantita[], forma: Pick<FormaSpesa, 'densita' | 'equivalenze'> | undefined): Quantita | null {
  if (!forma) return null
  let grammi = 0
  for (const q of quantita) {
    const p = inGrammi(q.valore, q.unita, forma)
    if (!p) return null
    grammi += p.grammi
  }
  return forma.densita && quantita.some((q) => q.unita === 'ml')
    ? { valore: grammi / forma.densita.valore, unita: 'ml' } : { valore: grammi, unita: 'g' }
}

/** Somma solo la stessa forma con unità compatibili o convertibili con i dati della forma. */
export function sommaSpesa(righe: RigaSpesa[], forme: Record<string, Pick<FormaSpesa, 'densita' | 'equivalenze'>> = {}): VoceSpesa[] {
  const voci = new Map<string, VoceSpesa>()
  for (const r of righe) {
    const voce = voci.get(r.forma) ?? { forma: r.forma, quantita: [], aPiacere: false, convertita: false, ricette: [] }
    voci.set(r.forma, voce)
    if (!voce.ricette.includes(r.ricetta)) voce.ricette.push(r.ricetta)
    if (r.quantita === null || r.unita === 'qb') { voce.aPiacere = true; continue }
    const q = normalizza(r.quantita, r.unita) ?? { valore: r.quantita, unita: r.unita }
    const stessa = voce.quantita.find((x) => x.unita === q.unita)
    if (stessa) stessa.valore += q.valore
    else voce.quantita.push({ ...q })
  }
  for (const v of voci.values()) {
    if (v.quantita.length < 2) continue
    const unica = unisci(v.quantita, forme[v.forma])
    if (unica) { v.quantita = [unica]; v.convertita = true }
  }
  return [...voci.values()]
}

/** Quello che la persona ha scritto su una voce: resta anche se cambiano le ricette. */
export type NotaVoce = {
  forma: string
  /** Quantità per cui la voce è stata spuntata; null se non è spuntata. */
  presa: Quantita[] | null
  /** Quantità già in casa, nell'unità della voce. */
  inCasa: Quantita | null
  nota: string
  nascosta: boolean
}
export const NOTA_VUOTA: Omit<NotaVoce, 'forma'> = { presa: null, inCasa: null, nota: '', nascosta: false }

/** Quanto resta da comprare. Si toglie solo se l'unità è la stessa: altrimenti la quantità in casa resta scritta accanto. */
export function daComprare(quantita: Quantita[], inCasa: Quantita | null): Quantita[] {
  if (!inCasa) return quantita
  return quantita.map((q) => (q.unita === inCasa.unita ? { ...q, valore: Math.max(0, q.valore - inCasa.valore) } : q)).filter((q) => q.valore > 1e-9)
}

/** Una voce spuntata torna da prendere se poi ne serve di più. */
export function ancoraPresa(quantita: Quantita[], presa: Quantita[] | null): boolean {
  return presa !== null && quantita.every((q) => (presa.find((p) => p.unita === q.unita)?.valore ?? -1) >= q.valore - 1e-6)
}
