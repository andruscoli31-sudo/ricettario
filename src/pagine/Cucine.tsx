import { Geometria } from '../comune/geometrie.tsx'
import { urlRicette } from '../comune/rotta.ts'
import { useIndice } from '../dati/catalogo.ts'

/** Cucine del mondo: per continente, poi per cucina e Paese. Niente mappa. */
export function Cucine() {
  const { cucine, ricette } = useIndice()
  const continenti = [...new Set(cucine.map((c) => c.continente))].sort((a, b) => a.localeCompare(b, 'it'))
  return (
    <div className="contenitore cucine">
      <h1>Cucine del mondo</h1>
      {continenti.map((k) => (
        <section key={k}>
          <h2>{k}</h2>
          <ul>
            {cucine.filter((c) => c.continente === k).sort((a, b) => a.nome.localeCompare(b.nome, 'it')).map((c) => {
              const sue = ricette.filter((r) => r.cucine.includes(c.id))
              const paesi = [...new Set(sue.filter((r) => r.cucine[0] === c.id).flatMap((r) => r.paesi))].filter((p) => p !== c.nome).sort((a, b) => a.localeCompare(b, 'it'))
              return (
                <li key={c.id} data-cucina={c.id}>
                  <a href={urlRicette({ cucina: c.id })}><Geometria cucina={c.id} /><strong>{c.nome}</strong><span>{sue.length} {sue.length === 1 ? 'ricetta' : 'ricette'}</span></a>
                  {paesi.length > 0 && <p>{paesi.map((p) => <a key={p} href={urlRicette({ paese: p })}>{p}</a>)}</p>}
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}
