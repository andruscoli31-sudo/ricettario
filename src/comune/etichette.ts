import type { Allergene, Nutriente, Portata, Ricetta, Tecnica } from '../modello/schema.ts'

export const PORTATA: Record<Portata, string> = {
  antipasto: 'Antipasti', primo: 'Primi', secondo: 'Secondi', contorno: 'Contorni', piatto_unico: 'Piatti unici',
  insalata: 'Insalate', pane_e_forno: 'Pane e forno', dolce: 'Dolci', bevanda: 'Bevande',
  salsa_e_condimento: 'Salse e condimenti', snack: 'Snack', preparazione_intermedia: 'Preparazioni',
}
export const TECNICA: Record<Tecnica, string> = {
  vapore: 'Vapore', bollitura: 'Bollitura', lessatura: 'Lessatura', frittura: 'Frittura', frittura_profonda: 'Frittura profonda',
  padella: 'Padella', saltatura: 'Saltatura', forno: 'Forno', griglia: 'Griglia', brasatura: 'Brasatura', stufatura: 'Stufatura',
  cottura_lenta: 'Cottura lenta', fermentazione: 'Fermentazione', marinatura: 'Marinatura', affumicatura: 'Affumicatura',
  sottovuoto: 'Sottovuoto', a_crudo: 'A crudo',
}
export const ALLERGENE: Record<Allergene, string> = {
  glutine: 'cereali con glutine', crostacei: 'crostacei', uova: 'uova', pesce: 'pesce', arachidi: 'arachidi', soia: 'soia',
  latte: 'latte', frutta_a_guscio: 'frutta a guscio', sedano: 'sedano', senape: 'senape', sesamo: 'sesamo',
  solfiti: 'solfiti', lupini: 'lupini', molluschi: 'molluschi',
}
export const FASE = { preparazione: 'Preparazione', cottura: 'Cottura', assemblaggio: 'Assemblaggio' } as const
export const DOVE = { forno: 'in forno', olio: 'temperatura dell’olio', cuore: 'al cuore', ambiente: 'nell’ambiente' } as const
export const DIFFICOLTA: Record<Ricetta['difficolta'], string> = { facile: 'Facile', media: 'Media', impegnativa: 'Impegnativa' }
export const NUTRIENTE: Partial<Record<Nutriente, { nome: string; unita: string; rientro?: boolean }>> = {
  grassi: { nome: 'Grassi', unita: 'g' },
  saturi: { nome: 'di cui saturi', unita: 'g', rientro: true },
  monoinsaturi: { nome: 'monoinsaturi', unita: 'g', rientro: true },
  polinsaturi: { nome: 'polinsaturi', unita: 'g', rientro: true },
  carboidrati: { nome: 'Carboidrati, senza fibre', unita: 'g' },
  zuccheri: { nome: 'di cui zuccheri', unita: 'g', rientro: true },
  fibre: { nome: 'Fibre', unita: 'g' },
  proteine: { nome: 'Proteine', unita: 'g' },
}
export const TEMPI = [
  { valore: 45, nome: 'fino a 45 minuti' },
  { valore: 90, nome: 'fino a 1 ora e mezza' },
  { valore: 300, nome: 'fino a 5 ore' },
]
export const elenco = (voci: string[]) => new Intl.ListFormat('it', { type: 'conjunction' }).format(voci)
