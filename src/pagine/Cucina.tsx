import { useEffect } from 'react'
import { FASE } from '../comune/etichette.ts'
import { useCottura, useSchermoAttivo } from '../comune/ganci.ts'
import { IconaAvanti, IconaIndietro } from '../comune/icone.tsx'
import { BarraTimer, DettagliPassaggio, IngredientiPassaggio, LineaTempo, TestoPassaggio, TimerPassaggio } from '../comune/parti.tsx'
import { urlRicetta } from '../comune/rotta.ts'
import { useScheda } from '../dati/catalogo.ts'
import { numero } from '../logica/unita.ts'

/** Modalità cucina: un passaggio per volta, testo grande, comandi raggiungibili con il pollice. */
export function Cucina({ id, porzioni }: { id: string; porzioni: number | null }) {
  const scheda = useScheda(id)
  const s = useCottura(scheda, porzioni)
  const schermoAttivo = useSchermoAttivo()
  const vai = s?.vai, passo = s?.passo
  useEffect(() => {
    document.title = `In cucina: ${scheda.ricetta.nome}`
    if (!vai || passo === undefined) return
    const tasti = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') vai(passo + 1)
      if (e.key === 'ArrowLeft') vai(passo - 1)
    }
    addEventListener('keydown', tasti)
    return () => removeEventListener('keydown', tasti)
  }, [vai, passo, scheda])
  if (!s) return null
  const p = s.passaggio
  return (
    <main className="cottura" data-cucina={s.ricetta.cucine[0]}>
      <header className="contenitore">
        <div className="riga-alta"><a className="esci" href={urlRicetta(s.ricetta.id, s.porzioni)}><IconaIndietro />{s.ricetta.nome}</a><span>{s.passo + 1} di {s.passi}</span></div>
        <LineaTempo passaggi={s.ricetta.passaggi} corrente={s.passo} />
      </header>
      <div className="contenitore corpo" key={p.id}>
        <div className="foglio">
          <p className="fase">{FASE[p.fase]}, per {numero(s.porzioni, 1)}</p>
          <h1>{p.titolo}</h1>
          <p className="testo-passaggio"><TestoPassaggio passaggio={p} scheda={scheda} fattore={s.fattore} /></p>
          <IngredientiPassaggio passaggio={p} scheda={scheda} fattore={s.fattore} />
          <DettagliPassaggio passaggio={p} />
          {p.risultato && <p className="risultato"><strong>Pronto quando:</strong> {p.risultato}</p>}
          <TimerPassaggio ricetta={s.ricetta} passaggio={p} />
        </div>
        <BarraTimer />
        {!schermoAttivo && <p className="nota">Su questo dispositivo lo schermo potrebbe spegnersi da solo.</p>}
      </div>
      <div className="comandi">
        <button type="button" onClick={() => s.vai(s.passo - 1)} disabled={s.passo === 0}><IconaIndietro /><span className="solo-lettori">Passaggio precedente</span></button>
        {s.ultimo ? <button type="button" onClick={s.finisci}>Ho finito</button> : <button type="button" onClick={() => s.vai(s.passo + 1)}>Avanti<IconaAvanti /></button>}
      </div>
    </main>
  )
}
