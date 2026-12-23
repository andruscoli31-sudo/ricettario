import { useState, type ReactNode } from 'react'
import type { Immagine } from '../modello/schema.ts'

/** Se la foto manca o non si carica (per esempio senza rete) mostra l'alternativa. */
export function Foto({ immagine, alternativa, subito, className }: { immagine: Immagine | null; alternativa: ReactNode; subito?: boolean; className?: string }) {
  const [rotta, setRotta] = useState(false)
  if (!immagine || rotta) return alternativa
  return (
    <img className={className} src={import.meta.env.BASE_URL + immagine.file} alt={immagine.alt} width={immagine.larghezza} height={immagine.altezza}
      loading={subito ? 'eager' : 'lazy'} decoding="async" onError={() => setRotta(true)} />
  )
}
