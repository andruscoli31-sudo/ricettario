import type { VoceIndice } from '../modello/schema.ts'
import { distanza, paroleCercate, punteggio } from './ricerca.ts'

/** Presenza, non quantità. */
export type InDispensa = { forma: string; base: string }
export type Mancante = { forma: string; facoltativo: boolean; /** Forme diverse dello stesso ingrediente che la persona ha. */ altre: string[] }
export type Realizzabile = { ricetta: VoceIndice; mancanti: Mancante[]; indispensabili: number; facoltativi: number; presenti: number }

/**
 * Ordina le ricette per quello che manca. Una forma diversa (ceci in scatola invece di secchi) conta come mancante e si segnala:
 * non è equivalente in automatico. `sempre` è la dispensa di base, per ingrediente base.
 */
export function realizzabili(
  ricette: VoceIndice[], dispensa: InDispensa[], sempre: ReadonlySet<string>, baseDi: (forma: string) => string,
): Realizzabile[] {
  const forme = new Set(dispensa.map((d) => d.forma))
  const perBase = new Map<string, string[]>()
  for (const d of dispensa) perBase.set(d.base, [...(perBase.get(d.base) ?? []), d.forma])
  return ricette.map((ricetta) => {
    const mancanti: Mancante[] = []
    let presenti = 0
    for (const f of ricetta.forme) {
      if (forme.has(f)) { presenti++; continue }
      const base = baseDi(f)
      if (sempre.has(base)) continue
      mancanti.push({ forma: f, facoltativo: ricetta.facoltative.includes(f), altre: perBase.get(base) ?? [] })
    }
    const facoltativi = mancanti.filter((m) => m.facoltativo).length
    return { ricetta, mancanti, facoltativi, indispensabili: mancanti.length - facoltativi, presenti }
  }).sort((a, b) =>
    a.indispensabili - b.indispensabili || a.facoltativi - b.facoltativi || b.presenti - a.presenti || a.ricetta.nome.localeCompare(b.ricetta.nome, 'it'))
}

/** `uso`: in quante ricette compare, per mettere prima la forma più comune. */
export type Cercabile = { id: string; base: string; nome: string; parole: string[][]; nomeBase: string[]; uso: number }

/** "latte" deve dare il latte prima del latticello, "riso" il riso prima dell'aceto di riso. */
function precisione(cercate: string[], parole: string[][], nomeBase: string[]): number {
  const nome = parole[0]!, prima = cercate[0]!
  const uguale = (t: string | undefined) => t !== undefined && distanza(t, prima, 1) <= (prima.length > 4 && t.length > 4 && t.at(0) === prima.at(0) ? 1 : 0)
  if (nomeBase.length === 1 && uguale(nomeBase[0])) return 4
  if (uguale(nome[0])) return 3
  if (nome.some(uguale)) return 2
  return parole.slice(1).some((g) => g.some(uguale)) ? 1 : 0
}
/** Le forme più vicine a un testo scritto in fretta. */
export function suggerisci(testo: string, voci: Cercabile[], quante = 6): Cercabile[] {
  const cercate = paroleCercate(testo)
  if (!cercate.length) return []
  return voci.map((v) => ({ v, p: punteggio(cercate, v.parole) })).filter((x) => x.p > 0)
    .map((x) => ({ ...x, e: precisione(cercate, x.v.parole, x.v.nomeBase) }))
    .sort((a, b) => b.e - a.e || b.v.uso - a.v.uso || b.p - a.p || a.v.nome.length - b.v.nome.length).slice(0, quante).map((x) => x.v)
}

type Base = { id: string; nome: string; sinonimi: string[]; nomi: { inglese: string } }
export function vociCercabili(basi: Base[], forme: { id: string; base: string; nome: string }[], ricette: VoceIndice[]): Cercabile[] {
  const perId = new Map(basi.map((b) => [b.id, b]))
  const uso = new Map<string, number>()
  for (const r of ricette) for (const f of r.forme) uso.set(f, (uso.get(f) ?? 0) + 1)
  return forme.filter((x) => x.id !== 'acqua-potabile').map((x) => {
    const b = perId.get(x.base)!
    return { id: x.id, base: x.base, nome: x.nome, uso: uso.get(x.id) ?? 0, nomeBase: paroleCercate(b.nome), parole: [paroleCercate(`${x.nome} ${b.nome}`), paroleCercate([...b.sinonimi, b.nomi.inglese].join(' '))] }
  })
}
