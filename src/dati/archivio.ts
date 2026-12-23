/** Dati personali: restano su questo dispositivo. */
import Dexie, { liveQuery, type EntityTable } from 'dexie'
import { useEffect, useState } from 'react'
import type { InDispensa } from '../logica/dispensa.ts'
import type { Bozza } from '../logica/personale.ts'
import type { NotaVoce, RicettaInSpesa } from '../logica/spesa.ts'
import type { SchedaRicetta } from '../modello/schema.ts'

export type Cottura = { ricetta: string; nome: string; passo: number; passi: number; porzioni: number; aggiornata: number }
export type Preferito = { ricetta: string; aggiunto: number }
/** Ricetta scritta o modificata dalla persona, completa delle forme che usa. */
export type Personale = { id: string; aggiornata: number; scheda: SchedaRicetta }
export type VoceLibera = { id: string; testo: string; categoria: string; presa: boolean; aggiunta: number }
export type Impostazione = { chiave: string; valore: unknown }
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
  personali: EntityTable<Personale, 'id'>
  bozze: EntityTable<{ id: string; bozza: Bozza }, 'id'>
  spesaRicette: EntityTable<RicettaInSpesa, 'ricetta'>
  spesaNote: EntityTable<NotaVoce, 'forma'>
  spesaLibere: EntityTable<VoceLibera, 'id'>
  dispensa: EntityTable<InDispensa & { aggiunto: number }, 'forma'>
  impostazioni: EntityTable<Impostazione, 'chiave'>
}
// Le versioni si aggiungono, non si modificano: così un aggiornamento non cancella i dati.
archivio.version(1).stores({ cotture: 'ricetta, aggiornata' })
archivio.version(2).stores({ preferiti: 'ricetta, aggiunto' })
archivio.version(3).stores({
  personali: 'id, aggiornata', bozze: 'id', spesaRicette: 'ricetta, aggiunta', spesaNote: 'forma', spesaLibere: 'id, aggiunta',
  dispensa: 'forma, base, aggiunto', impostazioni: 'chiave',
})

export const leggiImpostazione = async <T>(chiave: string): Promise<T | undefined> => (await archivio.impostazioni.get(chiave))?.valore as T | undefined
export const salvaImpostazione = (chiave: string, valore: unknown) => archivio.impostazioni.put({ chiave, valore })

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
