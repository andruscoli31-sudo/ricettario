import { useEffect, useMemo, useState } from 'react'
import { IconaCestino, IconaChiudi, IconaCondividi, IconaMeno, IconaPiu } from '../comune/icone.tsx'
import { urlRicetta } from '../comune/rotta.ts'
import { archivio, useArchivio } from '../dati/archivio.ts'
import { useIndice } from '../dati/catalogo.ts'
import { fileSpesa, mandaFile, mandaTesto, MESSAGGIO } from '../dati/scambio.ts'
import { arrotonda } from '../logica/porzioni.ts'
import { ancoraPresa, daComprare, NOTA_VUOTA, righeDaComprare, sommaSpesa, type FormaSpesa, type NotaVoce, type Quantita, type VoceSpesa } from '../logica/spesa.ts'
import { formattaQuantita, numero, simbolo } from '../logica/unita.ts'

/** Un uovo e mezzo non si compra: i pezzi si arrotondano sempre in su. */
function scrivi(q: Quantita[], forma: FormaSpesa | undefined, aPiacere: boolean): string {
  const testi = q.map((x) => formattaQuantita(['pezzo', 'spicchio', 'rametto'].includes(x.unita) ? Math.ceil(x.valore - 1e-6) : arrotonda(x.valore, x.unita), x.unita, forma?.pezzo))
  return [...testi, ...(aPiacere ? ['q.b.'] : [])].join(' + ')
}

/** Si spunta subito, senza aspettare il salvataggio. */
function Spunta({ attiva, ferma, cambia }: { attiva: boolean; ferma?: boolean; cambia: (x: boolean) => void }) {
  const [vista, setVista] = useState(attiva)
  useEffect(() => setVista(attiva), [attiva])
  return <input type="checkbox" checked={vista} disabled={ferma} onChange={(e) => { setVista(e.target.checked); cambia(e.target.checked) }} />
}
/** Rilegge la nota prima di scriverla: due modifiche ravvicinate non si cancellano. */
const salvaNota = (forma: string, x: Partial<NotaVoce>) => archivio.transaction('rw', archivio.spesaNote, async () => {
  await archivio.spesaNote.put({ forma, ...NOTA_VUOTA, ...(await archivio.spesaNote.get(forma)), ...x })
})

type Riga = { voce: VoceSpesa; forma: FormaSpesa; nota: NotaVoce; resta: Quantita[]; presa: boolean }

function VoceDaRicette({ r, nomi, forse }: { r: Riga; nomi: Map<string, string>; forse: boolean }) {
  const [aperta, setAperta] = useState(false)
  const { voce, forma, nota, resta, presa } = r
  const salva = (x: Partial<NotaVoce>) => void salvaNota(voce.forma, x)
  const unita = voce.quantita[0]?.unita
  const tutta = voce.quantita.length > 0 && resta.length === 0 && !voce.aPiacere
  return (
    <li className={presa || tutta ? 'presa' : undefined}>
      <div className="voce-riga">
        <label><Spunta attiva={presa || tutta} ferma={tutta} cambia={(si) => salva({ presa: si ? voce.quantita : null })} />
          <span><strong>{forma.nome}</strong><span className="voce-quantita">{tutta ? 'ce l’hai già' : scrivi(resta, forma, voce.aPiacere)}</span>
            {nota.nota && <span className="voce-nota">{nota.nota}</span>}
            {!presa && nota.presa && <span className="voce-nota">Era già presa, ma ora ne serve di più.</span>}
            {forse && !presa && !tutta && <span className="voce-nota">È nella tua dispensa: controlla se basta.</span>}
          </span></label>
        <button type="button" className="apri" aria-expanded={aperta} aria-label={`Dettagli di ${forma.nome}`} onClick={() => setAperta(!aperta)}>{aperta ? <IconaChiudi /> : <IconaPiu />}</button>
      </div>
      {aperta && (
        <div className="voce-dettagli">
          <p>Per {voce.ricette.map((id, i) => <span key={id}>{i > 0 && ', '}<a href={urlRicetta(id)}>{nomi.get(id)}</a></span>)}.{voce.convertita && ' Somma fatta convertendo le unità con i dati dell’ingrediente.'}</p>
          {unita && (
            <label>Ne ho già ({unita === 'pezzo' ? forma.pezzo?.plurale ?? 'pezzi' : simbolo(unita)})
              <input inputMode="decimal" defaultValue={nota.inCasa ? numero(nota.inCasa.valore) : ''} onChange={(e) => {
                const n = Number(e.target.value.replace(',', '.'))
                salva({ inCasa: n > 0 ? { valore: n, unita } : null })
              }} /></label>
          )}
          <label>Nota<input maxLength={200} defaultValue={nota.nota} placeholder="Marca, negozio…" onChange={(e) => salva({ nota: e.target.value })} /></label>
          <button type="button" className="testuale" onClick={() => salva({ nascosta: true })}>Togli dalla lista</button>
        </div>
      )}
    </li>
  )
}

export function Spesa() {
  const { categorie } = useIndice()
  const dati = useArchivio(async () => {
    const [ricette, note, libere, dispensa] = await Promise.all([archivio.spesaRicette.orderBy('aggiunta').toArray(), archivio.spesaNote.toArray(), archivio.spesaLibere.orderBy('aggiunta').toArray(), archivio.dispensa.toArray()])
    return { ricette, note, libere, dispensa: new Set(dispensa.map((d) => d.forma)) }
  })
  const [messaggio, setMessaggio] = useState('')
  const [svuota, setSvuota] = useState(false)
  const righe = useMemo((): Riga[] => {
    if (!dati) return []
    const forme: Record<string, FormaSpesa> = Object.assign({}, ...dati.ricette.map((r) => r.forme))
    const note = new Map(dati.note.map((n) => [n.forma, n]))
    return sommaSpesa(righeDaComprare(dati.ricette), forme).map((voce) => {
      const nota = note.get(voce.forma) ?? { forma: voce.forma, ...NOTA_VUOTA }
      return { voce, forma: forme[voce.forma]!, nota, resta: daComprare(voce.quantita, nota.inCasa), presa: ancoraPresa(voce.quantita, nota.presa) }
    }).sort((a, b) => a.forma.nome.localeCompare(b.forma.nome, 'it'))
  }, [dati])
  if (!dati) return null
  const { ricette, libere, dispensa } = dati
  const nomi = new Map(ricette.map((r) => [r.ricetta, r.nome]))
  const visibili = righe.filter((r) => !r.nota.nascosta), nascoste = righe.length - visibili.length
  const vuota = !ricette.length && !libere.length
  const gruppi = [...categorie, { id: 'altro', nome: 'Altro' }]
    .map((c) => ({ ...c, righe: visibili.filter((r) => (categorie.some((x) => x.id === r.forma.categoria) ? r.forma.categoria : 'altro') === c.id), libere: libere.filter((v) => v.categoria === c.id) }))
    .filter((g) => g.righe.length || g.libere.length)
  const testo = gruppi.map((g) => {
    const voci = [...g.righe.filter((r) => !r.presa && (r.resta.length || r.voce.aPiacere)).map((r) => `- ${r.forma.nome}: ${scrivi(r.resta, r.forma, r.voce.aPiacere)}${r.nota.nota ? ` (${r.nota.nota})` : ''}`), ...g.libere.filter((v) => !v.presa).map((v) => `- ${v.testo}`)]
    return voci.length ? `${g.nome}\n${voci.join('\n')}` : ''
  }).filter(Boolean).join('\n\n')
  const daPrendere = visibili.filter((r) => !r.presa && (r.resta.length || r.voce.aPiacere)).length + libere.filter((v) => !v.presa).length
  const porzioni = (id: string, n: number) => void archivio.spesaRicette.update(id, { porzioni: Math.min(99, Math.max(1, n)) })
  return (
    <div className="contenitore spesa">
      <h1>Spesa</h1>
      <form className="aggiungi" onSubmit={(e) => {
        e.preventDefault()
        const f = e.currentTarget, t = String(new FormData(f).get('testo') ?? '').trim(), categoria = String(new FormData(f).get('categoria'))
        if (!t) return
        void archivio.spesaLibere.put({ id: crypto.randomUUID(), testo: t.slice(0, 200), categoria, presa: false, aggiunta: Date.now() })
        ;(f.elements.namedItem('testo') as HTMLInputElement).value = ''
      }}>
        <input name="testo" className="casella-testo" aria-label="Aggiungi una voce" placeholder="Aggiungi, per esempio: pane" maxLength={200} enterKeyHint="done" />
        <select name="categoria" aria-label="Categoria della voce" defaultValue="altro"><option value="altro">Altro</option>{categorie.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select>
        <button type="submit" className="pulsante">Aggiungi</button>
      </form>
      {vuota && <div className="nessuno"><p>La lista è vuota. Apri una ricetta e tocca «Aggiungi alla spesa», oppure scrivi qui sopra quello che ti serve.</p><a className="pulsante" href="#/ricette">Scegli una ricetta</a></div>}
      {ricette.length > 0 && (
        <details className="piega ricette-spesa" open={ricette.length <= 3 || undefined}>
          <summary>{ricette.length === 1 ? 'Da una ricetta' : `Da ${ricette.length} ricette`}</summary>
          <ul>{ricette.map((r) => (
            <li key={r.ricetta}>
              <a href={urlRicetta(r.ricetta, r.porzioni)}>{r.nome}</a>
              <span className="porzioni"><button type="button" aria-label={`Una porzione in meno di ${r.nome}`} disabled={r.porzioni <= 1} onClick={() => porzioni(r.ricetta, Math.ceil(r.porzioni) - 1)}><IconaMeno /></button><output>{numero(r.porzioni, 1)}</output><button type="button" aria-label={`Una porzione in più di ${r.nome}`} onClick={() => porzioni(r.ricetta, Math.floor(r.porzioni) + 1)}><IconaPiu /></button></span>
              <button type="button" aria-label={`Togli ${r.nome} dalla spesa`} onClick={() => void archivio.spesaRicette.delete(r.ricetta)}><IconaCestino /></button>
            </li>
          ))}</ul>
        </details>
      )}
      {!vuota && <p className="conteggio" role="status">{daPrendere === 0 ? 'Hai preso tutto.' : daPrendere === 1 ? 'Una voce da prendere' : `${daPrendere} voci da prendere`}</p>}
      <div className="reparti">{gruppi.map((g) => (
        <section key={g.id}><h2>{g.nome}</h2><ul className="voci-spesa">
          {g.righe.map((r) => <VoceDaRicette key={r.voce.forma} r={r} nomi={nomi} forse={dispensa.has(r.voce.forma)} />)}
          {g.libere.map((v) => (
            <li key={v.id} className={v.presa ? 'presa' : undefined}><div className="voce-riga">
              <label><Spunta attiva={v.presa} cambia={(presa) => void archivio.spesaLibere.update(v.id, { presa })} /><span><strong>{v.testo}</strong></span></label>
              <button type="button" className="apri" aria-label={`Elimina ${v.testo}`} onClick={() => void archivio.spesaLibere.delete(v.id)}><IconaCestino /></button>
            </div></li>
          ))}
        </ul></section>
      ))}</div>
      {nascoste > 0 && <p>{nascoste === 1 ? 'Una voce tolta' : `${nascoste} voci tolte`} dalla lista. <button type="button" className="testuale" onClick={() => void archivio.spesaNote.toCollection().modify({ nascosta: false })}>Rimetti</button></p>}
      {!vuota && (
        <section className="azioni-spesa">
          <button type="button" className="pulsante" onClick={() => void mandaTesto({ title: 'Lista della spesa', text: testo || 'Preso tutto.' }).then((x) => setMessaggio(MESSAGGIO[x]), () => setMessaggio('Non sono riuscito a condividere la lista.'))}><IconaCondividi />Condividi come testo</button>
          <button type="button" className="pulsante secondario" onClick={() => void mandaFile(fileSpesa({ spesaRicette: ricette, spesaNote: [], spesaLibere: libere }), 'Lista della spesa').then((x) => setMessaggio(MESSAGGIO[x]))}>Condividi come file</button>
          {svuota
            ? <p>Tolgo ricette, voci, spunte e note? <button type="button" className="testuale" onClick={() => { void Promise.all([archivio.spesaRicette.clear(), archivio.spesaNote.clear(), archivio.spesaLibere.clear()]); setSvuota(false) }}>Sì, svuota la lista</button> <button type="button" className="testuale" onClick={() => setSvuota(false)}>No</button></p>
            : <button type="button" className="testuale" onClick={() => setSvuota(true)}>Svuota la lista</button>}
          <p role="status">{messaggio}</p>
        </section>
      )}
    </div>
  )
}
