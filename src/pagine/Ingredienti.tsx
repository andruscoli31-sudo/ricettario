import { useDeferredValue, useMemo } from 'react'
import { ALLERGENE, elenco } from '../comune/etichette.ts'
import { Cerca, Manifesti } from '../comune/navigazione.tsx'
import { sostituisci, url } from '../comune/rotta.ts'
import { NonTrovata, useIndice, useIngredienti } from '../dati/catalogo.ts'
import { paroleCercate, punteggio, semplifica } from '../logica/ricerca.ts'
import { numero } from '../logica/unita.ts'
import type { Forma, IngredienteBase } from '../modello/schema.ts'

function Voci({ basi }: { basi: IngredienteBase[] }) {
  return <ul className="voci-ingredienti">{basi.map((b) => <li key={b.id}><a href={url(`ingrediente/${b.id}`)}>{b.nome}</a></li>)}</ul>
}

export function Ingredienti({ parametri }: { parametri: URLSearchParams }) {
  const { basi, categorie, forme } = useIngredienti()
  const testo = parametri.get('testo') ?? '', perCategoria = parametri.get('ordine') === 'categoria'
  const lento = useDeferredValue(testo)
  const cambia = (v: { testo?: string; ordine?: string | null }) => sostituisci(url('ingredienti', { testo, ordine: perCategoria ? 'categoria' : null, ...v }))
  const gruppi = useMemo(() => {
    const m = new Map(basi.map((b) => [b.id, [[b.nome, ...b.sinonimi], [b.nomi.inglese, b.nomi.originale ?? '', ...b.nomi.regionali], forme.filter((f) => f.base === b.id).map((f) => f.nome)]
      .map((g) => paroleCercate(g.join(' ')))]))
    return (b: IngredienteBase) => m.get(b.id)!
  }, [basi, forme])
  const cercate = paroleCercate(lento)
  const trovate = cercate.length
    ? basi.map((b) => ({ b, p: punteggio(cercate, gruppi(b)) })).filter((x) => x.p > 0).sort((a, b) => b.p - a.p).map((x) => x.b) : basi
  const lettere = [...new Set(trovate.map((b) => semplifica(b.nome)[0]!.toUpperCase()))]
  return (
    <div className="contenitore ingredienti-pagina">
      <h1>Ingredienti</h1>
      <Cerca testo={testo} cambia={(t) => cambia({ testo: t })} etichetta="Cerca un ingrediente" suggerimento="Nome o sinonimo" />
      <div className="scelta" role="group" aria-label="Ordine">
        <button type="button" aria-pressed={!perCategoria} onClick={() => cambia({ ordine: null })}>Dalla A alla Z</button>
        <button type="button" aria-pressed={perCategoria} onClick={() => cambia({ ordine: 'categoria' })}>Per categoria</button>
      </div>
      <p className="nota" role="status">{trovate.length} {trovate.length === 1 ? 'ingrediente' : 'ingredienti'}</p>
      {trovate.length === 0 && <p>Nessun ingrediente con questo nome. Prova con una parola sola.</p>}
      {perCategoria
        ? categorie.map((c) => { const sue = trovate.filter((b) => b.categoria === c.id); return sue.length > 0 && <section key={c.id}><h2>{c.nome}</h2><Voci basi={sue} /></section> })
        : cercate.length ? <Voci basi={trovate} />
          : lettere.map((l) => <section key={l}><h2>{l}</h2><Voci basi={trovate.filter((b) => semplifica(b.nome)[0]!.toUpperCase() === l)} /></section>)}
    </div>
  )
}

const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre']

function DettagliForma({ f }: { f: Forma }) {
  const misure = [
    ...f.equivalenze.map((e) => `1 ${e.unita === 'pezzo' ? f.pezzo?.singolare ?? 'pezzo' : e.unita} = ${numero(e.grammi, 1)} g${e.origine === 'stimata' ? ', stima' : ''}`),
    ...(f.densita ? [`100 ml = ${numero(f.densita.valore * 100, 0)} g`] : []),
  ]
  return (
    <li>
      <h3>{f.nome}</h3>
      {misure.length > 0 && <p>{misure.join('; ')}.</p>}
      {f.allergeni.contiene.length > 0 && <p>Allergeni: {elenco(f.allergeni.contiene.map((a) => ALLERGENE[a]))}.</p>}
      {f.collegamento && <p><a href={url('confronto', { tipo: 'ingredienti', a: f.id })}>Valori per 100 g</a></p>}
      {!f.allergeni.verificati && <p>Allergeni non verificati: controlla l’etichetta.</p>}
    </li>
  )
}

export function Ingrediente({ id }: { id: string }) {
  const { basi, categorie, forme } = useIngredienti()
  const { ricette, cucine } = useIndice()
  const b = basi.find((x) => x.id === id)
  if (!b) throw new NonTrovata(id)
  const sue = forme.filter((f) => f.base === id)
  const usata = ricette.filter((r) => sue.some((f) => r.forme.includes(f.id)))
  return (
    <div className="contenitore ingrediente-pagina">
      <p><a className="tutte" href={url('ingredienti', { ordine: 'categoria' })}>{categorie.find((c) => c.id === b.categoria)?.nome}</a></p>
      <h1>{b.nome}</h1>
      <p className="descrizione">{b.descrizione}</p>
      <dl className="fatti">
        <div><dt>In inglese</dt><dd lang="en">{b.nomi.inglese}</dd></div>
        {b.nomi.originale && <div><dt>Nome originale</dt><dd>{b.nomi.originale}</dd></div>}
        {b.sinonimi.length > 0 && <div><dt>Detto anche</dt><dd>{b.sinonimi.join(', ')}</dd></div>}
        <div><dt>Conservazione</dt><dd>{b.conservazione}</dd></div>
        {b.stagionalita && <div><dt>Stagione in Italia</dt><dd>{b.stagionalita.length === 12 ? 'tutto l’anno' : elenco(b.stagionalita.map((m) => MESI[m - 1]!))}</dd></div>}
      </dl>
      <section><h2>{sue.length === 1 ? 'Forma' : 'Forme'}</h2><ul className="forme">{sue.map((f) => <DettagliForma key={f.id} f={f} />)}</ul></section>
      {usata.length > 0 && <section><h2>Ricette che lo usano</h2><Manifesti ricette={usata} chiave={`ingrediente-${id}`} nomeCucina={(c) => cucine.find((x) => x.id === c)?.nome ?? ''} /></section>}
    </div>
  )
}
