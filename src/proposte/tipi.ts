import type { ComponentType, ReactNode } from 'react'
import type { SchedaRicetta } from '../modello/schema.ts'
import type { StatoCottura } from '../comune/ganci.ts'

/** Le tre proposte mostrano gli stessi contenuti: cambia solo come sono composti. */
export type Proposta = {
  Telaio: ComponentType<{ pagina: string; children: ReactNode }>
  Home: ComponentType
  Elenco: ComponentType<{ parametri: URLSearchParams }>
  Scheda: ComponentType<{ scheda: SchedaRicetta; porzioni: number }>
  Cottura: ComponentType<{ stato: StatoCottura; scheda: SchedaRicetta; schermoAttivo: boolean }>
}
