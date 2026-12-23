/**
 * Foto da Wikimedia Commons, con autore e licenza letti dalla fonte.
 *   node script/foto.ts cerca     → miniature e dati dei candidati, da guardare prima di scegliere
 *   node script/foto.ts scarica   → versione a 1600 px delle foto scelte
 * Le richieste stanno in catalogo/foto-richieste.json. Lo esegue il workflow "Foto".
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { setTimeout as aspetta } from 'node:timers/promises'

const RADICE = join(import.meta.dirname, '..')
const USCITA = join(RADICE, '.scarico', 'foto')
const AGENTE = 'Ricettario/0.1 (https://github.com/andruscoli31-sudo/ricettario)'
const LICENZE = /^(CC0|Public domain|CC BY(-SA)? [234]\.[05])$/i

type Richieste = { cerca: Record<string, string[]>; scarica: Record<string, string> }
type Pagina = { index?: number; title: string; imageinfo?: { url: string; thumburl: string; descriptionurl: string; width: number; height: number; mime: string; extmetadata: Record<string, { value: string }> }[] }

const richieste = JSON.parse(readFileSync(join(RADICE, 'catalogo', 'foto-richieste.json'), 'utf8')) as Richieste
mkdirSync(USCITA, { recursive: true })

async function prendi(url: string): Promise<Response> {
  for (let prova = 0; prova < 4; prova++) {
    await aspetta(1000)
    const r = await fetch(url, { headers: { 'User-Agent': AGENTE } })
    if (r.ok) return r
    if (r.status !== 429) throw new Error(`${r.status} ${url}`)
    await aspetta((Number(r.headers.get('retry-after')) || 20) * 1000)
  }
  throw new Error(`Troppe richieste: ${url}`)
}

async function interroga(parametri: Record<string, string>, larghezza: number) {
  // La risposta può arrivare a pezzi: si continua finché "continue" è presente.
  const pagine: Record<string, Pagina> = {}
  let seguito: Record<string, string> | undefined = {}
  for (let giro = 0; seguito && giro < 8; giro++) {
    const q = new URLSearchParams({ action: 'query', format: 'json', prop: 'imageinfo', iiprop: 'url|size|mime|extmetadata', iiurlwidth: String(larghezza), ...parametri, ...seguito })
    const j = await (await prendi(`https://commons.wikimedia.org/w/api.php?${q}`)).json() as { continue?: Record<string, string>; query?: { pages: Record<string, Pagina> } }
    for (const [id, p] of Object.entries(j.query?.pages ?? {})) if (!pagine[id]?.imageinfo) pagine[id] = { ...pagine[id], ...p }
    // Con le sole pagine già complete, "gsroffset" aprirebbe altri risultati: non servono.
    console.log(`giro ${giro}: ${Object.values(pagine).filter((p) => p.imageinfo).length}/${Object.keys(pagine).length} pagine`, JSON.stringify(j.continue ?? null))
    seguito = j.continue && Object.values(pagine).some((p) => !p.imageinfo) ? j.continue : undefined
  }
  return Object.values(pagine).sort((a, b) => (a.index ?? 0) - (b.index ?? 0)).flatMap((p) => {
    const i = p.imageinfo?.[0]
    if (!i) return []
    const m = (k: string) => (i.extmetadata[k]?.value ?? '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
    return [{ titolo: p.title, larghezza: i.width, altezza: i.height, tipo: i.mime, miniatura: i.thumburl, link: i.descriptionurl,
      autore: m('Artist'), licenza: m('LicenseShortName'), urlLicenza: m('LicenseUrl'), descrizione: m('ImageDescription') }]
  })
}

const elenco: Record<string, unknown> = {}
if (process.argv[2] === 'cerca') {
  for (const [ricetta, testi] of Object.entries(richieste.cerca)) {
    const adatte: Awaited<ReturnType<typeof interroga>> = []
    for (const testo of testi) if (adatte.length < 7) try {
      const cerca = () => interroga(testo.startsWith('Category:')
        ? { generator: 'categorymembers', gcmtitle: testo, gcmtype: 'file', gcmlimit: '50' }
        : { generator: 'search', gsrnamespace: '6', gsrlimit: '30', gsrsearch: testo }, 330)
      let trovate = await cerca()
      // A volte la ricerca risponde vuota senza motivo: si riprova una volta.
      if (!trovate.length && !testo.startsWith('Category:')) { await aspetta(6000); trovate = await cerca() }
      console.log(ricetta, testo, 'trovate', trovate.length)
      adatte.push(...trovate.filter((f) => f.tipo === 'image/jpeg' && f.larghezza >= 1400 && LICENZE.test(f.licenza) && !adatte.some((a) => a.titolo === f.titolo)))
    } catch (e) { console.log(ricetta, testo, 'errore', String(e)) }
    elenco[ricetta] = adatte.slice(0, 7)
    for (const [n, f] of adatte.slice(0, 7).entries()) writeFileSync(join(USCITA, `${ricetta}-${n}.jpg`), Buffer.from(await (await prendi(f.miniatura)).arrayBuffer()))
  }
} else {
  for (const [ricetta, titolo] of Object.entries(richieste.scarica)) {
    const [f] = await interroga({ titles: titolo }, 1600)
    if (!f || !LICENZE.test(f.licenza)) { console.log(`${ricetta}: licenza non ammessa o file assente`); continue }
    console.log(ricetta, f.licenza)
    writeFileSync(join(USCITA, `${ricetta}.jpg`), Buffer.from(await (await prendi(f.miniatura)).arrayBuffer()))
    elenco[ricetta] = f
  }
}
writeFileSync(join(USCITA, 'elenco.json'), JSON.stringify(elenco, null, 1))
