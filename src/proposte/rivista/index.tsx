import '@fontsource-variable/bodoni-moda/standard.css'
import '@fontsource-variable/bodoni-moda/standard-italic.css'
import '@fontsource-variable/source-serif-4/wght.css'
import '@fontsource-variable/instrument-sans/wght.css'
import './rivista.css'
import { Fragment } from 'react'
import { DIFFICOLTA, FASE, PORTATA, TEMPI } from '../../comune/etichette.ts'
import { Foto } from '../../comune/Foto.tsx'
import { useFiltri, usePortate } from '../../comune/ganci.ts'
import { IconaAvanti, IconaIndietro } from '../../comune/icone.tsx'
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

function Figura({ r, subito }: { r: Pick<VoceIndice, 'id' | 'immagine'>; subito?: boolean }) {
  return <div className="figura"><Foto immagine={r.immagine} subito={subito} alternativa={<PiattoIllustrato id={r.id} />} /></div>
}

const proposta: Proposta = {
  Telaio: ({ pagina, children }) => (
    <div className={`telaio pagina-${pagina}`}>
      <header className="testata contenitore"><a className="logo" href="#/">Ricettario</a><Nav pagina={pagina} /></header>
      <main>{children}</main>
    </div>
  ),

  Home: () => {
    const { ricette, cucine } = useIndice()
    const portate = usePortate()
    const prima = ricette.find((r) => r.immagine) ?? ricette[0]
    return (
      <>
        {prima && (
          <a className="copertina" href={urlRicetta(prima.id)}>
            <p className="testata-rivista" aria-hidden="true">Ricettario</p>
            <Figura r={prima} subito />
            <div className="strillo"><h1>{prima.nome}</h1><p>{prima.descrizione}</p></div>
          </a>
        )}
        <div className="contenitore home">
          <Riprendi />
          <CercaDaHome />
          <section>
            <h2>In questo numero</h2>
            <ol className="sommario">
              {ricette.map((r) => (
                <li key={r.id}><a href={urlRicetta(r.id)}>
                  <span className="voce">{r.nome}</span><span className="tempo">{formattaMinuti(r.tempi.totale)}</span>
                  <span className="occhiello">{r.descrizione}</span>
                </a></li>
              ))}
            </ol>
          </section>
          <section className="geografia">
            <h2>Cucine</h2>
            <p>{cucine.map((c, i) => <Fragment key={c.id}>{i > 0 && ', '}<a href={urlRicette({ cucina: c.id })}>{c.nome}</a></Fragment>)}.</p>
            <h2>Portate</h2>
            <p>{portate.map((p, i) => <Fragment key={p}>{i > 0 && ', '}<a href={urlRicette({ portata: p })}>{PORTATA[p].toLowerCase()}</a></Fragment>)}.</p>
          </section>
        </div>
      </>
    )
  },

  Elenco: ({ parametri }) => {
    const { filtri, ricette, cambia, indice, portate, azzera, attivi } = useFiltri(parametri)
    return (
      <div className="contenitore elenco">
        <h1 className="solo-lettori">Ricette</h1>
        <p className="frase">
          Mostrami{' '}
          <select aria-label="Portata" value={filtri.portata ?? ''} onChange={(e) => cambia({ portata: e.target.value || null })}><option value="">tutte le portate</option>{portate.map((p) => <option key={p} value={p}>{PORTATA[p].toLowerCase()}</option>)}</select>{' '}
          <select aria-label="Cucina" value={filtri.cucina ?? ''} onChange={(e) => cambia({ cucina: e.target.value || null })}><option value="">da ogni cucina</option>{indice.cucine.map((c) => <option key={c.id} value={c.id}>{c.provenienza}</option>)}</select>,{' '}
          pronte in{' '}
          <select aria-label="Tempo" value={filtri.tempo ?? ''} onChange={(e) => cambia({ tempo: Number(e.target.value) || null })}><option value="">qualsiasi tempo</option>{TEMPI.map((t) => <option key={t.valore} value={t.valore}>{t.nome.replace('fino a ', '')}</option>)}</select>,{' '}
          con difficoltà{' '}
          <select aria-label="Difficoltà" value={filtri.difficolta ?? ''} onChange={(e) => cambia({ difficolta: e.target.value || null })}><option value="">qualunque</option>{Object.entries(DIFFICOLTA).map(([k, v]) => <option key={k} value={k}>{v.toLowerCase()}</option>)}</select>.
        </p>
        <CercaElenco testo={filtri.testo} cambia={(testo) => cambia({ testo })} />
        <p className="conteggio" role="status">{ricette.length} {ricette.length === 1 ? 'ricetta' : 'ricette'}{attivi > 0 && <button type="button" onClick={azzera}>Togli i filtri</button>}</p>
        {ricette.length ? (
          <div className="servizi">
            {ricette.map((r) => (
              <a key={r.id} className="servizio" href={urlRicetta(r.id)}>
                <Figura r={r} /><h2>{r.nome}</h2><p>{r.descrizione}</p>
                <p className="dati">{formattaMinuti(r.tempi.totale)}, difficoltà {DIFFICOLTA[r.difficolta].toLowerCase()}</p>
              </a>
            ))}
          </div>
        ) : <NessunRisultato azzera={azzera} />}
      </div>
    )
  },

  Scheda: ({ scheda, porzioni }) => {
    const r = scheda.ricetta
    const fattore = fattorePorzioni(r.porzioni, porzioni)
    return (
      <article className="scheda">
        <header className="apertura">
          <Figura r={r} subito />
          <div className="apertura-testo">
            <h1>{r.nome}</h1>
            <NomeOriginale ricetta={r} />
            <p className="descrizione">{r.descrizione}</p>
            <p className="etichette">{scheda.cucine.map((c) => <a key={c.id} href={urlRicette({ cucina: c.id })}>{c.nome}</a>)}<StatoVerifica stato={r.stato} /></p>
          </div>
        </header>
        <div className="contenitore">
          <div className="colophon">
            <p>{formattaMinuti(r.tempi.preparazione)} di lavoro, {formattaMinuti(r.tempi.cottura)} di cottura{r.tempi.attesa > 0 && `, ${formattaMinuti(r.tempi.attesa)} di attesa`}. Difficoltà {DIFFICOLTA[r.difficolta].toLowerCase()}.</p>
            <Porzioni id={r.id} porzioni={porzioni} />
            <a className="pulsante" href={urlCucina(r.id, porzioni)}>Inizia a cucinare<IconaAvanti /></a>
          </div>
          <AvvisoPorzioni scheda={scheda} porzioni={porzioni} />
          <div className="due">
            <section className="colonna"><h2>Ingredienti</h2><Ingredienti scheda={scheda} porzioni={porzioni} /></section>
            <section className="passaggi">
              <h2>Passaggi</h2>
              <ol>{r.passaggi.map((p, i) => (
                <li key={p.id}><span className="cifra" aria-hidden="true">{i + 1}</span>
                  <h3>{p.titolo}</h3><p><TestoPassaggio passaggio={p} scheda={scheda} fattore={fattore} /> <em>{p.risultato}</em></p><DettagliPassaggio passaggio={p} /></li>
              ))}</ol>
            </section>
          </div>
          <section className="valori"><h2>Valori per porzione</h2><Nutrizione scheda={scheda} /></section>
          <div className="appendice">
            <section><h2>Allergeni</h2><Allergeni scheda={scheda} /></section>
            <section><h2>Sicurezza</h2><Note voci={r.sicurezza} /></section>
            <section><h2>Origine e note</h2><Origine scheda={scheda} /><Note voci={r.note} /></section>
            <section><h2>Fonte e crediti</h2><Fonte scheda={scheda} conFoto /></section>
          </div>
        </div>
      </article>
    )
  },

  Cottura: ({ stato: s, scheda, schermoAttivo }) => {
    const p = s.passaggio
    return (
      <main className="cottura">
        <div className="filo" role="progressbar" aria-label="Avanzamento" aria-valuemin={1} aria-valuemax={s.passi} aria-valuenow={s.passo + 1}><i style={{ width: `${((s.passo + 1) / s.passi) * 100}%` }} /></div>
        <header className="contenitore"><a className="esci" href={urlRicetta(s.ricetta.id, s.porzioni)}><IconaIndietro />{s.ricetta.nome}</a><span>per {s.porzioni}</span></header>
        <div className="contenitore corpo" key={p.id}>
          <span className="cifra" aria-hidden="true">{s.passo + 1}</span>
          <div className="colonna-testo">
            <p className="fase">{FASE[p.fase]}, passaggio {s.passo + 1} di {s.passi}</p>
            <h1>{p.titolo}</h1>
            <p className="testo-passaggio"><TestoPassaggio passaggio={p} scheda={scheda} fattore={s.fattore} /></p>
            <IngredientiPassaggio passaggio={p} scheda={scheda} fattore={s.fattore} />
            <p className="risultato">{p.risultato}</p>
            <DettagliPassaggio passaggio={p} />
            <TimerPassaggio ricetta={s.ricetta} passaggio={p} />
            <BarraTimer />
            {!schermoAttivo && <p className="nota">Su questo dispositivo lo schermo potrebbe spegnersi da solo.</p>}
          </div>
        </div>
        <div className="comandi">
          <button type="button" onClick={() => s.vai(s.passo - 1)} disabled={s.passo === 0}>Indietro</button>
          {s.ultimo ? <button type="button" onClick={s.finisci}>Ho finito</button> : <button type="button" onClick={() => s.vai(s.passo + 1)}>Avanti<IconaAvanti /></button>}
        </div>
      </main>
    )
  },
}
export default proposta
