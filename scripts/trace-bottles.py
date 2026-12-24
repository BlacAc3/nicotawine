"""Traces bottle outlines and flattens labels from the producers' photos in the portfolio PDF.

    pdfimages -png "NICOTAWINES ITALIAN PORTFOLIO.pdf" photos/im
    python3 -I scripts/trace-bottles.py photos [slug ...]
    python3 -I scripts/trace-bottles.py photos pictures     cuts the photos out into public/photos and stops

Writes src/three/outlines.js, src/three/dress.js and public/labels/*.webp. Needs Pillow and numpy.
Pieces marked `restored` are not overwritten: their flat view goes to photos/flat, to be restored by hand first.
"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

photos, root, only = Path(sys.argv[1]), Path(__file__).resolve().parent.parent, sys.argv[2:]
WALL = 0.34  # glass thickness in cm, checked against the two bottles whose real size is known

# Photos. mask: image holding the cut-out (white = bottle); without one the ground is white and anything darker is bottle.
# crop: the bottle's place on a full page. base: row where the bottle ends and its shadow begins. side: the cleaner half. mid: its axis, where a shadow hides it.
PHOTOS = {
    0: {}, 13: dict(mask=14), 22: {}, 29: {}, 40: dict(mask=41), 50: dict(mask=51), 55: dict(base=1352), 77: {}, 79: dict(dark=238), 82: dict(base=745, side='left', mid=272.5),
    87: dict(mask=88), 89: {}, 90: {}, 91: {}, 92: {}, 93: {}, 94: {}, 99: dict(mask=100), 105: dict(mask=106), 111: dict(mask=112), 117: dict(mask=118), 123: dict(mask=124),
    133: dict(mask=134), 145: dict(mask=146), 149: {}, 162: dict(mask=162), 202: dict(crop=(1900, 1850, 2560, 3860)), 203: dict(mask=204, base=4100), 206: dict(mask=207, side='right', base=4099), 209: dict(mask=210, base=3932), 212: dict(mask=213, base=4092),
}
# H, r: real height and radius in cm where the portfolio gives them. close: a stretch of neck to bridge. foil, label: distance from the top as a share of the height.
SHAPES = {
    'belbo': dict(photo=13, H=29.3, r=4.33, foil=.205, label=(.69, .8935)),
    'borgognotta': dict(photo=40, H=31.0, r=4.065, foil=.197, label=(.694, .912)),
    'conic': dict(photo=99, foil=.184, label=(.431, .7065)),
    'diva': dict(photo=162, foil=.24, label=(.648, .917)),
    'prosecco': dict(photo=0, foil=.395, label=(.70, .918)),
    'lambrusco': dict(photo=22, foil=.243, label=(.645, .888)),
    'shouldered': dict(photo=77, foil=.21, label=(.425, .855), close=(.13, .23)),
    'greta': dict(photo=82, foil=.183, label=(.65, .915)),
    'slim': dict(photo=92, foil=.195, label=(.748, .855), close=(.12, .22)),
    'passo': dict(photo=202, foil=.19, label=(.605, .93)),
    'broad': dict(photo=203, foil=.23, label=(.467, .815)),
    'straight': dict(photo=206, foil=.243, label=(.47, .845)),
    'dolcevita': dict(photo=133, foil=.075, label=(.3, .97)),
    'spirit': dict(photo=149, foil=.202, label=(.535, .815), ml=700),
}
# Pieces of paper and print on each bottle, in the order they are laid on.
# span: top and bottom edge at the centre of the photo, as shares of the bottle's height; both snap to the nearest real edge unless snap=0.
# side: half-width over the bottle's radius, or (left, right). arc: half-angle, for paper that runs past what the photo sees.
# past: what to show beyond `view` degrees: mirror, repeat, double (the front again on the back), or the other side (left / right). twin: past this angle repeat the left side; the angle may change down the label.
# photo: another bottle's photo, where the same paper shows more clearly.
# take: where that photo has it. restored: see above. clear: the restored picture has see-through parts.
# bend: how much lower the centre of the top and bottom edges hangs than their sides; measured from the photo when left out.
# gain: a touch more light on papers that print pale. cut: 'dark' removes the glass around a shaped label, 'ink' keeps only print on white, 'key' keeps only what stands out from its ground.
def doc(top, bottom, bend=(-.005, -.005), **more): return dict(name='doc', span=(top, bottom), arc=180, view=60, past='repeat', bend=bend, snap=0, tall=240, **more)
def miral(photo): return dict(photo=photo, shape='conic', pieces=[dict(span=(.431, .7065), bend=(0, .021), view=77, arc=112, twin=((0, 43), (.42, 36), (.68, 50)), snap=0)])
def scansano(photo, shape, span, band, foil): return dict(photo=photo, shape=shape, foil=foil, pieces=[dict(span=span, side=.84, gain=1.1), doc(*band)])
def torre(photo): return dict(photo=photo, shape='shouldered', pieces=[dict(span=(.4326, .8583), side=.96, view=74, bend=(.0146, .0218), snap=0, gain=1.08), doc(.1495, .2095, bend=(-.005, .004), photo=79), dict(name='foil', span=(.114, .1435), side=.88, bend=(-.004, -.004), cut='key', snap=0, tall=220)])
def janare(photo): return dict(photo=photo, shape='slim', pieces=[
    dict(name='sign', span=(.4, .67), side=.72, bend=(0, 0), snap=0, clear=1, restored=1), dict(span=(.748, .855), side=.68, bend=(0, 0), snap=0, clear=1, restored=1),
    doc(.146, .1975, photo=203, take=(.1715, .2315)), dict(name='foil', span=(.05, .135), side=.45, bend=(0, 0), snap=0, clear=1, restored=1)])
DRESS = {
    'miral-merlot': miral(99), 'miral-syrah': miral(105), 'miral-nero-davola': miral(111), 'miral-grillo': miral(117), 'miral-chardonnay': miral(123),
    'fina-perricone': dict(photo=50, shape='conic', pieces=[dict(span=(.428, .712), bend=(0, .021), view=74, arc=112, past='right', cut='dark', shine=215, snap=0, tall=1100), dict(name='foil', span=(.147, .174), side=.72, cut='key', snap=0, tall=220)]),
    'fina-kike': dict(photo=87, shape='conic', pieces=[dict(span=(.372, .748), side=.985, view=80, bend=(0, .008), cut='dark', glass=100, shine=165, even=0, gain=1.12, snap=0, tall=1100), dict(name='foil', span=(.147, .174), side=.72, cut='key', snap=0, tall=220)]),
    'frentana-rubesto': dict(photo=55, shape='shouldered', foil=.187, pieces=[dict(span=(.4465, .752), side=(-.94, .985), bend=(-.002, .012), snap=0, restored=1)]),
    'torre-vinaria-montepulciano': torre(77), 'torre-vinaria-pecorino': torre(79),
    'passo-del-sud-appassimento': dict(photo=202, shape='passo', foil=.212, pieces=[dict(span=(.572, .934), arc=80, view=78, bend=(0, .008), cut='dark', snap=0, tall=1100), dict(name='foil', span=(.115, .212), side=.8, cut='key', snap=0, tall=360)]),
    'scansano-ansonica': scansano(203, 'broad', (.467, .815), (.1715, .2315), .2315), 'scansano-vigna-fiorini': scansano(212, 'broad', (.475, .823), (.184, .245), .245),
    'scansano-vin-del-fattore': scansano(209, 'broad', (.471, .822), (.181, .241), .241), 'scansano-capoccia': scansano(206, 'straight', (.471, .846), (.184, .245), .245),
    'dolce-vita-strawberry-margarita': dict(photo=133, shape='dolcevita', pieces=[dict(span=(.085, .975), arc=180, past='double', cut='ink', snap=0, tall=2000)]),
    'dolce-vita-blackberry-daiquiri': dict(photo=145, shape='dolcevita', pieces=[dict(span=(.085, .975), arc=180, past='double', cut='ink', snap=0, tall=2000)]),
    'scanavino-prosecco': dict(photo=0, shape='prosecco', pieces=[dict(span=(.695, .922), side=.8, bend=(0, 0), snap=0, clear=1, restored=1), dict(name='foil', span=(.145, .36), side=.62, bend=(0, 0), snap=0, clear=1, restored=1)]),
    'settecani-lambrusco': dict(photo=22, shape='lambrusco', pieces=[dict(span=(.645, .888), side=.878, restored=1), dict(name='foil', span=(.19, .236), side=.93, bend=(0, 0), snap=0, clear=1, restored=1)]),
    'settecani-loviu': dict(photo=29, shape='lambrusco', foil=.258, pieces=[dict(span=(.623, .888), side=.813, restored=1), dict(name='foil', span=(.205, .258), side=.93, bend=(0, 0), restored=1)]),
    'donna-greta': dict(photo=82, shape='greta', pieces=[dict(span=(.655, .922), side=.97, snap=0, bend=(0, .004), restored=1)]), # the print on its capsule cannot be read in the photo, so the capsule stays plain
    'moriez-brandy': dict(photo=149, shape='spirit', pieces=[dict(span=(.53, .818), side=.96, bend=(0, 0), snap=0, clear=1, restored=1), dict(name='foot', span=(.828, .91), side=.9, bend=(0, 0), snap=0, clear=1, restored=1)]),
    'janare-falanghina': janare(89), 'janare-greco': janare(90), 'janare-fiano': janare(91), 'janare-aglianico': janare(92), 'janare-rosso-riserva': janare(94),
    'janare-lucchero': dict(photo=93, shape='slim', pieces=[dict(span=(.4215, .878), side=.6, restored=1), doc(.146, .1975, photo=203, take=(.1715, .2315)), dict(name='foil', span=(.05, .135), side=.45, bend=(0, 0), snap=0, clear=1, restored=1)]),
}

def load(n): return Image.open(photos / f'im-{n:03d}.png')
def photo(n):
    im, box = load(n).convert('RGB'), PHOTOS.get(n, {}).get('crop'); return im.crop(box) if box else im

seen = {}
def outline(n):  # half-widths from the top down, the axis, and the first row
    if n in seen: return seen[n]
    P = PHOTOS[n]
    if 'mask' in P: m = np.asarray(load(P['mask']).convert('L')).astype(float) / 255
    else:
        d = np.asarray(photo(n)).min(2) < P.get('dark', 200); d[:, :1] = d[:, -1:] = False
        m = np.zeros(d.shape)
        for y in range(len(d)):
            x = np.flatnonzero(d[y])
            if len(x) > 1: m[y, x[0]:x[-1] + 1] = 1
    if 'base' in P: m[P['base']:] = 0
    rows = np.where(m.sum(1) > m.shape[1] * .04)[0]; m = m[rows[0]:rows[-1] + 1]
    half = m.sum(1) / 2                       # soft edges count for part of a pixel
    n0 = len(half); mids = (m * np.arange(m.shape[1])).sum(1) / np.maximum(m.sum(1), 1e-6)
    mid = float(np.median(mids[int(n0 * .02):int(n0 * .2)] if 'side' in P else mids))
    mid = P.get('mid', mid)
    if 'side' in P:                           # trust one edge only
        left = np.array([np.flatnonzero(r > .5)[0] if (r > .5).any() else mid for r in m]); right = np.array([np.flatnonzero(r > .5)[-1] + 1 if (r > .5).any() else mid for r in m])
        half = mid - left if P['side'] == 'left' else right - mid
    seen[n] = half, mid, int(rows[0]); return seen[n]

def volume(r, dy, stop):  # millilitres of drink below `stop`, less the hollow in the base
    y = np.arange(len(r)) * dy
    inside = np.clip(r - WALL, 0, None)[(y > .5) & (y < stop)]
    return np.pi * (inside ** 2).sum() * dy - 35

if only == ['pictures']:  # the producer's own photo of every bottle, cut out, for The Cellar
    (root / 'public/photos').mkdir(parents=True, exist_ok=True)
    masked = {'scanavino-moscato-dasti': (13, 14), 'scanavino-barolo': (40, 41), 'diva-mango': (180, 181), 'diva-cherry': (182, 183), 'diva-pineapple': (191, 192), 'diva-peach': (193, 194)}
    for slug in sorted({*DRESS, *masked}):
        n, m = masked.get(slug, (None, None)) if slug in masked else (DRESS[slug]['photo'], None)
        im = photo(n)
        if m:
            a = load(m).convert('L'); im = im.resize(a.size, Image.LANCZOS)
        else:
            half, mid, first = outline(n); half = half.copy(); c = SHAPES[DRESS[slug]['shape']].get('close')
            if c:                             # a pale neck band is lost against a white ground: bridge it
                i, j = (int(len(half) * k) for k in c); half[i:j] = np.maximum(half[i:j], np.interp(np.arange(i, j), [i, j], [np.median(half[i - 9:i]), np.median(half[j:j + 9])]))
            k = np.zeros((im.height, 1)); k[first:first + len(half), 0] = half
            a = Image.fromarray((np.clip(k - np.abs(np.arange(im.width) + .5 - mid)[None] - .4, 0, 1) * 255).astype('uint8'))
        im.putalpha(a); im = im.crop(a.point(lambda v: 255 * (v > 40)).getbbox())
        if im.height > 1000: im = im.resize((round(im.width * 1000 / im.height), 1000), Image.LANCZOS)
        im.save(root / f'public/photos/{slug}.webp', quality=84); print(slug, *im.size)
    sys.exit()

out, report = {}, []
for name, s in SHAPES.items():
    half = outline(s['photo'])[0][::-1]; n = len(half)   # from the base up
    if 'close' in s:                          # a pale neck band is lost against a white ground: bridge it
        a, b = int(n * (1 - s['close'][1])), int(n * (1 - s['close'][0])); half = half.copy(); half[a:b] = np.maximum(half[a:b], np.interp(np.arange(a, b), [a, b], [np.median(half[a - 9:a]), np.median(half[b:b + 9])]))
    k = max(3, n // 400) | 1; width = 2 * k + 1
    med = np.array([np.median(half[max(0, i - k):i + k + 1]) for i in range(n)])
    smooth = np.convolve(np.pad(med, k, mode='edge'), np.ones(width) / width, 'valid')
    half = np.where((np.arange(n) > n * .03) & (np.arange(n) < n * .97), smooth, half)
    ml = s.get('ml', 750)
    if 'H' in s:
        H = s['H']; r = half * H / n; r *= s['r'] / r.max()
    else:                                     # find the size that holds its volume with 5.5 cm of air on top
        lo, hi = 20., 40.
        for _ in range(40):
            H = (lo + hi) / 2; r = half * H / n
            lo, hi = (H, hi) if volume(r, H / n, H - 5.5) < ml else (lo, H)
    report.append(f"{name:12} {H:.1f} cm tall, {r.max() * 2:.2f} cm wide, holds {volume(r, H / n, H - 5.5):.0f} ml")
    y = (np.arange(n) + .5) * H / n
    # Keep the points a straight line would miss.
    keep = [0, n - 1]
    def split(a, b):
        if b - a < 2: return
        t = (y[a:b + 1] - y[a]) / (y[b] - y[a]); gap = np.abs(r[a:b + 1] - (r[a] + (r[b] - r[a]) * t)); k = int(gap.argmax())
        if gap[k] > .012: keep.append(a + k); split(a, a + k); split(a + k, b)
    split(0, n - 1)
    pts = [[round(float(r[i]), 3), round(float(y[i]), 3)] for i in sorted(set(keep))]
    neck = float(np.median(r[(y > H * .955) & (y < H * .985)]))
    out[name] = dict(H=round(H, 2), r=round(float(r.max()), 3), neck=round(neck, 3), foil=round(H * (1 - s['foil']), 2),
                     label=[round(H * (1 - s['label'][1]), 2), round(H * (1 - s['label'][0]), 2)], points=pts)

def grow(m, k): return np.asarray(Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.MaxFilter(2 * k + 1))) > 127
def outside(free):  # the part of `free` that touches the border
    k = 2; small = Image.fromarray((np.pad(free[::k, ::k], 1, constant_values=True) * 255).astype('uint8')).copy(); ImageDraw.floodfill(small, (0, 0), 128)
    big = np.kron((np.asarray(small)[1:-1, 1:-1] == 128), np.ones((k, k), bool))[:free.shape[0], :free.shape[1]]
    return big
def soft(m, r=1.2): return np.asarray(Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r))).astype(float) / 255

(root / 'public/labels').mkdir(parents=True, exist_ok=True); (photos / 'flat').mkdir(exist_ok=True)
dress = {}
for slug, D in DRESS.items():
    H = out[D['shape']]['H']; made = []
    for L in D['pieces']:
        shot = L.get('photo', D['photo']); half, mid, first = outline(shot); n = len(half); img = np.asarray(photo(shot)).astype(float)
        top, bottom = L['span']
        if L.get('snap', 1):                  # move each edge to the strongest step nearby, at the centre
            x = slice(int(mid - half.max() * .12), int(mid + half.max() * .12)); lum = np.median(img[:, x].mean(2), 1); w0 = max(1, int(n * .0015))
            def snap(v):
                c = int(first + v * n); rng = np.arange(c - int(n * .008), c + int(n * .008) + 1); step = [abs(lum[i:i + w0].mean() - lum[i - w0:i].mean()) for i in rng]
                return (rng[int(np.argmax(step))] - first) / n if max(step) > 6 else v
            top, bottom = snap(top), snap(bottom)
        bend = L.get('bend')
        if bend is None:                      # look for the same edge part-way round, on both sides, and compare
            bend = []
            for v in (top, bottom):
                got = []
                for deg in (-48, -38, 38, 48):
                    t0 = np.radians(deg); c = int(first + v * n); X = int(mid + half[min(n - 1, int(v * n))] * np.sin(t0)); lum = img[:, X - 3:X + 4].mean((1, 2)); w0 = max(1, int(n * .0015))
                    rng = np.arange(max(w0, c - int(n * .013)), min(len(lum) - w0, c + int(n * .013)) + 1); step = np.array([abs(lum[i:i + w0].mean() - lum[i - w0:i].mean()) for i in rng])
                    if step.max() > 10: got.append((c - rng[int(step.argmax())]) / n / (1 - np.cos(t0)))
                bend.append(float(np.median(got)) if len(got) > 1 else 0.)
        side = L.get('side'); lo, hi = side if isinstance(side, tuple) else (-(side or 1), side or 1)
        a0, a1 = (-np.radians(L['arc']), np.radians(L['arc'])) if 'arc' in L else (np.arcsin(lo), np.arcsin(hi))
        name = slug + ('-' + L['name'] if 'name' in L else ''); file = f'{name}.webp'
        made.append(dict(src=name, y0=round(H * (1 - bottom), 3), y1=round(H * (1 - top), 3), a0=round(float(a0), 4), a1=round(float(a1), 4), **({'clear': True} if 'cut' in L or 'clear' in L else {})))
        if only and slug not in only: continue
        if 'take' in L: top, bottom = L['take']
        view = np.radians(L.get('view', 90)); R = np.median(half[int(n * top):int(n * bottom)]); h = L.get('tall', 900); w = int(h * (a1 - a0) * R / ((bottom - top) * n))
        th = np.linspace(a0, a1, w); past = np.abs(th) > view; way = L.get('past', 'mirror')
        if way == 'repeat': th = (th + view) % (2 * view) - view
        elif way == 'double':
            th = (th + np.pi / 2) % np.pi - np.pi / 2; q = np.radians(70); th = np.where(np.abs(th) > q, np.sign(th) * (q + (np.abs(th) - q) * .7), th)
        else:
            back = view - np.abs((np.abs(th) + view) % (4 * view) - 2 * view)  # keeps folding for paper that goes right round
            th = np.where(past, back * (np.sign(th) if way == 'mirror' else 1 if way == 'right' else -1), th)
        v = np.linspace(0, 1, h)[:, None]; b0, b1 = bend; th = np.repeat(th[None], h, 0)
        if 'twin' in L:                       # both sides alike: use the clearer left one
            seam = np.zeros((h, 1))
            for at, deg in L['twin']: seam[v >= at] = np.radians(deg)
            th = np.where(np.linspace(a0, a1, w)[None] > seam, -np.abs(th), th)
        yy = (top + (bottom - top) * v - (b0 + (b1 - b0) * v) * (1 - np.cos(th))) * n
        rr = half[np.clip(yy.astype(int), 0, n - 1)]
        xx = mid + rr * np.sin(th); yy = yy + first
        x0, y0 = np.clip(xx.astype(int), 0, img.shape[1] - 2), np.clip(yy.astype(int), 0, img.shape[0] - 2); fx, fy = (xx - x0)[..., None], (yy - y0)[..., None]
        t = (img[y0, x0] * (1 - fx) + img[y0, x0 + 1] * fx) * (1 - fy) + (img[y0 + 1, x0] * (1 - fx) + img[y0 + 1, x0 + 1] * fx) * fy
        cut = L.get('cut'); alpha = None
        if cut == 'dark':                     # glass is dark and colourless; paper is not
            glass = (t.max(2) < L.get('glass', 78)) | ((t.max(2) - t.min(2) < 22) & (t.max(2) < L.get('shine', 120)))
            alpha = soft(~grow(outside(glass), 1))
        if cut == 'ink':                      # unmix the print from the white bottle under it
            blur = np.asarray(Image.fromarray(np.clip(t, 0, 255).astype('uint8')).resize((w // 8, h // 8)).filter(ImageFilter.MaxFilter(15)).filter(ImageFilter.GaussianBlur(9)).resize((w, h), Image.BICUBIC)).astype(float)
            q = np.clip(t / np.maximum(blur, 40), 0, 1); a = np.clip((1 - q.min(2) - .05) / .95, 0, 1); alpha = np.clip(a * 1.05, 0, 1)
            t = 255 * np.clip((q - (1 - a[..., None])) / np.maximum(a[..., None], .02), 0, 1)
        if cut == 'key':
            g0, g1 = np.median(t[:h // 9], 0), np.median(t[-h // 9:], 0); u = np.linspace(0, 1, h)[:, None, None]; ground = g0[None] * (1 - u) + g1[None] * u; gap = np.abs(t - ground).max(2); alpha = np.clip((gap - 16) / 40, 0, 1)
            gold = np.median(t[alpha > .9], 0) if (alpha > .9).any() else np.array([210, 190, 140]); t = np.broadcast_to(gold, t.shape).copy()
        if cut is None or cut == 'dark':      # even out the studio light: the paper's own colour should be the same all the way across
            if cut is None: band = np.median(t[int(h * .03):int(h * .1)], 0)
            else:
                ok = [i for i in range(w) if (alpha[:, i] > .95).sum() > h * .15]; got = np.array([np.median(t[alpha[:, i] > .95, i], 0) for i in ok])
                band = np.stack([np.interp(np.arange(w), ok, got[:, c]) for c in range(3)], 1)
            k = max(3, w // (40 if cut is None else 14)); band = np.stack([np.convolve(np.pad(band[:, c], k, mode='edge'), np.ones(2 * k + 1) / (2 * k + 1), 'valid') for c in range(3)], 1).mean(1, keepdims=True)
            if L.get('even', 1): t = np.clip(t * np.clip(np.median(band, 0) / np.maximum(band, 8), .6, 1.6)[None], 0, 255)
        if 'gain' in L: t = 255 * np.clip(t / 255, 0, 1) ** (1 / L['gain'] ** 2)
        im = Image.fromarray(np.clip(t, 0, 255).astype('uint8'))
        if alpha is not None: im.putalpha(Image.fromarray((alpha * 255).astype('uint8')))
        im.save(photos / f'flat/{name}.png') if L.get('restored') else im.save(root / 'public/labels' / file, quality=86)
        report.append(f'{name}: {w} x {h}, edges {top:.4f} {bottom:.4f}, bend {bend[0]:.4f} {bend[1]:.4f}')
    dress[slug] = dict(**({'foil': round(H * (1 - D['foil']), 2)} if 'foil' in D else {}), pieces=made)

head = '// Made by scripts/trace-bottles.py from the producers’ photos. Centimetres and radians.'
dump = lambda o: ''.join(f"  {json.dumps(k)}: {json.dumps(v, separators=(',', ':'))},\n" for k, v in o.items())
(root / 'src/three/outlines.js').write_text(f'{head} Points are [radius, height].\nexport const outlines = {{\n{dump(out)}}}\n')
(root / 'src/three/dress.js').write_text(f'{head} The paper on each bottle: picture, bottom and top edge, left and right edge.\nexport const dress = {{\n{dump(dress)}}}\n')
print('\n'.join(report))
