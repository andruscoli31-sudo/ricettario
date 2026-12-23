const GIORNO = 86_400_000

/** Avviso quando ci sono dati da perdere e manca una copia recente: dopo 7 giorni la prima volta, poi ogni 30. */
export function serveBackup(
  s: { dati: number; ultimo: number | undefined; primo: number | undefined; rimandato: number | undefined }, ora: number,
): 'mai' | 'vecchio' | null {
  if (s.dati < 5) return null
  if (s.rimandato !== undefined && ora - s.rimandato < 7 * GIORNO) return null
  if (s.ultimo !== undefined) return ora - s.ultimo > 30 * GIORNO ? 'vecchio' : null
  return s.primo !== undefined && ora - s.primo > 7 * GIORNO ? 'mai' : null
}
