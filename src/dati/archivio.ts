/** Dati personali: restano su questo dispositivo. */
import Dexie, { liveQuery, type EntityTable } from 'dexie'
import { useEffect, useState } from 'react'

export type Cottura = { ricetta: string; nome: string; passo: number; passi: number; porzioni: number; aggiornata: number }
export type Preferito = { ricetta: string; aggiunto: number }
export type Timer = {
  id: string; ricetta: string; nome: string; durata: number
  /** Istante di fine in ms; null se in pausa. */
  fine: number | null
  /** ms rimasti quando è in pausa. */
  restante: number
}

export const archivio = new Dexie('ricettario') as Dexie & {
  cotture: EntityTable<Cottura, 'ricetta'>
  preferiti: EntityTable<Preferito, 'ricetta'>
}
// Le versioni si aggiungono, non si modificano: così un aggiornamento non cancella i dati.
archivio.version(1).stores({ cotture: 'ricetta, aggiornata' })
archivio.version(2).stores({ preferiti: 'ricetta, aggiunto' })

/** Legge dall'archivio e si aggiorna da solo quando i dati cambiano. `undefined` finché non ha finito di leggere. */
export function useArchivio<T>(leggi: () => Promise<T>, dipendenze: unknown[] = []): T | undefined {
  const [valore, setValore] = useState<T>()
  useEffect(() => {
    const s = liveQuery(leggi).subscribe({ next: setValore, error: () => {} })
    return () => s.unsubscribe()
  }, dipendenze)
  return valore
}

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
