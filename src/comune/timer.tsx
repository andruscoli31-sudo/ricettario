import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { archivio, type Timer } from '../dati/archivio.ts'

type Contesto = {
  timer: Timer[]
  ora: number
  avvia: (t: Pick<Timer, 'id' | 'ricetta' | 'nome' | 'durata'>) => void
  pausa: (id: string) => void
  riprendi: (id: string) => void
  togli: (id: string) => void
}
const ContestoTimer = createContext<Contesto | null>(null)

let audio: AudioContext | undefined
/** Il browser permette il suono solo dopo un tocco: per questo si prepara all'avvio del timer. */
function preparaSuono() {
  try { audio ??= new AudioContext(); void audio.resume() } catch { /* senza audio resta l'avviso visivo */ }
}
function suona() {
  navigator.vibrate?.([300, 150, 300, 150, 300])
  if (!audio) return
  for (let i = 0; i < 6; i++) {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.45
    o.frequency.value = i % 2 ? 660 : 880
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.3, t + 0.03)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35)
    o.connect(g).connect(audio.destination)
    o.start(t); o.stop(t + 0.4)
  }
}

export const restante = (t: Timer, ora: number) => (t.fine === null ? t.restante : Math.max(0, t.fine - ora))

export function FornitoreTimer({ children }: { children: ReactNode }) {
  const [timer, setTimer] = useState<Timer[]>([])
  const [ora, setOra] = useState(() => Date.now())
  const suonati = useRef(new Set<string>())

  useEffect(() => { archivio.timer.toArray().then(setTimer, () => {}) }, [])

  const attivo = timer.some((t) => t.fine !== null && t.fine > ora)
  useEffect(() => {
    if (!attivo) return
    const id = setInterval(() => setOra(Date.now()), 500)
    return () => clearInterval(id)
  }, [attivo])

  useEffect(() => {
    for (const t of timer) {
      const chiave = `${t.id}:${t.fine}`
      if (t.fine !== null && t.fine <= ora && !suonati.current.has(chiave)) {
        suonati.current.add(chiave)
        suona()
      }
    }
  }, [timer, ora])

  const salva = useCallback((t: Timer) => {
    setOra(Date.now())
    setTimer((v) => [...v.filter((x) => x.id !== t.id), t])
    archivio.timer.put(t).catch(() => {})
  }, [])

  const valore = useMemo<Contesto>(() => ({
    timer, ora,
    avvia: (t) => { preparaSuono(); salva({ ...t, fine: Date.now() + t.durata, restante: t.durata }) },
    pausa: (id) => { const t = timer.find((x) => x.id === id); if (t) salva({ ...t, restante: restante(t, Date.now()), fine: null }) },
    riprendi: (id) => { preparaSuono(); const t = timer.find((x) => x.id === id); if (t) salva({ ...t, fine: Date.now() + t.restante }) },
    togli: (id) => { setTimer((v) => v.filter((x) => x.id !== id)); archivio.timer.delete(id).catch(() => {}) },
  }), [timer, ora, salva])

  return <ContestoTimer value={valore}>{children}</ContestoTimer>
}

export function useTimer() {
  const c = use(ContestoTimer)
  if (!c) throw new Error('FornitoreTimer mancante')
  return c
}

export function orologio(ms: number): string {
  const s = Math.ceil(ms / 1000)
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60)
  return `${h ? `${h}:${String(m).padStart(2, '0')}` : m}:${String(s % 60).padStart(2, '0')}`
}
