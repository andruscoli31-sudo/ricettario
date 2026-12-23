import { useEffect, useMemo, useState } from 'react'
import { archivio, type Cottura } from '../dati/archivio.ts'
import { useIndice } from '../dati/catalogo.ts'
import { NESSUN_FILTRO, filtra, type Filtri } from '../logica/ricerca.ts'
import { fattorePorzioni } from '../logica/porzioni.ts'
import { righeRicetta } from '../logica/testo.ts'
import type { Portata, SchedaRicetta } from '../modello/schema.ts'
import { PORTATA } from './etichette.ts'
import { sostituisci, urlRicette } from './rotta.ts'

const PORTATE_ORDINATE = Object.keys(PORTATA) as Portata[]

/** Filtri tenuti nell'indirizzo: il tasto Indietro e i link li conservano. */
export function useFiltri(parametri: URLSearchParams) {
  const indice = useIndice()
  const chiave = parametri.toString()
  const filtri = useMemo<Filtri>(() => {
    const p = new URLSearchParams(chiave)
    return {
      testo: p.get('testo') ?? '', portata: p.get('portata'), cucina: p.get('cucina'),
      tempo: Number(p.get('tempo')) || null, difficolta: p.get('difficolta'),
    }
  }, [chiave])
  const ricette = useMemo(() => filtra(indice.ricette, filtri), [indice, filtri])
  const cambia = (nuovi: Partial<Filtri>) => sostituisci(urlRicette({ ...filtri, ...nuovi }))
  const attivi = [filtri.portata, filtri.cucina, filtri.tempo, filtri.difficolta].filter(Boolean).length
  return {
    filtri, ricette, cambia, attivi, indice, portate: usePortate(),
    azzera: () => sostituisci(urlRicette({ ...NESSUN_FILTRO })),
  }
}

/** Solo le portate che hanno almeno una ricetta. */
export function usePortate(): Portata[] {
  const { ricette } = useIndice()
  return useMemo(() => PORTATE_ORDINATE.filter((p) => ricette.some((r) => r.portate.includes(p))), [ricette])
}

export function useCottureAperte(): Cottura[] {
  const [cotture, setCotture] = useState<Cottura[]>([])
  useEffect(() => { archivio.cotture.orderBy('aggiornata').reverse().toArray().then(setCotture, () => {}) }, [])
  return cotture
}

export function useCottura(scheda: SchedaRicetta, porzioniRichieste: number | null) {
  const { ricetta, forme } = scheda
  const passi = ricetta.passaggi.length
  const [stato, setStato] = useState<{ passo: number; porzioni: number; ripresa: boolean } | null>(null)

  useEffect(() => {
    let vivo = true
    archivio.cotture.get(ricetta.id).catch(() => undefined).then((c) => {
      if (vivo) setStato({
        passo: Math.min(c?.passo ?? 0, passi - 1), ripresa: (c?.passo ?? 0) > 0,
        porzioni: porzioniRichieste ?? c?.porzioni ?? ricetta.porzioni,
      })
    })
    return () => { vivo = false }
  }, [ricetta.id, ricetta.porzioni, passi, porzioniRichieste])

  const vai = (passo: number) => {
    if (!stato || passo < 0 || passo >= passi) return
    setStato({ ...stato, passo, ripresa: false })
    archivio.cotture.put({ ricetta: ricetta.id, nome: ricetta.nome, passo, passi, porzioni: stato.porzioni, aggiornata: Date.now() }).catch(() => {})
    scrollTo(0, 0)
  }
  if (!stato) return null
  return {
    ...stato, passi, vai, ricetta, forme,
    passaggio: ricetta.passaggi[stato.passo]!,
    righe: righeRicetta(ricetta),
    fattore: fattorePorzioni(ricetta.porzioni, stato.porzioni),
    ultimo: stato.passo === passi - 1,
    finisci: () => { archivio.cotture.delete(ricetta.id).catch(() => {}); location.hash = `#/ricetta/${ricetta.id}` },
  }
}
export type StatoCottura = NonNullable<ReturnType<typeof useCottura>>

/** Tiene acceso lo schermo. Restituisce false solo quando il dispositivo non lo permette. */
export function useSchermoAttivo(): boolean {
  const [attivo, setAttivo] = useState(true)
  useEffect(() => {
    let blocco: WakeLockSentinel | undefined
    let finito = false
    const chiedi = async () => {
      if (!navigator.wakeLock) { setAttivo(false); return }
      if (document.visibilityState !== 'visible') return
      try {
        const b = await navigator.wakeLock.request('screen')
        if (finito) { void b.release(); return }
        blocco = b
        setAttivo(true)
        b.addEventListener('release', () => setAttivo(false))
      } catch { setAttivo(false) }
    }
    void chiedi()
    document.addEventListener('visibilitychange', chiedi)
    return () => { finito = true; document.removeEventListener('visibilitychange', chiedi); void blocco?.release() }
  }, [])
  return attivo
}
