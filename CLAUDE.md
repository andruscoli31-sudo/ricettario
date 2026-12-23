# Ricettario

PWA in italiano, pensata prima per il telefono: ricette, porzioni, valori nutrizionali. Stato e scelte in `docs/STATO.md` (parti da lì), fonti dei dati in `docs/FONTI.md`.

## Comandi

| Comando | Che cosa fa |
| --- | --- |
| `npm run dev` | Genera i dati e avvia l'app in sviluppo |
| `npm run valida` | Controlla il catalogo (`-- --avvisi` mostra anche gli avvisi) |
| `npm run tipi` / `npm run test` | Controllo dei tipi / test dei calcoli e del catalogo |
| `npm run build` | Valida, genera i dati, compila e controlla il peso del JavaScript |
| `npm run e2e` | Percorsi principali nel browser, sulla build già fatta |
| `npm run controlla` | Tutto, in ordine |
| `node script/elenca-fonti.ts` | Riscrive `docs/CORRISPONDENZE.md` dal catalogo |
| `python3 -I script/sistema-foto.py foto.zip` | Prepara le foto scaricate dal workflow "Foto" |
| `node script/stampa-nutrienti.ts > app.json && python3 -I script/verifica-nutrienti.py app.json` | Rifà `docs/VERIFICA_NUTRIENTI.md` |
| `node script/estrai-usda.ts` | Rigenera l'estratto USDA (istruzioni nel file) |

## Struttura

- `catalogo/`: dati versionati (fonte di verità). `public/dati/` è generato: non modificarlo.
- `src/modello/file.ts`: file ricevuti e copie, con Zod; si carica solo con `import()`.
- `src/modello/schema.ts`: schema Zod. L'app ne importa solo i tipi, così Zod non finisce nel pacchetto.
- `src/logica/`: funzioni pure, senza React, coperte da `test/`.
- `src/dati/`: catalogo e dati personali (IndexedDB con Dexie).
- `src/pagine/`: una per schermata. `src/comune/`: parti condivise. `src/stile/`: base, app, tinte delle cucine.

## Regole

- Mai inventare nutrienti, licenze, autori o rese. Se un dato manca resta assente, non zero.
- `provata` lo assegna solo la persona proprietaria del progetto. Le ricette nuove sono `da_provare`.
- Le righe ingrediente puntano a una *forma* (`ceci-secchi`), mai a un ingrediente base.
- Nei passaggi le quantità sono riferimenti `{{riga}}` o `{{riga|0.5}}`, mai numeri scritti a mano.
- "q.b." resta "q.b.". Volume e peso si convertono solo con densità o equivalenze della forma.
- I carboidrati sono sempre "disponibili", senza fibre.
- Mai scrivere "sicuro", "senza…" (allergeni) o giudizi sul cibo.
- Niente account, server, chiavi API, tracciamento, pulsanti "in arrivo".
- Per IndexedDB si aggiunge una nuova `version()`: non si modifica quella esistente.
- Un importo da siti e libri è privato: non entra mai nel repository.
- Ogni ricetta ha una riga `disegno`; una foto si usa solo se mostra davvero quel piatto.
- Testi dell'interfaccia in italiano semplice. Nomi nel codice in italiano.
- Prima di chiudere una fase: `npm run controlla` e schermate guardate a 360 px e da computer, in chiaro e scuro.
