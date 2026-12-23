import { useEffect } from 'react'
import { AllaSpesa, AltreAzioni } from '../comune/AzioniScheda.tsx'
import { DIFFICOLTA } from '../comune/etichette.ts'
import { usePreferiti } from '../comune/ganci.ts'
import { Geometria } from '../comune/geometrie.tsx'
import { IconaCappello } from '../comune/icone.tsx'
import { BottoneCuore, ImmaginePiatto } from '../comune/navigazione.tsx'
import {
  Allergeni, AvvisoPorzioni, DaIngrediente, DettagliPassaggio, Elenco, Fonte, Ingredienti, LineaTempo, NomeOriginale, Nutrizione, Origine, Porzioni,
  StatoVerifica, TestoPassaggio,
} from '../comune/parti.tsx'
import { urlCucina, urlRicette } from '../comune/rotta.ts'
import { useScheda } from '../dati/catalogo.ts'
import { fattorePorzioni } from '../logica/porzioni.ts'
import { formattaMinuti } from '../logica/unita.ts'

export function Scheda({ id, porzioni: richieste, fissa }: { id: string; porzioni: number | null; fissa: string | null }) {
  const scheda = useScheda(id)
  const r = scheda.ricetta
  const preferiti = usePreferiti()
  const porzioni = richieste ?? r.porzioni
  const fattore = fattorePorzioni(r.porzioni, porzioni)
  useEffect(() => { document.title = `${r.nome} · Ricettario` }, [r.nome])
  return (
    <article className="scheda" data-cucina={r.cucine[0]}>
      <header className="insegna">
        <ImmaginePiatto r={r} grande />
        <div className="insegna-testo">
          <Geometria cucina={r.cucine[0] ?? ''} />
          <h1>{r.nome}</h1><NomeOriginale ricetta={r} />
          <p className="etichette">{scheda.cucine.map((c) => <a key={c.id} href={urlRicette({ cucina: c.id })}>{c.nome}</a>)}<StatoVerifica stato={r.stato} /></p>
          <BottoneCuore id={r.id} nome={r.nome} preferito={preferiti.has(r.id)} />
        </div>
      </header>
      <div className="contenitore">
        {r.descrizione ? <p className="descrizione">{r.descrizione}</p> : <br />}
        <section className="tempo" aria-label="Tempi">
          <LineaTempo passaggi={r.passaggi} />
          <dl>
            <div className="preparazione"><dt>Lavoro</dt><dd>{formattaMinuti(r.tempi.preparazione)}</dd></div>
            {r.tempi.cottura > 0 && <div className="cottura"><dt>Cottura</dt><dd>{formattaMinuti(r.tempi.cottura)}</dd></div>}
            {r.tempi.attesa > 0 && <div className="attesa"><dt>Attesa</dt><dd>{formattaMinuti(r.tempi.attesa)}</dd></div>}
            <div><dt>Difficoltà</dt><dd>{DIFFICOLTA[r.difficolta]}</dd></div>
          </dl>
        </section>
        <div className="azioni"><Porzioni id={r.id} porzioni={porzioni} /><a className="pulsante" href={urlCucina(r.id, porzioni)}><IconaCappello />Inizia a cucinare</a><AllaSpesa scheda={scheda} porzioni={porzioni} /></div>
        <AltreAzioni scheda={scheda} porzioni={porzioni} />
        <AvvisoPorzioni scheda={scheda} porzioni={porzioni} />
        <section className="blocco"><h2>Ingredienti</h2><div><Ingredienti scheda={scheda} porzioni={porzioni} /><DaIngrediente key={fissa} scheda={scheda} porzioni={porzioni} fissa={fissa} /></div></section>
        <section className="blocco"><h2>Passaggi</h2>
          <ol className="binario">{r.passaggi.map((p, i) => (
            <li key={p.id} className={p.durata.attesa ? 'attesa' : p.fase}>
              <h3>{i + 1}. {p.titolo}</h3><DettagliPassaggio passaggio={p} /><p><TestoPassaggio passaggio={p} scheda={scheda} fattore={fattore} /></p>{p.risultato && <p className="risultato">{p.risultato}</p>}
            </li>
          ))}</ol>
        </section>
        <section className="blocco"><h2>Valori per porzione</h2><Nutrizione scheda={scheda} /></section>
        <section className="blocco"><h2>Allergeni</h2><Allergeni scheda={scheda} /></section>
        {r.sicurezza.length > 0 && <section className="blocco"><h2>Sicurezza</h2><Elenco voci={r.sicurezza} /></section>}
        <section className="blocco"><h2>Origine e note</h2><div><Origine scheda={scheda} /><Elenco voci={[...r.note, r.notaPorzioni]} /></div></section>
        <section className="blocco"><h2>Fonte e crediti</h2><div><Fonte scheda={scheda} /></div></section>
      </div>
    </article>
  )
}
