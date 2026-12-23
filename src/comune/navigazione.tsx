import { useState } from 'react'
import type { VoceIndice } from '../modello/schema.ts'
import { ePersonale } from '../logica/personale.ts'
import { formattaMinuti } from '../logica/unita.ts'
import { Foto } from './Foto.tsx'
import { cambiaPreferito, useCottureAperte } from './ganci.ts'
import { IconaAltro, IconaAvanti, IconaCasa, IconaCerca, IconaCuore, IconaDispensa, IconaRicette, IconaSpesa } from './icone.tsx'
import { Illustrazione } from './Illustrazione.tsx'
import { urlCucina, urlRicetta, urlRicette, type Pagina } from './rotta.ts'

const VOCI: { pagine: Pagina[]; nome: string; url: string; Icona: typeof IconaCasa }[] = [
  { pagine: ['home'], nome: 'Home', url: '#/', Icona: IconaCasa },
  { pagine: ['ricette', 'ricetta'], nome: 'Ricette', url: '#/ricette', Icona: IconaRicette },
  { pagine: ['casa'], nome: 'In casa', url: '#/casa', Icona: IconaDispensa },
  { pagine: ['spesa'], nome: 'Spesa', url: '#/spesa', Icona: IconaSpesa },
  { pagine: ['altro', 'mie', 'modifica', 'backup', 'importa', 'confronto', 'cucine', 'ingredienti', 'ingrediente', 'offline', 'crediti'], nome: 'Altro', url: '#/altro', Icona: IconaAltro },
]
export function Nav({ pagina }: { pagina: Pagina }) {
  return (
    <nav className="nav" aria-label="Principale">
      {VOCI.map(({ pagine, nome, url, Icona }) => (
        <a key={nome} href={url} aria-current={pagine.includes(pagina) ? 'page' : undefined}><Icona />{nome}</a>
      ))}
    </nav>
  )
}

export function CercaDaHome() {
  return (
    <form className="cerca" role="search" onSubmit={(e) => {
      e.preventDefault()
      location.hash = urlRicette({ testo: String(new FormData(e.currentTarget).get('testo') ?? '') })
    }}>
      <IconaCerca />
      <input type="search" name="testo" aria-label="Cerca una ricetta o un ingrediente" placeholder="Piatto o ingrediente" enterKeyHint="search" />
    </form>
  )
}

export function Cerca({ testo, cambia, etichetta, suggerimento }: { testo: string; cambia: (testo: string) => void; etichetta: string; suggerimento: string }) {
  return (
    <div className="cerca" role="search">
      <IconaCerca />
      <input type="search" value={testo} onChange={(e) => cambia(e.target.value)} aria-label={etichetta} placeholder={suggerimento} />
    </div>
  )
}

export function Riprendi() {
  const [c] = useCottureAperte()
  if (!c) return null
  return (
    <a className="riprendi" href={urlCucina(c.ricetta, c.porzioni)}>
      <span>Stavi cucinando <strong>{c.nome}</strong>, passaggio {c.passo + 1} di {c.passi}</span><IconaAvanti />
    </a>
  )
}

/** La foto del piatto; se manca o non si carica, il piatto disegnato. */
export function ImmaginePiatto({ r, grande }: { r: Pick<VoceIndice, 'id' | 'immagine' | 'disegno'>; grande?: boolean }) {
  return (
    <span className={`immagine-piatto ${grande ? 'grande' : ''}`}>
      <Foto immagine={r.immagine} piccola={!grande} subito={!!grande} alternativa={<Illustrazione id={r.id} disegno={r.disegno} />} />
    </span>
  )
}

export function BottoneCuore({ id, nome, preferito }: { id: string; nome: string; preferito: boolean }) {
  return (
    <button type="button" className="cuore" aria-pressed={preferito} aria-label={`${nome}: ricetta preferita`} onClick={() => cambiaPreferito(id, !preferito)}><IconaCuore /></button>
  )
}

export function Manifesto({ r, cucina }: { r: VoceIndice; cucina: string }) {
  return (
    <a className="manifesto" data-cucina={r.cucine[0]} href={urlRicetta(r.id)}>
      <ImmaginePiatto r={r} />
      <span className="didascalia"><strong>{r.nome}</strong><span>{[ePersonale(r.id) ? 'La tua ricetta' : cucina, r.tempi.totale > 0 && formattaMinuti(r.tempi.totale)].filter(Boolean).join(', ')}</span></span>
    </a>
  )
}

const PAGINA = 24
/** Quante ricette erano aperte in ogni elenco: tornando indietro si ritrova lo stesso punto. */
const aperte = new Map<string, number>()
export function Manifesti({ ricette, nomeCucina, chiave }: { ricette: VoceIndice[]; nomeCucina: (id: string) => string; chiave: string }) {
  const [, ridisegna] = useState(0)
  const quante = aperte.get(chiave) ?? PAGINA
  return (
    <>
      <div className="manifesti">{ricette.slice(0, quante).map((r) => <Manifesto key={r.id} r={r} cucina={nomeCucina(r.cucine[0] ?? '')} />)}</div>
      {ricette.length > quante && <button type="button" className="pulsante secondario" onClick={() => { aperte.set(chiave, quante + PAGINA); ridisegna((n) => n + 1) }}>Mostra altre ({ricette.length - quante})</button>}
    </>
  )
}
