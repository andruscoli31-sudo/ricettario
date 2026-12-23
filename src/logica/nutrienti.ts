import type { FormaCompleta, Nutriente, Ricetta, RigaIngrediente } from '../modello/schema.ts'
import { inGrammi } from './unita.ts'

export const PRINCIPALI = [
  'energia_kcal', 'proteine', 'carboidrati', 'zuccheri', 'fibre', 'grassi',
  'saturi', 'monoinsaturi', 'polinsaturi', 'sodio',
] as const satisfies readonly Nutriente[]

export type Totale = {
  /** null se nessun ingrediente ha il dato. */
  valore: number | null
  /** 0–1: quota del peso consumato per cui il dato esiste. */
  copertura: number
  /** Vero se almeno un ingrediente è presente solo in tracce. */
  tracce: boolean
}

export type Affidabilita = 'buona' | 'stimata' | 'incompleta'

export type RisultatoNutrienti = {
  ricetta: Record<Nutriente, Totale>
  porzione: Record<Nutriente, Totale>
  /** Solo se la resa è nota. */
  per100g: Record<Nutriente, Totale> | null
  affidabilita: Affidabilita
  /** Spiegazione in italiano, una frase per motivo. */
  motivi: string[]
}

type RicettaCalcolabile = Pick<Ricetta, 'porzioni' | 'resa'> & {
  gruppi: { righe: Pick<RigaIngrediente, 'forma' | 'quantita' | 'unita' | 'quotaConsumata' | 'peso' | 'ruolo'>[] }[]
}

/**
 * Calcola sempre dalle quantità originali: i valori per porzione non dipendono da quante porzioni si preparano.
 * Gli ingredienti facoltativi sono compresi.
 */
export function calcolaNutrienti(
  ricetta: RicettaCalcolabile, forme: Record<string, FormaCompleta>, nutrienti: readonly Nutriente[] = [...PRINCIPALI, 'energia_kj'],
): RisultatoNutrienti {
  const mancanti: string[] = []
  const daRivedere = new Set<string>()
  const simili = new Set<string>()
  const stimate = new Set<string>()
  const aPiacere = new Set<string>()
  const piccoli: string[] = []
  const pesate: { grammi: number; forma: FormaCompleta }[] = []

  for (const riga of ricetta.gruppi.flatMap((g) => g.righe)) {
    const forma = forme[riga.forma]
    if (!forma) throw new Error(`Forma sconosciuta: ${riga.forma}`)
    const quota = riga.quotaConsumata?.valore ?? 1
    if (quota === 0) continue
    if (riga.quantita === null) { aPiacere.add(forma.nome); continue }
    const peso = inGrammi(riga.quantita, riga.unita, forma)
    if (!peso) { mancanti.push(`${forma.nome}: quantità non convertibile in grammi`); continue }
    if (riga.peso === 'lordo' && forma.parteEdibile === null) {
      mancanti.push(`${forma.nome}: parte edibile non nota`); continue
    }
    if (peso.conversione === 'stimata' || quota < 1) stimate.add(forma.nome)
    const edibile = riga.peso === 'lordo' ? (forma.parteEdibile ?? 1) : 1
    if (!forma.nutrienti || !forma.collegamento) { /* si valuta sotto, quando il peso totale è noto */ }
    else if (forma.collegamento.corrispondenza === 'da_rivedere') daRivedere.add(forma.nome)
    else if (forma.collegamento.corrispondenza === 'simile') simili.add(forma.nome)
    pesate.push({ grammi: peso.grammi * quota * edibile, forma })
  }

  const pesoTotale = pesate.reduce((s, p) => s + p.grammi, 0)
  const senzaDati = new Map<string, number>()
  for (const { grammi, forma } of pesate) if (!forma.nutrienti || !forma.collegamento) senzaDati.set(forma.nome, (senzaDati.get(forma.nome) ?? 0) + grammi)
  const pesoSenzaDati = [...senzaDati.values()].reduce((s, g) => s + g, 0)
  // Fino all'1% del peso la mancanza sposta poco il totale: il valore resta una stima, dichiarata. Oltre, è incompleto.
  if (pesoSenzaDati <= pesoTotale * 0.01) piccoli.push(...senzaDati.keys())
  else mancanti.push(...[...senzaDati.keys()].map((n) => `${n}: valori nutrizionali non collegati`))
  const totali = {} as Record<Nutriente, Totale>
  for (const n of nutrienti) {
    let somma = 0, coperto = 0, tracce = false
    for (const { grammi, forma } of pesate) {
      const v = forma.nutrienti?.valori[n]
      if (!v || v.stato === 'assente') continue
      coperto += grammi
      if (v.stato === 'valore') somma += (v.valore * grammi) / 100
      if (v.stato === 'tracce') tracce = true
    }
    totali[n] = {
      valore: coperto > 0 ? somma : null,
      copertura: pesoTotale > 0 ? coperto / pesoTotale : 0,
      tracce,
    }
  }

  const dividi = (d: number) => Object.fromEntries(
    Object.entries(totali).map(([k, t]) => [k, { ...t, valore: t.valore === null ? null : t.valore / d }]),
  ) as Record<Nutriente, Totale>

  const minima = Math.min(...nutrienti.map((n) => totali[n].copertura))
  const motivi: string[] = [...mancanti]
  if (daRivedere.size) motivi.push(`Corrispondenza con la fonte da rivedere: ${[...daRivedere].join(', ')}`)
  if (minima < 0.95) motivi.push('Per alcuni nutrienti mancano dati: guarda la copertura nel dettaglio')
  const incompleta = mancanti.length > 0 || daRivedere.size > 0 || minima < 0.95
  if (simili.size) motivi.push(`Alimento simile, non identico, nella fonte: ${[...simili].join(', ')}`)
  if (stimate.size) motivi.push(`Peso consumato stimato: ${[...stimate].join(', ')}`)
  if (piccoli.length) motivi.push(`Non conteggiati perché senza dati, meno dell’1% del peso: ${piccoli.join(', ')}`)
  if (aPiacere.size) motivi.push(`Non conteggiati perché "q.b.": ${[...aPiacere].join(', ')}`)

  return {
    ricetta: totali,
    porzione: dividi(ricetta.porzioni),
    per100g: ricetta.resa ? dividi(ricetta.resa.grammi / 100) : null,
    affidabilita: incompleta ? 'incompleta' : simili.size || stimate.size || aPiacere.size || piccoli.length ? 'stimata' : 'buona',
    motivi: motivi.length ? motivi : ['Tutti gli ingredienti hanno un peso dichiarato e una corrispondenza esatta nella fonte'],
  }
}

/** I cinque valori per porzione usati dai filtri, nell'ordine di `FILTRABILI`; niente se il calcolo è incompleto. */
export const FILTRABILI = ['energia_kcal', 'proteine', 'carboidrati', 'grassi', 'fibre'] as const
export function valoriPerFiltri(ricetta: RicettaCalcolabile, forme: Record<string, FormaCompleta>): { valori?: [number, number, number, number, number] } {
  const r = calcolaNutrienti(ricetta, forme)
  const v = FILTRABILI.map((n) => r.porzione[n].valore)
  if (r.affidabilita === 'incompleta' || v.some((x) => x === null)) return {}
  return { valori: v.map((x) => Math.round(x! * 10) / 10) as [number, number, number, number, number] }
}

/** Sale = sodio × 2,5 (Regolamento UE 1169/2011, allegato I). Da mg di sodio a g di sale. */
export function saleDaSodio(mgSodio: number): number {
  return (mgSodio * 2.5) / 1000
}

/**
 * USDA dà i carboidrati "per differenza", fibre comprese: qui si tolgono.
 * Se le fibre non sono note il risultato è ignoto, non uguale al totale.
 */
export function carboidratiDisponibili(perDifferenza: number | null, fibre: number | null): number | null {
  if (perDifferenza === null || fibre === null) return null
  return Math.max(0, Number((perDifferenza - fibre).toFixed(3)))
}
