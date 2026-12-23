/** Scrive docs/CORRISPONDENZE.md: collegamenti ai dati nutrizionali, stime e crediti delle foto, dal catalogo. */
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { caricaCatalogo, RADICE } from './catalogo.ts'
import { righeRicetta } from '../src/logica/testo.ts'

const c = caricaCatalogo()
const forme = Object.values(c.forme).sort((a, b) => a.id.localeCompare(b.id))
const usate = new Map<string, string[]>()
for (const r of c.ricette) for (const x of new Set(righeRicetta(r).map((y) => y.forma))) usate.set(x, [...(usate.get(x) ?? []), r.nome])
const cella = (s: string) => s.replaceAll('|', '\\|')
const tabella = (testa: string[], righe: string[][]) =>
  [`| ${testa.join(' | ')} |`, `|${testa.map(() => ' --- ').join('|')}|`, ...righe.map((r) => `| ${r.map(cella).join(' | ')} |`)].join('\n')
const collegate = (tipo: string) => forme.filter((f) => f.collegamento?.corrispondenza === tipo)
const voce = (f: (typeof forme)[number]) => [f.nome, `${f.nutrienti?.nomeFonte ?? ''} (${f.collegamento?.idFonte ?? ''})`]
const senza = forme.filter((f) => !f.collegamento)

writeFileSync(join(RADICE, 'docs', 'CORRISPONDENZE.md'), `# Corrispondenze, stime e crediti

Generato da \`node script/elenca-fonti.ts\`: non modificarlo a mano.

${forme.length} forme: ${collegate('esatta').length} esatte, ${collegate('simile').length} simili, ${collegate('da_rivedere').length} da rivedere, ${senza.length} senza collegamento.

## Da controllare: alimento simile, non identico

${tabella(['Forma', 'Voce nella fonte', 'Perché', 'Usata in'], [...collegate('da_rivedere'), ...collegate('simile')].map((f) => [...voce(f), f.collegamento?.nota ?? '', (usate.get(f.id) ?? []).join(', ')]))}

## Senza collegamento

Nessuna voce adatta: il valore resta assente, non zero.

${tabella(['Forma', 'Usata in'], senza.map((f) => [f.nome, (usate.get(f.id) ?? []).join(', ')]))}

## Quota consumata stimata

Stime del progetto, non dati di una fonte. L'app le dichiara.

${tabella(['Ricetta', 'Ingrediente', 'Quota', 'Nota'], c.ricette.flatMap((r) => righeRicetta(r).filter((x) => x.quotaConsumata && x.quotaConsumata.valore > 0).map((x) => [r.nome, c.forme[x.forma]!.nome, `${Math.round(x.quotaConsumata!.valore * 100)}%`, x.quotaConsumata!.nota])))}

## Foto

${tabella(['Ricetta', 'Autore', 'Licenza', 'Pagina', 'Modifiche'], c.ricette.filter((r) => r.immagine).map((r) => [r.nome, r.immagine!.autore, r.immagine!.licenza, `<${r.immagine!.link}>`, r.immagine!.modifiche]))}

## Corrispondenze esatte

${tabella(['Forma', 'Voce nella fonte'], collegate('esatta').map(voce))}
`)
console.log('docs/CORRISPONDENZE.md aggiornato')
