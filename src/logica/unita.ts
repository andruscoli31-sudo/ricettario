import type { Forma, Unita } from '../modello/schema.ts'

export type Peso = { grammi: number; conversione: 'dichiarata' | 'da_tabella' | 'stimata' }
type FormaPeso = Pick<Forma, 'densita' | 'equivalenze'>

/** Conversioni esatte: 1 kg = 1000 g, 1 l = 1000 ml. */
export function normalizza(quantita: number, unita: Unita): { valore: number; unita: 'g' | 'ml' } | null {
  if (unita === 'g' || unita === 'ml') return { valore: quantita, unita }
  if (unita === 'kg') return { valore: quantita * 1000, unita: 'g' }
  if (unita === 'l') return { valore: quantita * 1000, unita: 'ml' }
  return null
}

/** Peso in grammi, oppure null se manca la densità o l'equivalenza: in quel caso non si converte. */
export function inGrammi(quantita: number, unita: Unita, forma: FormaPeso): Peso | null {
  const base = normalizza(quantita, unita)
  if (base?.unita === 'g') return { grammi: base.valore, conversione: 'dichiarata' }
  if (base?.unita === 'ml') {
    return forma.densita ? { grammi: base.valore * forma.densita.valore, conversione: 'da_tabella' } : null
  }
  const e = forma.equivalenze.find((x) => x.unita === unita)
  return e ? { grammi: quantita * e.grammi, conversione: e.origine } : null
}

const FRAZIONI: Record<string, string> = { '0.25': '¼', '0.5': '½', '0.75': '¾' }
const NOMI: Partial<Record<Unita, [string, string]>> = {
  cucchiaio: ['cucchiaio', 'cucchiai'],
  cucchiaino: ['cucchiaino', 'cucchiaini'],
  tazza: ['tazza', 'tazze'],
  spicchio: ['spicchio', 'spicchi'],
  rametto: ['rametto', 'rametti'],
}

export function numero(n: number, decimali = 2): string {
  return n.toLocaleString('it-IT', { maximumFractionDigits: decimali, useGrouping: false })
}

function conFrazione(n: number): string {
  const intero = Math.floor(n)
  const f = FRAZIONI[String(Number((n - intero).toFixed(2)))]
  if (!f) return numero(n)
  return intero ? `${intero}${f}` : f
}

/** Come si scrive l'unità accanto a una casella: "g", "cucchiai". */
export const simbolo = (u: Unita): string => NOMI[u]?.[1] ?? u

/** "1,2 kg", "½ cucchiaino", "6 uova", "q.b." */
export function formattaQuantita(
  valore: number | null, unita: Unita, pezzo?: { singolare: string; plurale: string },
): string {
  if (valore === null || unita === 'qb') return 'q.b.'
  if (unita === 'g' && valore >= 1000) return `${numero(valore / 1000)} kg`
  if (unita === 'ml' && valore >= 1000) return `${numero(valore / 1000)} l`
  if (unita === 'g' || unita === 'ml' || unita === 'kg' || unita === 'l') return `${numero(valore)} ${unita}`
  const n = conFrazione(valore)
  const nomi = unita === 'pezzo' ? (pezzo ? [pezzo.singolare, pezzo.plurale] : null) : NOMI[unita]
  if (!nomi) return n
  return `${n} ${valore <= 1 ? nomi[0] : nomi[1]}`
}

/** 95 → "1 h 35 min" */
export function formattaMinuti(minuti: number): string {
  const m = Math.round(minuti)
  if (m < 60) return `${m} min`
  const h = Math.floor(m / 60)
  return m % 60 ? `${h} h ${m % 60} min` : `${h} h`
}

