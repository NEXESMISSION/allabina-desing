"""
Al Labina: every image small and fast, today and for every image added later.

    python tools/optimize-images.py              make what is missing, then list any problems in the pages
    python tools/optimize-images.py --fix        also fix the <img> tags it knows how to fix
    python tools/optimize-images.py --check F..  only list problems in these files (the Claude hook uses this)
    python tools/optimize-images.py --watch      keep running: new images get their small copies as they land
    python tools/optimize-images.py --hook       read a Claude Code hook event on stdin (see .claude/settings.json)

What it makes (never touches images/src/ or icons/ai/sheet-*.png, those are the originals):
  * icons/ai/NAME.webp|png  ->  NAME-64.webp, NAME-128.webp, NAME-192.webp (a PNG icon also gets NAME.webp).
    Pages show icons at 16-60px, so a phone downloads a ~2 KB copy instead of the ~10 KB 256px original.
  * a PNG/JPG put in images/, images/px/ or presentations/img/  ->  a .webp next to it (at most 2000px wide).
  * a heavy .webp photo there (over 60 KB and over 0.12 bytes per pixel)  ->  re-saved smaller, once.
  Photos for the home page keep their own build: python images/build.py (AVIF + WebP at set widths).

What every <img> must have (checked in *.html and in the <img> templates inside *.js):
  * width + height (no jumping while it loads), decoding="async", loading="lazy" (or "eager" only in the
    first screen; add fetchpriority="high" on the one big hero photo)
  * an icons/ai icon: srcset with its -64/-128/-192 copies and a sizes that says how big it shows
  * local files are .webp/.avif/.svg and exist; photos under 300 KB (make smaller widths and use srcset)
  * live photos www.allabina.site/api/files/...?w= only 160, 320, 640, 960 or 1280: any other width
    makes the API send the full original JPEG (about 90 KB instead of 2-15 KB)
  * Unsplash links keep auto=format (AVIF/WebP), q at most 75 and w at most 1600
An <img> with data-kind-ic or data-noopt is left alone (scripts swap its src).
"""
import json
import os
import re
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ICONS = ROOT / 'icons' / 'ai'
ICON_WIDTHS = (64, 128, 192)
PHOTO_DIRS = [ROOT / 'images', ROOT / 'images' / 'px', ROOT / 'presentations' / 'img']
SIZE_COPY = re.compile(r'-\d+$')           # name-480 is already a size copy, never a source
BACKUP = re.compile(r'\.(pre|orig|bak|old)[\w-]*\.(html|js|css)$')   # realisations.pre-days.html and such
MANIFEST = ROOT / 'tools' / '.images-done.json'
HOOK_STATE = ROOT / 'tools' / '.hook-seen.json'  # per session: time of its last shell command
API_WIDTHS = {160, 320, 640, 960, 1280}
MAX_PHOTO_W = 2000
MAX_KB = 300
WEBP_Q_ICON = 75        # small icon copies; with ALPHA_Q 60 they look the same as 100 on yellow, 35% lighter
ALPHA_Q_ICON = 60
WEBP_Q_PHOTO = 74

# How wide each icon shows (CSS px, the most it gets on any screen), measured on every page on 2026-12-06.
# Key: the icon's own class when it is not plain "ic3d", else its parent's first class. Unknown -> DEFAULT.
DEFAULT_ICON_PX = 64
ICON_PX = {
    'pt-hands': 382, 'cta-hero': 365, 'et-end-art': 250, 'st-site': 237, 'jr-icons': 206, 'ah-sheet-art': 167,
    'fn-board-art': 117, 'st-key': 105, 'bd-b': 99, 'md-cta-ic': 96, 'pp-join-ic': 96, 'bd-trowel': 90,
    'an-join-ic': 84, 'ah-pro-ic': 80, 'bq-end-ic': 80, 'fn-pro-ic': 80, 'mt-next-ic': 80, 'tm-ic': 79,
    'st-ic': 78, 'mt-card-ic': 78, 'of-ad-ph': 65, 'pj-ic': 60, 'rz-cta-ic': 56, 'cm-end-ic': 56, 'bd-av': 56,
    'cm-step-ic': 55, 'side-ic': 52, 'po-wc-ic': 52, 'fn-step-ic': 50, 'bd-float': 50, 'lb-stat-ic': 48,
    'ap-step-ic': 48, 'et-card-ic': 48, 'bq-det-ic': 48, 'mt-finish-ic': 48, 'pa-mini-ic': 48, 'hw-ic': 46,
    'rl-head-note': 46, 'ap-go-key': 46, 'an-note-ic': 46, 'ch-cat-ic': 46, 'fn-note-ic': 46, 'po-craft-ic': 46,
    'px-go-ic': 44, 'ap-get-ic': 44, 'cm-strip-ic': 44, 'side-info': 44, 'mt-col': 44, 'dd-f-ic': 43,
    'ap-for-go-ic': 42, 'et-time-ic': 42, 'bq-crew-ic': 42, 'ch-proj-ic': 42, 'cm-q-ic': 42, 'mt-ex-ic': 42,
    'pb-step-ic': 42, 'pb-call-ic': 42, 'mm-ic': 40, 'an-how-ic': 40, 'bq-pack-ic': 40, 'pv-disc': 40,
    'pa-how-ic': 40, 'of-tool-ic': 38, 'fc-ic': 38, 'et-plan-ic': 38, 'ah-btn': 38, 'fn-btn': 38,
    'po-fact-ic': 38, 'pb-fact-ic': 38, 'hw-trust-ic': 36, 'hw-disc': 36, 'pt-chip': 36, 'pb-pay-ic': 36,
    'dd-ic': 35, 'pc-icon': 35, 'rl-chip': 34, 'rz-disc': 34, 'ap-rule-ic': 34, 'bq-tip': 34, 'bq-brick-ic': 34,
    'md-note': 34, 'pv-dock-call': 34, 'po-tr-ic': 34, 'pa-fan-ic': 34, 'ax-tile': 33, 'btn-ic3d': 32,
    'ax-mini-av': 31, 'lb-pill-ic': 30, 'arrow-swap': 30, 'ap-pill-ic': 30, 'ap-note-ic': 30, 'et-pill-ic': 30,
    'bq-btn': 30, 'cm-pill-ic': 30, 'mt-time': 30, 'md-btn': 30, 'pv-call-ic': 30, 'po-in-ic': 30,
    'po-ask-ic': 30, 'po-note-ic': 30, 'pb-pill-ic': 30, 'pa-tr-ic': 30, 'of-disc': 28, 'of-tab-ic': 28,
    'an-chip-ic': 28, 'ah-chip-ic': 28, 'bq-det-wa': 28, 'ch-saved-ic': 28, 'wz-chip-ic': 28, 'pp-cat-ic': 28,
    'po-mq-ic': 28, 'pa-perk-ic': 27, 'ch-w-ic': 26, 'pv-ic': 26, 'po-chip-ic': 26, 'po-ph-tel': 25,
    'pb-wall-foot-ic': 25, 'mm-dot': 24, 'lb-flag': 24, 'lb-legend-ic': 24, 'tm-key': 24, 'rs-cat-ic': 24,
    'rz-chip-ic': 24, 'ap-k-ic': 24, 'an-tag': 24, 'cm-row-ic': 24, 'ax-ic': 24, 'pb-k-ic': 24, 'cta-float': 23,
    'nu-ring': 22, 'nu-av': 22, 'ch-tag-ic': 22, 'pc-city': 22, 'po-m-call-ic': 21, 'hw-stop': 20,
    'bq-brick-flag': 20, 'bq-det-safe': 20, 'ch-pin': 20, 'st-tag-ic': 18, 'bd-pin': 18, 'cm-ring': 17,
    'cm-pin': 16, 'cm-arch': 16, 'cm-shield': 16,
}

VOID = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr', 'param'}
TAG_RE = re.compile(
    r'<!--.*?-->|<(script|style)\b[^>]*>.*?</\1\s*>|<(/?)([a-zA-Z][\w:-]*)((?:[^>"\']|"[^"]*"|\'[^\']*\')*)>',
    re.S | re.I)
ATTR_RE = re.compile(r'([\w:@.-]+)(?:\s*=\s*("[^"]*"|\'[^\']*\'|[^\s>]+))?')
JS_IMG_RE = re.compile(r'<img\b(?:[^>`$]|\$\{[^}]*\})*>', re.I)
LOCAL_RE = re.compile(r'''(?<![\w/.:])((?:\.\./)?(?:images|icons|img)/[\w\-./${}]+\.(png|jpe?g|gif|webp|avif|svg))''', re.I)
API_RE = re.compile(r'allabina\.site/api/files/[a-z]+/[^"\'\s?]*\?w=(\$\{[^}]*\}|\d+)')
UNSPLASH_RE = re.compile(r'images\.unsplash\.com/photo-[\w-]+(\?[^"\'\s,)]*)?')
ICON_SRC_RE = re.compile(r'^((?:\.\./)?icons/ai/)([\w\-${}]+)\.webp(?:\?[\w=&.-]*)?$')  # ?v=2 cache-busters too


def rel(p):
    return Path(p).resolve().relative_to(ROOT).as_posix()


def attrs_of(s):
    out = {}
    for m in ATTR_RE.finditer(s):
        v = m.group(2)
        if v and v[0] in '"\'':
            v = v[1:-1]
        out[m.group(1).lower()] = v if v is not None else ''
    return out


# --------------------------------------------------------------------------- making the small files

def _pil():
    from PIL import Image, ImageOps  # imported only when there is work, so the hook stays quick
    return Image, ImageOps


def _manifest():
    try:
        return json.loads(MANIFEST.read_text(encoding='utf-8'))
    except Exception:
        return {}


def _stamp(p):
    st = p.stat()
    return f'{st.st_size}:{int(st.st_mtime)}'


def icon_sources():
    if not ICONS.exists():
        return []
    out = []
    for p in sorted(ICONS.iterdir()):
        if p.suffix.lower() not in ('.webp', '.png') or p.name.startswith('sheet-') or SIZE_COPY.search(p.stem):
            continue
        if p.suffix.lower() == '.png' and (ICONS / f'{p.stem}.webp').exists() and \
                (ICONS / f'{p.stem}.webp').stat().st_mtime >= p.stat().st_mtime:
            continue  # the webp made from it is the source now
        out.append(p)
    return out


def make_icons(say):
    made = []
    for src in icon_sources():
        Image = None
        webp = ICONS / f'{src.stem}.webp'
        if src.suffix.lower() == '.png':
            Image, _ = _pil()
            im = Image.open(src)
            im = im.convert('RGBA') if im.mode in ('P', 'LA', 'RGBA') or 'transparency' in im.info else im.convert('RGB')
            im.save(webp, 'WEBP', quality=85, method=6)
            made.append(rel(webp))
        for w in ICON_WIDTHS:
            out = ICONS / f'{src.stem}-{w}.webp'
            if out.exists() and out.stat().st_mtime >= webp.stat().st_mtime:
                continue
            if Image is None:
                Image, _ = _pil()
            im = Image.open(webp)
            im = im.convert('RGBA') if im.mode in ('P', 'LA', 'RGBA') else im.convert('RGB')
            if im.width > w:
                im = im.resize((w, max(1, round(im.height * w / im.width))), Image.LANCZOS)
            im.save(out, 'WEBP', quality=WEBP_Q_ICON, alpha_quality=ALPHA_Q_ICON, method=6)
            made.append(rel(out))
    if made:
        say(f'icons: made {len(made)} small copies ({", ".join(made[:6])}{" ..." if len(made) > 6 else ""})')
    return made


def make_photos(say):
    made, shrunk = [], []
    done = _manifest()
    changed = False
    for d in PHOTO_DIRS:
        if not d.exists():
            continue
        for p in sorted(d.iterdir()):
            if not p.is_file():
                continue
            ext = p.suffix.lower()
            key = rel(p)
            if ext in ('.png', '.jpg', '.jpeg'):
                out = p.with_suffix('.webp')
                if out.exists() and out.stat().st_mtime >= p.stat().st_mtime:
                    continue
                Image, ImageOps = _pil()
                im = ImageOps.exif_transpose(Image.open(p))
                im = im.convert('RGBA') if im.mode in ('P', 'LA', 'RGBA') else im.convert('RGB')
                if im.width > MAX_PHOTO_W:
                    im = im.resize((MAX_PHOTO_W, round(im.height * MAX_PHOTO_W / im.width)), Image.LANCZOS)
                im.save(out, 'WEBP', quality=WEBP_Q_PHOTO, method=6)
                made.append(f'{rel(out)} ({p.stat().st_size // 1024} KB -> {out.stat().st_size // 1024} KB)')
            elif ext == '.webp':
                if done.get(key) == _stamp(p):
                    continue
                size = p.stat().st_size
                Image, _ = _pil()
                im = Image.open(p)
                w, h = im.size
                if size > 60 * 1024 and (size / (w * h) > 0.12 or w > MAX_PHOTO_W) and im.mode in ('RGB', 'RGBA', 'P'):
                    im = im.convert('RGBA' if im.mode != 'RGB' and 'A' in im.getbands() else 'RGB')
                    if im.width > MAX_PHOTO_W and not SIZE_COPY.search(p.stem):
                        im = im.resize((MAX_PHOTO_W, round(im.height * MAX_PHOTO_W / im.width)), Image.LANCZOS)
                    tmp = p.with_name(p.stem + '.tmp.webp')
                    im.save(tmp, 'WEBP', quality=WEBP_Q_PHOTO, method=6)
                    if tmp.stat().st_size < size * 0.88:
                        os.replace(tmp, p)
                        shrunk.append(f'{key} ({size // 1024} KB -> {p.stat().st_size // 1024} KB)')
                    else:
                        tmp.unlink()
                done[key] = _stamp(p)
                changed = True
    if changed:
        MANIFEST.parent.mkdir(exist_ok=True)
        MANIFEST.write_text(json.dumps(done, indent=0, sort_keys=True), encoding='utf-8')
    if made:
        say('photos: made ' + '; '.join(made) + '. Point the page at the .webp.')
    if shrunk:
        say('photos: made smaller ' + '; '.join(shrunk))
    return made + shrunk


def make_px_small(say):
    """images/px photos come as NAME-480/-900/...: make NAME-240 too, for thumbnails (40-120px on screen)."""
    d = ROOT / 'images' / 'px'
    if not d.exists():
        return []
    groups = {}
    for p in d.glob('*.webp'):
        m = re.match(r'^(.*)-(\d+)$', p.stem)
        if m:
            groups.setdefault(m.group(1), []).append((int(m.group(2)), p))
    made = []
    for base, items in sorted(groups.items()):
        items.sort()
        if items[0][0] <= 240:
            continue
        src = items[0][1]
        out = d / f'{base}-240.webp'
        if out.exists() and out.stat().st_mtime >= src.stat().st_mtime:
            continue
        Image, _ = _pil()
        im = Image.open(src).convert('RGB')
        im = im.resize((240, round(im.height * 240 / im.width)), Image.LANCZOS)
        im.save(out, 'WEBP', quality=WEBP_Q_PHOTO, method=6)
        made.append(rel(out))
    if made:
        say(f'photos: made {len(made)} thumbnail copies ({", ".join(made[:4])}{" ..." if len(made) > 4 else ""})')
    return made


def make_all(say):
    return make_icons(say) + make_px_small(say) + make_photos(say)


# --------------------------------------------------------------------------- reading the pages

def walk_imgs(html):
    """Yield (match, attrs, parent_tag, parent_first_class) for every <img> outside <script>/<style>."""
    stack = []
    for m in TAG_RE.finditer(html):
        if m.group(0).startswith('<!--') or m.group(1):
            continue
        close, name, rest = m.group(2), m.group(3).lower(), m.group(4)
        if close:
            for i in range(len(stack) - 1, -1, -1):
                if stack[i][0] == name:
                    del stack[i:]
                    break
            continue
        a = attrs_of(rest)
        if name == 'img':
            ptag, pcls = stack[-1] if stack else ('', '')
            yield m, a, ptag, pcls
            continue
        if name in VOID or rest.rstrip().endswith('/'):
            continue
        stack.append((name, (a.get('class') or '').split()[0] if a.get('class') else ''))


def icon_key(a, ptag, pcls):
    own = (a.get('class') or '').split()
    if own and own[0] != 'ic3d' and own[0] in ICON_PX:
        return own[0]
    return pcls or ('<' + ptag)


def icon_srcset(prefix, name, real_w=None):
    """srcset for an icon; uses every size copy that exists plus the original."""
    parts = [f'{prefix}{name}-{w}.webp {w}w' for w in ICON_WIDTHS]
    if '${' not in name:
        for p in sorted(ICONS.glob(f'{name}-*.webp'), key=lambda q: int(q.stem.rsplit('-', 1)[1]) if q.stem.rsplit('-', 1)[1].isdigit() else 0):
            w = p.stem.rsplit('-', 1)[1]
            if w.isdigit() and int(w) not in ICON_WIDTHS and (real_w is None or int(w) < real_w):
                parts.append(f'{prefix}{name}-{w}.webp {w}w')
    parts.append(f'{prefix}{name}.webp {real_w or 256}w')
    return ', '.join(parts)


def _img_size(path):
    try:
        Image, _ = _pil()
        with Image.open(path) as im:
            return im.size
    except Exception:
        return None


def _svg_size(path):
    try:
        t = path.read_text(encoding='utf-8', errors='replace')[:2000]
        m = re.search(r'viewBox="[\d.\-]+\s+[\d.\-]+\s+([\d.]+)\s+([\d.]+)"', t)
        if m:
            return round(float(m.group(1))), round(float(m.group(2)))
    except Exception:
        pass
    return None


def local_path(src, page):
    if src.startswith(('http:', 'https:', 'data:', '//')) or '${' in src:
        return None
    return (Path(page).parent / src.split('?')[0].split('#')[0]).resolve()


def problems_in_tag(a, tag, page, dynamic=False):
    """Problems in one <img>; tag is the raw text. dynamic = a JS template whose attributes we cannot see."""
    out = []
    if 'data-kind-ic' in a or 'data-noopt' in a:
        return out
    src = a.get('src') or ''
    if not dynamic:
        for k in ('width', 'height'):
            if k not in a:
                out.append(f'no {k}= (set the file\'s real size so the page does not jump)')
        if a.get('decoding') != 'async':
            out.append('add decoding="async"')
        if a.get('loading') not in ('lazy', 'eager') and '${' not in (a.get('loading') or ''):
            out.append('add loading="lazy" (or loading="eager" if it is in the first screen)')
    # a srcset whose smallest file is far bigger than the box: e.g. sizes="40px" but nothing under 480w
    sz = re.fullmatch(r'\s*(?:auto\s*,\s*)?(\d+)px\s*', a.get('sizes') or '')
    ws = [int(w) for w in re.findall(r'\s(\d+)w(?:,|$)', a.get('srcset') or '')]
    if sz and ws and min(ws) > max(4 * int(sz.group(1)), 250):
        out.append(f'shows at {sz.group(1)}px but the smallest file in srcset is {min(ws)}w: add a small one '
                   '(images/px NAME-240.webp, API ?w=160, Unsplash w=160)')
    if a.get('loading') == 'lazy' and a.get('fetchpriority') == 'high':
        out.append('fetchpriority="high" with loading="lazy": the hero photo must be eager')
    # Chrome reads sizes="auto, …" only on lazy images; on any other it falls back to 100vw = the biggest file
    if (a.get('sizes') or '').lstrip().startswith('auto') and a.get('loading') != 'lazy' \
            and '${' not in (a.get('loading') or '') + (a.get('sizes') or ''):
        out.append('sizes="auto, …" only works with loading="lazy"; an eager image gets the biggest file. '
                   'Use sizes="Npx" (the shown width) instead')
    m = ICON_SRC_RE.match(src)
    if m and 'srcset' not in a and not SIZE_COPY.search(m.group(2)):
        out.append(f'icon without srcset: use {m.group(2)}-64/-128/-192.webp (run: python tools/optimize-images.py --fix {Path(page).name})')
    return out


def check_text(text, page):
    """All problems in one page/script/stylesheet, as (line, message)."""
    found = []
    line_of = lambda i: text.count('\n', 0, i) + 1
    is_html = page.endswith('.html')
    if is_html:
        for m, a, ptag, pcls in walk_imgs(text):
            for p in problems_in_tag(a, m.group(0), page):
                found.append((line_of(m.start()), p))
    elif page.endswith('.js'):
        for m in JS_IMG_RE.finditer(text):
            tag = m.group(0)
            if 'src=' not in tag:
                continue
            outside = re.sub(r'"[^"]*"|\'[^\']*\'', '""', tag)
            dynamic = '${' in outside
            for p in problems_in_tag(attrs_of(tag[4:-1]), tag, page, dynamic=dynamic):
                found.append((line_of(m.start()), p))
    # file references
    for m in LOCAL_RE.finditer(text):
        ref, ext = m.group(1), m.group(2).lower()
        if '${' in ref:
            continue
        if ext in ('png', 'jpg', 'jpeg', 'gif') and not ref.startswith(('images/src/', '../images/src/')) \
                and 'sheet-' not in ref:
            found.append((line_of(m.start()), f'{ref}: use a .webp (python tools/optimize-images.py makes one next to it)'))
            continue
        p = local_path(ref, page)
        if p is None:
            continue
        if not p.exists():
            found.append((line_of(m.start()), f'{ref}: file not found'))
        elif ext in ('webp', 'avif', 'png', 'jpg', 'jpeg') and p.stat().st_size > MAX_KB * 1024 and '/src/' not in ref:
            found.append((line_of(m.start()), f'{ref}: {p.stat().st_size // 1024} KB is too heavy, make a smaller width'))
        else:
            im = ICON_SRC_RE.match(ref)
            if im and '${' not in im.group(2) and not SIZE_COPY.search(im.group(2)) and \
                    not (ICONS / f'{im.group(2)}-64.webp').exists():
                found.append((line_of(m.start()), f'{ref}: small copies missing, run: python tools/optimize-images.py'))
    for m in API_RE.finditer(text):
        w = m.group(1)
        if w.isdigit() and int(w) not in API_WIDTHS:
            found.append((line_of(m.start()), f'?w={w}: the API only resizes to 160/320/640/960/1280, other widths send the full original'))
    for m in UNSPLASH_RE.finditer(text):
        q = m.group(1) or ''
        if 'auto=format' not in q:
            found.append((line_of(m.start()), 'Unsplash link without auto=format (AVIF/WebP)'))
        qm = re.search(r'[?&]q=(\d+)', q)
        if not qm or int(qm.group(1)) > 75:
            found.append((line_of(m.start()), 'Unsplash link: add q=70'))
        wm = re.search(r'[?&]w=(\d+)', q)
        if not wm or int(wm.group(1)) > 1600:
            found.append((line_of(m.start()), 'Unsplash link: add w= (at most 1600)'))
    return found


def check_files(files):
    report = {}
    for f in files:
        p = Path(f)
        if not p.exists() or p.suffix.lower() not in ('.html', '.js', '.css'):
            continue
        try:
            r = rel(p)
        except ValueError:
            continue
        if r.startswith(('tools/', 'presentations/', 'node_modules/')) or BACKUP.search(p.name):
            continue
        found = check_text(p.read_text(encoding='utf-8', errors='replace'), str(p))
        if found:
            report[r] = found
    return report


# --------------------------------------------------------------------------- fixing the pages

def _add(tag, extra):
    """Insert attributes before the closing > or /> of a tag."""
    end = len(tag) - (2 if tag.endswith('/>') else 1)
    head = tag[:end].rstrip()
    return f'{head} {extra}{tag[end:] if tag[end:] != "/>" else " />"}'


def fix_html(text, page):
    out, last, n = [], 0, 0
    for m, a, ptag, pcls in walk_imgs(text):
        tag = m.group(0)
        if 'data-kind-ic' in a or 'data-noopt' in a or ptag == 'picture':
            continue
        new = tag
        src = a.get('src') or ''
        im = ICON_SRC_RE.match(src)
        if im and 'srcset' not in a and '${' not in im.group(2) and not SIZE_COPY.search(im.group(2)):
            name = im.group(2)
            real = _img_size(ICONS / f'{name}.webp')
            px = ICON_PX.get(icon_key(a, ptag, pcls), DEFAULT_ICON_PX)
            sizes = f'auto, {px}px' if a.get('loading') == 'lazy' else f'{px}px'
            new = _add(new, f'srcset="{icon_srcset(im.group(1), name, real[0] if real else None)}" sizes="{sizes}"')
        if 'decoding' not in a:
            new = _add(new, 'decoding="async"')
        if ('width' not in a or 'height' not in a):
            p = local_path(src, page)
            if p and p.exists():
                wh = _svg_size(p) if p.suffix.lower() == '.svg' else _img_size(p)
                if wh:
                    if 'width' not in a:
                        new = _add(new, f'width="{wh[0]}"')
                    if 'height' not in a:
                        new = _add(new, f'height="{wh[1]}"')
        if new != tag:
            out.append(text[last:m.start()])
            out.append(new)
            last = m.end()
            n += 1
    out.append(text[last:])
    return ''.join(out), n


def fix_js(text):
    """Icon templates in scripts: <img ... src="icons/ai/${name}.webp" ...> gets srcset + sizes."""
    n = 0

    def one(m):
        nonlocal n
        tag = m.group(0)
        sm = re.search(r'src="((?:\.\./)?icons/ai/)([\w\-${}.]+?)\.webp"', tag)
        if not sm or 'srcset=' in tag or 'data-kind-ic' in tag:
            return tag
        cls = re.search(r'class="([\w-]+)', tag)
        px = ICON_PX.get(cls.group(1), DEFAULT_ICON_PX) if cls and cls.group(1) != 'ic3d' else 48
        n += 1
        extra = f'srcset="{icon_srcset(sm.group(1), sm.group(2))}" sizes="auto, {px}px"'
        return tag.replace(sm.group(0), f'{sm.group(0)} {extra}', 1)
    return JS_IMG_RE.sub(one, text), n


def fix_files(files, say):
    total = 0
    for f in files:
        p = Path(f)
        if not p.exists() or p.suffix.lower() not in ('.html', '.js'):
            continue
        for attempt in range(3):
            before_m = p.stat().st_mtime_ns
            text = p.read_text(encoding='utf-8')
            new, n = fix_html(text, str(p)) if p.suffix == '.html' else fix_js(text)
            if not n:
                break
            if p.stat().st_mtime_ns != before_m:
                continue  # someone saved it meanwhile: read again
            with open(p, 'w', encoding='utf-8', newline='') as fh:
                fh.write(new)
            say(f'{rel(p)}: fixed {n} <img>')
            total += n
            break
    return total


# --------------------------------------------------------------------------- entry points

def site_files():
    fs = [p for p in ROOT.glob('*.html')] + [p for p in ROOT.glob('*.js')]
    return [str(p) for p in sorted(fs) if not BACKUP.search(p.name)]


def format_report(report, limit=40):
    lines = []
    for f, items in report.items():
        for ln, msg in items:
            lines.append(f'{f}:{ln}  {msg}')
    more = len(lines) - limit
    return '\n'.join(lines[:limit]) + (f'\n... and {more} more' if more > 0 else '')


def hook():
    """Claude Code PostToolUse hook. Edit/Write of a page -> check it. Bash -> make small copies of new images."""
    try:  # read bytes: Arabic page text in the event is UTF-8, the Windows console default is not
        ev = json.loads(sys.stdin.buffer.read().decode('utf-8', errors='replace'))
    except Exception:
        return 0
    tool = ev.get('tool_name', '')
    notes = []
    try:
        make_all(notes.append)
    except Exception as e:  # a half-written image: the next tool call picks it up
        notes.append(f'(could not process a new image yet: {e})')
    problems, what = '', 'what you just wrote'
    if tool in ('Edit', 'Write', 'MultiEdit', 'NotebookEdit'):
        f = (ev.get('tool_input') or {}).get('file_path', '')
        rep = check_files([f]) if f else {}
        if rep:
            problems = format_report(rep, 25)
    elif tool in ('Bash', 'PowerShell'):
        # a script can write pages too: check the pages changed since this session's previous command
        now, sid = time.time(), ev.get('session_id') or '-'
        try:
            seen = json.loads(HOOK_STATE.read_text(encoding='utf-8'))
        except Exception:
            seen = {}
        since = seen.get(sid, now - 120)
        seen = {k: v for k, v in seen.items() if now - v < 7 * 86400}
        seen[sid] = now
        try:
            HOOK_STATE.write_text(json.dumps(seen), encoding='utf-8')
        except OSError:
            pass
        changed = [f for f in site_files() if os.path.getmtime(f) >= since - 1]
        rep = check_files(changed) if changed else {}
        if rep:
            problems = format_report(rep, 25)
            what = ('pages changed since your previous command (if another session changed one of them, '
                    'leave that file to it)')
    if problems:
        print(json.dumps({
            'decision': 'block',
            'reason': f'Image speed rules (tools/optimize-images.py) found problems in {what}. '
                      'Fix them now (python tools/optimize-images.py --fix FILE adds icon srcset, decoding and '
                      'sizes; the rest by hand):\n' + problems + ('\n' + '\n'.join(notes) if notes else ''),
        }))
    elif notes:
        print(json.dumps({'hookSpecificOutput': {
            'hookEventName': 'PostToolUse',
            'additionalContext': 'tools/optimize-images.py: ' + ' | '.join(notes) +
                                 ' Use the small copies: icons need srcset="NAME-64.webp 64w, NAME-128.webp 128w, '
                                 'NAME-192.webp 192w, NAME.webp 256w" and sizes.'}}))
    return 0


def main(argv):
    say = print
    if '--hook' in argv:
        return hook()
    if '--check' in argv:
        files = [a for a in argv if not a.startswith('--')]
        rep = check_files(files)
        if rep:
            print(format_report(rep, 200))
            return 1
        return 0
    if '--watch' in argv:
        say('watching icons/ai, images, images/px, presentations/img (Ctrl+C to stop)')
        while True:
            try:
                make_all(say)
            except Exception as e:  # a half-written file: try again next round
                say(f'(waiting: {e})')
            time.sleep(2)
    make_all(say)
    files = [a for a in argv if not a.startswith('--')] or site_files()
    if '--fix' in argv:
        fix_files(files, say)
    rep = check_files(files)
    if rep:
        n = sum(len(v) for v in rep.values())
        say(f'\n{n} problems:')
        say(format_report(rep, 300))
        return 1
    say('all images OK')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
