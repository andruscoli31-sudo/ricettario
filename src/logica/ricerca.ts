import type { VoceIndice } from '../modello/schema.ts'

export type Filtri = {
  testo: string
  portata: string | null
  cucina: string | null
  /** Minuti totali, attese comprese. */
  tempo: number | null
  difficolta: string | null
}

export const NESSUN_FILTRO: Filtri = { testo: '', portata: null, cucina: null, tempo: null, difficolta: null }

export function semplifica(s: string): string {
  return s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim()
}

export function filtra(ricette: VoceIndice[], f: Filtri): VoceIndice[] {
  const parole = semplifica(f.testo).split(/\s+/).filter(Boolean)
  return ricette.filter((r) => {
    if (f.portata && !(r.portate as string[]).includes(f.portata)) return false
    if (f.cucina && !r.cucine.includes(f.cucina)) return false
    if (f.tempo && r.tempi.totale > f.tempo) return false
    if (f.difficolta && r.difficolta !== f.difficolta) return false
    if (!parole.length) return true
    const testo = semplifica([r.nome, r.nomeOriginale?.testo, r.nomeOriginale?.traslitterazione,
      ...r.nomiAlternativi, ...r.ingredienti].filter(Boolean).join(' '))
    return parole.every((p) => testo.includes(p))
  })
}
