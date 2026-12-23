# Fonti dei dati

## Valori nutrizionali: USDA FoodData Central, SR Legacy

- **Versione:** SR Legacy, aprile 2018 (`FoodData_Central_sr_legacy_food_csv_2018-04.zip`), scaricata il 23/12/2026 da <https://fdc.nal.usda.gov/download-datasets>.
- **Licenza:** pubblico dominio, CC0 1.0 (pagina "API Guide" di FoodData Central). Chiedono di citare la fonte.
- **Citazione:** U.S. Department of Agriculture, Agricultural Research Service. FoodData Central, fdc.nal.usda.gov.
- **Nel progetto:** solo gli alimenti usati, in `catalogo/nutrienti/usda-sr-legacy.json`, estratti con `script/estrai-usda.ts`. ID, nome originale e corrispondenza sono salvati per ogni forma.
- **Carboidrati:** la documentazione USDA dice che "carbohydrate by difference include total dietary fiber". Lo script sottrae le fibre; se le fibre mancano, i carboidrati disponibili restano assenti.
- **Densità ed equivalenze:** dalla tabella `food_portion` della stessa fonte (1 cup = 236,588 ml).

### Corrispondenze "simili"

| Forma | Voce USDA | Perché |
| --- | --- | --- |
| Farina tipo 0 | Wheat flour, white, all-purpose, unenriched | La tipo 0 è leggermente meno raffinata |
| Patate sbucciate | Potatoes, flesh and skin, raw | Manca la sola polpa |
| Manzo macinato | Beef, ground, 85% lean / 15% fat | I grassi cambiano secondo il taglio |
| Peperoncino macinato | Spices, pepper, red or cayenne | Varietà non specificata |

### Senza corrispondenza

Pasta doubanjiang, fagioli neri fermentati, pepe di Sichuan: nessuna voce adatta. Il mapo tofu risulta quindi "incompleto".
Il latte di cocco in scatola non ha il dato delle fibre: per il riso al mango carboidrati, zuccheri e fibre sono parziali.

## Stime del progetto

- **Olio di frittura consumato nella tortilla (15%)**: stima, non un dato di una fonte. L'app la dichiara.

## Non ancora usate

- **Ciqual (ANSES):** licenza e versione da verificare al momento del download, prima della fase 3.
- **CREA, Open Food Facts, BDA:** esclusi.

## Testi delle ricette

Le 5 ricette sono testi originali creati con AI, non provati in cucina. Licenza CC BY-SA 4.0.

## Immagini

Illustrazioni e composizioni geometriche originali, disegnate in SVG nel codice.

Fotografie da Wikimedia Commons, scaricate il 23/12/2026 con `script/foto.ts`, ridimensionate e convertite in WebP. Autore e licenza sono quelli dichiarati da Commons:

| Ricetta | Autore | Licenza | Pagina |
| --- | --- | --- | --- |
| Hummus | israel zeller ישראל זלר | CC BY 2.5 | [95873 jaffa dish of hummus](https://commons.wikimedia.org/wiki/File:95873_jaffa_dish_of_hummus_PikiWiki_Israel.jpg) |
| Mapo tofu | Brücke-Osteuropa | Pubblico dominio | [Cuisine of China 0106](https://commons.wikimedia.org/wiki/File:Cuisine_of_China_0106.JPG) |
| Focaccia | Gatorfan252525 | CC BY-SA 4.0 | [A homemade rosemary focaccia](https://commons.wikimedia.org/wiki/File:A_homemade_rosemary_focaccia_baked_in_the_United_States.jpg) |
| Tortilla | Juan Emilio Prades Bel | CC BY 4.0 | [Tortilla española con patatas y cebolla](https://commons.wikimedia.org/wiki/File:Tortilla_espa%C3%B1ola_con_patatas_y_cebolla.jpg) |
| Riso al mango | Dennis Wong | CC BY 2.0 | [Mango sticy rice](https://commons.wikimedia.org/wiki/File:Mango_sticy_rice_(3859549574).jpg) |

La foto ridotta della focaccia mantiene la licenza CC BY-SA 4.0. Per il pubblico dominio il link della licenza porta alla pagina del file.

## Caratteri

Caprasimo, Figtree, Bodoni Moda, Source Serif 4, Instrument Sans, Bricolage Grotesque, Atkinson Hyperlegible Next: SIL Open Font License 1.1, dai pacchetti Fontsource.
