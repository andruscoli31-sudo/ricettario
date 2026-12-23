# Stato del progetto

Aggiornato il 23/12/2026. **Fase 0 completata, in attesa della scelta del design.**

## Fatto

- Base tecnica: React, TypeScript strict, Vite, Dexie, Zod, service worker, Vitest, Playwright.
- Schema dei dati e controlli automatici del catalogo.
- 5 ricette `da_provare`: hummus, mapo tofu, focaccia, tortilla di patate, riso al mango. 31 ingredienti, 35 forme.
- 31 alimenti USDA collegati; valori per porzione con copertura e affidabilità.
- Tre proposte navigabili (A Mercato, B Rivista, C Colori): Home, elenco con filtri, scheda, modalità cucina.
- Porzioni, avvisi, timer multipli, ripresa della cottura, schermo attivo, tema chiaro e scuro, uso senza rete.
- Controlli su ogni pull request e pubblicazione su GitHub Pages da `main`.

## Manca o è limitato

- **Foto:** nessuna. Wikimedia ha rifiutato i download automatici senza un contatto nella richiesta (regole: <https://w.wiki/4wJS>). `Foto.tsx` e lo schema sono pronti. Serve l'accordo della persona proprietaria su quale contatto usare.
- **Resa** ignota per tutte le ricette: niente valori per 100 g né etichette nutrizionali.
- Timer e schermo attivo provati solo in un browser automatico, non su un telefono vero.
- Barra in basso con Home, Ricette e Altro. "In casa", "Spesa" e "Aggiungi alla spesa" arrivano con la fase 2, per non mostrare pulsanti vuoti.
- La somma della spesa e il calcolo delle porzioni da un ingrediente esistono e sono testati, ma non hanno ancora un'interfaccia.

## Scelte

- Navigazione con `#` nell'indirizzo: funziona su GitHub Pages e senza rete.
- L'app si aggiorna solo quando si tocca "Aggiorna", mai durante la cottura.
- I timer si propongono fino a 3 ore: oltre, un browser non è affidabile.
- I nutrienti comprendono gli ingredienti facoltativi, ma non quelli "q.b.".
- I nomi originali hanno anche la traslitterazione.
- USDA SR Legacy come unica fonte per ora; Ciqual si valuta nella fase 3.

## Prossimo passo

Dopo la scelta: rimuovere le proposte scartate e il selettore, poi fase 1.
