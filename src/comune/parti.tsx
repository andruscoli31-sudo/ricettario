/** Le parti della scheda e della modalità cucina. */
import { useState } from 'react'
import { allergeniRicetta } from '../logica/allergeni.ts'
import { etichette, REGOLAMENTO } from '../logica/etichette-nutrizionali.ts'
import { calcolaNutrienti, saleDaSodio, type Totale } from '../logica/nutrienti.ts'
import { cambioGrande, fattorePorzioni, porzioniDaIngrediente, scala } from '../logica/porzioni.ts'
import { componiPassaggio, righeRicetta } from '../logica/testo.ts'
import { formattaMinuti, formattaQuantita, numero, simbolo } from '../logica/unita.ts'
import type { Forma, Immagine, Nutriente, Passaggio, RigaIngrediente, SchedaRicetta, VoceIndice } from '../modello/schema.ts'
import { ALLERGENE, DOVE, NUTRIENTE, elenco } from './etichette.ts'
import { IconaAvviso, IconaChiudi, IconaMeno, IconaOrologio, IconaPausa, IconaPiu, IconaTermometro, IconaVia } from './icone.tsx'
import { sostituisci, url, urlRicetta } from './rotta.ts'
import { orologio, restante, useTimer } from './timer.tsx'

type ConNome = Pick<VoceIndice, 'nomeOriginale'>
export function NomeOriginale({ ricetta }: { ricetta: ConNome }) {
  const n = ricetta.nomeOriginale
  if (!n) return null
  return (
    <p className="nome-originale">
      <span lang={n.lingua} dir={n.lingua === 'ar' || n.lingua === 'fa' ? 'rtl' : undefined}>{n.testo}</span>
      {n.traslitterazione && <> <span className="traslitterazione">{n.traslitterazione}</span></>}
    </p>
  )
}

export function StatoVerifica({ stato }: { stato: VoceIndice['stato'] }) {
  return stato === 'provata'
    ? <span className="stato provata">Provata in cucina</span>
    : <span className="stato da-provare">Da provare</span>
}

export function Porzioni({ id, porzioni }: { id: string; porzioni: number }) {
  const cambia = (n: number) => sostituisci(urlRicetta(id, Math.min(99, Math.max(1, n))))
  const intere = Number.isInteger(porzioni)
  return (
    <div className="porzioni" role="group" aria-label="Porzioni">
      <button type="button" onClick={() => cambia(Math.ceil(porzioni) - 1)} disabled={porzioni <= 1} aria-label="Una porzione in meno"><IconaMeno /></button>
      <output aria-live="polite">{!intere && 'circa '}<strong>{numero(porzioni, 1)}</strong> {porzioni === 1 ? 'porzione' : 'porzioni'}</output>
      <button type="button" onClick={() => cambia(Math.floor(porzioni) + 1)} disabled={porzioni >= 99} aria-label="Una porzione in più"><IconaPiu /></button>
    </div>
  )
}

/** Al contrario: si parte da quanto ingrediente c'è e si ricavano le porzioni. */
export function DaIngrediente({ scheda, porzioni, fissa }: { scheda: SchedaRicetta; porzioni: number; fissa: string | null }) {
  const righe = righeRicetta(scheda.ricetta).filter((r) => r.quantita !== null && r.scala !== 'fisso' && r.scala !== 'da_regolare' && r.forma !== 'acqua-potabile')
  const { id, porzioni: base } = scheda.ricetta
  const [idFissa, valoreFisso] = (fissa ?? '').split(':')
  const [scelta, setScelta] = useState(idFissa || righe[0]?.id)
  const [testo, setTesto] = useState(valoreFisso ?? '')
  const riga = righe.find((r) => r.id === scelta)
  if (!riga) return null
  const calcolate = porzioniDaIngrediente(base, riga, Number(testo.replace(',', '.')))
  const valide = calcolate !== null && calcolate >= 0.1 && calcolate <= 99
  const nome = (r: RigaIngrediente) => scheda.forme[r.forma]!.nome
  const bloccata = righe.find((r) => r.id === idFissa)
  return (
    <details className="da-ingrediente piega" open={!!bloccata}>
      <summary>Parti da quello che hai</summary>
      <form onSubmit={(e) => { e.preventDefault(); if (valide) sostituisci(urlRicetta(id, Number(calcolate.toFixed(4)), `${riga.id}:${testo.replace(',', '.')}`)) }}>
        <label>Ingrediente<select value={scelta} onChange={(e) => { setScelta(e.target.value); setTesto('') }}>{righe.map((r) => <option key={r.id} value={r.id}>{nome(r)}</option>)}</select></label>
        <label>Quanto ne hai ({riga.unita === 'pezzo' ? scheda.forme[riga.forma]!.pezzo?.plurale ?? 'pezzi' : simbolo(riga.unita)})
          <input inputMode="decimal" value={testo} onChange={(e) => setTesto(e.target.value)} placeholder={numero(scala(riga, porzioni / base).valore ?? 0)} /></label>
        <button type="submit" className="pulsante" disabled={!valide}>{valide ? `Dosi per ${numero(calcolate, 1)}` : 'Calcola le dosi'}</button>
      </form>
      {bloccata && <p role="status">Dosi calcolate per {formattaQuantita(Number(valoreFisso), bloccata.unita, scheda.forme[bloccata.forma]!.pezzo)} di {nome(bloccata)}. <button type="button" className="testuale" onClick={() => sostituisci(urlRicetta(id))}>Torna a {base} porzioni</button></p>}
    </details>
  )
}

/** Avviso su teglia, padella e tempi quando le porzioni cambiano molto. */
export function AvvisoPorzioni({ scheda, porzioni }: { scheda: SchedaRicetta; porzioni: number }) {
  const { ricetta } = scheda
  if (!cambioGrande(fattorePorzioni(ricetta.porzioni, porzioni))) return null
  return (
    <p className="avviso" role="status">
      <IconaAvviso /><span><strong>Tempi e temperature non cambiano da soli.</strong> {ricetta.notaPorzioni}</span>
    </p>
  )
}

/** "1 uovo" ma "6 uova"; negli altri casi il nome della forma. */
function nomeRiga(riga: RigaIngrediente, forma: Forma, valore: number | null) {
  if (riga.unita !== 'pezzo' || !forma.pezzo || valore === null) return forma.nome
  return valore <= 1 ? forma.pezzo.singolare : forma.pezzo.plurale
}

function Riga({ riga, scheda, fattore }: { riga: RigaIngrediente; scheda: SchedaRicetta; fattore: number }) {
  const forma = scheda.forme[riga.forma]!
  const q = scala(riga, fattore)
  const cambiata = fattore !== 1 && riga.quantita !== null
  return (
    <li className="riga">
      <span className="quantita">{formattaQuantita(q.valore, riga.unita)}</span>
      <span className="ingrediente">
        <span className="nome-ingrediente">{nomeRiga(riga, forma, q.valore)}</span>
        {riga.preparazione && <span className="dettaglio"> {riga.preparazione}</span>}
        {riga.ruolo === 'facoltativo' && <span className="facoltativo"> facoltativo</span>}
        {cambiata && riga.avviso && (
          <span className="avviso-riga"><IconaAvviso width={16} height={16} />{riga.avviso}</span>
        )}
        {q.arrotondataMolto && q.esatta !== null && (
          <span className="avviso-riga"><IconaAvviso width={16} height={16} />Arrotondato: il calcolo esatto è {numero(q.esatta)}.</span>
        )}
        {cambiata && <span className="originale">Ricetta originale: {riga.testoOriginale}</span>}
      </span>
    </li>
  )
}

export function Ingredienti({ scheda, porzioni }: { scheda: SchedaRicetta; porzioni: number }) {
  const fattore = fattorePorzioni(scheda.ricetta.porzioni, porzioni)
  return (
    <div className="ingredienti">
      {scheda.ricetta.gruppi.map((g, i) => (
        <section key={g.nome ?? i}>
          {g.nome && <h3>{g.nome}</h3>}
          <ul>{g.righe.map((r) => <Riga key={r.id} riga={r} scheda={scheda} fattore={fattore} />)}</ul>
        </section>
      ))}
    </div>
  )
}

export function TestoPassaggio({ passaggio, scheda, fattore }: { passaggio: Passaggio; scheda: Pick<SchedaRicetta, 'ricetta' | 'forme'>; fattore: number }) {
  return componiPassaggio(passaggio, righeRicetta(scheda.ricetta), scheda.forme, fattore)
    .map((p, i) => (p.tipo === 'testo' ? p.testo : <strong key={i} className="q">{p.testo}</strong>))
}

/** In cucina: che cosa prendere in mano per questo passaggio. */
export function IngredientiPassaggio({ passaggio, scheda, fattore }: { passaggio: Passaggio; scheda: SchedaRicetta; fattore: number }) {
  const righe = righeRicetta(scheda.ricetta).filter((r) => passaggio.ingredienti.includes(r.id))
  if (!righe.length) return null
  return (
    <ul className="ingredienti-passaggio" aria-label="Ingredienti di questo passaggio">
      {righe.map((r) => {
        const forma = scheda.forme[r.forma]!
        const { valore } = scala(r, fattore)
        return <li key={r.id}>{nomeRiga(r, forma, valore)} <strong>{formattaQuantita(valore, r.unita)}</strong></li>
      })}
    </ul>
  )
}

export function durataPassaggio(p: Passaggio): string {
  const { minuti, finoA } = p.durata
  return finoA ? `${minuti}–${finoA} min` : formattaMinuti(minuti)
}

/** La ricetta nel tempo: ogni tratto è un passaggio, largo quanto dura (scala compressa, altrimenti l'ammollo coprirebbe tutto). */
export function LineaTempo({ passaggi, corrente }: { passaggi: Passaggio[]; corrente?: number }) {
  return (
    <ol className="linea-tempo" aria-label="La ricetta nel tempo">
      {passaggi.map((p, i) => (
        <li key={p.id} style={{ flexGrow: Math.sqrt(p.durata.minuti || 1) }} aria-current={i === corrente ? 'step' : undefined}
          className={`${p.durata.attesa ? 'attesa' : p.fase} ${corrente !== undefined && i < corrente ? 'fatto' : ''}`}>
          <span className="solo-lettori">{p.titolo}, {durataPassaggio(p)}{p.durata.attesa && ' di attesa'}</span>
        </li>
      ))}
    </ol>
  )
}

export function DettagliPassaggio({ passaggio: p }: { passaggio: Passaggio }) {
  return (
    <ul className="dettagli-passaggio">
      {p.durata.minuti > 0 && <li><IconaOrologio width={18} height={18} />{durataPassaggio(p)}{p.durata.attesa && ' di attesa'}</li>}
      {p.temperatura && <li><IconaTermometro width={18} height={18} />{p.temperatura.gradi} °C {DOVE[p.temperatura.dove]}</li>}
    </ul>
  )
}

/* ---------- Valori nutrizionali ---------- */

export const AFFIDABILITA = { buona: 'Affidabilità buona', stimata: 'Valori stimati', incompleta: 'Valori incompleti' } as const

export function mostra(t: Totale, unita: string, decimali = 1): string {
  if (t.valore === null) return 'dato assente'
  if (t.valore === 0 && t.tracce) return 'tracce'
  const minimo = 10 ** -decimali
  if (t.valore > 0 && t.valore < minimo / 2) return `meno di ${numero(minimo)} ${unita}`
  return `${numero(t.valore, t.valore >= 10 ? 0 : decimali)} ${unita}`
}

export type RigaNutriente = { nome: string; totale: Totale; unita: string; decimali: number; rientro: boolean }
export function righeNutrienti(v: Record<Nutriente, Totale>): RigaNutriente[] {
  return [
    { nome: 'Energia', totale: v.energia_kcal, unita: 'kcal', decimali: 0, rientro: false },
    { nome: 'Energia in kJ', totale: v.energia_kj, unita: 'kJ', decimali: 0, rientro: true },
    ...(['grassi', 'saturi', 'monoinsaturi', 'polinsaturi', 'carboidrati', 'zuccheri', 'fibre', 'proteine'] as const)
      .map((n) => ({ nome: NUTRIENTE[n]!.nome, totale: v[n], unita: NUTRIENTE[n]!.unita, decimali: 1, rientro: !!NUTRIENTE[n]!.rientro })),
    { nome: 'Sale', totale: { ...v.sodio, valore: v.sodio.valore === null ? null : saleDaSodio(v.sodio.valore) }, unita: 'g', decimali: 1, rientro: false },
  ]
}

const QUANTITA = { porzione: 'Porzione', ricetta: 'Ricetta intera', per100g: '100 g' } as const

export function Nutrizione({ scheda }: { scheda: SchedaRicetta }) {
  const [quantita, setQuantita] = useState<keyof typeof QUANTITA>('porzione')
  const r = calcolaNutrienti(scheda.ricetta, scheda.forme)
  const p = r[quantita] ?? r.porzione
  if (p.energia_kcal.valore === null) {
    return <p className="nota">Valori nutrizionali non disponibili: gli ingredienti non sono collegati a una fonte.</p>
  }
  const copertura = (t: Totale) => (t.copertura < 0.995 ? `dati per il ${Math.floor(t.copertura * 100)}% del peso` : '')
  const nomi = etichette(r, scheda.ricetta.portate.includes('bevanda'))
  const { resa } = scheda.ricetta
  return (
    <div className={`nutrizione ${r.affidabilita}`}>
      <div className="scelta" role="group" aria-label="Quantità">
        {(Object.keys(QUANTITA) as (keyof typeof QUANTITA)[]).filter((q) => r[q]).map((q) => <button key={q} type="button" aria-pressed={quantita === q} onClick={() => setQuantita(q)}>{QUANTITA[q]}</button>)}
      </div>
      {quantita === 'ricetta' && <p className="nota">Per {numero(scheda.ricetta.porzioni)} porzioni, come nella ricetta originale.</p>}
      <dl className="sintesi">
        <div className="energia"><dt>Energia</dt><dd>{mostra(p.energia_kcal, 'kcal', 0)}</dd></div>
        <div><dt>Proteine</dt><dd>{mostra(p.proteine, 'g')}</dd></div>
        <div><dt>Carboidrati</dt><dd>{mostra(p.carboidrati, 'g')}</dd></div>
        <div><dt>Grassi</dt><dd>{mostra(p.grassi, 'g')}</dd></div>
      </dl>
      {nomi.length > 0 && (
        <details>
          <summary>{elenco(nomi.map((e, i) => (i ? e.nome.toLowerCase() : e.nome)))}</summary>
          <ul>{nomi.map((e) => <li key={e.nome}><strong>{e.nome}.</strong> {e.regola}</li>)}</ul>
          <p className="nota">Regola: <a href={REGOLAMENTO} target="_blank" rel="noreferrer">Regolamento (CE) 1924/2006, allegato</a>. Descrive la composizione, non gli effetti sulla salute.</p>
        </details>
      )}
      <details>
        <summary><span className={`affidabilita ${r.affidabilita}`}>{AFFIDABILITA[r.affidabilita]}</span> Perché?</summary>
        <ul>{r.motivi.map((m) => <li key={m}>{m}.</li>)}</ul>
      </details>
      <details>
        <summary>Tutti i valori</summary>
        <table>
          <thead className="solo-lettori"><tr><th>Nutriente</th><th>Quantità</th><th>Copertura</th></tr></thead>
          <tbody>
            {righeNutrienti(p).map((x) => (
              <tr key={x.nome} className={x.rientro ? 'rientro' : undefined}><th scope="row">{x.nome}</th><td>{mostra(x.totale, x.unita, x.decimali)}</td><td>{copertura(x.totale)}</td></tr>
            ))}
          </tbody>
        </table>
        <p className="nota">Calcolati dagli ingredienti con i dati USDA FoodData Central. {resa === null
          ? 'I valori per 100 g mancano perché nessuno ha ancora pesato il piatto finito.'
          : resa.origine === 'somma_ingredienti' ? 'I 100 g usano la somma degli ingredienti: il piatto non si cuoce e quasi non perde peso.' : 'I 100 g usano il peso misurato del piatto finito.'}</p>
      </details>
      <p><a href={url('confronto', { a: scheda.ricetta.id })}>Confronta con un’altra ricetta</a></p>
    </div>
  )
}

/* ---------- Allergeni, origine, fonti ---------- */

export function Allergeni({ scheda }: { scheda: SchedaRicetta }) {
  const a = allergeniRicetta(scheda.ricetta, scheda.forme)
  return (
    <div className="allergeni">
      {a.contiene.length > 0
        ? <p>Tra gli ingredienti: <strong>{elenco(a.contiene.map((x) => ALLERGENE[x]))}</strong>.</p>
        : <p>Dagli ingredienti non risultano allergeni tra i 14 dell’elenco UE.</p>}
      {a.nonVerificati.length > 0 && <p className="avviso"><IconaAvviso /><span><strong>Allergeni non verificati</strong> per {elenco(a.nonVerificati)}: la composizione cambia secondo la marca.</span></p>}
      <p className="nota">Controlla sempre le etichette dei prodotti che usi.</p>
    </div>
  )
}

export function Origine({ scheda }: { scheda: SchedaRicetta }) {
  const { origini, notaOrigine } = scheda.ricetta
  return (
    <>
      <p>{origini.map((o) => [o.localita, o.regione, o.paese, o.areaCulturale, o.continente].filter(Boolean).join(', ')).join(' · ')}</p>
      {notaOrigine && <p>{notaOrigine}</p>}
    </>
  )
}

export function CreditoFoto({ immagine }: { immagine: Immagine }) {
  return (
    <p className="credito">
      Foto: <a href={immagine.link} target="_blank" rel="noreferrer">{immagine.autore}</a>,{' '}
      <a href={immagine.urlLicenza} target="_blank" rel="noreferrer">{immagine.licenza}</a>. {immagine.modifiche}
    </p>
  )
}

export function Fonte({ scheda }: { scheda: SchedaRicetta }) {
  const { fonte, autore, licenza, immagine } = scheda.ricetta
  return (
    <>
      <p>{fonte.descrizione}. {fonte.link && <a href={fonte.link} target="_blank" rel="noreferrer">Fonte</a>}</p>
      <p>{autore}.{licenza !== 'Uso personale' && ` Testo con licenza ${licenza}.`}</p>
      {immagine ? <CreditoFoto immagine={immagine} /> : <p>Illustrazione originale del progetto: non è la foto del piatto.</p>}
    </>
  )
}

export function Elenco({ voci }: { voci: string[] }) {
  return <ul className="elenco-note">{voci.map((v) => <li key={v}>{v}</li>)}</ul>
}

/* ---------- Timer ---------- */

/** Oltre le 3 ore un timer del browser non è affidabile: non si propone. */
const MASSIMO_TIMER = 180

export function TimerPassaggio({ ricetta, passaggio }: { ricetta: SchedaRicetta['ricetta']; passaggio: Passaggio }) {
  const { timer, avvia } = useTimer()
  const id = `${ricetta.id}:${passaggio.id}`
  const { minuti } = passaggio.durata
  if (minuti > MASSIMO_TIMER) return <p className="nota">Puoi chiudere l’app: ritroverai questo passaggio quando torni.</p>
  if (minuti < 1 || timer.some((t) => t.id === id)) return null
  return (
    <button type="button" className="avvia-timer" onClick={() => avvia({ id, ricetta: ricetta.nome, nome: passaggio.titolo, durata: minuti * 60_000 })}>
      <IconaOrologio /> Avvia timer, {formattaMinuti(minuti)}
    </button>
  )
}

export function BarraTimer() {
  const { timer, ora, pausa, riprendi, togli } = useTimer()
  if (!timer.length) return null
  return (
    <section className="barra-timer" aria-label="Timer">
      <ul>
        {timer.map((t) => {
          const ms = restante(t, ora)
          const finito = ms === 0
          return (
            <li key={t.id} className={finito ? 'finito' : undefined}>
              <span className="timer-nome">{t.nome}</span>
              <span className="timer-ora" role={finito ? 'alert' : undefined}>{finito ? 'Finito' : orologio(ms)}</span>
              {!finito && (t.fine === null
                ? <button type="button" onClick={() => riprendi(t.id)} aria-label={`Riprendi il timer ${t.nome}`}><IconaVia /></button>
                : <button type="button" onClick={() => pausa(t.id)} aria-label={`Metti in pausa il timer ${t.nome}`}><IconaPausa /></button>)}
              <button type="button" onClick={() => togli(t.id)} aria-label={`Togli il timer ${t.nome}`}><IconaChiudi /></button>
            </li>
          )
        })}
      </ul>
      <p className="nota">I timer suonano solo con l’app aperta e lo schermo acceso.</p>
    </section>
  )
}
