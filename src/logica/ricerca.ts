import type { VoceIndice } from '../modello/schema.ts'

export type Filtri = {
  testo: string
  portata: string | null
  cucina: string | null
  paese: string | null
  tecnica: string | null
  /** Minuti totali, attese comprese. */
  tempo: number | null
  difficolta: string | null
  /** Numero massimo di ingredienti, acqua esclusa. */
  ingredienti: number | null
  /** Limiti per porzione, per esempio "min20" o "max500", nell'ordine di `VoceIndice.valori`. */
  valori: (string | null)[]
  /** Solo gli ID indicati, per esempio i preferiti. */
  solo: ReadonlySet<string> | null
}

export const NESSUN_FILTRO: Filtri = {
  testo: '', portata: null, cucina: null, paese: null, tecnica: null, tempo: null, difficolta: null, ingredienti: null, valori: [], solo: null,
}

export function semplifica(s: string): string {
  return s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim()
}
const parole = (s: string) => semplifica(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean)

/** Parole che non aiutano a scegliere una ricetta. */
const VUOTE = new Set(['di', 'a', 'da', 'in', 'con', 'su', 'per', 'e', 'o', 'il', 'lo', 'la', 'i', 'gli', 'le', 'al', 'allo', 'alla', 'ai', 'alle', 'del', 'dello', 'della', 'dei', 'delle', 'l', 'd', 'un', 'una', 'un'])

/** Distanza tra due parole contando inserimenti, tagli, sostituzioni e lettere scambiate; si ferma oltre il massimo. */
export function distanza(a: string, b: string, massimo: number): number {
  if (Math.abs(a.length - b.length) > massimo) return massimo + 1
  let dueFa: number[] = [], prima = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const ora = [i]
    let minimo = i
    for (let j = 1; j <= b.length; j++) {
      const uguale = a[i - 1] === b[j - 1]
      let v = Math.min(prima[j]! + 1, ora[j - 1]! + 1, prima[j - 1]! + (uguale ? 0 : 1))
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, dueFa[j - 2]! + 1)
      ora.push(v)
      minimo = Math.min(minimo, v)
    }
    if (minimo > massimo) return massimo + 1
    dueFa = prima; prima = ora
  }
  return prima[b.length]!
}

/** 0 = nessuna corrispondenza; più alto = più vicina. */
function somiglianza(cercata: string, trovata: string): number {
  if (trovata === cercata) return 4
  if (trovata.startsWith(cercata)) return 3
  if (cercata.length >= 3 && trovata.includes(cercata)) return 2
  const massimo = cercata.length >= 8 ? 2 : cercata.length >= 4 ? 1 : 0
  if (!massimo) return 0
  if (distanza(cercata, trovata, massimo) <= massimo) return 1
  // Refuso in una parola ancora incompleta: "parmigina" → "parmigiana di melanzane"
  return trovata.length > cercata.length && distanza(cercata, trovata.slice(0, cercata.length), massimo) <= massimo ? 1 : 0
}

/** Punteggio di un testo: tutte le parole cercate devono trovarsi in almeno un gruppo. I gruppi contano in ordine. */
export function punteggio(cercate: string[], gruppi: string[][]): number {
  let totale = 0
  for (const c of cercate) {
    let migliore = 0
    gruppi.forEach((g, i) => { for (const t of g) migliore = Math.max(migliore, somiglianza(c, t) * (gruppi.length - i)) })
    if (!migliore) return 0
    totale += migliore
  }
  return totale
}

export function paroleCercate(testo: string): string[] {
  const tutte = parole(testo)
  const utili = tutte.filter((p) => !VUOTE.has(p))
  return utili.length ? utili : tutte
}

const pronte = new WeakMap<VoceIndice, string[][]>()
function gruppiRicetta(r: VoceIndice): string[][] {
  let g = pronte.get(r)
  if (!g) {
    g = [
      parole(r.nome),
      parole([r.nomeOriginale?.testo, r.nomeOriginale?.traslitterazione, ...r.nomiAlternativi].filter(Boolean).join(' ')),
      [...new Set(parole(r.ingredienti.join(' ')))],
    ]
    pronte.set(r, g)
  }
  return g
}

function nelLimite(r: VoceIndice, limiti: (string | null)[]): boolean {
  return limiti.every((l, i) => {
    const m = /^(min|max)(\d+)$/.exec(l ?? '')
    if (!m) return true
    const v = r.valori?.[i]
    return v !== undefined && (m[1] === 'min' ? v >= Number(m[2]) : v <= Number(m[2]))
  })
}

export function filtra(ricette: VoceIndice[], f: Filtri): VoceIndice[] {
  const cercate = paroleCercate(f.testo)
  const passano = ricette.filter((r) =>
    (!f.portata || (r.portate as string[]).includes(f.portata)) &&
    (!f.cucina || r.cucine.includes(f.cucina)) &&
    (!f.paese || r.paesi.includes(f.paese)) &&
    (!f.tecnica || (r.tecniche as string[]).includes(f.tecnica)) &&
    (!f.tempo || r.tempi.totale <= f.tempo) &&
    (!f.difficolta || r.difficolta === f.difficolta) &&
    (!f.ingredienti || r.numeroIngredienti <= f.ingredienti) &&
    nelLimite(r, f.valori) &&
    (!f.solo || f.solo.has(r.id)))
  if (!cercate.length) return passano
  return passano.map((r) => ({ r, p: punteggio(cercate, gruppiRicetta(r)) })).filter((x) => x.p > 0)
    .sort((a, b) => b.p - a.p).map((x) => x.r)
}
