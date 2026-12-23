import type { RigaIngrediente } from '../modello/schema.ts'

type Riga = Pick<RigaIngrediente, 'quantita' | 'unita' | 'scala'>

export type QuantitaScalata = {
  /** Valore calcolato dall'originale, non arrotondato. null = "q.b." */
  esatta: number | null
  /** Valore da mostrare. */
  valore: number | null
  /** Vero se l'arrotondamento sposta la quantità di oltre il 5%. */
  arrotondataMolto: boolean
}

export function fattorePorzioni(originali: number, nuove: number): number {
  if (!(originali > 0) || !(nuove > 0)) throw new RangeError('Le porzioni devono essere maggiori di zero')
  return nuove / originali
}

/** Al contrario: ho 180 g di un ingrediente, per quante porzioni basta? (non arrotondato) */
export function porzioniDaIngrediente(porzioniOriginali: number, riga: Riga, disponibile: number): number | null {
  if (riga.quantita === null || riga.scala === 'fisso' || !(disponibile > 0)) return null
  return (porzioniOriginali * disponibile) / riga.quantita
}

function passo(valore: number, unita: RigaIngrediente['unita']): number {
  switch (unita) {
    case 'g':
    case 'ml':
      if (valore < 2) return 0.1
      if (valore < 10) return 0.5
      if (valore < 100) return 1
      if (valore < 500) return 5
      return 10
    case 'kg':
    case 'l':
      return 0.01
    case 'cucchiaio':
    case 'cucchiaino':
    case 'tazza':
      return 0.25
    default:
      // Uova, spicchi, frutti: mezzi solo per piccole quantità.
      return valore < 5 ? 0.5 : 1
  }
}

export function arrotonda(valore: number, unita: RigaIngrediente['unita']): number {
  const p = passo(valore, unita)
  // Mai zero: un ingrediente presente resta presente.
  return Number((Math.max(1, Math.round(valore / p + 1e-9)) * p).toFixed(3))
}

/** Parte sempre dalla quantità originale, mai da una già arrotondata. */
export function scala(riga: Riga, fattore: number): QuantitaScalata {
  if (riga.quantita === null || riga.unita === 'qb') return { esatta: null, valore: null, arrotondataMolto: false }
  if (riga.scala === 'fisso' || fattore === 1) {
    return { esatta: riga.quantita, valore: riga.quantita, arrotondataMolto: false }
  }
  const esatta = riga.quantita * fattore
  const valore = arrotonda(esatta, riga.unita)
  return { esatta, valore, arrotondataMolto: Math.abs(valore - esatta) / esatta > 0.05 }
}

/** Oltre questi limiti teglia, padella e tempi vanno ripensati. */
export function cambioGrande(fattore: number): boolean {
  return fattore >= 1.75 || fattore <= 0.5
}
