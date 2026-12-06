"""
Make every photo small and fast:  python images/build.py

Put originals in images/src/ (any size, jpg/png/webp). For each entry in PHOTOS below it writes
images/<name>-<width>.avif and images/<name>-<width>.webp at the widths listed (never larger than the original),
plus cropped variants (CROPS) for the small portrait tiles. Then prints the srcset strings to paste into index.html.

AVIF is ~30-50% smaller than WebP; browsers that can't read AVIF fall back to the WebP files automatically.
"""
from pathlib import Path
from PIL import Image, ImageOps

HERE = Path(__file__).resolve().parent
SRC = HERE / 'src'
AVIF_Q = 52      # 0-100 (AVIF looks good much lower than JPEG/WebP numbers)
WEBP_Q = 72

# name: widths to generate
PHOTOS = {
    'chantier-hero': [640, 960, 1440, 2000],   # hero slides (cover a tall box, so they need width)
    'apropos':       [640, 960, 1300],
    'chantier-3':    [640, 1000],
    'immeuble':      [640, 900],
    'maison':        [640, 1100, 1800],          # hero slide + partners stage
    'phase-structure': [520, 800, 1200],         # phase cards (Unsplash photos, free licence)
    'phase-equip':     [520, 800, 1200],
    'phase-finish':    [520, 800, 1200],
    'proj-house':      [480, 800, 1200],         # "مشاريعكم" cards (Unsplash photos, free licence)
    'proj-building':   [480, 800, 1200],
    'proj-shop':       [480, 800],
    'proj-extension':  [480, 800],
}
# portrait tiles for the offers carousel: name: (source, focus x 0-1, focus y 0-1)
CROPS = {
    'tile-interior': ('amenagement', .45, .5),
    'tile-marble':   ('tiles-trad', .5, .5),
    'tile-garden':   ('maison', .78, .6),
    'tile-concrete': ('concrete-pour', .5, .42),
    'tile-glass':    ('immeuble', .35, .5),
    'tile-electric': ('breaker-panel', .42, .5),
}
TILE_RATIO = 4 / 5
TILE_WIDTHS = [300, 560]


def find(name):
    for ext in ('.webp', '.jpg', '.jpeg', '.png', '.avif'):
        p = SRC / f'{name}{ext}'
        if p.exists():
            return p
    raise FileNotFoundError(name)


def save(im, base, widths):
    out = []
    for w in widths:
        w = min(w, im.width)
        if out and out[-1] == w:
            continue
        r = im if w == im.width else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        r.save(HERE / f'{base}-{w}.avif', 'AVIF', quality=AVIF_Q, speed=4)
        r.save(HERE / f'{base}-{w}.webp', 'WEBP', quality=WEBP_Q, method=6)
        out.append(w)
    return out


def srcset(base, widths, fmt):
    return ', '.join(f'images/{base}-{w}.{fmt} {w}w' for w in widths)


def crop(im, ratio, fx, fy):
    W, H = im.size
    if W / H > ratio:                       # too wide: cut the sides
        w, h = round(H * ratio), H
    else:                                   # too tall: cut top/bottom
        w, h = W, round(W / ratio)
    x = min(max(round(fx * W - w / 2), 0), W - w)
    y = min(max(round(fy * H - h / 2), 0), H - h)
    return im.crop((x, y, x + w, y + h))


def main():
    report = {}
    for name, widths in PHOTOS.items():
        p = find(name)
        im = ImageOps.exif_transpose(Image.open(p)).convert('RGB')
        report[name] = (save(im, name, widths), im.size)
    for name, (src, fx, fy) in CROPS.items():
        im = ImageOps.exif_transpose(Image.open(find(src))).convert('RGB')
        report[name] = (save(crop(im, TILE_RATIO, fx, fy), name, TILE_WIDTHS), None)
    for name, (ws, size) in report.items():
        sizes = ' '.join(f'{w}:{(HERE / f"{name}-{w}.avif").stat().st_size // 1024}k/{(HERE / f"{name}-{w}.webp").stat().st_size // 1024}k' for w in ws)
        print(f'{name:15} {sizes}   original {size or ""}')


if __name__ == '__main__':
    main()
