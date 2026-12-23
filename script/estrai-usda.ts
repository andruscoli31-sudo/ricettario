/**
 * Estrae dal dataset USDA SR Legacy i soli alimenti collegati in catalogo/forme.json.
 *
 * Uso: scarica FoodData_Central_sr_legacy_food_csv_2018-04.zip da https://fdc.nal.usda.gov/download-datasets,
 * estrai i CSV in .scarico/usda/estratto (cartella ignorata da Git), poi: node script/estrai-usda.ts
 */
import { createReadStream, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import { carboidratiDisponibili } from '../src/logica/nutrienti.ts'
import type { Forma, Nutriente, ProfiloNutrienti, ValoreNutriente } from '../src/modello/schema.ts'

const RADICE = join(import.meta.dirname, '..')
const CSV = process.argv[2] ?? join(RADICE, '.scarico', 'usda', 'estratto')
export const FONTE = 'usda-sr-legacy'

/** ID dei nutrienti in nutrient.csv, con l'unità della fonte. */
const ID: Record<string, Nutriente> = {
  1008: 'energia_kcal', 1062: 'energia_kj', 1003: 'proteine', 2000: 'zuccheri', 1079: 'fibre', 1004: 'grassi',
  1258: 'saturi', 1292: 'monoinsaturi', 1293: 'polinsaturi', 1093: 'sodio',
  1087: 'calcio', 1089: 'ferro', 1090: 'magnesio', 1091: 'fosforo', 1092: 'potassio', 1095: 'zinco',
  1106: 'vitamina_a', 1162: 'vitamina_c', 1114: 'vitamina_d', 1109: 'vitamina_e', 1178: 'vitamina_b12', 1177: 'folati',
}
const CARBOIDRATI_PER_DIFFERENZA = '1005'

function campi(riga: string): string[] {
  return [...riga.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map((m) => (m[1] ?? m[2] ?? '').replaceAll('""', '"'))
}
async function* leggi(file: string) {
  for await (const r of createInterface({ input: createReadStream(join(CSV, file)), crlfDelay: Infinity })) yield campi(r)
}

const forme = JSON.parse(readFileSync(join(RADICE, 'catalogo', 'forme.json'), 'utf8')) as Forma[]
const servono = new Set(forme.flatMap((f) => (f.collegamento?.fonte === FONTE ? [f.collegamento.idFonte] : [])))
const nomi = new Map<string, string>()
const valori = new Map<string, Map<string, number>>()

for await (const c of leggi('food.csv')) if (servono.has(c[0]!)) nomi.set(c[0]!, c[2]!)
for await (const c of leggi('food_nutrient.csv')) {
  if (!servono.has(c[1]!)) continue
  const v = valori.get(c[1]!) ?? new Map<string, number>()
  valori.set(c[1]!, v)
  if (c[3] !== '') v.set(c[2]!, Number(c[3]))
}

const stato = (n: number | null | undefined): ValoreNutriente =>
  n === null || n === undefined ? { stato: 'assente' } : n > 0 ? { stato: 'valore', valore: n } : { stato: 'zero' }

const profili: ProfiloNutrienti[] = [...servono].sort().map((id) => {
  const nome = nomi.get(id), v = valori.get(id)
  if (!nome || !v) throw new Error(`Alimento USDA ${id} non trovato`)
  const uscita: ProfiloNutrienti['valori'] = {}
  for (const [idNutriente, n] of Object.entries(ID)) uscita[n] = stato(v.get(idNutriente))
  // kJ: se manca si ricava dalle kcal (1 kcal = 4,184 kJ).
  if (uscita.energia_kj?.stato === 'assente' && v.has('1008')) uscita.energia_kj = stato(Math.round(v.get('1008')! * 4.184))
  uscita.carboidrati = stato(carboidratiDisponibili(v.get(CARBOIDRATI_PER_DIFFERENZA) ?? null, v.get('1079') ?? null))
  return { fonte: FONTE, idFonte: id, nomeFonte: nome, valori: uscita }
})
writeFileSync(join(RADICE, 'catalogo', 'nutrienti', `${FONTE}.json`), JSON.stringify(profili, null, 1) + '\n')
console.log(`${profili.length} alimenti estratti`)
