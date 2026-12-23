# Verifica dei valori nutrizionali

Dieci ricette ricalcolate con un procedimento separato (`script/verifica-nutrienti.py`, in Python): rilegge i CSV originali USDA SR Legacy e non usa il codice né l'estratto dell'app. Valori per porzione, scritti come **verifica / app**.

| Ricetta | Energia, kcal | Proteine, g | Carboidrati, g | Grassi, g | Saturi, g | Fibre, g | Sale, g |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Hummus di ceci | 349.9 / 349.9 | 12.9 / 12.9 | 24.9 / 24.9 | 20.6 / 20.6 | 2.8 / 2.8 | 7.5 / 7.5 | 1.1 / 1.1 |
| Falafel | 418.1 / 418.1 | 13.7 / 13.7 | 34.6 / 34.6 | 22.5 / 22.5 | 3.5 / 3.5 | 8.7 / 8.7 | 1.9 / 1.9 |
| Spaghetti cacio e pepe | 530.3 / 530.3 | 27.8 / 27.8 | 66.6 / 66.6 | 14.9 / 14.9 | 8.8 / 8.8 | 3.2 / 3.2 | 2.5 / 2.5 |
| Ceci speziati | 300.6 / 300.6 | 10.4 / 10.4 | 27.3 / 27.3 | 13.2 / 13.2 | 1.3 / 1.3 | 11.3 / 11.3 | 2.3 / 2.3 |
| Pollo alla cacciatora | 364.9 / 364.9 | 36.0 / 36.0 | 7.2 / 7.2 | 17.2 / 17.2 | 3.4 / 3.4 | 3.4 / 3.4 | 2.5 / 2.5 |
| Zuppa di fagioli greca | 380.1 / 380.1 | 16.7 / 16.7 | 36.5 / 36.5 | 14.5 / 14.5 | 2.1 / 2.1 | 12.3 / 12.3 | 1.8 / 1.8 |
| Banane in pastella | 310.3 / 310.3 | 3.9 / 3.9 | 50.1 / 50.1 | 9.9 / 9.9 | 1.2 / 1.2 | 3.8 / 3.8 | 0.5 / 0.5 |
| Guacamole | 253.0 / 253.0 | 3.5 / 3.5 | 4.9 / 4.9 | 22.2 / 22.2 | 3.2 / 3.2 | 10.8 / 10.8 | 1.0 / 1.0 |
| Pane dolce alla banana | 281.8 / 281.8 | 5.2 / 5.2 | 35.8 / 35.8 | 13.0 / 13.0 | 4.9 / 4.9 | 2.2 / 2.2 | 0.6 / 0.6 |
| Zuppa svedese di piselli | 431.3 / 431.3 | 22.7 / 22.7 | 34.0 / 34.0 | 15.6 / 15.6 | 4.6 / 4.6 | 18.2 / 18.2 | 1.8 / 1.8 |

**Scarto massimo: 0.00%** (sotto 0,5 g lo scarto si misura rispetto a 0,5).

Casi coperti: cucchiai e pezzi, liquidi con densità, olio di frittura assorbito solo in parte, acqua salata della pasta, acqua di ammollo scartata, ingredienti "q.b.", carboidrati senza fibre, sale ricavato dal sodio.

## Che cosa non dimostra

- Che le corrispondenze con gli alimenti USDA siano giuste: sono in `CORRISPONDENZE.md`, da rivedere.
- Quanto olio o sale si assorbe davvero: sono stime, scritte nella ricetta.
- Le perdite in cottura: i valori sono quelli degli ingredienti usati.
- Densità, pezzi e spicchi vengono da `catalogo/forme.json` anche nella verifica.
