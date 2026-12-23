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
  timer: EntityTable<Timer, 'id'>
}
// Le versioni si aggiungono, non si modificano: così un aggiornamento non cancella i dati.
archivio.version(1).stores({ cotture: 'ricetta, aggiornata', timer: 'id' })
