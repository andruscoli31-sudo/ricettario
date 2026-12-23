import { useEffect, useState } from 'react'
import { IconaAvanti } from '../comune/icone.tsx'
import { CreditoFoto } from '../comune/parti.tsx'
import { imposta, usePreferenze, type Tema } from '../comune/preferenze.ts'
import { useIndice } from '../dati/catalogo.ts'
import { scaricaTutto, statoOffline, type StatoOffline } from '../dati/offline.ts'
import { numero } from '../logica/unita.ts'

const TEMI: [Tema, string][] = [['sistema', 'Come il telefono'], ['chiaro', 'Chiaro'], ['scuro', 'Scuro']]
const VOCI = [
  ['#/mie', 'Le mie ricette', 'Scrivi le tue o modifica quelle del catalogo'],
  ['#/ingredienti', 'Ingredienti', 'Dalla A alla Z o per categoria'],
  ['#/cucine', 'Cucine del mondo', 'Per continente e Paese'],
  ['#/confronto', 'Valori nutrizionali a confronto', 'Due ricette o due ingredienti'],
  ['#/offline', 'Uso senza rete', 'Installa l’app e scarica le ricette'],
  ['#/backup', 'Copia dei dati', 'Salva o ripristina tutto'],
  ['#/importa', 'Apri un file ricevuto', 'Ricetta, lista della spesa o copia'],
  ['#/crediti', 'Crediti', 'Fonti dei dati, foto e licenze'],
]

export function Altro() {
  const { tema } = usePreferenze()
  return (
    <div className="pagina-altro">
      <h1>Altro</h1>
      <ul className="menu">{VOCI.map(([url, nome, testo]) => <li key={url}><a href={url}><span><strong>{nome}</strong><span>{testo}</span></span><IconaAvanti /></a></li>)}</ul>
      <section>
        <h2>Tema</h2>
        <div className="scelta" role="group" aria-label="Tema">
          {TEMI.map(([id, nome]) => <button key={id} type="button" aria-pressed={tema === id} onClick={() => imposta({ tema: id })}>{nome}</button>)}
        </div>
      </section>
      <section>
        <h2>I tuoi dati</h2>
        <p>Restano su questo dispositivo. L’app non ha account e non raccoglie statistiche.</p>
      </section>
    </div>
  )
}

const peso = (b: number) => (b >= 1_000_000 ? `${numero(b / 1_000_000, 1)} MB` : `${numero(b / 1000, 0)} KB`)

export function Offline() {
  const [stato, setStato] = useState<StatoOffline | null>(null)
  const [conFoto, setConFoto] = useState(true)
  const [lavoro, setLavoro] = useState<{ fatti: number; totali: number } | null>(null)
  const [errore, setErrore] = useState<string | null>(null)
  const aggiorna = () => statoOffline().then(setStato, () => setErrore('Senza rete non posso controllare che cosa manca. Le ricette già scaricate si aprono lo stesso.'))
  useEffect(() => { void aggiorna() }, [])
  const avvia = () => {
    setErrore(null)
    setLavoro({ fatti: 0, totali: 1 })
    scaricaTutto(conFoto, (fatti, totali) => setLavoro({ fatti, totali }))
      .catch(() => setErrore('Lo scaricamento si è interrotto. Quello già scaricato resta: riprova con la rete attiva.'))
      .finally(() => { setLavoro(null); void aggiorna() })
  }
  return (
    <div className="pagina-altro">
      <h1>Uso senza rete</h1>
      <section>
        <h2>Scarica tutto</h2>
        <p>Le ricette che apri restano già sul telefono. Qui puoi salvarle tutte in una volta.</p>
        {stato && (
          <>
            <p>Ricette e ingredienti pesano {peso(stato.byteTesti)}, le foto {peso(stato.byteFoto)}.</p>
            <label className="casella"><input type="checkbox" checked={conFoto} onChange={(e) => setConFoto(e.target.checked)} />Scarica anche le foto</label>
            <p role="status">{stato.tutto ? 'È già tutto su questo dispositivo.' : stato.mancano === 0 ? 'Le ricette sono tutte su questo dispositivo. Mancano alcune foto.' : 'Alcune ricette non sono ancora su questo dispositivo.'}</p>
          </>
        )}
        {lavoro ? <label>Scarico {lavoro.fatti} file su {lavoro.totali}<progress value={lavoro.fatti} max={lavoro.totali} /></label>
          : stato && !stato.tutto && <button type="button" className="pulsante" onClick={avvia}>Scarica {peso(stato.byteTesti + (conFoto ? stato.byteFoto : 0))}</button>}
        {errore && <p role="alert">{errore}</p>}
      </section>
      <section>
        <h2>Metti l’app sul telefono</h2>
        <h3>iPhone</h3>
        <ol className="numerato"><li>Apri questa pagina con Safari.</li><li>Tocca il pulsante Condividi, il quadrato con la freccia verso l’alto.</li><li>Scorri e tocca «Aggiungi alla schermata Home», poi «Aggiungi».</li></ol>
        <h3>Android</h3>
        <ol className="numerato"><li>Apri questa pagina con Chrome.</li><li>Tocca i tre puntini in alto a destra.</li><li>Tocca «Installa app» o «Aggiungi a schermata Home».</li></ol>
      </section>
    </div>
  )
}

export function Crediti() {
  const foto = useIndice().ricette.filter((r) => r.immagine)
  return (
    <div className="pagina-altro">
      <h1>Crediti</h1>
      <section>
        <h2>Dati e testi</h2>
        <p>Valori nutrizionali: U.S. Department of Agriculture, Agricultural Research Service. FoodData Central, <a href="https://fdc.nal.usda.gov/" target="_blank" rel="noreferrer">fdc.nal.usda.gov</a>. Pubblico dominio.</p>
        <p>Testi delle ricette creati con AI e non ancora provati in cucina, licenza CC BY-SA 4.0. Illustrazioni originali del progetto.</p>
        <p>Caratteri con licenza SIL Open Font: Bricolage Grotesque, Atkinson Hyperlegible Next.</p>
      </section>
      <section>
        <h2>Foto</h2>
        {foto.map((r) => <div key={r.id}><h3>{r.nome}</h3><CreditoFoto immagine={r.immagine!} /></div>)}
      </section>
    </div>
  )
}
