"""Ricalcola dieci ricette senza usare il codice dell'app e confronta: scrive docs/VERIFICA_NUTRIENTI.md.

    node script/stampa-nutrienti.ts > /tmp/app.json && python3 -I script/verifica-nutrienti.py /tmp/app.json

Parte dai CSV originali USDA (cartella .scarico, vedi estrai-usda.ts), non dall'estratto usato dall'app.
"""
import csv, json, pathlib, sys
from decimal import Decimal as D

R = pathlib.Path(__file__).resolve().parent.parent
USDA = R / '.scarico/usda/estratto'
SCELTE = ['hummus', 'falafel', 'cacio-e-pepe', 'chana-masala', 'pollo-alla-cacciatora', 'fasolada', 'pisang-goreng', 'guacamole', 'banana-bread', 'svensk-artsoppa']
NUTRIENTI = {'1008': 'kcal', '1003': 'proteine', '1005': 'per differenza', '1079': 'fibre', '1004': 'grassi', '1258': 'saturi', '1093': 'sodio'}
MISURE = {'cucchiaio': 'tbsp', 'cucchiaino': 'tsp'}

app = json.load(open(sys.argv[1]))
forme = {f['id']: f for f in json.load(open(R / 'catalogo/forme.json'))}
ricette = {i: json.load(open(R / f'catalogo/ricette/{i}.json')) for i in SCELTE}
usati = {forme[r['forma']]['collegamento']['idFonte'] for x in ricette.values() for g in x['gruppi'] for r in g['righe'] if forme[r['forma']]['collegamento']}
valori, porzioni = {}, {}
for r in csv.DictReader(open(USDA / 'food_nutrient.csv')):
    if r['fdc_id'] in usati and r['nutrient_id'] in NUTRIENTI:
        valori[r['fdc_id'], NUTRIENTI[r['nutrient_id']]] = D(r['amount'])
for r in csv.DictReader(open(USDA / 'food_portion.csv')):
    if r['fdc_id'] in usati:
        porzioni.setdefault(r['fdc_id'], []).append((D(r['amount'] or 1), r['modifier'], D(r['gram_weight'])))


def grammi(riga, f):
    q, u = D(str(riga['quantita'])), riga['unita']
    if u in ('g', 'kg'):
        return q * (1000 if u == 'kg' else 1)
    if u in ('ml', 'l'):
        return q * (1000 if u == 'l' else 1) * D(str(f['densita']['valore']))
    # Cucchiai e cucchiaini si rileggono dalla tabella originale; pezzi e spicchi dalla nota della forma.
    for quanti, nome, peso in porzioni.get(f['collegamento']['idFonte'], []):
        if u in MISURE and nome.startswith(MISURE[u]):
            return q * peso / quanti
    return q * next(D(str(e['grammi'])) for e in f['equivalenze'] if e['unita'] == u)


righe, peggiore = [], 0.0
for i, x in ricette.items():
    tot = {}
    for r in (r for g in x['gruppi'] for r in g['righe']):
        f = forme[r['forma']]
        if r['quantita'] is None or not f['collegamento']:
            continue
        assert r['peso'] == 'netto'
        g = grammi(r, f) * D(str(r.get('quotaConsumata', {}).get('valore', 1)))
        v = lambda n: valori.get((f['collegamento']['idFonte'], n))
        carbo = None if v('per differenza') is None or v('fibre') is None else max(D(0), v('per differenza') - v('fibre'))
        for n, y in (('kcal', v('kcal')), ('proteine', v('proteine')), ('carboidrati', carbo), ('grassi', v('grassi')), ('saturi', v('saturi')), ('fibre', v('fibre')), ('sale', None if v('sodio') is None else v('sodio') * D('2.5') / 1000)):
            if y is not None:
                tot[n] = tot.get(n, D(0)) + y * g / 100
    celle = []
    for n, t in tot.items():
        qui, la = float(t / x['porzioni']), app[i][n]
        scarto = abs(qui - la) / max(abs(qui), 0.5) * 100
        peggiore = max(peggiore, scarto)
        celle.append(f'{qui:.1f} / {la:.1f}')
    righe.append(f"| {x['nome']} | " + ' | '.join(celle) + ' |')

testo = f"""# Verifica dei valori nutrizionali

Dieci ricette ricalcolate con un procedimento separato (`script/verifica-nutrienti.py`, in Python): rilegge i CSV originali USDA SR Legacy e non usa il codice né l'estratto dell'app. Valori per porzione, scritti come **verifica / app**.

| Ricetta | Energia, kcal | Proteine, g | Carboidrati, g | Grassi, g | Saturi, g | Fibre, g | Sale, g |
| --- | --- | --- | --- | --- | --- | --- | --- |
{chr(10).join(righe)}

**Scarto massimo: {peggiore:.2f}%** (sotto 0,5 g lo scarto si misura rispetto a 0,5).

Casi coperti: cucchiai e pezzi, liquidi con densità, olio di frittura assorbito solo in parte, acqua salata della pasta, acqua di ammollo scartata, ingredienti "q.b.", carboidrati senza fibre, sale ricavato dal sodio.

## Che cosa non dimostra

- Che le corrispondenze con gli alimenti USDA siano giuste: sono in `CORRISPONDENZE.md`, da rivedere.
- Quanto olio o sale si assorbe davvero: sono stime, scritte nella ricetta.
- Le perdite in cottura: i valori sono quelli degli ingredienti usati.
- Densità, pezzi e spicchi vengono da `catalogo/forme.json` anche nella verifica.
"""
(R / 'docs/VERIFICA_NUTRIENTI.md').write_text(testo)
print(f'scarto massimo {peggiore:.3f}%')
sys.exit(peggiore > 1)
