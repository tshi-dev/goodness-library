"""Download the 604 pages of the Madinah Mushaf into _template/site/img/ (about 70 MB, once).

    python _tools/fetch_mushaf.py

Source: files.quran.app (King Fahd Glorious Quran Printing Complex pages, 1260 px wide).
Each page is kept pixel for pixel (lossless WebP), only the file format changes.
"""
import io, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image

OUT = Path(__file__).resolve().parent.parent / '_template' / 'site' / 'img'
URL = 'https://files.quran.app/hafs/madani/width_1260/page{:03}.png'


def page(n):
    f = OUT / f'{n:03}.webp'
    if f.exists() and f.stat().st_size > 0:
        return 0
    with urllib.request.urlopen(URL.format(n), timeout=60) as r:
        im = Image.open(io.BytesIO(r.read()))
        im.load()
    tmp = f.with_suffix('.part')
    im.save(tmp, 'webp', lossless=True, method=6, quality=100)
    tmp.replace(f)
    return 1


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(8) as ex:
        got = sum(ex.map(page, range(1, 605)))
    missing = [n for n in range(1, 605) if not (OUT / f'{n:03}.webp').exists()]
    print(f'downloaded {got}, already had {604 - got - len(missing)}, missing {len(missing)}')
    sys.exit(1 if missing else 0)
