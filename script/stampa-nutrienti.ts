/** Valori per porzione calcolati dal codice dell'app, per il confronto con `verifica-nutrienti.py`. */
import { calcolaNutrienti, saleDaSodio } from '../src/logica/nutrienti.ts'
import { caricaCatalogo } from './catalogo.ts'

const c = caricaCatalogo()
console.log(JSON.stringify(Object.fromEntries(c.ricette.map((r) => {
  const p = calcolaNutrienti(r, c.forme).porzione
  return [r.id, {
    kcal: p.energia_kcal.valore, proteine: p.proteine.valore, carboidrati: p.carboidrati.valore, grassi: p.grassi.valore, saturi: p.saturi.valore,
    fibre: p.fibre.valore, sale: p.sodio.valore === null ? null : saleDaSodio(p.sodio.valore),
  }]
}))))
