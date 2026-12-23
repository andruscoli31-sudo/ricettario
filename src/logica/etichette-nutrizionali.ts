import type { Nutriente } from '../modello/schema.ts'
import type { RisultatoNutrienti } from './nutrienti.ts'

export type Etichetta = { nome: string; /** Regola applicata, con il valore calcolato. */ regola: string }
export const REGOLAMENTO = 'https://eur-lex.europa.eu/legal-content/IT/TXT/?uri=CELEX:02006R1924-20141213'

/**
 * Soglie dell'allegato del Regolamento (CE) 1924/2006.
 * Per i liquidi le soglie sono per 100 ml. Il volume finito non è misurato: si usa il peso con un margine del 10%,
 * così un liquido un po' più denso dell'acqua non riceve un'etichetta per errore.
 */
export function etichette(r: RisultatoNutrienti, liquido: boolean): Etichetta[] {
  if (r.affidabilita === 'incompleta') return []
  const uscita: Etichetta[] = []
  const scritto = (n: number) => n.toLocaleString('it-IT', { maximumFractionDigits: 1 })
  const p = r.per100g
  const valore = (n: Nutriente) => (p && p[n].copertura >= 0.95 ? p[n].valore : null)
  const per = liquido ? '100 ml' : '100 g', margine = liquido ? 1.1 : 1
  const grassi = valore('grassi'), zuccheri = valore('zuccheri'), fibre = valore('fibre')
  const [maxGrassi, maxZuccheri] = liquido ? [1.5, 2.5] : [3, 5]
  if (grassi !== null && grassi * margine <= maxGrassi) uscita.push({ nome: 'Pochi grassi', regola: `Fino a ${scritto(maxGrassi)} g per ${per}. Qui: ${scritto(grassi)} g.` })
  if (zuccheri !== null && zuccheri * margine <= maxZuccheri) uscita.push({ nome: 'Pochi zuccheri', regola: `Fino a ${scritto(maxZuccheri)} g per ${per}. Qui: ${scritto(zuccheri)} g.` })
  // Per le fibre il regolamento usa 100 g anche per i liquidi.
  if (fibre !== null && fibre >= 3) {
    uscita.push(fibre >= 6 ? { nome: 'Ricca di fibre', regola: `Almeno 6 g per 100 g. Qui: ${scritto(fibre)} g.` } : { nome: 'Fonte di fibre', regola: `Almeno 3 g per 100 g. Qui: ${scritto(fibre)} g.` })
  }
  // La quota di energia dalle proteine non cambia con la resa: basta la porzione. 4 kcal per grammo, Regolamento (UE) 1169/2011.
  const { proteine, energia_kcal: energia } = r.porzione
  if (proteine.valore !== null && energia.valore && proteine.copertura >= 0.95 && energia.copertura >= 0.95) {
    const quota = (proteine.valore * 4) / energia.valore * 100
    if (quota >= 12) {
      uscita.push(quota >= 20 ? { nome: 'Ricca di proteine', regola: `Almeno il 20% dell’energia viene dalle proteine. Qui: ${scritto(quota)}%.` }
        : { nome: 'Fonte di proteine', regola: `Almeno il 12% dell’energia viene dalle proteine. Qui: ${scritto(quota)}%.` })
    }
  }
  return uscita
}
