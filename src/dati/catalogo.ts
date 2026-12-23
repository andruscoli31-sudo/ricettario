import { use } from 'react'
import type { CatalogoIngredienti, CatalogoNutrienti, ElencoFile, Indice, SchedaRicetta } from '../modello/schema.ts'

export class NonTrovata extends Error {}

const cache = new Map<string, Promise<unknown>>()

function scarica<T>(percorso: string): Promise<T> {
  let p = cache.get(percorso)
  if (!p) {
    p = fetch(`${import.meta.env.BASE_URL}dati/${percorso}`).then((r) => {
      // Alcuni server rispondono con la pagina iniziale invece di un 404.
      if (r.status === 404 || (r.ok && !r.headers.get('content-type')?.includes('json'))) throw new NonTrovata(percorso)
      if (!r.ok) throw new Error(`Errore ${r.status}`)
      return r.json()
    })
    // L'errore resta un attimo in memoria: toglierlo subito farebbe ripartire la richiesta a ogni disegno, all'infinito.
    p.catch(() => setTimeout(() => cache.delete(percorso), 3000))
    cache.set(percorso, p)
  }
  return p as Promise<T>
}

export const caricaIndice = () => scarica<Indice>('indice.json')
export const useIndice = () => use(caricaIndice())

/** La versione nell'indirizzo fa scaricare di nuovo la scheda solo quando è cambiata. */
export async function caricaScheda(id: string): Promise<SchedaRicetta> {
  const voce = (await caricaIndice()).ricette.find((r) => r.id === id)
  if (!voce) throw new NonTrovata(id)
  return scarica<SchedaRicetta>(`ricette/${id}.json?v=${voce.versione}`)
}
const schede = new Map<string, Promise<SchedaRicetta>>()
export function useScheda(id: string): SchedaRicetta {
  let p = schede.get(id)
  if (!p) {
    p = caricaScheda(id)
    p.catch(() => setTimeout(() => schede.delete(id), 3000))
    schede.set(id, p)
  }
  return use(p)
}

export const useIngredienti = () => use(scarica<CatalogoIngredienti>(`ingredienti.json?v=${useIndice().dati.ingredienti}`))
export const useNutrienti = () => use(scarica<CatalogoNutrienti>(`nutrienti.json?v=${useIndice().dati.nutrienti}`))
/** Sempre dalla rete: descrive la versione pubblicata adesso. */
export const caricaElencoFile = async () => await (await fetch(`${import.meta.env.BASE_URL}dati/file.json`, { cache: 'no-store' })).json() as ElencoFile
