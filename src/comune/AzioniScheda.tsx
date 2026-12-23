import { useState } from 'react'
import { archivio, useArchivio } from '../dati/archivio.ts'
import { dimenticaScheda } from '../dati/catalogo.ts'
import { fileRicetta, mandaFile, mandaTesto, MESSAGGIO } from '../dati/scambio.ts'
import { ePersonale } from '../logica/personale.ts'
import { perLaSpesa } from '../logica/spesa.ts'
import { numero } from '../logica/unita.ts'
import type { SchedaRicetta } from '../modello/schema.ts'
import { IconaCestino, IconaCondividi, IconaMatita, IconaSpesa } from './icone.tsx'
import { url, urlRicetta } from './rotta.ts'

export function AllaSpesa({ scheda, porzioni }: { scheda: SchedaRicetta; porzioni: number }) {
  const { id } = scheda.ricetta
  const presente = useArchivio(() => archivio.spesaRicette.get(id).then((x) => x ?? null), [id])
  if (presente && Math.abs(presente.porzioni - porzioni) < 0.01) return <a className="pulsante secondario" href="#/spesa"><IconaSpesa />Nella spesa per {numero(porzioni, 1)}</a>
  return (
    <button type="button" className="pulsante secondario" onClick={() => void archivio.spesaRicette.put({ ...perLaSpesa(scheda.ricetta, scheda.forme, porzioni), ...(presente ? { aggiunta: presente.aggiunta } : {}) })}>
      <IconaSpesa />{presente ? `Aggiorna la spesa: da ${numero(presente.porzioni, 1)} a ${numero(porzioni, 1)}` : 'Aggiungi alla spesa'}
    </button>
  )
}

export function AltreAzioni({ scheda, porzioni }: { scheda: SchedaRicetta; porzioni: number }) {
  const r = scheda.ricetta
  const mia = ePersonale(r.id)
  const [messaggio, setMessaggio] = useState('')
  const [elimina, setElimina] = useState(false)
  const condividi = async () => {
    const esito = mia ? await mandaFile(fileRicetta(scheda), r.nome)
      : await mandaTesto({ title: r.nome, text: `${r.nome}, per ${numero(porzioni, 1)}`, url: `${location.origin}${import.meta.env.BASE_URL}${urlRicetta(r.id, porzioni)}` })
    setMessaggio(MESSAGGIO[esito])
  }
  return (
    <div className="altre-azioni">
      <button type="button" onClick={() => void condividi().catch(() => setMessaggio('Non sono riuscito a condividere.'))}><IconaCondividi />Condividi</button>
      <a href={url(`modifica/${r.id}`)}><IconaMatita />{mia ? 'Modifica' : 'Copia e modifica'}</a>
      {mia && <button type="button" onClick={() => void archivio.personali.get(r.id).then(async (p) => {
        if (!p) return
        await archivio.personali.put({ ...p, scheda: { ...p.scheda, ricetta: { ...r, stato: r.stato === 'provata' ? 'da_provare' : 'provata' } } })
        dimenticaScheda(r.id)
        location.reload()
      })}>{r.stato === 'provata' ? 'Segna come da provare' : 'L’ho cucinata: segna come provata'}</button>}
      {mia && (elimina
        ? <span>Elimino per sempre questa ricetta? <button type="button" onClick={() => void Promise.all([archivio.personali.delete(r.id), archivio.preferiti.delete(r.id), archivio.cotture.delete(r.id), archivio.bozze.delete(r.id)]).then(() => { dimenticaScheda(r.id); location.replace('#/mie') })}>Sì, elimina</button> <button type="button" onClick={() => setElimina(false)}>No</button></span>
        : <button type="button" onClick={() => setElimina(true)}><IconaCestino />Elimina</button>)}
      <p role="status">{messaggio}</p>
    </div>
  )
}
