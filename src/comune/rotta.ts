/** Navigazione con l'indirizzo dopo "#": funziona su GitHub Pages e senza rete. */
import { useSyncExternalStore } from 'react'

export type Rotta =
  | { pagina: 'home' }
  | { pagina: 'ricette'; parametri: URLSearchParams }
  | { pagina: 'ricetta'; id: string; porzioni: number | null }
  | { pagina: 'cucina'; id: string; porzioni: number | null }
  | { pagina: 'altro' }

export function leggiRotta(hash: string): Rotta {
  const [percorso = '', query = ''] = hash.replace(/^#\/?/, '').split('?')
  const [prima, id] = percorso.split('/')
  const parametri = new URLSearchParams(query)
  const n = Number(parametri.get('porzioni'))
  const porzioni = Number.isInteger(n) && n >= 1 && n <= 99 ? n : null
  if (prima === 'ricette') return { pagina: 'ricette', parametri }
  if (prima === 'altro') return { pagina: 'altro' }
  if ((prima === 'ricetta' || prima === 'cucina') && id) return { pagina: prima, id: decodeURIComponent(id), porzioni }
  return { pagina: 'home' }
}

const EVENTO = 'cambio-rotta'
const ascolta = (f: () => void) => {
  addEventListener('hashchange', f)
  addEventListener(EVENTO, f)
  return () => { removeEventListener('hashchange', f); removeEventListener(EVENTO, f) }
}

export function useHash(): string {
  return useSyncExternalStore(ascolta, () => location.hash)
}

/** Cambia l'indirizzo senza aggiungere una pagina alla cronologia (filtri, porzioni). */
export function sostituisci(hash: string) {
  history.replaceState(null, '', hash)
  dispatchEvent(new Event(EVENTO))
}

export const urlRicetta = (id: string, porzioni?: number) => `#/ricetta/${id}${porzioni ? `?porzioni=${porzioni}` : ''}`
export const urlCucina = (id: string, porzioni: number) => `#/cucina/${id}?porzioni=${porzioni}`
export const urlRicette = (filtri: Record<string, string | number | null> = {}) => {
  const p = new URLSearchParams()
  for (const [k, v] of Object.entries(filtri)) if (v) p.set(k, String(v))
  return `#/ricette${p.size ? `?${p}` : ''}`
}
