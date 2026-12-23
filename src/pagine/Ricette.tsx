import type { ReactNode } from 'react'
import { DIFFICOLTA, LIMITI, NUMERO_INGREDIENTI, PORTATA, TECNICA, TEMPI } from '../comune/etichette.ts'
import { useFiltri } from '../comune/ganci.ts'
import { Geometria } from '../comune/geometrie.tsx'
import { Cerca, Manifesti } from '../comune/navigazione.tsx'
import type { Tecnica } from '../modello/schema.ts'

function Scelta({ nome, valore, cambia, children }: { nome: string; valore: string | number | null; cambia: (v: string | null) => void; children: ReactNode }) {
  return (
    <label className={valore ? 'attivo' : undefined}><span>{nome}</span>
      <select value={valore ?? ''} onChange={(e) => cambia(e.target.value || null)}><option value="">Tutte</option>{children}</select>
    </label>
  )
}

export function Ricette({ parametri }: { parametri: URLSearchParams }) {
  const { valori: v, ricette, cambia, indice, portate, azzera, attivi } = useFiltri(parametri)
  const cucina = indice.cucine.find((c) => c.id === v.cucina)
  const tecniche = (Object.keys(TECNICA) as Tecnica[]).filter((t) => indice.ricette.some((r) => r.tecniche.includes(t)))
  const paesi = [...new Set(indice.ricette.flatMap((r) => r.paesi))].sort((a, b) => a.localeCompare(b, 'it'))
  const limiti = LIMITI.filter(([k]) => v[k]).length
  const altri = [v.tecnica, v.paese, v.tempo, v.difficolta, v.ingredienti].filter(Boolean).length
  return (
    <div className="contenitore elenco" data-cucina={v.cucina ?? undefined}>
      {cucina
        ? <header className="testa-cucina"><Geometria cucina={cucina.id} /><div><h1>{cucina.nome}</h1><p>{cucina.descrizione}</p></div></header>
        : <h1>{v.preferiti ? 'Ricette preferite' : 'Ricette'}</h1>}
      <Cerca testo={v.testo} cambia={(testo) => cambia({ testo })} etichetta="Cerca una ricetta o un ingrediente" suggerimento="Piatto o ingrediente" />
      <div className="filtri">
        <Scelta nome="Portata" valore={v.portata} cambia={(portata) => cambia({ portata })}>{portate.map((p) => <option key={p} value={p}>{PORTATA[p]}</option>)}</Scelta>
        <Scelta nome="Cucina" valore={v.cucina} cambia={(c) => cambia({ cucina: c })}>{[...indice.cucine].sort((a, b) => a.nome.localeCompare(b.nome, 'it')).map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</Scelta>
      </div>
      <details className="piega altri-filtri" open={altri > 0 || undefined}>
        <summary>Altri filtri{altri > 0 && ` (${altri} attivi)`}</summary>
        <div className="filtri">
          <Scelta nome="Tempo totale" valore={v.tempo} cambia={(tempo) => cambia({ tempo })}>{TEMPI.map((t) => <option key={t.valore} value={t.valore}>{t.nome}</option>)}</Scelta>
          <Scelta nome="Tecnica" valore={v.tecnica} cambia={(tecnica) => cambia({ tecnica })}>{tecniche.map((t) => <option key={t} value={t}>{TECNICA[t]}</option>)}</Scelta>
          <Scelta nome="Difficoltà" valore={v.difficolta} cambia={(difficolta) => cambia({ difficolta })}>{Object.entries(DIFFICOLTA).map(([k, x]) => <option key={k} value={k}>{x}</option>)}</Scelta>
          <Scelta nome="Ingredienti" valore={v.ingredienti} cambia={(ingredienti) => cambia({ ingredienti })}>{NUMERO_INGREDIENTI.map((n) => <option key={n} value={n}>al massimo {n}</option>)}</Scelta>
          <Scelta nome="Paese" valore={v.paese} cambia={(paese) => cambia({ paese })}>{paesi.map((p) => <option key={p}>{p}</option>)}</Scelta>
        </div>
      </details>
      <details className="piega altri-filtri" open={limiti > 0 || undefined}>
        <summary>Valori per porzione{limiti > 0 && ` (${limiti} attivi)`}</summary>
        <div className="filtri">{LIMITI.map(([k, nome, scelte]) => (
          <Scelta key={k} nome={nome} valore={v[k]} cambia={(x) => cambia({ [k]: x })}>{scelte.map(([s, t]) => <option key={s} value={s}>{t}</option>)}</Scelta>
        ))}</div>
        <p className="nota">Con questi filtri vedi solo le ricette con valori completi: {indice.ricette.filter((r) => r.valori).length} su {indice.ricette.length}.</p>
      </details>
      <p className="conteggio">
        <span role="status">{ricette.length} {ricette.length === 1 ? 'ricetta' : 'ricette'}</span>
        <button type="button" className="gettone" aria-pressed={v.preferiti} onClick={() => cambia({ preferiti: v.preferiti ? null : 1 })}>Preferite</button>
        {attivi > 0 && <button type="button" className="testuale" onClick={azzera}>Togli i filtri</button>}
      </p>
      {ricette.length
        ? <Manifesti ricette={ricette} chiave={parametri.toString()} nomeCucina={(id) => indice.cucine.find((c) => c.id === id)?.nome ?? ''} />
        : (
          <div className="nessuno">
            <p>{v.preferiti && attivi === 1 && !v.testo ? 'Non hai ancora ricette preferite: tocca il cuore in una scheda per aggiungerla qui.' : 'Nessuna ricetta corrisponde a questa ricerca.'}</p>
            <button type="button" className="pulsante" onClick={azzera}>Mostra tutte le ricette</button>
          </div>
        )}
    </div>
  )
}
