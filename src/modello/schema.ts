/**
 * Schema del catalogo. È la fonte di verità: i tipi usati dall'app derivano da qui.
 * Questo file importa Zod, quindi l'app ne importa solo i tipi (`import type`).
 */
import { z } from 'zod'

export const Id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'ID non valido: minuscole, cifre e trattini')
const Testo = z.string().trim().min(1)
const Data = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)

export const ALLERGENI = [
  'glutine', 'crostacei', 'uova', 'pesce', 'arachidi', 'soia', 'latte',
  'frutta_a_guscio', 'sedano', 'senape', 'sesamo', 'solfiti', 'lupini', 'molluschi',
] as const

export const PORTATE = [
  'antipasto', 'primo', 'secondo', 'contorno', 'piatto_unico', 'insalata', 'pane_e_forno',
  'dolce', 'bevanda', 'salsa_e_condimento', 'snack', 'preparazione_intermedia',
] as const

export const TECNICHE = [
  'vapore', 'bollitura', 'lessatura', 'frittura', 'frittura_profonda', 'padella', 'saltatura',
  'forno', 'griglia', 'brasatura', 'stufatura', 'cottura_lenta', 'fermentazione', 'marinatura',
  'affumicatura', 'sottovuoto', 'a_crudo',
] as const

export const UNITA = [
  'g', 'kg', 'ml', 'l', 'cucchiaio', 'cucchiaino', 'tazza', 'pezzo', 'spicchio', 'rametto', 'qb',
] as const

/** I primi undici sono quelli della prima versione; gli altri sono già accettati dal modello. */
export const NUTRIENTI = [
  'energia_kcal', 'energia_kj', 'proteine', 'carboidrati', 'zuccheri', 'fibre', 'grassi',
  'saturi', 'monoinsaturi', 'polinsaturi', 'sodio',
  'calcio', 'ferro', 'magnesio', 'fosforo', 'potassio', 'zinco',
  'vitamina_a', 'vitamina_c', 'vitamina_d', 'vitamina_e', 'vitamina_b12', 'folati',
] as const

/* ---------- Ingredienti ---------- */

export const Categoria = z.object({ id: Id, nome: Testo })

export const IngredienteBase = z.object({
  id: Id,
  nome: Testo,
  nomi: z.object({
    inglese: Testo,
    originale: Testo.optional(),
    regionali: z.array(Testo).default([]),
  }),
  sinonimi: z.array(Testo).default([]),
  categoria: Id,
  descrizione: Testo,
  conservazione: Testo,
  /** Mesi 1–12 in Italia; null se non è un prodotto stagionale. */
  stagionalita: z.array(z.number().int().min(1).max(12)).nullable(),
})

/** Un valore non presente nella fonte è `assente`: non diventa mai zero. */
export const ValoreNutriente = z.discriminatedUnion('stato', [
  z.object({ stato: z.literal('valore'), valore: z.number().positive(), fonte: Testo.optional() }),
  z.object({ stato: z.literal('zero'), fonte: Testo.optional() }),
  z.object({ stato: z.literal('tracce'), fonte: Testo.optional() }),
  z.object({ stato: z.literal('assente') }),
])

export const ProfiloNutrienti = z.object({
  /** ID del dataset, descritto in docs/FONTI.md */
  fonte: Testo,
  idFonte: Testo,
  nomeFonte: Testo,
  valori: z.partialRecord(z.enum(NUTRIENTI), ValoreNutriente),
})

export const Equivalenza = z.object({
  unita: z.enum(UNITA).exclude(['g', 'kg', 'ml', 'l', 'qb']),
  grammi: z.number().positive(),
  /** Da dove viene il numero: serve a dichiarare la conversione "da tabella" o "stimata". */
  origine: z.enum(['da_tabella', 'stimata']),
  nota: Testo,
})

export const Forma = z.object({
  id: Id,
  base: Id,
  nome: Testo,
  /** Come si contano i pezzi: "1 uovo", "6 uova". */
  pezzo: z.object({ singolare: Testo, plurale: Testo }).optional(),
  /** g per ml */
  densita: z.object({ valore: z.number().positive(), nota: Testo }).nullable(),
  /** Frazione del peso lordo che si mangia; null se non nota. */
  parteEdibile: z.number().gt(0).max(1).nullable(),
  allergeni: z.object({
    verificati: z.boolean(),
    contiene: z.array(z.enum(ALLERGENI)),
    nota: Testo.optional(),
  }),
  equivalenze: z.array(Equivalenza).default([]),
  /** Collegamento alla fonte dei nutrienti. */
  collegamento: z.object({
    fonte: Testo,
    idFonte: Testo,
    corrispondenza: z.enum(['esatta', 'simile', 'da_rivedere']),
    nota: Testo.optional(),
  }).nullable(),
})

/* ---------- Cucine ---------- */

export const Cucina = z.object({
  id: Id,
  nome: Testo,
  /** Con la preposizione: "dalla Cina". */
  provenienza: Testo,
  continente: Testo,
  /** Vuoto per aree culturali che attraversano più Paesi. */
  paesi: z.array(Testo),
  descrizione: Testo,
})

export const Luogo = z.object({
  continente: Testo,
  paese: Testo.optional(),
  regione: Testo.optional(),
  localita: Testo.optional(),
  areaCulturale: Testo.optional(),
})

/* ---------- Ricette ---------- */

export const RigaIngrediente = z.object({
  id: Id,
  forma: Id,
  testoOriginale: Testo,
  quantita: z.number().positive().nullable(),
  unita: z.enum(UNITA),
  /** "tritato", "a cubetti di 2 cm" */
  preparazione: Testo.optional(),
  ruolo: z.enum(['indispensabile', 'facoltativo']),
  scala: z.enum(['lineare', 'a_pezzi', 'da_regolare', 'fisso']),
  peso: z.enum(['netto', 'lordo']),
  /** 1 = si mangia tutto; 0 = si scarta. */
  quotaConsumata: z.object({ valore: z.number().min(0).max(1), nota: Testo }).optional(),
  normalizzata: z.object({ valore: z.number().positive(), unita: z.enum(['g', 'ml']) }).nullable(),
  conversione: z.enum(['dichiarata', 'da_tabella', 'stimata']).nullable(),
  /** Mostrato vicino alla riga quando cambiano le porzioni. */
  avviso: Testo.optional(),
})

export const Passaggio = z.object({
  id: Id,
  titolo: Testo,
  fase: z.enum(['preparazione', 'cottura', 'assemblaggio']),
  /** Le quantità sono riferimenti: {{riga}} oppure {{riga|0.5}} per una parte. */
  testo: Testo,
  ingredienti: z.array(Id),
  /** In minuti. `attesa` = il cuoco è libero. */
  durata: z.object({
    minuti: z.number().positive(),
    finoA: z.number().positive().optional(),
    attesa: z.boolean(),
  }),
  temperatura: z.object({
    gradi: z.number(),
    dove: z.enum(['forno', 'olio', 'cuore', 'ambiente']),
  }).optional(),
  tecnica: z.enum(TECNICHE).optional(),
  attrezzatura: z.array(Testo).default([]),
  risultato: Testo,
})

export const Immagine = z.object({
  file: Testo,
  larghezza: z.number().int(),
  altezza: z.number().int(),
  alt: Testo,
  autore: Testo,
  licenza: z.enum(['CC0', 'Pubblico dominio', 'CC BY 2.0', 'CC BY 2.5', 'CC BY 3.0', 'CC BY 4.0',
    'CC BY-SA 2.0', 'CC BY-SA 2.5', 'CC BY-SA 3.0', 'CC BY-SA 4.0']),
  urlLicenza: z.url(),
  link: z.url(),
  modifiche: Testo,
})

export const Ricetta = z.object({
  id: Id,
  nome: Testo,
  nomeOriginale: z.object({
    testo: Testo,
    lingua: z.string().regex(/^[a-z]{2,3}(-[A-Za-z]+)*$/),
    traslitterazione: Testo.optional(),
  }).nullable(),
  nomiAlternativi: z.array(Testo).default([]),
  descrizione: Testo,
  portate: z.array(z.enum(PORTATE)).min(1),
  sottocategorie: z.array(Testo).default([]),
  porzioni: z.number().int().positive(),
  tempi: z.object({
    preparazione: z.number().min(0),
    cottura: z.number().min(0),
    attesa: z.number().min(0),
    totale: z.number().positive(),
  }),
  difficolta: z.enum(['facile', 'media', 'impegnativa']),
  tecniche: z.array(z.enum(TECNICHE)).min(1),
  origini: z.array(Luogo).min(1),
  notaOrigine: Testo.optional(),
  cucine: z.array(Id).min(1),
  gruppi: z.array(z.object({ nome: Testo.nullable(), righe: z.array(RigaIngrediente).min(1) })).min(1),
  passaggi: z.array(Passaggio).min(1),
  /**
   * Peso del prodotto finito in g. `somma_ingredienti` vale solo per ricette senza cottura né scarti,
   * dove il peso finale è la somma degli ingredienti. Negli altri casi null finché nessuno lo pesa.
   */
  resa: z.object({ grammi: z.number().positive(), origine: z.enum(['pesata', 'somma_ingredienti']) }).nullable(),
  /** Avviso quando le porzioni cambiano molto (teglia, padella, tempi). */
  notaPorzioni: Testo,
  note: z.array(Testo).default([]),
  sicurezza: z.array(Testo).default([]),
  fonte: z.object({
    /** `personale` è solo per le ricette sul dispositivo: nel catalogo è un errore. */
    tipo: z.enum(['originale_ai', 'licenza_aperta', 'personale']),
    descrizione: Testo,
    link: z.url().optional(),
  }),
  autore: Testo,
  licenza: Testo,
  stato: z.enum(['bozza', 'da_provare', 'provata']),
  creata: Data,
  immagine: Immagine.nullable(),
  /** Illustrazione usata quando manca la foto; la sintassi è in src/logica/disegno.ts. */
  disegno: Testo.optional(),
})

/** Solo indirizzi web normali: un file ricevuto non deve poter portare link di altro tipo. */
const Web = z.url({ protocol: /^https?$/ })

/** Ricetta scritta dalla persona: può essere meno completa di quelle del catalogo. */
export const RicettaPersonale = Ricetta.extend({
  id: z.string().regex(/^mia-[a-z0-9-]{4,40}$/),
  descrizione: z.string(),
  tecniche: z.array(z.enum(TECNICHE)),
  origini: z.array(Luogo),
  cucine: z.array(Id),
  tempi: z.object({ preparazione: z.number().min(0), cottura: z.number().min(0), attesa: z.number().min(0), totale: z.number().min(0) }),
  passaggi: z.array(Passaggio.extend({
    risultato: z.string(),
    durata: z.object({ minuti: z.number().min(0), finoA: z.number().positive().optional(), attesa: z.boolean() }),
  })).min(1),
  fonte: z.object({ tipo: z.enum(['originale_ai', 'licenza_aperta', 'personale']), descrizione: Testo, link: Web.optional() }),
  immagine: Immagine.extend({ file: z.string().regex(/^foto\/[a-z0-9-]+\.webp$/), urlLicenza: Web, link: Web }).nullable(),
})
export const FormaCompletaSchema = Forma.extend({ categoria: Testo, nutrienti: ProfiloNutrienti.nullable() })
export const SchedaPersonale = z.object({
  ricetta: RicettaPersonale, forme: z.record(Id, FormaCompletaSchema), cucine: z.array(Cucina),
})

export type Categoria = z.infer<typeof Categoria>
export type IngredienteBase = z.infer<typeof IngredienteBase>
export type Forma = z.infer<typeof Forma>
export type ValoreNutriente = z.infer<typeof ValoreNutriente>
export type ProfiloNutrienti = z.infer<typeof ProfiloNutrienti>
export type Cucina = z.infer<typeof Cucina>
export type RigaIngrediente = z.infer<typeof RigaIngrediente>
export type Passaggio = z.infer<typeof Passaggio>
export type Ricetta = z.infer<typeof Ricetta>
export type Immagine = z.infer<typeof Immagine>
export type Unita = (typeof UNITA)[number]
export type Nutriente = (typeof NUTRIENTI)[number]
export type Allergene = (typeof ALLERGENI)[number]
export type Portata = (typeof PORTATE)[number]
export type Tecnica = (typeof TECNICHE)[number]

/* ---------- Dati generati per l'app ---------- */

/** Riga dell'indice: l'unica cosa caricata all'avvio. */
export type VoceIndice = Pick<Ricetta,
  'id' | 'nome' | 'nomeOriginale' | 'nomiAlternativi' | 'descrizione' | 'portate' | 'cucine' |
  'tempi' | 'difficolta' | 'tecniche' | 'porzioni' | 'stato' | 'immagine' | 'disegno'> & {
  /** Nomi di ingredienti e sinonimi, per la ricerca. */
  ingredienti: string[]
  /** Paesi di origine. */
  paesi: string[]
  /** Ingredienti diversi, acqua esclusa. */
  numeroIngredienti: number
  /** Per porzione: kcal, proteine, carboidrati, grassi, fibre. Assente se i valori sono incompleti: così non entrano nei filtri. */
  valori?: [number, number, number, number, number]
  /** Forme usate, senza l'acqua. */
  forme: string[]
  /** Forme che compaiono solo come facoltative. */
  facoltative: string[]
  /** Cambia quando cambia la scheda: la copia salvata sul telefono non resta vecchia. */
  versione: string
}

/** Catalogo degli ingredienti, caricato quando serve. */
export type CatalogoIngredienti = { categorie: Categoria[]; basi: IngredienteBase[]; forme: Omit<FormaCompleta, 'nutrienti'>[] }
/** Profili nutrizionali per ID di forma. */
export type CatalogoNutrienti = Record<string, ProfiloNutrienti>
/** Quello che serve per usare l'app senza rete: percorsi relativi e byte. */
export type ElencoFile = { schede: [string, number][]; foto: [string, number][]; dati: [string, number][] }

/** `categorie`: serve alla spesa. `dati`: versione dei file caricati solo quando servono. */
export type Indice = { cucine: Cucina[]; categorie: Categoria[]; ricette: VoceIndice[]; dati: Record<'ingredienti' | 'nutrienti', string> }

export type FormaCompleta = Forma & { categoria: string; nutrienti: ProfiloNutrienti | null }

/** Scheda completa: la ricetta con le sole forme che usa. */
export type SchedaRicetta = { ricetta: Ricetta; forme: Record<string, FormaCompleta>; cucine: Cucina[] }
