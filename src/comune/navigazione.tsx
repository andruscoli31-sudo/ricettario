import { useCottureAperte } from './ganci.ts'
import { IconaAltro, IconaAvanti, IconaCasa, IconaCerca, IconaRicette } from './icone.tsx'
import { urlCucina, urlRicette } from './rotta.ts'

/** Solo le destinazioni che funzionano già. "In casa" e "Spesa" si aggiungono con la fase 2. */
const VOCI = [
  { pagina: 'home', nome: 'Home', url: '#/', Icona: IconaCasa },
  { pagina: 'ricette', nome: 'Ricette', url: '#/ricette', Icona: IconaRicette },
  { pagina: 'altro', nome: 'Altro', url: '#/altro', Icona: IconaAltro },
]
export function Nav({ pagina }: { pagina: string }) {
  const attiva = pagina === 'ricetta' ? 'ricette' : pagina
  return (
    <nav className="nav" aria-label="Principale">
      {VOCI.map(({ pagina: p, nome, url, Icona }) => (
        <a key={p} href={url} aria-current={attiva === p ? 'page' : undefined}><Icona />{nome}</a>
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

export function CercaElenco({ testo, cambia }: { testo: string; cambia: (testo: string) => void }) {
  return (
    <div className="cerca" role="search">
      <IconaCerca />
      <input type="search" value={testo} onChange={(e) => cambia(e.target.value)} aria-label="Cerca una ricetta o un ingrediente" placeholder="Piatto o ingrediente" />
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

export function NessunRisultato({ azzera }: { azzera: () => void }) {
  return (
    <div className="nessuno">
      <p>Nessuna ricetta corrisponde a questi filtri.</p>
      <button type="button" className="pulsante" onClick={azzera}>Togli i filtri</button>
    </div>
  )
}
