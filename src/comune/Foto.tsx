import { useState, type ReactNode } from 'react'
import type { Immagine } from '../modello/schema.ts'

/** Se la foto manca o non si carica (per esempio senza rete) mostra l'alternativa. */
export function Foto({ immagine, alternativa, subito, piccola }: { immagine: Immagine | null; alternativa: ReactNode; subito?: boolean; piccola?: boolean }) {
  const [rotta, setRotta] = useState(false)
  if (!immagine || rotta) return alternativa
  return (
    <img src={import.meta.env.BASE_URL + (piccola ? immagine.file.replace('.webp', '-p.webp') : immagine.file)} alt={piccola ? '' : immagine.alt}
      width={immagine.larghezza} height={immagine.altezza} loading={subito ? 'eager' : 'lazy'} decoding="async" onError={() => setRotta(true)} />
  )
}
