import type { Allergene, Forma, Ricetta } from '../modello/schema.ts'

export type RisultatoAllergeni = { contiene: Allergene[]; nonVerificati: string[] }

/** Derivati dalle forme, facoltativi compresi. Non dice mai che un piatto è "senza" qualcosa. */
export function allergeniRicetta(ricetta: Pick<Ricetta, 'gruppi'>, forme: Record<string, Forma>): RisultatoAllergeni {
  const contiene = new Set<Allergene>()
  const nonVerificati = new Set<string>()
  for (const { forma: id } of ricetta.gruppi.flatMap((g) => g.righe)) {
    const forma = forme[id]
    if (!forma) throw new Error(`Forma sconosciuta: ${id}`)
    forma.allergeni.contiene.forEach((a) => contiene.add(a))
    if (!forma.allergeni.verificati) nonVerificati.add(forma.nome)
  }
  return { contiene: [...contiene], nonVerificati: [...nonVerificati] }
}
