import { use } from 'react'
import { ePersonale } from '../logica/personale.ts'
import { archivio } from './archivio.ts'
import type { CatalogoIngredienti, CatalogoNutrienti, ElencoFile, Indice, SchedaRicetta } from '../modello/schema.ts'

export class NonTrovata extends Error {}

const cache = new Map<string, Promise<unknown>>()

/** Senza rete va bene anche la copia di una versione precedente: dopo un aggiornamento cambia l'indirizzo, non il piatto. */
async function copiaPrecedente(indirizzo: string): Promise<Response | undefined> {
  return 'caches' in globalThis ? caches.match(indirizzo, { ignoreSearch: true }) : undefined
}

function scarica<T>(percorso: string): Promise<T> {
  let p = cache.get(percorso)
  if (!p) {
    const indirizzo = `${import.meta.env.BASE_URL}dati/${percorso}`
    p = fetch(indirizzo).catch(async (e: unknown) => {
      const copia = await copiaPrecedente(indirizzo)
      if (copia) return copia
      throw e
    }).then((r) => {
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
  if (ePersonale(id)) {
    const [mia, { cucine }] = await Promise.all([archivio.personali.get(id), caricaIndice()])
    if (!mia) throw new NonTrovata(id)
    return { ...mia.scheda, cucine: cucine.filter((c) => mia.scheda.ricetta.cucine.includes(c.id)) }
  }
  const voce = (await caricaIndice()).ricette.find((r) => r.id === id)
  if (!voce) throw new NonTrovata(id)
  const scheda = await scarica<SchedaRicetta>(`ricette/${id}.json?v=${voce.versione}`)
  // Le schede salvate prima della lista della spesa non avevano la categoria.
  for (const f of Object.values(scheda.forme)) f.categoria ??= 'altro'
  return scheda
}
const schede = new Map<string, Promise<SchedaRicetta>>()
/** Dopo una modifica la scheda va riletta. */
export const dimenticaScheda = (id: string) => schede.delete(id)
export function useScheda(id: string): SchedaRicetta {
  let p = schede.get(id)
  if (!p) {
    p = caricaScheda(id)
    p.catch(() => setTimeout(() => schede.delete(id), 3000))
    schede.set(id, p)
  }
  return use(p)
}

export const caricaIngredienti = async () => scarica<CatalogoIngredienti>(`ingredienti.json?v=${(await caricaIndice()).dati.ingredienti}`)
export const caricaNutrienti = async () => scarica<CatalogoNutrienti>(`nutrienti.json?v=${(await caricaIndice()).dati.nutrienti}`)
export const useIngredienti = () => use(scarica<CatalogoIngredienti>(`ingredienti.json?v=${useIndice().dati.ingredienti}`))
export const useNutrienti = () => use(scarica<CatalogoNutrienti>(`nutrienti.json?v=${useIndice().dati.nutrienti}`))
/** Sempre dalla rete: descrive la versione pubblicata adesso. */
export const caricaElencoFile = async () => await (await fetch(`${import.meta.env.BASE_URL}dati/file.json`, { cache: 'no-store' })).json() as ElencoFile
