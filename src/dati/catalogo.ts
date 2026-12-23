import { use } from 'react'
import type { Indice, SchedaRicetta } from '../modello/schema.ts'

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

export const useIndice = () => use(scarica<Indice>('indice.json'))
export const useScheda = (id: string) => use(scarica<SchedaRicetta>(`ricette/${encodeURIComponent(id)}.json`))
