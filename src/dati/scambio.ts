/** Condivisione, copie di sicurezza e file ricevuti. Niente passa da un server. */
import type { FileRicettario } from '../modello/file.ts'
import type { SchedaRicetta } from '../modello/schema.ts'
import { archivio, salvaImpostazione } from './archivio.ts'

/** Le tabelle della copia completa. I timer non ci sono: valgono solo per la cottura in corso. */
export const TABELLE = ['cotture', 'preferiti', 'personali', 'bozze', 'spesaRicette', 'spesaNote', 'spesaLibere', 'dispensa', 'impostazioni'] as const
type Dati = Extract<FileRicettario, { tipo: 'backup' }>['dati']
type Spesa = Extract<FileRicettario, { tipo: 'spesa' }>['dati']
const TESTA = { formato: 'ricettario' as const, versione: 1 as const }
/** Notizie su questo dispositivo, non dati della persona. */
const SOLO_QUI = new Set(['ultimoBackup', 'rimandato', 'primoDato'])

export async function creaBackup(tema: 'sistema' | 'chiaro' | 'scuro'): Promise<FileRicettario> {
  const dati = await archivio.transaction('r', TABELLE.map((t) => archivio.table(t)), async () =>
    Object.fromEntries(await Promise.all(TABELLE.map(async (t) => [t, await archivio.table(t).toArray()]))) as Dati)
  dati.impostazioni = dati.impostazioni.filter((i) => !SOLO_QUI.has(i.chiave))
  return { ...TESTA, tipo: 'backup', creato: Date.now(), dati, tema }
}

/** Sostituisce tutto in una volta sola: se qualcosa fallisce restano i dati di prima. */
export async function ripristina(dati: Dati) {
  await archivio.transaction('rw', TABELLE.map((t) => archivio.table(t)), async () => {
    for (const t of TABELLE) {
      await archivio.table(t).clear()
      await archivio.table(t).bulkPut(dati[t])
    }
  })
  await salvaImpostazione('ultimoBackup', Date.now())
}

export type Riepilogo = Record<'personali' | 'preferiti' | 'dispensa' | 'spesaRicette' | 'spesaLibere' | 'cotture', number>
export const riepiloga = (d: Dati): Riepilogo => ({
  personali: d.personali.length, preferiti: d.preferiti.length, dispensa: d.dispensa.length, spesaRicette: d.spesaRicette.length, spesaLibere: d.spesaLibere.length, cotture: d.cotture.length,
})

export const fileRicetta = (scheda: SchedaRicetta): FileRicettario => ({ ...TESTA, tipo: 'ricetta', creato: Date.now(), scheda: { ...scheda, cucine: [] } as never })
export const fileSpesa = (dati: Spesa): FileRicettario => ({ ...TESTA, tipo: 'spesa', creato: Date.now(), dati })

/** Aggiunge una lista ricevuta alla propria: le ricette già presenti sommano le porzioni. */
export async function aggiungiSpesa(d: Spesa) {
  await archivio.transaction('rw', archivio.spesaRicette, archivio.spesaLibere, async () => {
    for (const r of d.spesaRicette) {
      const mia = await archivio.spesaRicette.get(r.ricetta)
      await archivio.spesaRicette.put(mia ? { ...mia, porzioni: mia.porzioni + (r.porzioni / r.porzioniBase) * mia.porzioniBase } : { ...r, aggiunta: Date.now() } as never)
    }
    for (const v of d.spesaLibere) await archivio.spesaLibere.put({ ...v, id: crypto.randomUUID(), presa: false, aggiunta: Date.now() })
  })
}

export type Esito = 'condiviso' | 'copiato' | 'scaricato' | 'annullato'

/** Il file ha estensione .txt perché i telefoni non lasciano condividere i .json; dentro è lo stesso formato. */
export async function mandaFile(contenuto: FileRicettario, nome: string): Promise<Esito> {
  const pulito = nome.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  const file = new File([JSON.stringify(contenuto)], `${pulito}.ricettario.txt`, { type: 'text/plain' })
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: nome }); return 'condiviso' } catch (e) { if ((e as Error).name === 'AbortError') return 'annullato' }
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(file)
  a.download = file.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000)
  return 'scaricato'
}

export async function mandaTesto(dati: { title: string; text?: string; url?: string }): Promise<Esito> {
  if (navigator.share) {
    try { await navigator.share(dati); return 'condiviso' } catch (e) { if ((e as Error).name === 'AbortError') return 'annullato' }
  }
  await navigator.clipboard.writeText([dati.text, dati.url].filter(Boolean).join('\n'))
  return 'copiato'
}
export const MESSAGGIO: Record<Esito, string> = { condiviso: 'Fatto.', copiato: 'Copiato: ora puoi incollarlo dove vuoi.', scaricato: 'File salvato tra i download.', annullato: '' }

const MASSIMO = 30_000_000
/** Controlla un file prima di mostrarlo: niente viene salvato qui. */
export async function leggiFile(file: File): Promise<{ ok: true; contenuto: FileRicettario } | { ok: false; motivo: string }> {
  if (file.size > MASSIMO) return { ok: false, motivo: 'Il file è troppo grande per essere del Ricettario.' }
  let dati: unknown
  try { dati = JSON.parse(await file.text()) } catch { return { ok: false, motivo: 'Questo non è un file del Ricettario, oppure è rovinato.' } }
  if ((dati as { formato?: unknown } | null)?.formato !== 'ricettario') return { ok: false, motivo: 'Questo non è un file del Ricettario.' }
  if ((dati as { versione?: unknown }).versione !== 1) return { ok: false, motivo: 'Il file viene da una versione più nuova dell’app. Aggiorna l’app e riprova.' }
  const { FileRicettario } = await import('../modello/file.ts')
  const r = FileRicettario.safeParse(dati)
  if (r.success) return { ok: true, contenuto: r.data }
  const p = r.error.issues[0]
  return { ok: false, motivo: `Il file contiene dati che non riconosco (${p?.path.join(' › ') || 'contenuto'}). Non ho salvato niente.` }
}
