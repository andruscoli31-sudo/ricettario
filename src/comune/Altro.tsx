import { useIndice } from '../dati/catalogo.ts'
import { imposta, usePreferenze, type Tema } from './preferenze.ts'
import { CreditoFoto } from './parti.tsx'

const TEMI: [Tema, string][] = [['sistema', 'Come il telefono'], ['chiaro', 'Chiaro'], ['scuro', 'Scuro']]

export function Altro() {
  const { tema } = usePreferenze()
  const { ricette } = useIndice()
  const foto = ricette.filter((r) => r.immagine)
  return (
    <div className="pagina-altro">
      <h1>Altro</h1>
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
      <section>
        <h2>Crediti</h2>
        <p>Valori nutrizionali: U.S. Department of Agriculture, Agricultural Research Service. FoodData Central, <a href="https://fdc.nal.usda.gov/" target="_blank" rel="noreferrer">fdc.nal.usda.gov</a>. Pubblico dominio.</p>
        <p>Testi delle ricette creati con AI e non ancora provati in cucina, licenza CC BY-SA 4.0. Illustrazioni originali del progetto.</p>
        <p>Caratteri con licenza SIL Open Font: Caprasimo, Figtree, Bodoni Moda, Source Serif 4, Instrument Sans, Bricolage Grotesque, Atkinson Hyperlegible Next.</p>
        {foto.map((r) => <div key={r.id}><h3>{r.nome}</h3><CreditoFoto immagine={r.immagine!} /></div>)}
      </section>
    </div>
  )
}
