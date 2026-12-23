import '@fontsource-variable/bricolage-grotesque/standard.css'
import '@fontsource-variable/atkinson-hyperlegible-next/wght.css'
import './colori.css'
import { DIFFICOLTA, FASE, PORTATA, TEMPI } from '../../comune/etichette.ts'
import { useFiltri, usePortate } from '../../comune/ganci.ts'
import { IconaAvanti, IconaCappello, IconaIndietro } from '../../comune/icone.tsx'
import { CercaDaHome, CercaElenco, Nav, NessunRisultato, Riprendi } from '../../comune/navigazione.tsx'
import {
  Allergeni, AvvisoPorzioni, BarraTimer, DettagliPassaggio, durataPassaggio, Elenco as Note, Fonte, Ingredienti, IngredientiPassaggio, NomeOriginale,
  Nutrizione, Origine, Porzioni, StatoVerifica, TestoPassaggio, TimerPassaggio,
} from '../../comune/parti.tsx'
import { urlCucina, urlRicetta, urlRicette } from '../../comune/rotta.ts'
import { useIndice } from '../../dati/catalogo.ts'
import { fattorePorzioni } from '../../logica/porzioni.ts'
import { formattaMinuti } from '../../logica/unita.ts'
import type { Passaggio, VoceIndice } from '../../modello/schema.ts'
import type { Proposta } from '../tipi.ts'
import { Geometria } from './geometrie.tsx'

function Manifesto({ r, cucina }: { r: VoceIndice; cucina: string }) {
  return (
    <a className="manifesto" data-cucina={r.cucine[0]} href={urlRicetta(r.id)}>
      <Geometria id={r.id} />
      <span className="didascalia"><strong>{r.nome}</strong><span>{cucina}, {formattaMinuti(r.tempi.totale)}</span></span>
    </a>
  )
}

/** La ricetta nel tempo: ogni tratto è un passaggio, largo quanto dura (scala compressa, altrimenti l'ammollo coprirebbe tutto). */
function LineaTempo({ passaggi, corrente }: { passaggi: Passaggio[]; corrente?: number }) {
  return (
    <ol className="linea-tempo" aria-label="La ricetta nel tempo">
      {passaggi.map((p, i) => (
        <li key={p.id} style={{ flexGrow: Math.sqrt(p.durata.minuti) }} aria-current={i === corrente ? 'step' : undefined}
          className={`${p.durata.attesa ? 'attesa' : p.fase} ${corrente !== undefined && i < corrente ? 'fatto' : ''}`}>
          <span className="solo-lettori">{p.titolo}, {durataPassaggio(p)}{p.durata.attesa && ' di attesa'}</span>
        </li>
      ))}
    </ol>
  )
}

const proposta: Proposta = {
  Telaio: ({ pagina, children }) => (
    <div className="telaio">
      <header className="testata contenitore"><a className="logo" href="#/">Ricettario</a><Nav pagina={pagina} /></header>
      <main>{children}</main>
    </div>
  ),

  Home: () => {
    const { ricette, cucine } = useIndice()
    const portate = usePortate()
    const nome = (r: VoceIndice) => cucine.find((c) => c.id === r.cucine[0])?.nome ?? ''
    return (
      <div className="home">
        <div className="contenitore apertura"><h1>Da quale cucina partiamo?</h1><CercaDaHome /><Riprendi /></div>
        <ul className="fasce">
          {cucine.map((c) => {
            const r = ricette.find((x) => x.cucine.includes(c.id))!
            return (
              <li key={c.id} data-cucina={c.id}><a href={urlRicette({ cucina: c.id })}>
                <Geometria id={r.id} /><span className="fascia-testo"><strong>{c.nome}</strong><span>{r.nome}</span></span>
              </a></li>
            )
          })}
        </ul>
        <section className="contenitore"><h2>Per portata</h2><ul className="portate">{portate.map((p) => <li key={p}><a href={urlRicette({ portata: p })}>{PORTATA[p]}<span>{ricette.filter((r) => r.portate.includes(p)).length}</span></a></li>)}</ul></section>
        <section className="contenitore"><h2>Tutte le ricette</h2><div className="manifesti">{ricette.map((r) => <Manifesto key={r.id} r={r} cucina={nome(r)} />)}</div></section>
      </div>
    )
  },

  Elenco: ({ parametri }) => {
    const { filtri, ricette, cambia, indice, portate, azzera, attivi } = useFiltri(parametri)
    const nome = (r: VoceIndice) => indice.cucine.find((c) => c.id === r.cucine[0])?.nome ?? ''
    return (
      <div className="contenitore elenco" data-cucina={filtri.cucina ?? undefined}>
        <h1>Ricette</h1>
        <CercaElenco testo={filtri.testo} cambia={(testo) => cambia({ testo })} />
        <div className="campioni" role="group" aria-label="Cucina">
          {indice.cucine.map((c) => (
            <button key={c.id} type="button" data-cucina={c.id} aria-pressed={filtri.cucina === c.id} onClick={() => cambia({ cucina: filtri.cucina === c.id ? null : c.id })}><i />{c.nome}</button>
          ))}
        </div>
        <div className="filtri">
          <select aria-label="Portata" value={filtri.portata ?? ''} onChange={(e) => cambia({ portata: e.target.value || null })}><option value="">Portata</option>{portate.map((p) => <option key={p} value={p}>{PORTATA[p]}</option>)}</select>
          <select aria-label="Tempo" value={filtri.tempo ?? ''} onChange={(e) => cambia({ tempo: Number(e.target.value) || null })}><option value="">Tempo</option>{TEMPI.map((t) => <option key={t.valore} value={t.valore}>{t.nome}</option>)}</select>
          <select aria-label="Difficoltà" value={filtri.difficolta ?? ''} onChange={(e) => cambia({ difficolta: e.target.value || null })}><option value="">Difficoltà</option>{Object.entries(DIFFICOLTA).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        </div>
        <p className="conteggio" role="status">{ricette.length} {ricette.length === 1 ? 'ricetta' : 'ricette'}{attivi > 0 && <button type="button" onClick={azzera}>Togli i filtri</button>}</p>
        {ricette.length ? <div className="manifesti">{ricette.map((r) => <Manifesto key={r.id} r={r} cucina={nome(r)} />)}</div> : <NessunRisultato azzera={azzera} />}
      </div>
    )
  },

  Scheda: ({ scheda, porzioni }) => {
    const r = scheda.ricetta
    const fattore = fattorePorzioni(r.porzioni, porzioni)
    return (
      <article className="scheda" data-cucina={r.cucine[0]}>
        <header className="insegna">
          <Geometria id={r.id} />
          <div className="insegna-testo">
            <h1>{r.nome}</h1><NomeOriginale ricetta={r} />
            <p className="etichette">{scheda.cucine.map((c) => <a key={c.id} href={urlRicette({ cucina: c.id })}>{c.nome}</a>)}<StatoVerifica stato={r.stato} /></p>
          </div>
        </header>
        <div className="contenitore">
          <p className="descrizione">{r.descrizione}</p>
          <section className="tempo" aria-label="Tempi">
            <LineaTempo passaggi={r.passaggi} />
            <dl>
              <div className="preparazione"><dt>Lavoro</dt><dd>{formattaMinuti(r.tempi.preparazione)}</dd></div>
              <div className="cottura"><dt>Cottura</dt><dd>{formattaMinuti(r.tempi.cottura)}</dd></div>
              {r.tempi.attesa > 0 && <div className="attesa"><dt>Attesa</dt><dd>{formattaMinuti(r.tempi.attesa)}</dd></div>}
              <div><dt>Difficoltà</dt><dd>{DIFFICOLTA[r.difficolta]}</dd></div>
            </dl>
          </section>
          <div className="azioni"><Porzioni id={r.id} porzioni={porzioni} /><a className="pulsante" href={urlCucina(r.id, porzioni)}><IconaCappello />Inizia a cucinare</a></div>
          <AvvisoPorzioni scheda={scheda} porzioni={porzioni} />
          <section className="blocco"><h2>Ingredienti</h2><Ingredienti scheda={scheda} porzioni={porzioni} /></section>
          <section className="blocco"><h2>Passaggi</h2>
            <ol className="binario">{r.passaggi.map((p, i) => (
              <li key={p.id} className={p.durata.attesa ? 'attesa' : p.fase}>
                <h3>{i + 1}. {p.titolo}</h3><DettagliPassaggio passaggio={p} /><p><TestoPassaggio passaggio={p} scheda={scheda} fattore={fattore} /></p><p className="risultato">{p.risultato}</p>
              </li>
            ))}</ol>
          </section>
          <section className="blocco"><h2>Valori per porzione</h2><Nutrizione scheda={scheda} /></section>
          <section className="blocco"><h2>Allergeni</h2><Allergeni scheda={scheda} /></section>
          <section className="blocco"><h2>Sicurezza</h2><Note voci={r.sicurezza} /></section>
          <section className="blocco"><h2>Origine e note</h2><div><Origine scheda={scheda} /><Note voci={r.note} /></div></section>
          <section className="blocco"><h2>Fonte e crediti</h2><div><Fonte scheda={scheda} conFoto={false} /></div></section>
        </div>
      </article>
    )
  },

  Cottura: ({ stato: s, scheda, schermoAttivo }) => {
    const p = s.passaggio
    return (
      <main className="cottura" data-cucina={s.ricetta.cucine[0]}>
        <header className="contenitore">
          <div className="riga-alta"><a className="esci" href={urlRicetta(s.ricetta.id, s.porzioni)}><IconaIndietro />{s.ricetta.nome}</a><span>{s.passo + 1} di {s.passi}</span></div>
          <LineaTempo passaggi={s.ricetta.passaggi} corrente={s.passo} />
        </header>
        <div className="contenitore corpo" key={p.id}>
          <div className="foglio">
            <p className="fase">{FASE[p.fase]}, per {s.porzioni}</p>
            <h1>{p.titolo}</h1>
            <p className="testo-passaggio"><TestoPassaggio passaggio={p} scheda={scheda} fattore={s.fattore} /></p>
            <IngredientiPassaggio passaggio={p} scheda={scheda} fattore={s.fattore} />
            <DettagliPassaggio passaggio={p} />
            <p className="risultato"><strong>Pronto quando:</strong> {p.risultato}</p>
            <TimerPassaggio ricetta={s.ricetta} passaggio={p} />
          </div>
          <BarraTimer />
          {!schermoAttivo && <p className="nota">Su questo dispositivo lo schermo potrebbe spegnersi da solo.</p>}
        </div>
        <div className="comandi">
          <button type="button" onClick={() => s.vai(s.passo - 1)} disabled={s.passo === 0}><IconaIndietro /><span className="solo-lettori">Passaggio precedente</span></button>
          {s.ultimo ? <button type="button" onClick={s.finisci}>Ho finito</button> : <button type="button" onClick={() => s.vai(s.passo + 1)}>Avanti<IconaAvanti /></button>}
        </div>
      </main>
    )
  },
}
export default proposta
