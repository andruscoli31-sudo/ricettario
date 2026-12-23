# Stato del progetto

Aggiornato il 23/12/2026. **Fasi 1, 2 e 3 completate.** Le fasi 4–6 partono solo su richiesta. Design scelto: "Colori", con la foto del piatto; se la foto manca, il piatto disegnato.

## Fatto

- 103 ricette `da_provare` di 25 cucine, 215 ingredienti in 343 forme, 308 collegate a USDA SR Legacy.
- Ricerca che perdona refusi e accenti su nomi, nomi originali e ingredienti. Filtri combinabili: portata, cucina, tempo, tecnica, difficoltà, numero di ingredienti, Paese, preferite.
- Cucine del mondo per continente e Paese. Catalogo ingredienti dalla A alla Z e per categoria, con pagina di ogni ingrediente.
- Scheda, porzioni nelle due direzioni (anche partendo dalla quantità di un ingrediente), modalità cucina con timer, preferiti.
- Uso senza rete: all'avvio si salvano app e indice; le schede quando si aprono; "Uso senza rete" le scarica tutte dopo aver mostrato il peso.
- 74 foto da Wikimedia Commons, guardate una per una. Le altre 29 ricette hanno l’illustrazione.

- Spesa da più ricette: somma solo la stessa forma con unità compatibili, voci libere, spunte, quantità già in casa, note.
- In casa: inserimento rapido, ricette possibili, che cosa manca, dispensa di base modificabile.
- Ricette personali: modulo in quattro tappe con bozza salvata, copia modificabile di quelle del catalogo.
- Condivisione dal menu del telefono: link per il catalogo, file per ricette personali e liste. Chi riceve vede un'anteprima e conferma.
- Copia completa e ripristino, con riepilogo e conferma; avviso se manca una copia recente.

- Valori per porzione, ricetta intera e, se la resa è nota, 100 g; affidabilità spiegata, copertura, etichette con regola e fonte.
- Filtri per energia, proteine, carboidrati, grassi e fibre; confronto tra due ricette o due ingredienti.
- Dieci ricette ricalcolate con un procedimento separato: `docs/VERIFICA_NUTRIENTI.md`.

## Limiti

- **Nessuna ricetta è stata cucinata.** Le foto mostrano il piatto, non la nostra ricetta.
- **Resa** ignota per i piatti cotti: niente valori per 100 g, né etichette su grassi, zuccheri e fibre.
- 23 ricette su 103 hanno valori incompleti e restano fuori dai filtri nutrizionali: di solito manca un dato nella fonte, o un ingrediente (gochujang, kecap manis, pasta di curry…) non è in USDA SR Legacy.
- Le perdite di vitamine e di peso in cottura non sono calcolate.
- Timer, suono e schermo attivo provati solo in un browser automatico, non su un telefono vero.
- Il menu di condivisione di un telefono vero non è stato provato: nel browser automatico si prova lo scaricamento del file.
- Le ricette personali non hanno ancora foto proprie.

## Scelte

- Le foto si cercano e scaricano con il workflow "Foto" (modificare `catalogo/foto-richieste.json` su un ramo `claude/`): da qui Wikimedia blocca le richieste. Poi `script/sistema-foto.py`. Contatto dichiarato: il link del repository, scelta approvata.
- Le illustrazioni sono descritte da una riga di testo nella ricetta (`disegno`, sintassi in `src/logica/disegno.ts`).
- Navigazione con `#` nell'indirizzo: funziona su GitHub Pages e senza rete.
- I file scambiati finiscono in `.ricettario.txt`: i menu di condivisione dei telefoni rifiutano i `.json`. Dentro c'è JSON, controllato con Zod (`src/modello/file.ts`, caricato solo quando si apre un file).
- Il ripristino sostituisce tutto, non unisce. L'avviso per la copia arriva dopo 7 giorni con dati da perdere, poi ogni 30.
- Una voce spuntata torna da prendere se poi ne serve di più. Le modifiche a mano sono legate alla forma, non alla ricetta.
- In casa, una forma diversa dello stesso ingrediente si segnala ma conta come mancante.
- Senza rete si usa anche la copia di una scheda di una versione precedente.
- L'app si aggiorna solo quando si tocca "Aggiorna", mai durante la cottura.
- I timer si propongono fino a 3 ore: oltre, un browser non è affidabile.
- Nutrienti: compresi gli ingredienti facoltativi, esclusi quelli "q.b.". Un ingrediente senza dati fino all'1% del peso rende il valore "stimato"; oltre, "incompleto".
- Etichette (`src/logica/etichette-nutrizionali.ts`): la quota di energia dalle proteine non dipende dalla resa, quindi si calcola sempre. Per le bevande, soglie dei liquidi con un margine del 10% perché il volume non è misurato.
- Nell'indice ci sono cinque valori per porzione, solo per le ricette con calcolo completo: servono ai filtri.
- Le porzioni ricavate da un ingrediente possono essere decimali: si mostrano come "circa".
