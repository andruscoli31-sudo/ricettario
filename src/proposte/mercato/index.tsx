import '@fontsource/caprasimo/latin-400.css'
import '@fontsource-variable/figtree/wght.css'
import './mercato.css'
import { DIFFICOLTA, FASE, PORTATA, TEMPI } from '../../comune/etichette.ts'
import { useFiltri, usePortate } from '../../comune/ganci.ts'
import { IconaAvanti, IconaCappello, IconaIndietro, IconaOrologio } from '../../comune/icone.tsx'
import { CercaDaHome, CercaElenco, Nav, NessunRisultato, Riprendi } from '../../comune/navigazione.tsx'
import {
  Allergeni, AvvisoPorzioni, BarraTimer, DettagliPassaggio, Elenco as Note, Fonte, Ingredienti, IngredientiPassaggio, NomeOriginale,
  Nutrizione, Origine, Porzioni, StatoVerifica, TestoPassaggio, TimerPassaggio,
} from '../../comune/parti.tsx'
import { PiattoIllustrato } from '../../comune/piatti.tsx'
import { urlCucina, urlRicetta, urlRicette } from '../../comune/rotta.ts'
import { useIndice } from '../../dati/catalogo.ts'
import { fattorePorzioni } from '../../logica/porzioni.ts'
import { formattaMinuti } from '../../logica/unita.ts'
import type { VoceIndice } from '../../modello/schema.ts'
import type { Proposta } from '../tipi.ts'

/** Colore del banco dietro a ogni piatto, scelto per farlo risaltare. */
const BANCO: Record<string, string> = {
  hummus: 'limone', 'mapo-tofu': 'salvia', 'focaccia-in-teglia': 'pomodoro', 'tortilla-de-patatas': 'basilico', 'riso-mango-e-cocco': 'pesca',
}
const banco = (id: string) => `banco ${BANCO[id] ?? 'limone'}`

function Piatto({ r }: { r: VoceIndice }) {
  return (
    <a className="cassetta" href={urlRicetta(r.id)}>
      <span className={banco(r.id)}><PiattoIllustrato id={r.id} /></span>
      <span className="cassetta-testo">
        <span className="cassetta-nome">{r.nome}</span>
        <span className="cassetta-info"><IconaOrologio width={16} height={16} />{formattaMinuti(r.tempi.totale)}<span>{DIFFICOLTA[r.difficolta]}</span></span>
      </span>
    </a>
  )
}

const proposta: Proposta = {
  Telaio: ({ pagina, children }) => (
    <div className="telaio">
      <header className="testata"><div className="tenda" /><div className="contenitore"><a className="insegna" href="#/">Ricettario</a><Nav pagina={pagina} /></div></header>
      <main>{children}</main>
    </div>
  ),

  Home: () => {
    const { ricette, cucine } = useIndice()
    const portate = usePortate()
    const [prima, ...altre] = ricette
    return (
      <div className="contenitore home">
        <Riprendi />
        <section className="saluto">
          <h1>Che cosa cuciniamo oggi?</h1>
          <CercaDaHome />
        </section>
        {prima && (
          <a className={`vetrina ${banco(prima.id)}`} href={urlRicetta(prima.id)}>
            <span className="vetrina-testo">
              <span className="vetrina-nome">{prima.nome}</span>
              <span>{prima.descrizione}</span>
              <span className="cartellino">{formattaMinuti(prima.tempi.preparazione + prima.tempi.cottura)} ai fornelli</span>
            </span>
            <PiattoIllustrato id={prima.id} />
          </a>
        )}
        <section>
          <h2>Scegli il reparto</h2>
          <ul className="reparti">{portate.map((p) => <li key={p}><a className="cartellino" href={urlRicette({ portata: p })}>{PORTATA[p]}</a></li>)}</ul>
        </section>
        <section>
          <h2>Sul banco</h2>
          <div className="cassette">{altre.map((r) => <Piatto key={r.id} r={r} />)}</div>
        </section>
        <section>
          <h2>Da dove arrivano</h2>
          <ul className="provenienze">
            {cucine.map((c) => <li key={c.id}><a href={urlRicette({ cucina: c.id })}><strong>{c.nome}</strong><span>{c.descrizione}</span><IconaAvanti /></a></li>)}
          </ul>
        </section>
      </div>
    )
  },

  Elenco: ({ parametri }) => {
    const { filtri, ricette, cambia, indice, portate, azzera, attivi } = useFiltri(parametri)
    return (
      <div className="contenitore elenco">
        <h1>Ricette</h1>
        <CercaElenco testo={filtri.testo} cambia={(testo) => cambia({ testo })} />
        <div className="gettoni" role="group" aria-label="Portata">
          <button type="button" aria-pressed={!filtri.portata} onClick={() => cambia({ portata: null })}>Tutte</button>
          {portate.map((p) => <button key={p} type="button" aria-pressed={filtri.portata === p} onClick={() => cambia({ portata: filtri.portata === p ? null : p })}>{PORTATA[p]}</button>)}
        </div>
        <div className="tendine">
          <label><span>Cucina</span><select value={filtri.cucina ?? ''} onChange={(e) => cambia({ cucina: e.target.value || null })}><option value="">Tutte</option>{indice.cucine.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select></label>
          <label><span>Tempo</span><select value={filtri.tempo ?? ''} onChange={(e) => cambia({ tempo: Number(e.target.value) || null })}><option value="">Qualsiasi</option>{TEMPI.map((t) => <option key={t.valore} value={t.valore}>{t.nome}</option>)}</select></label>
          <label><span>Difficoltà</span><select value={filtri.difficolta ?? ''} onChange={(e) => cambia({ difficolta: e.target.value || null })}><option value="">Tutte</option>{Object.entries(DIFFICOLTA).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        </div>
        <p className="conteggio" role="status">{ricette.length} {ricette.length === 1 ? 'ricetta' : 'ricette'}{attivi > 0 && <button type="button" onClick={azzera}>Togli i filtri</button>}</p>
        {ricette.length ? <div className="cassette">{ricette.map((r) => <Piatto key={r.id} r={r} />)}</div> : <NessunRisultato azzera={azzera} />}
      </div>
    )
  },

  Scheda: ({ scheda, porzioni }) => {
    const r = scheda.ricetta
    const fattore = fattorePorzioni(r.porzioni, porzioni)
    return (
      <article className="scheda">
        <div className={`palco ${banco(r.id)}`}><PiattoIllustrato id={r.id} /></div>
        <div className="contenitore">
          <header className="titolo">
            <h1>{r.nome}</h1>
            <NomeOriginale ricetta={r} />
            <p className="etichette">{scheda.cucine.map((c) => <a key={c.id} href={urlRicette({ cucina: c.id })}>Cucina: {c.nome}</a>)}<StatoVerifica stato={r.stato} /></p>
            <p className="descrizione">{r.descrizione}</p>
          </header>
          <div className="bancone">
            <dl className="tempi">
              <div><dt>Lavoro</dt><dd>{formattaMinuti(r.tempi.preparazione)}</dd></div>
              <div><dt>Cottura</dt><dd>{formattaMinuti(r.tempi.cottura)}</dd></div>
              {r.tempi.attesa > 0 && <div><dt>Attesa</dt><dd>{formattaMinuti(r.tempi.attesa)}</dd></div>}
              <div><dt>Difficoltà</dt><dd>{DIFFICOLTA[r.difficolta]}</dd></div>
            </dl>
            <Porzioni id={r.id} porzioni={porzioni} />
            <a className="pulsante" href={urlCucina(r.id, porzioni)}><IconaCappello />Inizia a cucinare</a>
          </div>
          <AvvisoPorzioni scheda={scheda} porzioni={porzioni} />
          <div className="due">
            <section className="foglio"><h2>Ingredienti</h2><Ingredienti scheda={scheda} porzioni={porzioni} /></section>
            <section className="passaggi">
              <h2>Passaggi</h2>
              <ol>{r.passaggi.map((p, i) => (
                <li key={p.id} className={p.fase}>
                  <span className="bollo" aria-hidden="true">{i + 1}</span>
                  <div><h3>{p.titolo}</h3><DettagliPassaggio passaggio={p} /><p><TestoPassaggio passaggio={p} scheda={scheda} fattore={fattore} /></p><p className="risultato">{p.risultato}</p></div>
                </li>
              ))}</ol>
            </section>
          </div>
          <div className="tre">
            <section className="foglio"><h2>Valori per porzione</h2><Nutrizione scheda={scheda} /></section>
            <section className="foglio"><h2>Allergeni</h2><Allergeni scheda={scheda} /></section>
            <section className="foglio"><h2>Sicurezza</h2><Note voci={r.sicurezza} /></section>
            <section className="foglio"><h2>Origine e note</h2><Origine scheda={scheda} /><Note voci={r.note} /></section>
            <section className="foglio"><h2>Fonte e crediti</h2><Fonte scheda={scheda} conFoto={false} /></section>
          </div>
        </div>
      </article>
    )
  },

  Cottura: ({ stato: s, scheda, schermoAttivo }) => {
    const p = s.passaggio
    return (
      <main className={`cottura ${p.fase}`}>
        <header className="contenitore">
          <a className="esci" href={urlRicetta(s.ricetta.id, s.porzioni)}><IconaIndietro /><span>{s.ricetta.nome}, {s.porzioni} porz.</span></a>
          <div className="ceci" role="img" aria-label={`Passaggio ${s.passo + 1} di ${s.passi}`}>{Array.from({ length: s.passi }, (_, i) => <i key={i} className={i < s.passo ? 'fatto' : i === s.passo ? 'ora' : ''} />)}</div>
        </header>
        <div className="contenitore corpo" key={p.id}>
          <p className="numero"><span className="bollo">{s.passo + 1}</span>{FASE[p.fase]}</p>
          <h1>{p.titolo}</h1>
          <DettagliPassaggio passaggio={p} />
          <p className="testo-passaggio"><TestoPassaggio passaggio={p} scheda={scheda} fattore={s.fattore} /></p>
          <IngredientiPassaggio passaggio={p} scheda={scheda} fattore={s.fattore} />
          <p className="risultato"><strong>È pronto quando:</strong> {p.risultato}</p>
          <TimerPassaggio ricetta={s.ricetta} passaggio={p} />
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
