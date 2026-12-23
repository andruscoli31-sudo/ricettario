import { PORTATA } from '../comune/etichette.ts'
import { usePortate, usePreferiti, useTutteLeRicette } from '../comune/ganci.ts'
import { Geometria } from '../comune/geometrie.tsx'
import { AvvisoBackup } from '../comune/AvvisoBackup.tsx'
import { CercaDaHome, Manifesto, Riprendi } from '../comune/navigazione.tsx'
import { urlRicette } from '../comune/rotta.ts'
import { useIndice } from '../dati/catalogo.ts'

/** Cinque cucine diverse ogni giorno, uguali per tutto il giorno. */
const GIORNO = Math.floor(Date.now() / 86_400_000)
const giro = <T,>(voci: T[], quante: number, passo: number): T[] =>
  voci.length <= quante ? voci : Array.from({ length: quante }, (_, i) => voci[(GIORNO * quante + i * passo) % voci.length]!).filter((v, i, a) => a.indexOf(v) === i)

export function Home() {
  const { ricette, cucine } = useIndice()
  const tutte = useTutteLeRicette()
  const portate = usePortate()
  const preferiti = usePreferiti()
  const nome = (id: string) => cucine.find((c) => c.id === id)?.nome ?? ''
  const amate = tutte.filter((r) => preferiti.has(r.id))
  return (
    <div className="home">
      <div className="contenitore apertura"><h1>Da quale cucina partiamo?</h1><CercaDaHome /><Riprendi /><AvvisoBackup /></div>
      <div>
        <ul className="fasce">
          {giro(cucine, 5, 4).map((c) => {
            const sue = ricette.filter((x) => x.cucine.includes(c.id))
            return (
              <li key={c.id} data-cucina={c.id}><a href={urlRicette({ cucina: c.id })}>
                <Geometria cucina={c.id} /><span className="fascia-testo"><strong>{c.nome}</strong><span>{sue[GIORNO % sue.length]!.nome}</span></span>
              </a></li>
            )
          })}
        </ul>
        <p className="contenitore"><a className="tutte" href="#/cucine">Tutte le {cucine.length} cucine del mondo</a></p>
      </div>
      {amate.length > 0 && (
        <section className="contenitore"><h2>Le tue preferite</h2><div className="manifesti">{amate.slice(0, 4).map((r) => <Manifesto key={r.id} r={r} cucina={nome(r.cucine[0] ?? '')} />)}</div>
          {amate.length > 4 && <p><a className="tutte" href={urlRicette({ preferiti: 1 })}>Vedi tutte le {amate.length} preferite</a></p>}</section>
      )}
      <section className="contenitore"><h2>Per portata</h2><ul className="portate">{portate.map((p) => <li key={p}><a href={urlRicette({ portata: p })}>{PORTATA[p]}<span>{ricette.filter((r) => r.portate.includes(p)).length}</span></a></li>)}</ul></section>
      <section className="contenitore"><h2>Proposte di oggi</h2><div className="manifesti">{giro(ricette, 8, 7).map((r) => <Manifesto key={r.id} r={r} cucina={nome(r.cucine[0]!)} />)}</div>
        <p><a className="tutte" href="#/ricette">Tutte le {ricette.length} ricette</a></p></section>
    </div>
  )
}
