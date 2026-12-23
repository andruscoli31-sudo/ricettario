/** Uso senza rete: gli stessi depositi usati dal service worker (vedi vite.config.ts). */
import type { ElencoFile } from '../modello/schema.ts'
import { caricaElencoFile } from './catalogo.ts'

export const DEPOSITO = { schede: 'schede', foto: 'foto' } as const
const BASE = import.meta.env.BASE_URL
const inDeposito = (f: ElencoFile, foto: boolean): [string, string, number][] => [
  ...[...f.dati, ...f.schede].map(([u, b]): [string, string, number] => [DEPOSITO.schede, BASE + u, b]),
  ...(foto ? f.foto.map(([u, b]): [string, string, number] => [DEPOSITO.foto, BASE + u, b]) : []),
]
export type StatoOffline = { totali: number; mancano: number; byteTesti: number; byteFoto: number; tutto: boolean }

export async function statoOffline(): Promise<StatoOffline> {
  const f = await caricaElencoFile()
  const somma = (v: [string, number][]) => v.reduce((s, [, b]) => s + b, 0)
  let mancaTesto = 0, mancaFoto = 0
  for (const [d, u] of inDeposito(f, true)) if (!(await (await caches.open(d)).match(u))) d === DEPOSITO.foto ? mancaFoto++ : mancaTesto++
  return { totali: f.schede.length, mancano: mancaTesto, byteTesti: somma([...f.dati, ...f.schede]), byteFoto: somma(f.foto), tutto: mancaTesto + mancaFoto === 0 }
}

export async function scaricaTutto(foto: boolean, avanzamento: (fatti: number, totali: number) => void) {
  // Chiede al browser di non cancellare i dati quando lo spazio è poco; se rifiuta, si continua lo stesso.
  void navigator.storage?.persist?.().catch(() => {})
  const f = await caricaElencoFile()
  const voci = inDeposito(f, foto)
  let fatti = 0
  const coda = [...voci]
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let v = coda.pop(); v; v = coda.pop()) {
      const [d, u] = v
      const c = await caches.open(d)
      if (!(await c.match(u))) {
        const r = await fetch(u)
        if (!r.ok) throw new Error(`${r.status} ${u}`)
        await c.put(u, r)
      }
      avanzamento(++fatti, voci.length)
    }
  }))
  // Le copie di versioni precedenti non servono più.
  const c = await caches.open(DEPOSITO.schede)
  const attuali = new Set(voci.map(([, u]) => new URL(u, location.href).href))
  for (const k of await c.keys()) if (!attuali.has(k.url)) await c.delete(k)
}
