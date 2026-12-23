/** Legge e controlla il catalogo. Usato dalla validazione, dalla generazione dei dati e dai test. */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'zod'
import { Categoria, Cucina, Forma, IngredienteBase, ProfiloNutrienti, Ricetta } from '../src/modello/schema.ts'
import type { FormaCompleta } from '../src/modello/schema.ts'
import { riferimenti, righeRicetta } from '../src/logica/testo.ts'
import { inGrammi } from '../src/logica/unita.ts'
import { leggiDisegno } from '../src/logica/disegno.ts'

export const RADICE = join(import.meta.dirname, '..')
const leggi = (p: string): unknown => JSON.parse(readFileSync(join(RADICE, 'catalogo', p), 'utf8'))

export function caricaCatalogo() {
  const errori: string[] = []
  const avvisi: string[] = []

  function valida<T extends z.ZodType>(schema: T, dati: unknown, dove: string): z.output<T> | null {
    const r = schema.safeParse(dati)
    if (r.success) return r.data
    for (const i of r.error.issues) errori.push(`${dove}: ${i.path.join('.')} — ${i.message}`)
    return null
  }

  const categorie = valida(z.array(Categoria), leggi('categorie.json'), 'categorie') ?? []
  const cucine = valida(z.array(Cucina), leggi('cucine.json'), 'cucine') ?? []
  const basi = valida(z.array(IngredienteBase), leggi('ingredienti.json'), 'ingredienti') ?? []
  const forme = valida(z.array(Forma), leggi('forme.json'), 'forme') ?? []

  const profili = new Map<string, ProfiloNutrienti>()
  const cartella = join(RADICE, 'catalogo', 'nutrienti')
  for (const f of existsSync(cartella) ? readdirSync(cartella).filter((x) => x.endsWith('.json')) : []) {
    for (const p of valida(z.array(ProfiloNutrienti), leggi(`nutrienti/${f}`), f) ?? []) profili.set(`${p.fonte}:${p.idFonte}`, p)
  }

  const ricette: Ricetta[] = []
  for (const f of readdirSync(join(RADICE, 'catalogo', 'ricette')).sort()) {
    const r = valida(Ricetta, leggi(`ricette/${f}`), `ricette/${f}`)
    if (!r) continue
    if (`${r.id}.json` !== f) errori.push(`${f}: il nome del file deve essere uguale all'ID`)
    ricette.push(r)
  }

  for (const [nome, elenco] of Object.entries({ categorie, cucine, basi, forme, ricette })) {
    const visti = new Set<string>()
    for (const { id } of elenco as { id: string }[]) {
      if (visti.has(id)) errori.push(`${nome}: ID ripetuto "${id}"`)
      visti.add(id)
    }
  }

  const idCategorie = new Set(categorie.map((c) => c.id))
  for (const b of basi) if (!idCategorie.has(b.categoria)) errori.push(`${b.id}: categoria sconosciuta "${b.categoria}"`)

  const categoriaDi = new Map(basi.map((b) => [b.id, b.categoria]))
  const idBasi = new Set(basi.map((b) => b.id))
  const complete: Record<string, FormaCompleta> = {}
  for (const f of forme) {
    if (!idBasi.has(f.base)) errori.push(`${f.id}: ingrediente base sconosciuto "${f.base}"`)
    let nutrienti: ProfiloNutrienti | null = null
    if (f.collegamento) {
      nutrienti = profili.get(`${f.collegamento.fonte}:${f.collegamento.idFonte}`) ?? null
      if (!nutrienti) errori.push(`${f.id}: profilo ${f.collegamento.fonte}:${f.collegamento.idFonte} non trovato`)
      if (f.collegamento.corrispondenza !== 'esatta' && !f.collegamento.nota) errori.push(`${f.id}: spiega perché la corrispondenza è "${f.collegamento.corrispondenza}"`)
    } else avvisi.push(`${f.id}: nessun collegamento ai valori nutrizionali`)
    complete[f.id] = { ...f, categoria: categoriaDi.get(f.base) ?? 'altro', nutrienti }
  }

  const idCucine = new Set(cucine.map((c) => c.id))
  for (const r of ricette) controllaRicetta(r, complete, idCucine, errori, avvisi)
  return { categorie, cucine, basi, forme: complete, ricette, errori, avvisi }
}

export function controllaRicetta(
  r: Ricetta, forme: Record<string, FormaCompleta>, cucine: Set<string>, errori: string[], avvisi: string[],
) {
  const err = (m: string) => errori.push(`${r.id}: ${m}`)
  const righe = righeRicetta(r)
  const idRighe = new Set(righe.map((x) => x.id))
  if (idRighe.size !== righe.length) err('ID di riga ripetuto')
  if (new Set(r.passaggi.map((p) => p.id)).size !== r.passaggi.length) err('ID di passaggio ripetuto')
  for (const c of r.cucine) if (!cucine.has(c)) err(`cucina sconosciuta "${c}"`)

  // Ingredienti collegati e usati
  const usati = new Set<string>()
  for (const p of r.passaggi) {
    for (const x of p.ingredienti) {
      if (!idRighe.has(x)) err(`passaggio "${p.id}": riga sconosciuta "${x}"`)
      usati.add(x)
    }
    for (const x of riferimenti(p.testo)) {
      if (!p.ingredienti.includes(x)) err(`passaggio "${p.id}": "${x}" è nel testo ma non tra gli ingredienti`)
    }
    // Le quantità vanno scritte come riferimenti, non a mano.
    if (/\d\s?(g|kg|ml|l|uova)\b/.test(p.testo.replace(/\{\{[^}]+\}\}/g, ''))) err(`passaggio "${p.id}": quantità scritta a mano`)
    if (p.tecnica && !r.tecniche.includes(p.tecnica) ) avvisi.push(`${r.id}: tecnica "${p.tecnica}" usata ma non elencata`)
  }

  let pesoConsumato = 0
  for (const x of righe) {
    if (!usati.has(x.id)) err(`"${x.id}" non è usato in nessun passaggio`)
    const forma = forme[x.forma]
    if (!forma) { err(`forma sconosciuta "${x.forma}"`); continue }
    if ((x.quantita === null) !== (x.unita === 'qb')) err(`"${x.id}": quantità assente solo con "q.b."`)
    if (x.unita === 'pezzo' && !forma.pezzo) err(`"${x.id}": manca il nome del pezzo per "${x.forma}"`)
    if (x.quantita === null) continue
    const peso = inGrammi(x.quantita, x.unita, forma)
    if (!peso && x.quotaConsumata?.valore !== 0) avvisi.push(`${r.id}: "${x.id}" non convertibile in grammi`)
    pesoConsumato += (peso?.grammi ?? x.normalizzata?.valore ?? 0) * (x.quotaConsumata?.valore ?? 1)
    if (['sale-fino', 'sale-grosso'].includes(x.forma) && peso && (peso.grammi * (x.quotaConsumata?.valore ?? 1)) / r.porzioni > 4) err('più di 4 g di sale per porzione')
  }
  const perPorzione = pesoConsumato / r.porzioni
  if (perPorzione < 20 || perPorzione > 900) err(`quantità per porzione poco plausibile (${Math.round(perPorzione)} g)`)

  // Tempi coerenti con i passaggi
  const t = r.tempi
  if (t.preparazione + t.cottura + t.attesa !== t.totale) err('il tempo totale non è la somma delle parti')
  const somma = (f: (p: Ricetta['passaggi'][number]) => boolean) => r.passaggi.filter(f)
    .reduce((s, p) => s + (p.durata.minuti + (p.durata.finoA ?? p.durata.minuti)) / 2, 0)
  const parti = {
    preparazione: somma((p) => !p.durata.attesa && p.fase !== 'cottura'),
    cottura: somma((p) => !p.durata.attesa && p.fase === 'cottura'),
    attesa: somma((p) => p.durata.attesa),
  }
  for (const [k, v] of Object.entries(parti)) {
    const dichiarato = t[k as keyof typeof parti]
    if (Math.abs(v - dichiarato) > Math.max(5, dichiarato * 0.2)) err(`${k}: dichiarati ${dichiarato} min, i passaggi ne sommano ${v}`)
  }
  if (r.fonte.tipo === 'personale') err('una ricetta personale non può stare nel catalogo')
  if (r.fonte.tipo === 'licenza_aperta' && !r.fonte.link) err('una ricetta con licenza aperta richiede il link')
  if (r.disegno) try { leggiDisegno(r.disegno) } catch (e) { err((e as Error).message) }
  if (!r.sicurezza.length && r.tecniche.includes('frittura_profonda')) err('una frittura profonda richiede note di sicurezza')

  // Peso finale ricavato dagli ingredienti: solo se non si cuoce e non si scarta nulla
  if (r.resa?.origine === 'somma_ingredienti') {
    if (r.passaggi.some((p) => p.fase === 'cottura' && !p.durata.attesa)) err('la resa non può essere la somma degli ingredienti: la ricetta si cuoce')
    let somma = 0
    for (const x of righe) if (x.quantita !== null) {
      const peso = forme[x.forma] && inGrammi(x.quantita, x.unita, forme[x.forma]!)
      if (!peso) err(`resa: "${x.id}" non è convertibile in grammi`)
      somma += (peso?.grammi ?? 0) * (x.quotaConsumata?.valore ?? 1)
    }
    if (Math.abs(somma - r.resa.grammi) > 1) err(`resa ${r.resa.grammi} g, ma gli ingredienti pesano ${Math.round(somma)} g`)
  }
  if (r.immagine) {
    const foto = join(RADICE, 'public', r.immagine.file)
    if (!r.immagine.file.startsWith('foto/')) err('le foto devono stare in public/foto')
    else if (!existsSync(foto)) err(`manca il file ${r.immagine.file}`)
    else if (statSync(foto).size > 150_000) err(`${r.immagine.file} supera 150 KB`)
  }
}
