import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { archivio, useArchivio, type Cottura } from '../dati/archivio.ts'
import { useIndice } from '../dati/catalogo.ts'
import { filtra } from '../logica/ricerca.ts'
import { fattorePorzioni } from '../logica/porzioni.ts'
import { voceDa } from '../logica/personale.ts'
import { righeRicetta } from '../logica/testo.ts'
import type { Portata, SchedaRicetta, VoceIndice } from '../modello/schema.ts'
import { PORTATA } from './etichette.ts'
import { sostituisci, urlRicetta, urlRicette } from './rotta.ts'

const PORTATE_ORDINATE = Object.keys(PORTATA) as Portata[]

/** Le ricette personali prima, poi il catalogo. */
export function useTutteLeRicette(): VoceIndice[] {
  const { ricette } = useIndice()
  const mie = useArchivio(() => archivio.personali.orderBy('aggiornata').reverse().toArray())
  return useMemo(() => (mie?.length ? [...mie.map((m) => voceDa(m.scheda)), ...ricette] : ricette), [mie, ricette])
}

/** Filtri tenuti nell'indirizzo: il tasto Indietro e i link li conservano. */
export function useFiltri(parametri: URLSearchParams) {
  const catalogo = useIndice()
  const tutte = useTutteLeRicette()
  const indice = useMemo(() => ({ ...catalogo, ricette: tutte }), [catalogo, tutte])
  const preferiti = usePreferiti()
  const chiave = parametri.toString()
  const valori = useMemo(() => {
    const p = new URLSearchParams(chiave)
    return {
      testo: p.get('testo') ?? '', portata: p.get('portata'), cucina: p.get('cucina'), paese: p.get('paese'), tecnica: p.get('tecnica'),
      tempo: Number(p.get('tempo')) || null, difficolta: p.get('difficolta'), ingredienti: Number(p.get('ingredienti')) || null,
      energia: p.get('energia'), proteine: p.get('proteine'), carboidrati: p.get('carboidrati'), grassi: p.get('grassi'), fibre: p.get('fibre'),
      preferiti: p.has('preferiti'),
    }
  }, [chiave])
  // Mentre si scrive la casella resta pronta: l'elenco può arrivare un attimo dopo.
  const lenti = useDeferredValue(valori)
  const ricette = useMemo(() => {
    const { preferiti: solo, energia, proteine, carboidrati, grassi, fibre, ...f } = lenti
    return filtra(indice.ricette, { ...f, valori: [energia, proteine, carboidrati, grassi, fibre], solo: solo ? preferiti : null })
  }, [indice, lenti, preferiti])
  const cambia = (nuovi: Partial<Record<keyof typeof valori, string | number | null>>) =>
    sostituisci(urlRicette({ ...valori, preferiti: valori.preferiti ? 1 : null, ...nuovi }))
  const { testo: _, ...scelte } = valori
  return {
    valori, ricette, cambia, indice, portate: usePortate(),
    attivi: Object.values(scelte).filter(Boolean).length,
    azzera: () => sostituisci(urlRicette()),
  }
}

/** Solo le portate che hanno almeno una ricetta. */
export function usePortate(): Portata[] {
  const { ricette } = useIndice()
  return useMemo(() => PORTATE_ORDINATE.filter((p) => ricette.some((r) => r.portate.includes(p))), [ricette])
}

export function useCottureAperte(): Cottura[] {
  return useArchivio(() => archivio.cotture.orderBy('aggiornata').reverse().toArray()) ?? []
}

export function usePreferiti(): ReadonlySet<string> {
  const righe = useArchivio(() => archivio.preferiti.toArray())
  return useMemo(() => new Set(righe?.map((p) => p.ricetta)), [righe])
}
export function cambiaPreferito(ricetta: string, preferito: boolean) {
  void (preferito ? archivio.preferiti.put({ ricetta, aggiunto: Date.now() }) : archivio.preferiti.delete(ricetta))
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
    finisci: () => { archivio.cotture.delete(ricetta.id).catch(() => {}); location.hash = urlRicetta(ricetta.id, stato.porzioni) },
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
