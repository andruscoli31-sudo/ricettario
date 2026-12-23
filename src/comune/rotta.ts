/** Navigazione con l'indirizzo dopo "#": funziona su GitHub Pages e senza rete. */
import { useSyncExternalStore } from 'react'

const CON_ID = ['ricetta', 'cucina', 'ingrediente', 'modifica'] as const
const SENZA_ID = ['home', 'ricette', 'cucine', 'ingredienti', 'altro', 'offline', 'crediti', 'casa', 'spesa', 'mie', 'backup', 'importa', 'confronto'] as const
export type Rotta =
  | { pagina: (typeof SENZA_ID)[number]; parametri: URLSearchParams }
  | { pagina: (typeof CON_ID)[number]; id: string; parametri: URLSearchParams }
export type Pagina = Rotta['pagina']

export function leggiRotta(hash: string): Rotta {
  const [percorso = '', query = ''] = hash.replace(/^#\/?/, '').split('?')
  const [prima, id] = percorso.split('/')
  const parametri = new URLSearchParams(query)
  const conId = CON_ID.find((p) => p === prima)
  if (conId && id) return { pagina: conId, id: decodeURIComponent(id), parametri }
  return { pagina: SENZA_ID.find((p) => p === prima) ?? 'home', parametri }
}

/** Le porzioni possono essere decimali: succede quando si parte dalla quantità di un ingrediente. */
export function leggiPorzioni(p: URLSearchParams): number | null {
  const n = Number(p.get('porzioni'))
  return n >= 0.1 && n <= 99 ? n : null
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
  history.replaceState(history.state, '', hash)
  dispatchEvent(new Event(EVENTO))
}

const posizioni = new Map<number, number>()
let voce = 0
/** Pagina nuova: si parte dall'alto. Tasto Indietro: si torna dov'eravamo nell'elenco. */
export function sistemaScorrimento() {
  history.scrollRestoration = 'manual'
  const stato = history.state as { voce?: number } | null
  if (stato?.voce === undefined) {
    voce = Date.now()
    history.replaceState({ voce }, '')
    scrollTo(0, 0)
  } else {
    voce = stato.voce
    scrollTo(0, posizioni.get(voce) ?? 0)
  }
}
function segnaPosizione() {
  // Durante il cambio di pagina lo scorrimento appartiene ancora alla voce precedente.
  if ((history.state as { voce?: number } | null)?.voce === voce) posizioni.set(voce, scrollY)
}
addEventListener('scroll', segnaPosizione, { passive: true })
addEventListener('click', segnaPosizione, true)

type Valori = Record<string, string | number | null | undefined>
export function url(percorso: string, valori: Valori = {}): string {
  const p = new URLSearchParams()
  for (const [k, v] of Object.entries(valori)) if (v) p.set(k, String(v))
  return `#/${percorso}${p.size ? `?${p}` : ''}`
}
export const urlRicetta = (id: string, porzioni?: number, fissa?: string | null) => url(`ricetta/${id}`, { porzioni, fissa })
export const urlCucina = (id: string, porzioni: number) => url(`cucina/${id}`, { porzioni })
export const urlRicette = (filtri: Valori = {}) => url('ricette', filtri)
