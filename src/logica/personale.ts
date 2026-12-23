/** Ricette personali: dalla scheda del modulo alla ricetta completa e ritorno. */
import type { FormaCompleta, Portata, Ricetta, RigaIngrediente, SchedaRicetta, Unita, VoceIndice } from '../modello/schema.ts'
import { valoriPerFiltri } from './nutrienti.ts'
import { righeRicetta } from './testo.ts'
import { inGrammi, normalizza } from './unita.ts'

export type RigaBozza = {
  chiave: string
  /** Forma del catalogo; null = ingrediente scritto a mano. */
  forma: string | null
  nome: string
  quantita: string
  unita: Unita
  preparazione: string
  facoltativo: boolean
}
export type PassoBozza = { chiave: string; titolo: string; testo: string; minuti: string; attesa: boolean; fase: 'preparazione' | 'cottura' | 'assemblaggio' }
export type Bozza = {
  id: string
  nome: string
  descrizione: string
  porzioni: string
  portata: Portata
  cucina: string
  difficolta: Ricetta['difficolta']
  righe: RigaBozza[]
  passi: PassoBozza[]
  note: string
  /** La ricetta di partenza: conserva quello che il modulo non mostra. */
  origine: SchedaRicetta | null
}

export const PREFISSO = 'mia-'
export const ePersonale = (id: string) => id.startsWith(PREFISSO)
export const nuovoId = () => PREFISSO + crypto.randomUUID().slice(0, 13)
const chiave = () => crypto.randomUUID().slice(0, 8)

export const rigaVuota = (): RigaBozza => ({ chiave: chiave(), forma: null, nome: '', quantita: '', unita: 'g', preparazione: '', facoltativo: false })
export const passoVuoto = (): PassoBozza => ({ chiave: chiave(), titolo: '', testo: '', minuti: '', attesa: false, fase: 'preparazione' })
export const bozzaVuota = (): Bozza => ({
  id: nuovoId(), nome: '', descrizione: '', porzioni: '4', portata: 'primo', cucina: '', difficolta: 'facile', righe: [rigaVuota()], passi: [passoVuoto()], note: '', origine: null,
})

const leggiNumero = (s: string): number | null => {
  const n = Number(s.trim().replace(',', '.'))
  return s.trim() && Number.isFinite(n) && n > 0 ? n : null
}
const semplice = (s: string) => s.trim().toLowerCase()

/** Nomi usati tra graffe nel testo dei passaggi: se due righe hanno lo stesso nome, la seconda diventa "sale 2". */
export function nomiRiferimento(righe: { nome: string }[]): string[] {
  const visti = new Map<string, number>()
  return righe.map((r) => {
    const n = r.nome.trim(), k = semplice(n), volte = (visti.get(k) ?? 0) + 1
    visti.set(k, volte)
    return volte > 1 ? `${n} ${volte}` : n
  })
}

/** Dalla ricetta al modulo: {{ceci|0.5}} diventa {ceci secchi|0.5}. */
export function aBozza(scheda: SchedaRicetta, copia: boolean): Bozza {
  const r = scheda.ricetta
  const originali = righeRicetta(r)
  const righe: RigaBozza[] = originali.map((x) => ({
    chiave: x.id, forma: x.forma.startsWith(PREFISSO) ? null : x.forma, nome: scheda.forme[x.forma]!.nome, quantita: x.quantita === null ? '' : String(x.quantita).replace('.', ','),
    unita: x.unita, preparazione: x.preparazione ?? '', facoltativo: x.ruolo === 'facoltativo',
  }))
  const nomi = nomiRiferimento(righe)
  return {
    id: copia ? nuovoId() : r.id, nome: copia ? `${r.nome}, la mia versione` : r.nome, descrizione: r.descrizione, porzioni: String(r.porzioni),
    portata: r.portate[0]!, cucina: r.cucine[0] ?? '', difficolta: r.difficolta, righe,
    passi: r.passaggi.map((p) => ({
      chiave: p.id, titolo: p.titolo, minuti: String(p.durata.minuti), attesa: p.durata.attesa, fase: p.fase,
      testo: p.testo.replace(/\{\{([a-z0-9-]+)(\|[\d.]+)?\}\}/g, (_, id: string, parte = '') => `{${nomi[originali.findIndex((x) => x.id === id)] ?? id}${parte}}`),
    })),
    note: r.note.join('\n'), origine: scheda,
  }
}

export type Errori = { nome?: string; porzioni?: string; righe?: string; passi?: string }

/** Che cosa manca prima di salvare. */
export function controlla(b: Bozza): Errori {
  const e: Errori = {}
  if (!b.nome.trim()) e.nome = 'Scrivi il nome della ricetta.'
  const porzioni = leggiNumero(b.porzioni)
  if (!porzioni || !Number.isInteger(porzioni) || porzioni > 99) e.porzioni = 'Le porzioni devono essere un numero intero da 1 a 99.'
  const righe = b.righe.filter((r) => r.nome.trim())
  if (!righe.length) e.righe = 'Serve almeno un ingrediente.'
  const sbagliata = righe.find((r) => r.quantita.trim() && leggiNumero(r.quantita) === null)
  if (sbagliata) e.righe = `Controlla la quantità di ${sbagliata.nome}: deve essere un numero. Se è "quanto basta", lasciala vuota.`
  const passi = b.passi.filter((p) => p.testo.trim())
  if (!passi.length) e.passi = 'Serve almeno un passaggio.'
  const nomi = nomiRiferimento(righe).map(semplice)
  for (const p of passi) for (const m of p.testo.matchAll(/\{([^{}|]*)(\|[^{}]*)?\}/g)) {
    if (!nomi.includes(semplice(m[1]!))) e.passi = `Nel testo c’è {${m[1]}}, che non è tra gli ingredienti.`
    if (m[2] && !/^\|0?\.\d+$/.test(m[2])) e.passi = `La parte in {${m[1]}${m[2]}} deve essere tra 0 e 1, per esempio {${m[1]}|0.5} per metà.`
  }
  return e
}

const FORMA_LIBERA = (id: string, nome: string): FormaCompleta => ({
  id, base: id, nome, categoria: 'altro', densita: null, parteEdibile: null, allergeni: { verificati: false, contiene: [] }, equivalenze: [], collegamento: null, nutrienti: null,
})

/** Piatto disegnato per la portata, quando non c'è una foto. */
const DISEGNO: Partial<Record<Portata, string>> = {
  bevanda: 'bicchiere:#dfe8ea:#f2a65a|ricciolo#f7c48a@.6|palline#ffffff*6@.7|foglie#3c9a4a*4',
  dolce: 'piatto:#e9d6d0:#ffffff|cerchio#c98a4b/#f0c894@.62|cerchio#f7e3c4@.4|palline#c0283a*7@.7|foglie#3c9a4a*4',
  pane_e_forno: 'tagliere:#a8703f:#c48b56|rotolo#d79a4e/#f0c98a|punti#8a5320*20',
  salsa_e_condimento: 'ciotola:#c9b79c:#c8553d|salsa#d8694f|ricciolo#f0a088|foglie#3c8a3a*6',
  insalata: 'ciotola:#c8b48c:#e9f0d6|foglie#5aa845/#c7e59a*42@1.6|spicchi#e2382c*5|anelli#b05a8c*6',
}
const COMUNE = 'piatto:#d9d2c5:#fffaf2|salsa#e0a65a@.8|pezzi#c97b3c*6@.9|foglie#3c8a3a*10|punti#8a4a1c*16'

/** Dal modulo alla ricetta. Chiamare solo se `controlla` non dà errori. */
export function daBozza(b: Bozza, catalogo: Record<string, FormaCompleta>, oggi: string): SchedaRicetta {
  const vecchie = new Map(b.origine ? righeRicetta(b.origine.ricetta).map((r) => [r.id, r]) : [])
  const vecchiPassi = new Map(b.origine?.ricetta.passaggi.map((p) => [p.id, p]))
  const forme: Record<string, FormaCompleta> = {}
  const bozze = b.righe.filter((r) => r.nome.trim())
  const nomi = nomiRiferimento(bozze).map(semplice)
  const righe = bozze.map((x): RigaIngrediente => {
    const nome = x.nome.trim()
    const nota = x.forma ? catalogo[x.forma] ?? b.origine?.forme[x.forma] : undefined
    const forma = nota ?? FORMA_LIBERA(`${PREFISSO}${semplice(nome).normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || x.chiave}`, nome)
    forme[forma.id] = forma
    const quantita = x.unita === 'qb' ? null : leggiNumero(x.quantita)
    const unita: Unita = quantita === null ? 'qb' : x.unita
    const v = vecchie.get(x.chiave)
    const uguale = v?.forma === forma.id
    const { quotaConsumata, avviso } = v && uguale ? v : {}
    return {
      id: x.chiave, forma: forma.id, testoOriginale: [quantita === null ? 'q.b.' : `${x.quantita.trim()} ${unita === 'pezzo' ? '' : unita}`.trim(), nome].join(' '),
      quantita, unita, ...(x.preparazione.trim() ? { preparazione: x.preparazione.trim() } : {}),
      ruolo: x.facoltativo ? 'facoltativo' : 'indispensabile',
      scala: uguale ? v!.scala : ['pezzo', 'spicchio', 'rametto'].includes(unita) ? 'a_pezzi' : 'lineare', peso: 'netto',
      ...(quotaConsumata ? { quotaConsumata } : {}), ...(avviso ? { avviso } : {}),
      normalizzata: quantita === null ? null : normalizza(quantita, unita),
      conversione: quantita === null ? null : inGrammi(quantita, unita, forma)?.conversione ?? null,
    }
  })
  const passaggi = b.passi.filter((p) => p.testo.trim()).map((p, i): Ricetta['passaggi'][number] => {
    const usate = new Set<string>()
    const testo = p.testo.trim().replace(/\{([^{}|]*)(\|0?\.\d+)?\}/g, (_, n: string, parte = '') => {
      const id = righe[nomi.indexOf(semplice(n))]!.id
      usate.add(id)
      return `{{${id}${parte}}}`
    })
    const v = vecchiPassi.get(p.chiave)
    for (const id of v?.ingredienti ?? []) if (righe.some((r) => r.id === id)) usate.add(id)
    const minuti = leggiNumero(p.minuti) ?? 0
    return {
      id: p.chiave, titolo: p.titolo.trim() || `Passaggio ${i + 1}`, fase: p.fase, testo, ingredienti: [...usate], durata: { minuti, attesa: p.attesa },
      ...(v?.temperatura && v.testo === testo ? { temperatura: v.temperatura } : {}), attrezzatura: v?.attrezzatura ?? [], risultato: v?.risultato ?? '',
    }
  })
  const minuti = (f: (p: Ricetta['passaggi'][number]) => boolean) => passaggi.filter(f).reduce((s, p) => s + p.durata.minuti, 0)
  const tempi = {
    preparazione: minuti((p) => !p.durata.attesa && p.fase !== 'cottura'), cottura: minuti((p) => !p.durata.attesa && p.fase === 'cottura'), attesa: minuti((p) => p.durata.attesa),
  }
  const o = b.origine?.ricetta
  const daCatalogo = o && !ePersonale(o.id)
  return {
    forme, cucine: [],
    ricetta: {
      id: b.id, nome: b.nome.trim(), nomeOriginale: o?.nomeOriginale ?? null, nomiAlternativi: o?.nomiAlternativi ?? [], descrizione: b.descrizione.trim(),
      portate: o?.portate.includes(b.portata) ? o.portate : [b.portata], sottocategorie: o?.sottocategorie ?? [], porzioni: leggiNumero(b.porzioni)!,
      tempi: { ...tempi, totale: tempi.preparazione + tempi.cottura + tempi.attesa }, difficolta: b.difficolta, tecniche: o?.tecniche ?? [],
      origini: o?.origini ?? [], ...(o?.notaOrigine ? { notaOrigine: o.notaOrigine } : {}), cucine: b.cucina ? [b.cucina] : [],
      gruppi: gruppiDa(o, righe), passaggi, resa: null,
      notaPorzioni: o?.notaPorzioni ?? 'Controlla teglia, padella e tempi quando cambi molto le porzioni.',
      note: b.note.split('\n').map((x) => x.trim()).filter(Boolean), sicurezza: o?.sicurezza ?? [],
      fonte: daCatalogo ? { tipo: 'personale', descrizione: `Versione personale di "${o.nome}", dal catalogo` } : o?.fonte ?? { tipo: 'personale', descrizione: 'Ricetta personale' },
      autore: daCatalogo ? `Tu, da un testo di ${o.autore}` : o?.autore ?? 'Tu', licenza: o?.licenza ?? 'Uso personale', stato: o && !daCatalogo ? o.stato : 'da_provare', creata: o && !daCatalogo ? o.creata : oggi,
      immagine: o?.immagine ?? null, disegno: o?.disegno ?? DISEGNO[b.portata] ?? COMUNE,
    },
  }
}

/** I gruppi dell'originale restano; le righe nuove vanno nell'ultimo gruppo. */
function gruppiDa(o: Ricetta | undefined, righe: RigaIngrediente[]): Ricetta['gruppi'] {
  const gruppi = (o?.gruppi ?? [{ nome: null, righe: [] as RigaIngrediente[] }]).map((g) => ({ nome: g.nome, ids: g.righe.map((r) => r.id), righe: [] as RigaIngrediente[] }))
  for (const r of righe) (gruppi.find((g) => g.ids.includes(r.id)) ?? gruppi.at(-1)!).righe.push(r)
  return gruppi.filter((g) => g.righe.length).map(({ nome, righe: rr }) => ({ nome, righe: rr }))
}

/** La riga dell'elenco per una ricetta personale: stessa forma di quelle del catalogo. */
export function voceDa(s: SchedaRicetta): VoceIndice {
  const r = s.ricetta
  const righe = righeRicetta(r).filter((x) => x.forma !== 'acqua-potabile')
  const forme = [...new Set(righe.map((x) => x.forma))]
  return {
    id: r.id, nome: r.nome, nomeOriginale: r.nomeOriginale, nomiAlternativi: r.nomiAlternativi, descrizione: r.descrizione, portate: r.portate, cucine: r.cucine,
    paesi: [], tempi: r.tempi, difficolta: r.difficolta, tecniche: r.tecniche, porzioni: r.porzioni, stato: r.stato, immagine: r.immagine,
    ...(r.disegno ? { disegno: r.disegno } : {}), ingredienti: forme.map((f) => s.forme[f]!.nome), numeroIngredienti: forme.length, forme,
    facoltative: forme.filter((f) => righe.every((x) => x.forma !== f || x.ruolo === 'facoltativo')), versione: '', ...valoriPerFiltri(r, s.forme),
  }
}
