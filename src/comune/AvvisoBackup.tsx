import { archivio, leggiImpostazione, salvaImpostazione, useArchivio } from '../dati/archivio.ts'
import { serveBackup } from '../logica/backup.ts'
import { IconaAvviso } from './icone.tsx'

async function stato() {
  const [personali, preferiti, dispensa, spesa, ultimo, primo, rimandato] = await Promise.all([
    archivio.personali.count(), archivio.preferiti.count(), archivio.dispensa.count(), archivio.spesaRicette.count(),
    leggiImpostazione<number>('ultimoBackup'), leggiImpostazione<number>('primoDato'), leggiImpostazione<number>('rimandato'),
  ])
  return { dati: personali * 5 + preferiti + dispensa + spesa, ultimo, primo, rimandato }
}

/** Ricorda di salvare una copia dei dati: vivono solo su questo telefono. */
export function AvvisoBackup() {
  const s = useArchivio(async () => {
    const v = await stato()
    return serveBackup(v, Date.now())
  })
  // La prima volta che ci sono dati si segna la data: l'avviso arriva dopo qualche giorno, non subito.
  useArchivio(async () => { const v = await stato(); if (v.dati >= 5 && !v.primo) setTimeout(() => void salvaImpostazione('primoDato', Date.now())); return null })
  if (!s) return null
  return (
    <div className="promemoria" role="status">
      <IconaAvviso />
      <p><strong>{s === 'mai' ? 'Non hai ancora una copia dei tuoi dati.' : 'L’ultima copia dei tuoi dati ha più di un mese.'}</strong> Ricette personali, preferiti e liste stanno solo su questo dispositivo.</p>
      <div><a className="pulsante" href="#/backup">Salva una copia</a><button type="button" className="testuale" onClick={() => void salvaImpostazione('rimandato', Date.now())}>Più tardi</button></div>
    </div>
  )
}
