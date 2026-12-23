import { Component, lazy, Suspense, useEffect, useRef, type ReactNode } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { Altro } from './comune/Altro.tsx'
import { useCottura, useSchermoAttivo } from './comune/ganci.ts'
import { imposta, usePreferenze, type NomeProposta } from './comune/preferenze.ts'
import { leggiRotta, useHash, type Rotta } from './comune/rotta.ts'
import { FornitoreTimer } from './comune/timer.tsx'
import { NonTrovata, useScheda } from './dati/catalogo.ts'
import type { Proposta } from './proposte/tipi.ts'

const MODULI: Record<NomeProposta, () => Promise<{ default: Proposta }>> = {
  mercato: () => import('./proposte/mercato/index.tsx'),
  rivista: () => import('./proposte/rivista/index.tsx'),
  colori: () => import('./proposte/colori/index.tsx'),
}
const VISTE = Object.fromEntries(Object.entries(MODULI).map(([nome, carica]) => [nome, lazy(async () => {
  const P = (await carica()).default
  return { default: ({ rotta }: { rotta: Rotta }) => <Vista P={P} rotta={rotta} /> }
})])) as Record<NomeProposta, ReturnType<typeof lazy<(p: { rotta: Rotta }) => ReactNode>>>

const NOMI: [NomeProposta, string, string][] = [['mercato', 'A', 'Mercato'], ['rivista', 'B', 'Rivista'], ['colori', 'C', 'Colori']]

function Selettore() {
  const { proposta } = usePreferenze()
  return (
    <div className="selettore" role="group" aria-label="Proposta di design">
      {NOMI.map(([id, lettera, nome]) => (
        <button key={id} type="button" aria-pressed={id === proposta} onClick={() => imposta({ proposta: id })}><b>{lettera}</b> {nome}</button>
      ))}
    </div>
  )
}

function PaginaScheda({ P, id, porzioni }: { P: Proposta; id: string; porzioni: number | null }) {
  const scheda = useScheda(id)
  useEffect(() => { document.title = `${scheda.ricetta.nome} · Ricettario` }, [scheda])
  return <P.Scheda scheda={scheda} porzioni={porzioni ?? scheda.ricetta.porzioni} />
}

function PaginaCottura({ P, id, porzioni }: { P: Proposta; id: string; porzioni: number | null }) {
  const scheda = useScheda(id)
  const stato = useCottura(scheda, porzioni)
  const schermoAttivo = useSchermoAttivo()
  const { vai, passo } = stato ?? {}
  useEffect(() => {
    if (!vai || passo === undefined) return
    const tasti = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') vai(passo + 1)
      if (e.key === 'ArrowLeft') vai(passo - 1)
    }
    addEventListener('keydown', tasti)
    return () => removeEventListener('keydown', tasti)
  }, [vai, passo])
  return stato && <P.Cottura stato={stato} scheda={scheda} schermoAttivo={schermoAttivo} />
}

function Vista({ P, rotta }: { P: Proposta; rotta: Rotta }) {
  if (rotta.pagina === 'cucina') return <PaginaCottura key={rotta.id} P={P} id={rotta.id} porzioni={rotta.porzioni} />
  return (
    <P.Telaio pagina={rotta.pagina}>
      {rotta.pagina === 'home' && <P.Home />}
      {rotta.pagina === 'ricette' && <P.Elenco parametri={rotta.parametri} />}
      {rotta.pagina === 'ricetta' && <PaginaScheda key={rotta.id} P={P} id={rotta.id} porzioni={rotta.porzioni} />}
      {rotta.pagina === 'altro' && <Altro />}
    </P.Telaio>
  )
}

class Riparo extends Component<{ children: ReactNode }, { errore: Error | null }> {
  override state = { errore: null as Error | null }
  static getDerivedStateFromError(errore: Error) { return { errore } }
  override render() {
    const { errore } = this.state
    if (!errore) return this.props.children
    return (
      <main className="messaggio">
        <h1>{errore instanceof NonTrovata ? 'Questa ricetta non c’è' : 'La pagina non si è caricata'}</h1>
        <p>{errore instanceof NonTrovata ? 'Il link potrebbe essere vecchio o incompleto.' : 'Controlla la connessione e riprova. I tuoi dati sono al sicuro sul telefono.'}</p>
        <p><a href="#/ricette">Vedi tutte le ricette</a></p>
        <button type="button" onClick={() => location.reload()}>Riprova</button>
      </main>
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

const TITOLI: Partial<Record<Rotta['pagina'], string>> = { home: 'Ricettario', ricette: 'Ricette · Ricettario', altro: 'Altro · Ricettario' }

export function App() {
  const hash = useHash()
  const { proposta } = usePreferenze()
  const rotta = leggiRotta(hash)
  const luogo = `${rotta.pagina}/${'id' in rotta ? rotta.id : ''}`
  const primo = useRef(true)
  useEffect(() => {
    const t = TITOLI[rotta.pagina]
    if (t) document.title = t
    if (primo.current) { primo.current = false; return }
    scrollTo(0, 0)
  }, [luogo])
  const V = VISTE[proposta]
  return (
    <FornitoreTimer>
      <Selettore />
      <Riparo key={luogo}>
        <Suspense fallback={<p className="caricamento" role="status">Un attimo…</p>}><V rotta={rotta} /></Suspense>
      </Riparo>
      <Aggiornamento />
    </FornitoreTimer>
  )
}
