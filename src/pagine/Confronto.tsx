import { use, useMemo, useState } from 'react'
import { useTutteLeRicette } from '../comune/ganci.ts'
import { AFFIDABILITA, mostra, righeNutrienti } from '../comune/parti.tsx'
import { sostituisci, url, urlRicetta } from '../comune/rotta.ts'
import { caricaScheda, useIngredienti, useNutrienti } from '../dati/catalogo.ts'
import { suggerisci, vociCercabili } from '../logica/dispensa.ts'
import { calcolaNutrienti, PRINCIPALI, type Totale } from '../logica/nutrienti.ts'
import { filtra, NESSUN_FILTRO } from '../logica/ricerca.ts'
import type { Nutriente, ProfiloNutrienti } from '../modello/schema.ts'

type Voce = { nome: string; url: string; nota: string; per: string; valori: Record<Nutriente, Totale> | null }
type Opzione = { id: string; nome: string }

function Scegli({ nome, scelta, cerca, cambia }: { nome: string; scelta: string | undefined; cerca: (t: string) => Opzione[]; cambia: (id: string | null) => void }) {
  const [testo, setTesto] = useState('')
  if (scelta) return <div className="scelto"><span>{nome}</span><strong>{scelta}</strong><button type="button" className="testuale" onClick={() => cambia(null)}>Cambia</button></div>
  return (
    <div className="scelto">
      <label>{nome}<input className="casella-testo" value={testo} onChange={(e) => setTesto(e.target.value)} placeholder="Scrivi il nome" autoComplete="off" /></label>
      {testo.trim() && <div className="proposte" role="group" aria-label={`Risultati: ${nome}`}>{cerca(testo).map((o) => <button key={o.id} type="button" className="gettone" onClick={() => { setTesto(''); cambia(o.id) }}>{o.nome}</button>)}</div>}
    </div>
  )
}

function daProfilo(p: ProfiloNutrienti): Record<Nutriente, Totale> {
  return Object.fromEntries([...PRINCIPALI, 'energia_kj' as const].map((n): [Nutriente, Totale] => {
    const v = p.valori[n]
    if (!v || v.stato === 'assente') return [n, { valore: null, copertura: 0, tracce: false }]
    return [n, { valore: v.stato === 'valore' ? v.valore : 0, copertura: 1, tracce: v.stato === 'tracce' }]
  })) as Record<Nutriente, Totale>
}

function Tabella({ voci }: { voci: Voce[] }) {
  const righe = voci.map((v) => (v.valori ? righeNutrienti(v.valori) : null))
  const nomi = righe.find(Boolean)!
  return (
    <table className="confronto">
      <thead><tr><th scope="col">Valori</th>{voci.map((v) => <th key={v.url} scope="col"><a href={v.url}>{v.nome}</a><span>{v.per}</span></th>)}</tr></thead>
      <tbody>{nomi.map(({ nome, unita, decimali, rientro }, i) => {
        const valori = righe.map((r) => r?.[i]!.totale ?? null)
        const massimo = Math.max(...valori.map((t) => t?.valore ?? 0))
        return (
          <tr key={nome + unita} className={rientro ? 'rientro' : undefined}><th scope="row">{nome}</th>{valori.map((t, j) => (
            <td key={voci[j]!.url}>{t ? mostra(t, unita, decimali) : 'dato assente'}
              {voci.length > 1 && t !== null && t.valore !== null && massimo > 0 && <span className="barra" aria-hidden="true"><i style={{ width: `${(t.valore / massimo) * 100}%` }} /></span>}
              {t && t.valore !== null && t.copertura < 0.995 && <small>dati per il {Math.floor(t.copertura * 100)}% del peso</small>}</td>
          ))}</tr>
        )
      })}</tbody>
    </table>
  )
}

const schede = new Map<string, ReturnType<typeof caricaScheda>>()
function scheda(id: string) {
  let p = schede.get(id)
  if (!p) { p = caricaScheda(id); p.catch(() => setTimeout(() => schede.delete(id), 3000)); schede.set(id, p) }
  return p
}

function ConfrontoRicette({ id }: { id: string[] }) {
  const lette = id.map((x) => use(scheda(x)))
  const calcolate = lette.map((s) => ({ s, r: calcolaNutrienti(s.ricetta, s.forme) }))
  const cento = calcolate.every((x) => x.r.per100g !== null)
  const [per100, setPer100] = useState(false)
  const voci = calcolate.map(({ s, r }): Voce => ({
    nome: s.ricetta.nome, url: urlRicetta(s.ricetta.id), nota: r.affidabilita === 'buona' ? '' : `${s.ricetta.nome}: ${AFFIDABILITA[r.affidabilita].toLowerCase()}. ${r.motivi.join('. ')}.`,
    per: cento && per100 ? 'per 100 g' : 'per porzione', valori: cento && per100 ? r.per100g : r.porzione,
  }))
  return (
    <>
      {cento
        ? <div className="scelta" role="group" aria-label="Quantità"><button type="button" aria-pressed={!per100} onClick={() => setPer100(false)}>Per porzione</button><button type="button" aria-pressed={per100} onClick={() => setPer100(true)}>Per 100 g</button></div>
        : <p className="nota">Le porzioni possono avere pesi diversi. Per confrontare 100 g serve il peso del piatto finito, che qui manca.</p>}
      <Tabella voci={voci} />
      {voci.map((v) => v.nota && <p key={v.url} className="nota">{v.nota}</p>)}
    </>
  )
}

function ConfrontoIngredienti({ id }: { id: string[] }) {
  const { forme } = useIngredienti()
  const nutrienti = useNutrienti()
  const voci = id.map((x): Voce => {
    const f = forme.find((y) => y.id === x)!, p = nutrienti[x]
    const nota = !p ? `${f.nome}: non è collegato a una fonte, quindi non ha valori.`
      : `${f.nome}: USDA SR Legacy, "${p.nomeFonte}"${f.collegamento?.corrispondenza === 'esatta' ? '' : ` (alimento simile${f.collegamento?.nota ? `: ${f.collegamento.nota}` : ''})`}.`
    return { nome: f.nome, url: url(`ingrediente/${f.base}`), nota, per: 'per 100 g', valori: p ? daProfilo(p) : null }
  })
  return (
    <>
      {voci.some((v) => v.valori) && <Tabella voci={voci} />}
      {voci.map((v, i) => <p key={i} className="nota">{v.nota}</p>)}
    </>
  )
}

export function Confronto({ parametri }: { parametri: URLSearchParams }) {
  const { basi, forme } = useIngredienti()
  const ricette = useTutteLeRicette()
  const ingredienti = parametri.get('tipo') === 'ingredienti'
  const voci = useMemo(() => vociCercabili(basi, forme, ricette), [basi, forme, ricette])
  const nome = (id: string | null) => (ingredienti ? forme.find((f) => f.id === id)?.nome : ricette.find((r) => r.id === id)?.nome)
  const id = { a: parametri.get('a'), b: parametri.get('b') }
  const cambia = (x: { tipo?: string | null; a?: string | null; b?: string | null }) => sostituisci(url('confronto', { tipo: ingredienti ? 'ingredienti' : null, ...id, ...x }))
  const cerca = (t: string): Opzione[] => (ingredienti ? suggerisci(t, voci) : filtra(ricette, { ...NESSUN_FILTRO, testo: t }).slice(0, 6))
  const scelti = [id.a, id.b].filter((x): x is string => nome(x) !== undefined)
  return (
    <div className="contenitore confronto-pagina">
      <h1>Valori a confronto</h1>
      <div className="scelta" role="group" aria-label="Che cosa confrontare">
        <button type="button" aria-pressed={!ingredienti} onClick={() => cambia({ tipo: null, a: null, b: null })}>Ricette</button>
        <button type="button" aria-pressed={ingredienti} onClick={() => cambia({ tipo: 'ingredienti', a: null, b: null })}>Ingredienti</button>
      </div>
      <div className="scelti">
        <Scegli key={`a${ingredienti}`} nome={ingredienti ? 'Primo ingrediente' : 'Prima ricetta'} scelta={nome(id.a)} cerca={cerca} cambia={(a) => cambia({ a })} />
        <Scegli key={`b${ingredienti}`} nome={ingredienti ? 'Secondo ingrediente' : 'Seconda ricetta'} scelta={nome(id.b)} cerca={cerca} cambia={(b) => cambia({ b })} />
      </div>
      {scelti.length > 0 && (ingredienti ? <ConfrontoIngredienti key={scelti.join()} id={scelti} /> : <ConfrontoRicette key={scelti.join()} id={scelti} />)}
      <p className="nota">Sono stime calcolate dagli ingredienti con i dati USDA FoodData Central. Le barre confrontano solo i valori della stessa riga.</p>
    </div>
  )
}
