import { useDeferredValue, useMemo, useState } from 'react'
import { elenco } from '../comune/etichette.ts'
import { useTutteLeRicette } from '../comune/ganci.ts'
import { IconaChiudi } from '../comune/icone.tsx'
import { ImmaginePiatto } from '../comune/navigazione.tsx'
import { urlRicetta } from '../comune/rotta.ts'
import { archivio, leggiImpostazione, salvaImpostazione, useArchivio } from '../dati/archivio.ts'
import { useIngredienti } from '../dati/catalogo.ts'
import { realizzabili, suggerisci, vociCercabili, type Cercabile, type Realizzabile } from '../logica/dispensa.ts'

/** Quello che di solito c'è in ogni cucina: si può cambiare. L'acqua non si conta mai. */
const DI_BASE = ['sale', 'oliva-olio', 'pepe']

function Risultato({ x, nome }: { x: Realizzabile; nome: (forma: string) => string }) {
  const serve = x.mancanti.filter((m) => !m.facoltativo), facoltativi = x.mancanti.filter((m) => m.facoltativo)
  const diverse = x.mancanti.filter((m) => m.altre.length)
  return (
    <li data-cucina={x.ricetta.cucine[0]}>
      <a href={urlRicetta(x.ricetta.id)}><ImmaginePiatto r={x.ricetta} /><strong>{x.ricetta.nome}</strong></a>
      <div>
        {serve.length > 0 && <p>{serve.length === 1 ? 'Manca' : 'Mancano'}: {elenco(serve.slice(0, 6).map((m) => nome(m.forma)))}{serve.length > 6 && ` e altri ${serve.length - 6}`}.</p>}
        {facoltativi.length > 0 && <p>Facoltativi che non hai: {elenco(facoltativi.map((m) => nome(m.forma)))}.</p>}
        {serve.length === 0 && facoltativi.length === 0 && <p>Hai tutti gli ingredienti.</p>}
        {diverse.map((m) => <p key={m.forma} className="diversa">Hai {elenco(m.altre.map(nome))}: la ricetta usa {nome(m.forma)}. Dosi e tempi possono cambiare.</p>)}
      </div>
    </li>
  )
}

function Gruppo({ titolo, voci, nome, spiega }: { titolo: string; voci: Realizzabile[]; nome: (f: string) => string; spiega?: string }) {
  const [quante, setQuante] = useState(8)
  if (!voci.length && !spiega) return null
  return (
    <section><h2>{titolo}</h2>
      {voci.length ? <ul className="realizzabili">{voci.slice(0, quante).map((x) => <Risultato key={x.ricetta.id} x={x} nome={nome} />)}</ul> : <p className="nota">{spiega}</p>}
      {voci.length > quante && <button type="button" className="pulsante secondario" onClick={() => setQuante(quante + 12)}>Mostra altre ({voci.length - quante})</button>}
    </section>
  )
}

export function Casa() {
  const { basi, forme } = useIngredienti()
  const ricette = useTutteLeRicette()
  const dispensa = useArchivio(() => archivio.dispensa.orderBy('aggiunto').reverse().toArray())
  const diBase = useArchivio(() => leggiImpostazione<string[]>('dispensaDiBase').then((v) => v ?? DI_BASE))
  const [testo, setTesto] = useState('')
  const [avviso, setAvviso] = useState('')
  const { voci, nome, baseDi, nomeBase } = useMemo(() => {
    const b = new Map(basi.map((x) => [x.id, x])), f = new Map(forme.map((x) => [x.id, x]))
    return {
      voci: vociCercabili(basi, forme, ricette),
      nome: (id: string) => f.get(id)?.nome ?? ricette.flatMap((r) => (r.forme.includes(id) ? [r.ingredienti[r.forme.indexOf(id)]!] : []))[0] ?? id,
      baseDi: (id: string) => f.get(id)?.base ?? id,
      nomeBase: (id: string) => b.get(id)?.nome ?? id,
    }
  }, [basi, forme, ricette])
  const lento = useDeferredValue(testo)
  const hai = useMemo(() => new Set(dispensa?.map((d) => d.forma)), [dispensa])
  const ultima = lento.split(',').at(-1) ?? ''
  const proposte = useMemo(() => suggerisci(ultima, voci.filter((v) => !hai.has(v.id))), [ultima, voci, hai])
  const risultati = useMemo(() => (dispensa?.length && diBase ? realizzabili(ricette, dispensa, new Set(['acqua', ...diBase]), baseDi) : []), [ricette, dispensa, diBase, baseDi])
  if (!dispensa || !diBase) return null
  const aggiungi = (v: Cercabile[]) => void archivio.dispensa.bulkPut(v.map((x, i) => ({ forma: x.id, base: x.base, aggiunto: Date.now() + i })))
  return (
    <div className="contenitore casa">
      <h1>In casa</h1>
      <form onSubmit={(e) => {
        e.preventDefault()
        const pezzi = testo.split(',').map((x) => x.trim()).filter(Boolean)
        const trovati = pezzi.map((p) => ({ p, v: suggerisci(p, voci, 1)[0] }))
        aggiungi(trovati.flatMap((x) => x.v ?? []))
        const no = trovati.filter((x) => !x.v).map((x) => x.p)
        setAvviso([trovati.some((x) => x.v) ? `Aggiunto: ${elenco(trovati.flatMap((x) => x.v?.nome ?? []))}.` : '', no.length ? `Non trovato: ${elenco(no)}.` : ''].filter(Boolean).join(' '))
        setTesto('')
      }}>
        <label>Che cosa hai in casa?<input className="casella-testo" value={testo} onChange={(e) => setTesto(e.target.value)} placeholder="Uova, farina, latte…" enterKeyHint="done" autoComplete="off" /></label>
        {proposte.length > 0 && <div className="proposte" role="group" aria-label="Suggerimenti">{proposte.map((v) => (
          <button key={v.id} type="button" className="gettone" onClick={() => { aggiungi([v]); setAvviso(`Aggiunto: ${v.nome}.`); setTesto(testo.includes(',') ? `${testo.slice(0, testo.lastIndexOf(',') + 1)} ` : '') }}>{v.nome}</button>
        ))}</div>}
        <p className="nota" role="status">{avviso || 'Puoi scriverne più di uno, separati da virgole.'}</p>
      </form>
      {dispensa.length > 0 && (
        <section><h2>Hai {dispensa.length === 1 ? 'un ingrediente' : `${dispensa.length} ingredienti`}</h2>
          <ul className="gettoni">{dispensa.map((d) => <li key={d.forma}>{nome(d.forma)}<button type="button" aria-label={`Togli ${nome(d.forma)}`} onClick={() => void archivio.dispensa.delete(d.forma)}><IconaChiudi width={18} height={18} /></button></li>)}</ul>
        </section>
      )}
      <details className="piega"><summary>Dispensa di base: {elenco(diBase.map((b) => nomeBase(b).toLowerCase())) || 'vuota'}</summary>
        <p className="nota">Do per scontato che questi ci siano sempre, insieme all’acqua.</p>
        <ul className="gettoni">{diBase.map((b) => <li key={b}>{nomeBase(b)}<button type="button" aria-label={`Togli ${nomeBase(b)} dalla dispensa di base`} onClick={() => void salvaImpostazione('dispensaDiBase', diBase.filter((x) => x !== b))}><IconaChiudi width={18} height={18} /></button></li>)}</ul>
        <label className="aggiungi-base">Aggiungi alla dispensa di base<select value="" onChange={(e) => void salvaImpostazione('dispensaDiBase', [...diBase, e.target.value])}><option value="">Scegli</option>{basi.filter((b) => b.id !== 'acqua' && !diBase.includes(b.id)).map((b) => <option key={b.id} value={b.id}>{b.nome}</option>)}</select></label>
      </details>
      {dispensa.length > 0 && (
        <>
          <Gruppo titolo="Si possono fare adesso" nome={nome} voci={risultati.filter((x) => x.indispensabili === 0)} spiega="Ancora nessuna. Aggiungi altri ingredienti, oppure guarda qui sotto che cosa manca." />
          <Gruppo titolo="Manca poco" nome={nome} voci={risultati.filter((x) => x.indispensabili >= 1 && x.indispensabili <= 2)} />
          <Gruppo titolo="Le altre" nome={nome} voci={risultati.filter((x) => x.indispensabili > 2 && x.presenti > 0).sort((a, b) => b.presenti - a.presenti || a.indispensabili - b.indispensabili)} />
        </>
      )}
    </div>
  )
}
