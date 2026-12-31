"""
Trace the owner's "Decision Twin by Sagolik" and "Decision Passport by Sagolik" logos (supplied 31 December 2026) into
SVG, each coloured part on its own, and compare the result with the originals.

    apt-get install potrace && pip install pillow numpy
    python3 scripts/brand/trace_sagolik.py
    node scripts/brand/build-twin-icons.mjs

Nothing is redrawn: the outlines come from the masters in design/brand/decision-twin, and each colour is the median of
the part it fills. The one adaptation is decision-twin-logo-on-dark.svg, whose navy parts are light, because the
originals are made for white.
"""
import os, re, subprocess, tempfile
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.join(os.path.dirname(__file__), '../..')
SRC, OUT = os.path.join(ROOT, 'design/brand/decision-twin'), os.path.join(ROOT, 'public/brand/decision-twin')
S = 6

def coverage(rgb, ink):
    """0..1 per pixel: how much of it the ink covers, from the channel with the most contrast to white."""
    ch = int(np.argmin(ink))
    return np.clip((254.0 - rgb[..., ch]) / (254.0 - ink[ch]), 0, 1)

def region(rgb, box, seed):
    """Mask of the shape at `seed` (a flood fill, grown a little to keep its soft edge), or of everything in `box`."""
    h, w = rgb.shape[:2]
    m = Image.new('L', (w, h), 0)
    if seed is None:
        ImageDraw.Draw(m).rectangle(box, fill=255)
        return np.asarray(m) > 0
    ink = Image.fromarray(np.where(rgb.min(2) < 200, 128, 0).astype('uint8')).copy()  # a copy: floodfill does not write to a NumPy-backed image
    ImageDraw.floodfill(ink, seed, 255)
    return np.asarray(ink.point(lambda v: 255 if v == 255 else 0).filter(ImageFilter.MaxFilter(7))) > 0

def quad(cov, box):
    """A four-sided part with straight edges: fit each side to where the ink's edge falls, and join them."""
    x0, y0, x1, y1 = box
    xs, ys = np.arange(x0 + 12, x1 - 12), np.arange((y0 + y1) // 2 - 60, (y0 + y1) // 2 + 60)
    mid = (y0 + y1) // 2
    top = np.polyfit(xs + .5, mid - cov[y0 - 3:mid, xs].sum(0), 1)
    bottom = np.polyfit(xs + .5, mid + cov[mid:y1 + 4, xs].sum(0), 1)
    cx = (x0 + x1) // 2
    left, right = (cx - cov[ys, x0 - 3:cx].sum(1)).mean(), (cx + cov[ys, cx:x1 + 4].sum(1)).mean()
    pts = [(x, float(np.polyval(e, x))) for x, e in [(left, top), (right, top), (right, bottom), (left, bottom)]]
    return [('M', [pts[0]])] + [('L', [q]) for q in pts[1:]] + [('Z', [])]

def trace(cov, box, blur):
    x0, y0, x1, y1 = box[0] - 12, box[1] - 12, box[2] + 12, box[3] + 12
    im = Image.fromarray((255 - cov * 255).round().astype('uint8')).crop((x0, y0, x1, y1))
    im = im.resize(((x1 - x0) * S, (y1 - y0) * S), Image.BICUBIC).filter(ImageFilter.GaussianBlur(blur))
    with tempfile.TemporaryDirectory() as t:
        im.point(lambda v: 255 if v > 127 else 0).convert('1').save(f'{t}/in.pbm')
        subprocess.run(['potrace', f'{t}/in.pbm', '-s', '-o', f'{t}/o.svg', '-t', '200', '-a', '0.8', '-O', '0.5', '--flat'], check=True)
        svg = open(f'{t}/o.svg').read()
    H = float(re.search(r'translate\(0\.000000,([\d.]+)\)', svg).group(1))
    toks = re.findall(r'[MmCcLlZz]|-?\d+\.?\d*', ' '.join(re.findall(r'<path d="([^"]+)"', svg, re.S)))
    out, i, cx, cy, sx, sy, cmd = [], 0, 0, 0, 0, 0, None
    f = lambda x, y: (x0 + 0.1 * x / S, y0 + (H - 0.1 * y) / S)
    while i < len(toks):
        if re.match('[A-Za-z]', toks[i]):
            cmd = toks[i]; i += 1
        if cmd in 'Zz':
            out.append(('Z', [])); cx, cy = sx, sy; continue
        n = 6 if cmd in 'Cc' else 2
        v = list(map(float, toks[i:i + n])); i += n
        pts = [(cx + v[k], cy + v[k + 1]) if cmd.islower() else (v[k], v[k + 1]) for k in range(0, n, 2)]
        out.append((cmd.upper(), [f(*p) for p in pts])); cx, cy = pts[-1]
        if cmd in 'Mm':
            sx, sy = cx, cy; cmd = 'l' if cmd == 'm' else 'L'
    return out

def bounds(segs):
    p = np.array([q for _, pts in segs for q in pts])
    return p[:, 0].min(), p[:, 1].min(), p[:, 0].max(), p[:, 1].max()

def path(segs, ox, oy):
    return ''.join(c + ' '.join(f'{x - ox:.1f} {y - oy:.1f}' for x, y in p) for c, p in segs)

def svg(parts, colours, title, names=None, down=None):
    names = names or list(parts)
    b = np.array([bounds(parts[n]) for n in names])
    x0, y0, x1, y1 = b[:, 0].min(), b[:, 1].min(), b[:, 2].max(), b[:, 3].max()
    body = ''.join(f'<path fill="{colours[n]}" fill-rule="evenodd" d="{path(parts[n], x0, y0 - (down or {}).get(n, 0))}"/>' for n in names)
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {x1 - x0:.1f} {y1 - y0:.1f}"><title>{title}</title>{body}</svg>\n', (x0, y0, x1, y1)

def load(name, spec, straight=()):
    rgb = np.asarray(Image.open(os.path.join(SRC, name)).convert('RGB')).astype(float)
    parts, colours = {}, {}
    for part, (box, seed) in spec.items():
        m = region(rgb, box, seed)
        core = m & (np.asarray(Image.fromarray(rgb.max(2).astype('uint8')).filter(ImageFilter.MaxFilter(5))) < 252) & (rgb.min(2) < 170)
        ink = np.median(rgb[core], axis=0)
        ys, xs = np.where(m)
        cov, b = np.where(m, coverage(rgb, ink), 0), (xs.min(), ys.min(), xs.max(), ys.max())
        # The marks are long smooth lines: a little more blur removes pixel steps. The letters keep crisp corners.
        parts[part] = quad(cov, b) if part in straight else trace(cov, b, 5 if box is None else 2)
        colours[part] = '#%02x%02x%02x' % tuple(int(round(v)) for v in ink)
    return parts, colours

def save(name, content):
    with open(os.path.join(OUT, name), 'w') as fh:
        fh.write(content[0])
    x0, y0, x1, y1 = content[1]
    print(f'{name}: {x1 - x0:.1f} x {y1 - y0:.1f} at {x0:.1f},{y0:.1f}, {len(content[0])} bytes')

twin, c = load('decision-twin-master.png', {
    'left': (None, (400, 330)), 'right': (None, (500, 330)),
    'word': ((660, 225, 1930, 392), None), 'by': ((660, 405, 1200, 515), None),
})
print('Decision Twin', c)
dark = {**c, 'right': '#e7ecf4', 'word': '#ffffff', 'by': '#b4c0d2'}
save('decision-twin-logo-by-sagolik.svg', svg(twin, c, 'Decision Twin by Sagolik'))
save('decision-twin-logo-on-dark.svg', svg(twin, dark, 'Decision Twin by Sagolik'))
# Without the byline the name would sit high: centre it on the heads.
_, top, _, end = bounds(twin['left'])
_, wtop, _, wend = bounds(twin['word'])
centred = {'word': (top + end - wtop - wend) / 2}
save('decision-twin-compact.svg', svg(twin, c, 'Decision Twin', ['left', 'right', 'word'], centred))
save('decision-twin-compact-on-dark.svg', svg(twin, dark, 'Decision Twin', ['left', 'right', 'word'], centred))
save('decision-twin-mark.svg', svg(twin, c, 'Decision Twin', ['left', 'right']))
save('decision-twin-mark-on-dark.svg', svg(twin, dark, 'Decision Twin', ['left', 'right']))

passport, c = load('decision-passport-master.png', {
    'left': (None, (260, 380)), 'right': (None, (400, 460)),
    'word': ((580, 235, 2010, 409), None), 'by': ((580, 410, 1100, 515), None),
}, straight=('left',))
print('Decision Passport', c)
save('decision-passport-logo-by-sagolik.svg', svg(passport, c, 'Decision Passport by Sagolik'))
