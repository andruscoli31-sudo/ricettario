/**
 * Illustrazioni descritte con una riga di testo nella ricetta, per esempio:
 *   ciotola:#7a4a2b:#c9793f|salsa#b8622c|fagioli#8a3a24/#a85238*18@0.9
 * stoviglia:bordo:fondo, poi gli strati dal basso: tipo#colore[/#secondo][*quanti][@grandezza]
 */
export const STOVIGLIE = ['piatto', 'ciotola', 'padella', 'pentola', 'teglia', 'bicchiere', 'tagliere'] as const
export const STRATI = [
  'salsa', 'ricciolo', 'cerchio', 'riso', 'pasta', 'cubi', 'dischi', 'fette', 'spicchi', 'foglie', 'strisce', 'palline', 'punti',
  'anelli', 'pezzi', 'scaglie', 'fagioli', 'gamberi', 'macchie', 'gocce', 'triangoli', 'rotolo', 'rotolini', 'uova',
] as const
export type Strato = { tipo: (typeof STRATI)[number]; colore: string; secondo: string | null; quanti: number; scala: number }
export type Disegno = { stoviglia: (typeof STOVIGLIE)[number]; bordo: string; fondo: string; strati: Strato[] }

const COLORE = '#(?:[0-9a-f]{3}|[0-9a-f]{6})'
const TESTA = new RegExp(`^([a-z]+):(${COLORE}):(${COLORE})$`)
const STRATO = new RegExp(`^([a-z]+)(${COLORE})(?:/(${COLORE}))?(?:\\*(\\d+))?(?:@([\\d.]+))?$`)

export function leggiDisegno(testo: string): Disegno {
  const [testa = '', ...resto] = testo.split('|')
  const t = TESTA.exec(testa)
  if (!t || !(STOVIGLIE as readonly string[]).includes(t[1]!)) throw new Error(`stoviglia non valida: "${testa}"`)
  return {
    stoviglia: t[1] as Disegno['stoviglia'], bordo: t[2]!, fondo: t[3]!,
    strati: resto.map((s) => {
      const m = STRATO.exec(s)
      if (!m || !(STRATI as readonly string[]).includes(m[1]!)) throw new Error(`strato non valido: "${s}"`)
      return { tipo: m[1] as Strato['tipo'], colore: m[2]!, secondo: m[3] ?? null, quanti: Number(m[4] ?? 1), scala: Number(m[5] ?? 1) }
    }),
  }
}

/** Schiarisce (positivo) o scurisce (negativo) un colore. */
export function tono(colore: string, quanto: number): string {
  const esteso = colore.length === 4 ? [...colore.slice(1)].map((c) => c + c).join('') : colore.slice(1)
  const verso = quanto > 0 ? 255 : 0
  return `#${[0, 2, 4].map((i) => {
    const v = parseInt(esteso.slice(i, i + 2), 16)
    return Math.round(v + (verso - v) * Math.abs(quanto)).toString(16).padStart(2, '0')
  }).join('')}`
}
