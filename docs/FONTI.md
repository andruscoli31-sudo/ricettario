# Fonti dei dati

## Valori nutrizionali: USDA FoodData Central, SR Legacy

- **Versione:** SR Legacy, aprile 2018 (`FoodData_Central_sr_legacy_food_csv_2018-04.zip`), scaricata il 23/12/2026 da <https://fdc.nal.usda.gov/download-datasets>.
- **Licenza:** pubblico dominio, CC0 1.0 (pagina "API Guide" di FoodData Central). Chiedono di citare la fonte.
- **Citazione:** U.S. Department of Agriculture, Agricultural Research Service. FoodData Central, fdc.nal.usda.gov.
- **Nel progetto:** solo gli alimenti usati, in `catalogo/nutrienti/usda-sr-legacy.json`, estratti con `script/estrai-usda.ts`. ID, nome originale e corrispondenza sono salvati per ogni forma.
- **Carboidrati:** la documentazione USDA dice che "carbohydrate by difference include total dietary fiber". Lo script sottrae le fibre; se le fibre mancano, i carboidrati disponibili restano assenti.
- **Densità ed equivalenze:** dalla tabella `food_portion` della stessa fonte (1 cup = 236,588 ml).

Elenco completo di corrispondenze esatte, simili e mancanti, stime e crediti delle foto: [CORRISPONDENZE.md](CORRISPONDENZE.md), generato dal catalogo.

## Stime del progetto

- **Quota consumata** di olio di frittura e di acqua salata: poche righe, elencate in CORRISPONDENZE.md. Sono stime nostre e l'app le dichiara.
- **Resa:** nessun piatto cotto è stato pesato. Per le ricette senza cottura né scarti il peso finale è la somma degli ingredienti.

## Non ancora usate

- **Ciqual (ANSES):** non serve finora: tutti i profili vengono da una sola fonte, USDA. Se si aggiunge, vanno prima verificate licenza e versione.
- **CREA, Open Food Facts, BDA:** esclusi.

## Testi delle ricette

Le ricette del catalogo sono testi originali creati con AI, non provati in cucina. Licenza CC BY-SA 4.0.

## Immagini

Illustrazioni e composizioni geometriche originali, disegnate in SVG nel codice.

Fotografie da Wikimedia Commons, scaricate con `script/foto.ts`, ridimensionate, convertite in WebP e, per le miniature, ritagliate. Autore e licenza sono quelli dichiarati da Commons e compaiono nella scheda, in Crediti e in CORRISPONDENZE.md. Le versioni modificate mantengono la licenza dell'originale. Per il pubblico dominio il link della licenza porta alla pagina del file.

## Caratteri

Bricolage Grotesque, Atkinson Hyperlegible Next: SIL Open Font License 1.1, dai pacchetti Fontsource.
