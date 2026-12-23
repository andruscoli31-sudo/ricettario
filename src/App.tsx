import { Component, lazy, Suspense, useEffect, useRef, type ReactNode } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { Nav } from './comune/navigazione.tsx'
import { leggiPorzioni, leggiRotta, sistemaScorrimento, useHash, type Rotta } from './comune/rotta.ts'
import { FornitoreTimer } from './comune/timer.tsx'
import { NonTrovata } from './dati/catalogo.ts'
import { Cucina } from './pagine/Cucina.tsx'
import { Home } from './pagine/Home.tsx'
import { Ricette } from './pagine/Ricette.tsx'
import { Scheda } from './pagine/Scheda.tsx'

const Cucine = lazy(async () => ({ default: (await import('./pagine/Cucine.tsx')).Cucine }))
const Ingredienti = lazy(async () => ({ default: (await import('./pagine/Ingredienti.tsx')).Ingredienti }))
const Ingrediente = lazy(async () => ({ default: (await import('./pagine/Ingredienti.tsx')).Ingrediente }))
const Altro = lazy(async () => ({ default: (await import('./pagine/Altro.tsx')).Altro }))
const Offline = lazy(async () => ({ default: (await import('./pagine/Altro.tsx')).Offline }))
const Casa = lazy(async () => ({ default: (await import('./pagine/Casa.tsx')).Casa }))
const Spesa = lazy(async () => ({ default: (await import('./pagine/Spesa.tsx')).Spesa }))
const Modifica = lazy(async () => ({ default: (await import('./pagine/Modifica.tsx')).Modifica }))
const Mie = lazy(async () => ({ default: (await import('./pagine/Mie.tsx')).Mie }))
const Backup = lazy(async () => ({ default: (await import('./pagine/Mie.tsx')).Backup }))
const Importa = lazy(async () => ({ default: (await import('./pagine/Mie.tsx')).Importa }))
const Confronto = lazy(async () => ({ default: (await import('./pagine/Confronto.tsx')).Confronto }))
const Crediti = lazy(async () => ({ default: (await import('./pagine/Altro.tsx')).Crediti }))

function Contenuto({ r }: { r: Rotta }): ReactNode {
  switch (r.pagina) {
    case 'home': return <Home />
    case 'ricette': return <Ricette parametri={r.parametri} />
    case 'ricetta': return <Scheda key={r.id} id={r.id} porzioni={leggiPorzioni(r.parametri)} fissa={r.parametri.get('fissa')} />
    case 'cucina': return <Cucina key={r.id} id={r.id} porzioni={leggiPorzioni(r.parametri)} />
    case 'cucine': return <Cucine />
    case 'ingredienti': return <Ingredienti parametri={r.parametri} />
    case 'ingrediente': return <Ingrediente id={r.id} />
    case 'altro': return <Altro />
    case 'offline': return <Offline />
    case 'casa': return <Casa />
    case 'spesa': return <Spesa />
    case 'mie': return <Mie />
    case 'modifica': return <Modifica key={r.id} id={r.id} />
    case 'backup': return <Backup />
    case 'importa': return <Importa />
    case 'confronto': return <Confronto parametri={r.parametri} />
    case 'crediti': return <Crediti />
  }
}

class Riparo extends Component<{ children: ReactNode }, { errore: Error | null }> {
  override state = { errore: null as Error | null }
  static getDerivedStateFromError(errore: Error) { return { errore } }
  override render() {
    const { errore } = this.state
    if (!errore) return this.props.children
    const assente = errore instanceof NonTrovata
    return (
      <div className="messaggio">
        <h1>{assente ? 'Questa pagina non c’è' : navigator.onLine ? 'La pagina non si è caricata' : 'Questa pagina non è sul telefono'}</h1>
        <p>{assente ? 'Il link potrebbe essere vecchio o incompleto.'
          : navigator.onLine ? 'Controlla la connessione e riprova. I tuoi dati restano sul telefono.'
            : 'Senza rete si aprono solo le ricette già viste o scaricate. Quando torni in rete puoi scaricarle tutte da Altro.'}</p>
        <p><a href="#/ricette">Vedi tutte le ricette</a></p>
        <button type="button" onClick={() => location.reload()}>Riprova</button>
      </div>
    )
  }
}

function Aggiornamento() {
  const { needRefresh: [pronto, setPronto], updateServiceWorker } = useRegisterSW()
  if (!pronto) return null
  return (
    <div className="aggiornamento" role="status">
      <span>C’è una versione nuova.</span>
      <button type="button" onClick={() => void updateServiceWorker(true)}>Aggiorna</button>
      <button type="button" onClick={() => setPronto(false)}>Più tardi</button>
    </div>
  )
}

const TITOLI: Partial<Record<Rotta['pagina'], string>> = {
  ricette: 'Ricette', cucine: 'Cucine del mondo', ingredienti: 'Ingredienti', ingrediente: 'Ingrediente', altro: 'Altro', casa: 'In casa', spesa: 'Spesa', mie: 'Le mie ricette', modifica: 'Modifica', backup: 'Copia dei dati', importa: 'Apri un file', confronto: 'Valori a confronto', offline: 'Uso senza rete', crediti: 'Crediti',
}

export function App() {
  const rotta = leggiRotta(useHash())
  const luogo = `${rotta.pagina}/${'id' in rotta ? rotta.id : ''}`
  const principale = useRef<HTMLElement>(null)
  const primo = useRef(true)
  useEffect(() => {
    if (rotta.pagina === 'home') document.title = 'Ricettario'
    const t = TITOLI[rotta.pagina]
    if (t) document.title = `${t} · Ricettario`
    sistemaScorrimento()
    // Chi usa un lettore di schermo o la tastiera riparte dall'inizio della pagina nuova.
    if (!primo.current) principale.current?.focus({ preventScroll: true })
    primo.current = false
  }, [luogo])
  const pagina = (
    <Riparo key={luogo}>
      <Suspense fallback={<p className="caricamento" role="status">Un attimo…</p>}><Contenuto r={rotta} /></Suspense>
    </Riparo>
  )
  return (
    <FornitoreTimer>
      {rotta.pagina === 'cucina' ? pagina : (
        <div className="telaio">
          <header className="testata contenitore"><a className="logo" href="#/">Ricettario</a><Nav pagina={rotta.pagina} /></header>
          <main ref={principale} tabIndex={-1}>{pagina}</main>
        </div>
      )}
      <Aggiornamento />
    </FornitoreTimer>
  )
}
