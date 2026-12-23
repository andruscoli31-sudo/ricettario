import { useSyncExternalStore } from 'react'

export const PROPOSTE = ['mercato', 'rivista', 'colori'] as const
export type NomeProposta = (typeof PROPOSTE)[number]
export type Tema = 'sistema' | 'chiaro' | 'scuro'
type Preferenze = { proposta: NomeProposta; tema: Tema }

const CHIAVE = 'ricettario.preferenze'
const ascoltatori = new Set<() => void>()
const scuroDiSistema = matchMedia('(prefers-color-scheme: dark)')

function leggi(): Preferenze {
  const predefinite: Preferenze = { proposta: 'mercato', tema: 'sistema' }
  try {
    const p = JSON.parse(localStorage.getItem(CHIAVE) ?? '{}') as Partial<Preferenze>
    return {
      proposta: PROPOSTE.includes(p.proposta!) ? p.proposta! : predefinite.proposta,
      tema: ['sistema', 'chiaro', 'scuro'].includes(p.tema!) ? p.tema! : predefinite.tema,
    }
  } catch { return predefinite }
}

let correnti = leggi()

export function applica() {
  const scuro = correnti.tema === 'scuro' || (correnti.tema === 'sistema' && scuroDiSistema.matches)
  document.documentElement.dataset.proposta = correnti.proposta
  document.documentElement.dataset.tema = scuro ? 'scuro' : 'chiaro'
}

export function imposta(nuove: Partial<Preferenze>) {
  correnti = { ...correnti, ...nuove }
  try { localStorage.setItem(CHIAVE, JSON.stringify(correnti)) } catch { /* navigazione privata: vale solo per ora */ }
  applica()
  ascoltatori.forEach((f) => f())
}

scuroDiSistema.addEventListener('change', applica)

export function usePreferenze(): Preferenze {
  return useSyncExternalStore((f) => { ascoltatori.add(f); return () => ascoltatori.delete(f) }, () => correnti)
}
