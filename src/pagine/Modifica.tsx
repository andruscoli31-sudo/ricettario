import { useEffect, useRef, useState } from 'react'
import { DIFFICOLTA, PORTATA } from '../comune/etichette.ts'
import { IconaCestino } from '../comune/icone.tsx'
import { urlRicetta } from '../comune/rotta.ts'
import { archivio } from '../dati/archivio.ts'
import { caricaNutrienti, caricaScheda, dimenticaScheda, useIndice, useIngredienti } from '../dati/catalogo.ts'
import { suggerisci, vociCercabili, type Cercabile } from '../logica/dispensa.ts'
import { aBozza, bozzaVuota, controlla, daBozza, ePersonale, nomiRiferimento, passoVuoto, rigaVuota, type Bozza, type PassoBozza, type RigaBozza } from '../logica/personale.ts'
import type { Portata, Unita } from '../modello/schema.ts'

const UNITA: [Unita, string][] = [['g', 'g'], ['kg', 'kg'], ['ml', 'ml'], ['l', 'l'], ['cucchiaio', 'cucchiai'], ['cucchiaino', 'cucchiaini'], ['tazza', 'tazze'], ['pezzo', 'pezzi'], ['spicchio', 'spicchi'], ['rametto', 'rametti'], ['qb', 'q.b.']]
const PASSI = ['Ricetta', 'Ingredienti', 'Passaggi', 'Controlla']

function Riga({ r, voci, cambia, togli }: { r: RigaBozza; voci: Cercabile[]; cambia: (x: Partial<RigaBozza>) => void; togli: () => void }) {
  const [scrive, setScrive] = useState(false)
  const proposte = scrive && !r.forma ? suggerisci(r.nome, voci, 5) : []
  return (
    <li className="riga-modulo">
      <label className="largo">Ingrediente<input value={r.nome} onFocus={() => setScrive(true)} onChange={(e) => cambia({ nome: e.target.value, forma: null })} placeholder="Per esempio: ceci secchi" autoComplete="off" maxLength={120} /></label>
      {proposte.length > 0 && <div className="proposte largo" role="group" aria-label="Scegli dal catalogo">{proposte.map((v) => <button key={v.id} type="button" className="gettone" onClick={() => { cambia({ forma: v.id, nome: v.nome }); setScrive(false) }}>{v.nome}</button>)}</div>}
      {r.nome && <p className="nota largo">{r.forma ? 'Collegato al catalogo.' : 'Scritto a mano: senza valori nutrizionali. Se c’è tra i suggerimenti, sceglilo.'}</p>}
      <label>Quantità<input inputMode="decimal" value={r.quantita} onChange={(e) => cambia({ quantita: e.target.value })} disabled={r.unita === 'qb'} placeholder="q.b." maxLength={12} /></label>
      <label>Unità<select value={r.unita} onChange={(e) => cambia({ unita: e.target.value as Unita })}>{UNITA.map(([u, n]) => <option key={u} value={u}>{n}</option>)}</select></label>
      <label className="largo">Preparazione, se serve<input value={r.preparazione} onChange={(e) => cambia({ preparazione: e.target.value })} placeholder="Tritato, a cubetti…" maxLength={120} /></label>
      <label className="casella"><input type="checkbox" checked={r.facoltativo} onChange={(e) => cambia({ facoltativo: e.target.checked })} />Facoltativo</label>
      <button type="button" className="togli" onClick={togli} aria-label={`Togli ${r.nome || 'questo ingrediente'}`}><IconaCestino /></button>
    </li>
  )
}

function Passo({ p, n, nomi, cambia, togli }: { p: PassoBozza; n: number; nomi: string[]; cambia: (x: Partial<PassoBozza>) => void; togli: () => void }) {
  const area = useRef<HTMLTextAreaElement>(null)
  const inserisci = (nome: string) => {
    const a = area.current!, i = a.selectionStart
    cambia({ testo: `${p.testo.slice(0, i)}{${nome}}${p.testo.slice(a.selectionEnd)}` })
    requestAnimationFrame(() => { a.focus(); a.setSelectionRange(i + nome.length + 2, i + nome.length + 2) })
  }
  return (
    <li className="riga-modulo">
      <h3 className="largo">Passaggio {n}</h3>
      <label className="largo">Titolo<input value={p.titolo} onChange={(e) => cambia({ titolo: e.target.value })} placeholder="Per esempio: Cuoci il riso" maxLength={120} /></label>
      <label className="largo">Che cosa si fa<textarea ref={area} rows={4} value={p.testo} onChange={(e) => cambia({ testo: e.target.value })} /></label>
      {nomi.length > 0 && <div className="proposte largo" role="group" aria-label="Inserisci una quantità">{nomi.map((x) => <button key={x} type="button" className="gettone" onClick={() => inserisci(x)}>{`{${x}}`}</button>)}</div>}
      <label>Minuti<input inputMode="numeric" value={p.minuti} onChange={(e) => cambia({ minuti: e.target.value })} maxLength={6} /></label>
      <label>Tipo<select value={p.fase} onChange={(e) => cambia({ fase: e.target.value as PassoBozza['fase'] })}><option value="preparazione">Preparazione</option><option value="cottura">Cottura</option><option value="assemblaggio">Assemblaggio</option></select></label>
      <label className="casella"><input type="checkbox" checked={p.attesa} onChange={(e) => cambia({ attesa: e.target.checked })} />Si aspetta soltanto</label>
      <button type="button" className="togli" onClick={togli} aria-label={`Togli il passaggio ${n}`}><IconaCestino /></button>
    </li>
  )
}

/**
 * Copia immediata dell'ultima modifica: IndexedDB scrive un attimo dopo e, se la pagina si chiude
 * in quell'attimo, l'ultimo carattere andrebbe perso. Si toglie appena la bozza è al sicuro.
 * `null` segna una bozza buttata via; `undefined` vuol dire che non c'è niente in sospeso.
 */
const urgente = {
  chiave: (id: string) => `bozza:${id}`,
  leggi(id: string): Bozza | null | undefined { try { const t = localStorage.getItem(this.chiave(id)); return t === null ? undefined : JSON.parse(t) as Bozza | null } catch { return undefined } },
  scrivi(id: string, b: Bozza | null): string { const t = JSON.stringify(b); try { localStorage.setItem(this.chiave(id), t) } catch { /* spazio finito: resta IndexedDB */ } return t },
  togli(id: string, seUguale?: string) { try { if (seUguale === undefined || localStorage.getItem(this.chiave(id)) === seUguale) localStorage.removeItem(this.chiave(id)) } catch { /* memoria non disponibile */ } },
}

/** Registra la bozza, o la cancella con `null`, senza mai perdere l'ultima scelta. */
function registra(id: string, b: Bozza | null) {
  const t = urgente.scrivi(id, b)
  void (b ? archivio.bozze.put({ id, bozza: b }) : archivio.bozze.delete(id)).then(() => urgente.togli(id, t))
}

/** `id`: "nuova", una ricetta personale da modificare, oppure una ricetta del catalogo da copiare. */
export function Modifica({ id }: { id: string }) {
  const { cucine, ricette } = useIndice()
  const { basi, forme } = useIngredienti()
  const [b, setB] = useState<Bozza | null>(null)
  const [ripresa, setRipresa] = useState(false)
  const [passo, setPasso] = useState(0)
  const [errore, setErrore] = useState('')
  const [voci] = useState(() => vociCercabili(basi, forme, ricette))
  const parti = async () => (id === 'nuova' ? bozzaVuota() : aBozza(await caricaScheda(id), !ePersonale(id)))
  useEffect(() => {
    let vivo = true
    void archivio.bozze.get(id).then(async (x) => {
      const sospesa = urgente.leggi(id)
      if (sospesa !== undefined) registra(id, sospesa)
      const salvata = sospesa === undefined ? x?.bozza : sospesa
      const nuova = salvata ?? await parti()
      if (vivo) { setB(nuova); setRipresa(!!salvata) }
    }).catch(() => { if (vivo) setErrore('Non riesco ad aprire questa ricetta. Senza rete si possono copiare solo quelle già aperte.') })
    return () => { vivo = false }
  }, [id])
  if (!b) return <div className="contenitore modulo"><h1>Modifica</h1><p role="status">{errore || 'Un attimo…'}</p></div>

  const salvaBozza = (x: Bozza) => { setB(x); setErrore(''); registra(id, x) }
  const cambia = (x: Partial<Bozza>) => salvaBozza({ ...b, ...x })
  const cambiaRiga = (i: number, x: Partial<RigaBozza>) => {
    const vecchio = b.righe[i]!.nome.trim(), nuovo = x.nome?.trim()
    const righe = b.righe.map((r, j) => (j === i ? { ...r, ...x, ...(x.forma && !r.quantita && forme.find((f) => f.id === x.forma)?.pezzo ? { unita: 'pezzo' as const } : {}) } : r))
    // Se l'ingrediente cambia nome, lo cambia anche dove è citato nei passaggi.
    const passi = nuovo && vecchio && nuovo !== vecchio
      ? b.passi.map((p) => ({ ...p, testo: p.testo.replaceAll(`{${vecchio}}`, `{${nuovo}}`).replaceAll(`{${vecchio}|`, `{${nuovo}|`) })) : b.passi
    cambia({ righe, passi })
  }
  const errori = controlla(b)
  const righe = b.righe.filter((r) => r.nome.trim())
  const nomi = nomiRiferimento(righe)
  const vai = (n: number) => { setPasso(n); scrollTo(0, 0) }
  const salva = async () => {
    try {
      // I valori nutrizionali si scaricano solo adesso, e solo per le forme usate.
      const nutrienti = await caricaNutrienti()
      const usate = new Set(righe.map((r) => r.forma))
      const catalogo = Object.fromEntries(forme.filter((f) => usate.has(f.id)).map((f) => [f.id, { ...f, nutrienti: nutrienti[f.id] ?? null }]))
      const scheda = daBozza(b, catalogo, new Date().toISOString().slice(0, 10))
      await archivio.transaction('rw', archivio.personali, archivio.bozze, async () => {
        await archivio.personali.put({ id: b.id, aggiornata: Date.now(), scheda })
        await archivio.bozze.delete(id)
      })
      urgente.togli(id)
      dimenticaScheda(b.id)
      location.replace(urlRicetta(b.id))
    } catch { setErrore('Non sono riuscito a salvare. La bozza resta qui: riprova quando hai rete.') }
  }
  return (
    <div className="contenitore modulo">
      <h1>{id === 'nuova' ? 'Nuova ricetta' : ePersonale(id) ? 'Modifica ricetta' : 'Copia e modifica'}</h1>
      {ripresa && <p className="nota">Hai ripreso la bozza dell’ultima volta. <button type="button" className="testuale" onClick={() => void parti().then((x) => { registra(id, null); setB(x); setRipresa(false); vai(0) })}>Ricomincia da capo</button></p>}
      <ol className="tappe">{PASSI.map((t, i) => <li key={t}><button type="button" aria-current={i === passo ? 'step' : undefined} onClick={() => vai(i)}><span>{i + 1}. </span>{t}</button></li>)}</ol>

      {passo === 0 && <div className="campi">
        <label className="largo">Nome<input value={b.nome} onChange={(e) => cambia({ nome: e.target.value })} maxLength={120} /></label>
        <label className="largo">Descrizione, se vuoi<textarea rows={2} value={b.descrizione} onChange={(e) => cambia({ descrizione: e.target.value })} maxLength={400} /></label>
        <label>Porzioni<input inputMode="numeric" value={b.porzioni} onChange={(e) => cambia({ porzioni: e.target.value })} maxLength={2} /></label>
        <label>Portata<select value={b.portata} onChange={(e) => cambia({ portata: e.target.value as Portata })}>{Object.entries(PORTATA).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label>Cucina<select value={b.cucina} onChange={(e) => cambia({ cucina: e.target.value })}><option value="">Nessuna</option>{cucine.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select></label>
        <label>Difficoltà<select value={b.difficolta} onChange={(e) => cambia({ difficolta: e.target.value as Bozza['difficolta'] })}>{Object.entries(DIFFICOLTA).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
      </div>}
      {passo === 1 && <>
        <ul className="righe-modulo">{b.righe.map((r, i) => <Riga key={r.chiave} r={r} voci={voci} cambia={(x) => cambiaRiga(i, x)} togli={() => cambia({ righe: b.righe.filter((_, j) => j !== i) })} />)}</ul>
        <button type="button" className="pulsante secondario" onClick={() => cambia({ righe: [...b.righe, rigaVuota()] })}>Aggiungi un ingrediente</button>
      </>}
      {passo === 2 && <>
        <p className="nota">Tocca un ingrediente per inserire la sua quantità nel testo: tra parentesi graffe segue le porzioni. Per usarne solo metà scrivi, per esempio, {`{${nomi[0] ?? 'riso'}|0.5}`}.</p>
        <ul className="righe-modulo">{b.passi.map((p, i) => <Passo key={p.chiave} p={p} n={i + 1} nomi={nomi} cambia={(x) => cambia({ passi: b.passi.map((y, j) => (j === i ? { ...y, ...x } : y)) })} togli={() => cambia({ passi: b.passi.filter((_, j) => j !== i) })} />)}</ul>
        <button type="button" className="pulsante secondario" onClick={() => cambia({ passi: [...b.passi, passoVuoto()] })}>Aggiungi un passaggio</button>
      </>}
      {passo === 3 && <div className="campi">
        <label className="largo">Note, una per riga<textarea rows={3} value={b.note} onChange={(e) => cambia({ note: e.target.value })} /></label>
        {Object.keys(errori).length > 0
          ? <ul className="errori largo" role="alert">{Object.entries(errori).map(([k, v]) => <li key={k}>{v} <button type="button" className="testuale" onClick={() => vai(k === 'righe' ? 1 : k === 'passi' ? 2 : 0)}>Correggi</button></li>)}</ul>
          : <p className="largo"><strong>{b.nome}</strong>: {righe.length} {righe.length === 1 ? 'ingrediente' : 'ingredienti'}, {b.passi.filter((p) => p.testo.trim()).length === 1 ? 'un passaggio' : `${b.passi.filter((p) => p.testo.trim()).length} passaggi`}, per {b.porzioni}.</p>}
      </div>}
      {errore && <p role="alert">{errore}</p>}
      <div className="avanti">
        {passo > 0 && <button type="button" className="pulsante secondario" onClick={() => vai(passo - 1)}>Indietro</button>}
        {passo < 3 ? <button type="button" className="pulsante" onClick={() => vai(passo + 1)}>Avanti</button>
          : <button type="button" className="pulsante" disabled={Object.keys(errori).length > 0} onClick={() => void salva()}>Salva la ricetta</button>}
      </div>
    </div>
  )
}
