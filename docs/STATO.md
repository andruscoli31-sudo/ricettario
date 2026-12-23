# Stato del progetto

Aggiornato il 23/12/2026. **Fase 1 completata.** Design scelto: "Colori", con la foto del piatto; se la foto manca, il piatto disegnato.

## Fatto

- 56 ricette `da_provare` di 21 cucine, 189 ingredienti in 296 forme, 262 collegate a USDA SR Legacy.
- Ricerca che perdona refusi e accenti su nomi, nomi originali e ingredienti. Filtri combinabili: portata, cucina, tempo, tecnica, difficoltà, numero di ingredienti, Paese, preferite.
- Cucine del mondo per continente e Paese. Catalogo ingredienti dalla A alla Z e per categoria, con pagina di ogni ingrediente.
- Scheda, porzioni nelle due direzioni (anche partendo dalla quantità di un ingrediente), modalità cucina con timer, preferiti.
- Uso senza rete: all'avvio si salvano app e indice; le schede quando si aprono; "Uso senza rete" le scarica tutte dopo aver mostrato il peso.
- 48 foto da Wikimedia Commons, guardate una per una. Le altre 8 ricette hanno l'illustrazione.

## Limiti

- **Nessuna ricetta è stata cucinata.** Le foto mostrano il piatto, non la nostra ricetta.
- **Resa** ignota per i piatti cotti: niente valori per 100 g.
- Timer, suono e schermo attivo provati solo in un browser automatico, non su un telefono vero.
- "In casa", "Spesa" e "Aggiungi alla spesa" arrivano con la fase 2, per non mostrare pulsanti vuoti.

## Scelte

- Le foto si cercano e scaricano con il workflow "Foto" (modificare `catalogo/foto-richieste.json` su un ramo `claude/`): da qui Wikimedia blocca le richieste. Poi `script/sistema-foto.py`. Contatto dichiarato: il link del repository, scelta approvata.
- Le illustrazioni sono descritte da una riga di testo nella ricetta (`disegno`, sintassi in `src/logica/disegno.ts`).
- Navigazione con `#` nell'indirizzo: funziona su GitHub Pages e senza rete.
- L'app si aggiorna solo quando si tocca "Aggiorna", mai durante la cottura.
- I timer si propongono fino a 3 ore: oltre, un browser non è affidabile.
- Nutrienti: compresi gli ingredienti facoltativi, esclusi quelli "q.b.". Un ingrediente senza dati fino all'1% del peso rende il valore "stimato"; oltre, "incompleto".
- Le porzioni ricavate da un ingrediente possono essere decimali: si mostrano come "circa".
