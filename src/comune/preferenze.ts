import { useSyncExternalStore } from 'react'

const TEMI = ['sistema', 'chiaro', 'scuro'] as const
export type Tema = (typeof TEMI)[number]
type Preferenze = { tema: Tema }

const CHIAVE = 'ricettario.preferenze'
const ascoltatori = new Set<() => void>()
const scuroDiSistema = matchMedia('(prefers-color-scheme: dark)')

function leggi(): Preferenze {
  try {
    const p = JSON.parse(localStorage.getItem(CHIAVE) ?? '{}') as Partial<Preferenze>
    return { tema: TEMI.includes(p.tema!) ? p.tema! : 'sistema' }
  } catch { return { tema: 'sistema' } }
}

let correnti = leggi()

export function applica() {
  const scuro = correnti.tema === 'scuro' || (correnti.tema === 'sistema' && scuroDiSistema.matches)
  document.documentElement.dataset.tema = scuro ? 'scuro' : 'chiaro'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', scuro ? '#17191a' : '#eceeee')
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
