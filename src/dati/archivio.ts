/** Dati personali: restano su questo dispositivo. */
import Dexie, { type EntityTable } from 'dexie'

export type Cottura = { ricetta: string; nome: string; passo: number; passi: number; porzioni: number; aggiornata: number }
export type Timer = {
  id: string; ricetta: string; nome: string; durata: number
  /** Istante di fine in ms; null se in pausa. */
  fine: number | null
  /** ms rimasti quando è in pausa. */
  restante: number
}

export const archivio = new Dexie('ricettario') as Dexie & {
  cotture: EntityTable<Cottura, 'ricetta'>
}
// Le versioni si aggiungono, non si modificano: così un aggiornamento non cancella i dati.
archivio.version(1).stores({ cotture: 'ricetta, aggiornata' })

const CHIAVE_TIMER = 'ricettario.timer'

/** I timer si salvano all'istante: chiudere l'app subito dopo l'avvio non deve perderli. IndexedDB non lo garantisce. */
export function leggiTimer(): Timer[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(CHIAVE_TIMER) ?? '[]')
    return Array.isArray(v) ? v as Timer[] : []
  } catch { return [] }
}
export function salvaTimer(timer: Timer[]) {
  try { localStorage.setItem(CHIAVE_TIMER, JSON.stringify(timer)) } catch { /* navigazione privata: restano finché l'app è aperta */ }
}
