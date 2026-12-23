/**
 * File scambiati o salvati: ricetta, lista della spesa, copia completa.
 * Importa Zod: l'app carica questo modulo solo quando si apre un file.
 */
import { z } from 'zod'
import { leggiDisegno } from '../logica/disegno.ts'
import { Forma, Id, RicettaPersonale, SchedaPersonale, UNITA, PORTATE } from './schema.ts'

const Istante = z.number().min(0)
const Breve = z.string().max(300)
const Quantita = z.object({ valore: z.number().min(0), unita: z.enum(UNITA) })
const IdRicetta = z.string().regex(/^[a-z0-9-]{1,80}$/)

const RicettaInSpesa = z.object({
  ricetta: IdRicetta, nome: Breve, porzioniBase: z.number().positive(), porzioni: z.number().positive().max(999), aggiunta: Istante,
  righe: z.array(z.object({ forma: IdRicetta, quantita: z.number().positive().nullable(), unita: z.enum(UNITA) })),
  forme: z.record(z.string(), Forma.pick({ nome: true, pezzo: true, densita: true, equivalenze: true }).extend({ categoria: Breve })),
}).refine((r) => r.righe.every((x) => r.forme[x.forma]), 'una riga della spesa non ha il suo ingrediente')
const NotaVoce = z.object({ forma: IdRicetta, presa: z.array(Quantita).nullable(), inCasa: Quantita.nullable(), nota: Breve, nascosta: z.boolean() })
const VoceLibera = z.object({ id: Breve, testo: Breve, categoria: Breve, presa: z.boolean(), aggiunta: Istante })

function disegnoValido(testo: string): boolean {
  try { return leggiDisegno(testo).strati.reduce((s, x) => s + x.quanti, 0) <= 500 } catch { return false }
}
/** Una scheda è coerente se ogni riga ha la sua forma e ogni riferimento la sua riga: altrimenti la pagina non si aprirebbe. */
const coerente = (s: z.infer<typeof SchedaPersonale>, c: z.RefinementCtx) => {
  if (s.ricetta.disegno && !disegnoValido(s.ricetta.disegno)) c.addIssue({ code: 'custom', message: 'illustrazione non valida' })
  const righe = s.ricetta.gruppi.flatMap((g) => g.righe)
  const id = new Set(righe.map((r) => r.id))
  for (const r of righe) if (!s.forme[r.forma]) c.addIssue({ code: 'custom', message: `manca l'ingrediente ${r.forma}` })
  for (const p of s.ricetta.passaggi) for (const m of p.testo.matchAll(/\{\{([^}|]+)/g)) if (!id.has(m[1]!)) c.addIssue({ code: 'custom', message: `riferimento sconosciuto ${m[1]}` })
}
const Scheda = SchedaPersonale.superRefine(coerente)
/** Una bozza può partire da una ricetta del catalogo, che ha un altro tipo di id. */
const Origine = SchedaPersonale.extend({ ricetta: RicettaPersonale.extend({ id: Id }) }).superRefine(coerente)
const RigaBozza = z.object({ chiave: Breve, forma: Breve.nullable(), nome: Breve, quantita: Breve, unita: z.enum(UNITA), preparazione: Breve, facoltativo: z.boolean() })
const PassoBozza = z.object({ chiave: Breve, titolo: Breve, testo: z.string(), minuti: Breve, attesa: z.boolean(), fase: z.enum(['preparazione', 'cottura', 'assemblaggio']) })
const Bozza = z.object({
  id: RicettaPersonale.shape.id, nome: Breve, descrizione: z.string(), porzioni: Breve, portata: z.enum(PORTATE), cucina: Breve, difficolta: RicettaPersonale.shape.difficolta,
  righe: z.array(RigaBozza), passi: z.array(PassoBozza), note: z.string(), origine: Origine.nullable(),
})

const testa = { formato: z.literal('ricettario'), versione: z.literal(1), creato: Istante }
export const Spesa = z.object({ spesaRicette: z.array(RicettaInSpesa), spesaNote: z.array(NotaVoce), spesaLibere: z.array(VoceLibera) })
export const Dati = Spesa.extend({
  cotture: z.array(z.object({ ricetta: IdRicetta, nome: Breve, passo: z.number().int().min(0), passi: z.number().int().positive(), porzioni: z.number().positive(), aggiornata: Istante })),
  preferiti: z.array(z.object({ ricetta: IdRicetta, aggiunto: Istante })),
  personali: z.array(z.object({ id: RicettaPersonale.shape.id, aggiornata: Istante, scheda: Scheda }).refine((p) => p.id === p.scheda.ricetta.id, 'id diversi')),
  bozze: z.array(z.object({ id: IdRicetta, bozza: Bozza })),
  dispensa: z.array(z.object({ forma: IdRicetta, base: IdRicetta, aggiunto: Istante })),
  impostazioni: z.array(z.object({ chiave: z.literal('dispensaDiBase'), valore: z.array(Breve) })),
})
export const FileRicettario = z.discriminatedUnion('tipo', [
  z.object({ ...testa, tipo: z.literal('ricetta'), scheda: Scheda }),
  z.object({ ...testa, tipo: z.literal('spesa'), dati: Spesa }),
  z.object({ ...testa, tipo: z.literal('backup'), dati: Dati, tema: z.enum(['sistema', 'chiaro', 'scuro']) }),
])
export type FileRicettario = z.infer<typeof FileRicettario>
