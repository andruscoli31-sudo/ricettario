import { useMemo, useState } from 'react'
import { useTutteLeRicette } from '../comune/ganci.ts'
import { Manifesti } from '../comune/navigazione.tsx'
import { usePreferenze, imposta } from '../comune/preferenze.ts'
import { url, urlRicetta } from '../comune/rotta.ts'
import { archivio, leggiImpostazione, salvaImpostazione, useArchivio } from '../dati/archivio.ts'
import { dimenticaScheda, useIndice } from '../dati/catalogo.ts'
import { aggiungiSpesa, creaBackup, leggiFile, mandaFile, MESSAGGIO, riepiloga, ripristina, type Riepilogo } from '../dati/scambio.ts'
import { ePersonale, nuovoId } from '../logica/personale.ts'
import { righeRicetta } from '../logica/testo.ts'
import { formattaQuantita, numero } from '../logica/unita.ts'
import type { FileRicettario } from '../modello/file.ts'
import type { SchedaRicetta } from '../modello/schema.ts'

export function Mie() {
  const { cucine } = useIndice()
  const tutte = useTutteLeRicette()
  const mie = useMemo(() => tutte.filter((r) => ePersonale(r.id)), [tutte])
  const bozze = useArchivio(() => archivio.bozze.toArray()) ?? []
  return (
    <div className="contenitore elenco">
      <h1>Le mie ricette</h1>
      <p className="gruppo-azioni"><a className="pulsante" href={url('modifica/nuova')}>Scrivi una ricetta</a><a className="pulsante secondario" href="#/importa">Apri un file ricevuto</a></p>
      {bozze.length > 0 && <section><h2>Da finire</h2><ul className="menu">{bozze.map((b) => <li key={b.id}><a href={url(`modifica/${b.id}`)}><strong>{b.bozza.nome || 'Ricetta senza nome'}</strong></a></li>)}</ul></section>}
      {mie.length ? <Manifesti ricette={mie} chiave="mie" nomeCucina={(id) => cucine.find((c) => c.id === id)?.nome ?? ''} />
        : <p>Qui trovi le ricette che scrivi tu e le copie modificate di quelle del catalogo. Per farne una copia, apri una ricetta e tocca «Copia e modifica».</p>}
    </div>
  )
}

const GIORNO = new Intl.DateTimeFormat('it', { day: 'numeric', month: 'long', year: 'numeric' })
const VOCI: [keyof Riepilogo, string][] = [
  ['personali', 'Ricette personali'], ['preferiti', 'Ricette preferite'], ['dispensa', 'Ingredienti in casa'], ['spesaRicette', 'Ricette nella spesa'], ['spesaLibere', 'Voci libere nella spesa'], ['cotture', 'Cotture in corso'],
]

export function Backup() {
  const { tema } = usePreferenze()
  const ultimo = useArchivio(() => leggiImpostazione<number>('ultimoBackup').then((x) => x ?? null))
  const [messaggio, setMessaggio] = useState('')
  const salva = async () => {
    const esito = await mandaFile(await creaBackup(tema), `Copia ${new Date().toISOString().slice(0, 10)}`)
    if (esito !== 'annullato') await salvaImpostazione('ultimoBackup', Date.now())
    setMessaggio(MESSAGGIO[esito])
  }
  return (
    <div className="pagina-altro">
      <h1>Copia dei dati</h1>
      <section>
        <h2>Salva una copia</h2>
        <p>Ricette personali, bozze, preferiti, spesa e dispensa stanno solo su questo dispositivo. La copia è un file: tienilo in un posto diverso dal telefono, per esempio nella posta o nel cloud che usi già.</p>
        {ultimo !== undefined && <p>{ultimo ? `Ultima copia: ${GIORNO.format(ultimo)}.` : 'Non hai ancora fatto una copia da questo dispositivo.'}</p>}
        <button type="button" className="pulsante" onClick={() => void salva().catch(() => setMessaggio('Non sono riuscito a creare la copia.'))}>Salva una copia</button>
        <p role="status">{messaggio}</p>
      </section>
      <section>
        <h2>Ripristina una copia</h2>
        <p>Prima di cambiare qualcosa ti mostro che cosa c’è nel file.</p>
        <a className="pulsante secondario" href="#/importa">Scegli il file</a>
      </section>
    </div>
  )
}

function AnteprimaRicetta({ scheda, fatto }: { scheda: SchedaRicetta; fatto: (testo: string, url: string) => void }) {
  const r = scheda.ricetta
  const esiste = useArchivio(() => archivio.personali.get(r.id).then((x) => x ?? null), [r.id])
  const salva = async (id: string) => {
    await archivio.personali.put({ id, aggiornata: Date.now(), scheda: { ...scheda, ricetta: { ...r, id, stato: 'da_provare' } } })
    dimenticaScheda(id)
    fatto('Ricetta salvata.', urlRicetta(id))
  }
  return (
    <section className="anteprima">
      <h2>{r.nome}</h2>
      {r.descrizione && <p>{r.descrizione}</p>}
      <p className="nota">Per {numero(r.porzioni)}. {r.fonte.descrizione}.</p>
      <h3>Ingredienti</h3>
      <ul className="elenco-note">{righeRicetta(r).map((x) => <li key={x.id}>{formattaQuantita(x.quantita, x.unita, scheda.forme[x.forma]!.pezzo)} {x.unita === 'pezzo' && scheda.forme[x.forma]!.pezzo ? '' : scheda.forme[x.forma]!.nome}</li>)}</ul>
      <h3>Passaggi</h3>
      <ol className="numerato">{r.passaggi.map((p) => <li key={p.id}>{p.titolo}</li>)}</ol>
      {esiste === undefined ? null : esiste
        ? <><p>Hai già questa ricetta{esiste.scheda.ricetta.nome !== r.nome && `, con il nome "${esiste.scheda.ricetta.nome}"`}.</p><p className="gruppo-azioni"><button type="button" className="pulsante" onClick={() => void salva(nuovoId())}>Salva come seconda copia</button><button type="button" className="pulsante secondario" onClick={() => void salva(r.id)}>Sostituisci la mia</button></p></>
        : <button type="button" className="pulsante" onClick={() => void salva(r.id)}>Salva nelle mie ricette</button>}
    </section>
  )
}

function AnteprimaBackup({ f, fatto }: { f: Extract<FileRicettario, { tipo: 'backup' }>; fatto: (testo: string, url: string) => void }) {
  const { tema } = usePreferenze()
  const adesso = useArchivio(() => creaBackup(tema).then((x) => riepiloga((x as typeof f).dati)))
  const [errore, setErrore] = useState('')
  const nuovi = riepiloga(f.dati)
  if (!adesso) return null
  const pieno = VOCI.some(([k]) => adesso[k] > 0)
  const vai = async () => {
    try {
      await ripristina(f.dati)
      imposta({ tema: f.tema })
      ;[...f.dati.personali].forEach((p) => dimenticaScheda(p.id))
      fatto('Copia ripristinata.', '#/')
    } catch { setErrore('Il ripristino non è riuscito: i dati di prima sono rimasti com’erano.') }
  }
  return (
    <section className="anteprima">
      <h2>Copia del {GIORNO.format(f.creato)}</h2>
      <table><thead><tr><th>Dati</th><th>Adesso qui</th><th>Nella copia</th></tr></thead>
        <tbody>{VOCI.map(([k, nome]) => <tr key={k}><th scope="row">{nome}</th><td>{adesso[k]}</td><td>{nuovi[k]}</td></tr>)}</tbody></table>
      {pieno && <p className="avviso"><span><strong>I dati che hai adesso verranno sostituiti.</strong> Non si uniscono a quelli della copia. Se vuoi tenerli, prima <a href="#/backup">salva una copia</a>.</span></p>}
      <button type="button" className="pulsante" onClick={() => void vai()}>{pieno ? 'Sostituisci i miei dati con la copia' : 'Ripristina la copia'}</button>
      {errore && <p role="alert">{errore}</p>}
    </section>
  )
}

export function Importa() {
  const [file, setFile] = useState<FileRicettario | null>(null)
  const [errore, setErrore] = useState('')
  const [esito, setEsito] = useState<{ testo: string; url: string } | null>(null)
  const fatto = (testo: string, u: string) => { setFile(null); setEsito({ testo, url: u }) }
  return (
    <div className="pagina-altro">
      <h1>Apri un file</h1>
      <p>Una ricetta, una lista della spesa o una copia dei dati salvata dal Ricettario. Prima vedi che cosa contiene, poi decidi.</p>
      <label className="scegli-file">Scegli il file<input type="file" onChange={(e) => {
        const f = e.target.files?.[0]
        setFile(null); setErrore(''); setEsito(null)
        if (f) void leggiFile(f).then((r) => (r.ok ? setFile(r.contenuto) : setErrore(r.motivo)), () => setErrore('Non riesco a leggere questo file.'))
        e.target.value = ''
      }} /></label>
      {errore && <p role="alert">{errore}</p>}
      {esito && <p role="status">{esito.testo} <a href={esito.url}>Apri</a></p>}
      {file?.tipo === 'ricetta' && <AnteprimaRicetta key={file.creato} scheda={file.scheda as SchedaRicetta} fatto={fatto} />}
      {file?.tipo === 'backup' && <AnteprimaBackup key={file.creato} f={file} fatto={fatto} />}
      {file?.tipo === 'spesa' && (
        <section className="anteprima">
          <h2>Lista della spesa</h2>
          <ul className="elenco-note">{file.dati.spesaRicette.map((r) => <li key={r.ricetta}>{r.nome}, per {numero(r.porzioni, 1)}</li>)}{file.dati.spesaLibere.map((v) => <li key={v.id}>{v.testo}</li>)}</ul>
          <button type="button" className="pulsante" onClick={() => void aggiungiSpesa(file.dati).then(() => fatto('Aggiunta alla tua lista.', '#/spesa'))}>Aggiungi alla mia lista</button>
        </section>
      )}
      {file && <button type="button" className="testuale" onClick={() => setFile(null)}>Annulla, non salvare</button>}
    </div>
  )
}
