"""Prepara le foto scaricate dal workflow "Foto": versione grande sotto 150 KB, miniatura quadrata, crediti nella ricetta.

    python3 -I script/sistema-foto.py foto.zip      (serve Pillow)
"""
import io, json, pathlib, re, sys, zipfile
from PIL import Image, ImageOps

RADICE = pathlib.Path(__file__).resolve().parent.parent
z = zipfile.ZipFile(sys.argv[1])


def salva(im, percorso, massimo):
    for q in range(80, 30, -6):
        im.save(percorso, quality=q, method=6)
        if percorso.stat().st_size <= massimo:
            return
    raise SystemExit(f'{percorso.name}: troppo pesante')


for id_, f in json.loads(z.read('elenco.json')).items():
    im = ImageOps.exif_transpose(Image.open(io.BytesIO(z.read(f'{id_}.jpg')))).convert('RGB')
    im.thumbnail((1200, 1200), Image.LANCZOS)
    cartella = RADICE / 'public' / 'foto'
    salva(im, cartella / f'{id_}.webp', 145_000)
    lato = min(im.size)
    x, y = (im.width - lato) // 2, (im.height - lato) // 2
    salva(im.crop((x, y, x + lato, y + lato)).resize((440, 440), Image.LANCZOS), cartella / f'{id_}-p.webp', 32_000)
    p = RADICE / 'catalogo' / 'ricette' / f'{id_}.json'
    r = json.loads(p.read_text())
    licenza = 'Pubblico dominio' if f['licenza'].lower() == 'public domain' else f['licenza']
    url = re.sub('^http:', 'https:', f['urlLicenza']) or ('https://creativecommons.org/publicdomain/zero/1.0/' if licenza == 'CC0' else f['link'])
    r['immagine'] = {
        'file': f'foto/{id_}.webp', 'larghezza': im.width, 'altezza': im.height, 'alt': f'Foto del piatto: {r["nome"]}',
        'autore': f['autore'][:120] or 'Autore non indicato', 'licenza': licenza, 'urlLicenza': url, 'link': f['link'],
        'modifiche': 'Ridimensionata e convertita in WebP; miniatura ritagliata.',
    }
    p.write_text(json.dumps(r, ensure_ascii=False, indent=2) + '\n')
    print(id_, licenza, im.size)
