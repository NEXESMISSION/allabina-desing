"""
Cut an AI-generated icon sheet (a grid of icons) into separate transparent icons.

    python icons/ai/slice.py <sheet.png> <rows> <cols> name1,name2,...   (names left→right, top→bottom)

For each cell it removes the plain background (or keeps the sheet's own transparency),
trims to the object, centres it on a square canvas and saves icons/ai/<name>.webp (256×256).
Use "-" as a name to skip a cell.
"""
import sys
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image

OUT = Path(__file__).resolve().parent
SIZE = 256        # output size (shown at ≤ 64 px, so this is sharp on retina screens)
PAD = 0.08        # empty margin around the object, as a share of the size
SHADOWS = False   # True: grey floor shadows become see-through (good on dark), but it also eats white parts of icons


def background_alpha(rgb: np.ndarray):
    """Alpha from colour distance to the background, keeping only background that touches the border.
    With SHADOWS on, grey floor shadows become see-through dark shadows (see SHADOWS above)."""
    h, w, _ = rgb.shape
    border = np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]]).astype(float)
    bg = np.median(border, axis=0)
    dist = np.sqrt(((rgb.astype(float) - bg) ** 2).sum(axis=2))
    near = dist < 26                       # clearly background
    f = rgb.astype(float)
    lum = f @ [0.299, 0.587, 0.114]
    bg_lum = float(bg @ [0.299, 0.587, 0.114])
    shadow = ~near & (f.max(axis=2) - f.min(axis=2) < 22) & (lum < bg_lum) & (lum > 120)
    if not SHADOWS:
        shadow &= False
    passable = near | shadow
    # flood fill from the border through "near background" pixels only
    seen = np.zeros((h, w), bool)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if passable[y, x] and not seen[y, x]:
                seen[y, x] = True; q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if passable[y, x] and not seen[y, x]:
                seen[y, x] = True; q.append((y, x))
    while q:
        y, x = q.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and passable[ny, nx] and not seen[ny, nx]:
                seen[ny, nx] = True; q.append((ny, nx))
    alpha = np.full((h, w), 255.0)
    alpha[seen] = 0
    sh = seen & shadow                     # shadow: dark ink, as opaque as it was darker than the background
    alpha[sh] = np.clip((bg_lum - lum[sh]) / (bg_lum - 20), 0, 1) * 255
    out = rgb.copy()
    out[sh] = (20, 23, 26)
    # soft edge: pixels next to removed background fade with their distance to the background colour
    edge = np.zeros((h, w), bool)
    edge[1:, :] |= seen[:-1, :]; edge[:-1, :] |= seen[1:, :]; edge[:, 1:] |= seen[:, :-1]; edge[:, :-1] |= seen[:, 1:]
    edge = edge & ~seen & ~shadow
    alpha[edge] = np.clip((dist[edge] - 26) / 40, 0, 1) * 255
    return out, alpha.astype(np.uint8)


def cut(cell: Image.Image) -> Image.Image:
    rgba = np.array(cell.convert('RGBA'))
    if rgba[..., 3].min() > 250:           # no real transparency: remove the plain background
        rgba[..., :3], rgba[..., 3] = background_alpha(rgba[..., :3])
    ys, xs = np.where(rgba[..., 3] > 24)
    if len(xs) == 0:
        raise ValueError('empty cell')
    box = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
    obj = Image.fromarray(rgba).crop(box)
    inner = round(SIZE * (1 - 2 * PAD))
    obj.thumbnail((inner, inner), Image.LANCZOS)
    canvas = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
    canvas.paste(obj, ((SIZE - obj.width) // 2, (SIZE - obj.height) // 2), obj)
    return canvas


def cuts(sheet: Image.Image, n: int, axis: int) -> list:
    """Cut lines between the n icons along one axis: the middle of each empty gap, or an even split if the gaps are unclear."""
    rgb = np.array(sheet.convert('RGB')).astype(float)
    bg = np.median(np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]]), axis=0)
    ink = (np.sqrt(((rgb - bg) ** 2).sum(axis=2)) > 30).sum(axis=axis)   # axis 0 → per column, 1 → per row
    size = len(ink)
    runs, on = [], False
    for i, v in enumerate(ink):
        if v > 3 and not on:
            start, on = i, True
        elif v <= 3 and on:
            runs.append((start, i)); on = False
    if on:
        runs.append((start, size))
    runs = [r for r in runs if r[1] - r[0] > size / n / 4]                  # ignore specks
    if len(runs) != n:
        return [round(k * size / n) for k in range(n + 1)]
    return [0] + [(runs[k][1] + runs[k + 1][0]) // 2 for k in range(n - 1)] + [size]


def main():
    sheet_path, rows, cols, names = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4].split(',')
    sheet = Image.open(sheet_path)
    W, H = sheet.size
    if len(names) != rows * cols:
        sys.exit(f'need {rows * cols} names, got {len(names)}')
    xs, ys = cuts(sheet, cols, 0), cuts(sheet, rows, 1)
    for i, name in enumerate(names):
        if name == '-':
            continue
        r, c = divmod(i, cols)
        cell = sheet.crop((xs[c], ys[r], xs[c + 1], ys[r + 1]))
        icon = cut(cell)
        icon.save(OUT / f'{name}.webp', 'WEBP', quality=90, method=6)
        print(f'ok {name}.webp')


if __name__ == '__main__':
    main()
