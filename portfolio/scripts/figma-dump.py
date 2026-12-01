"""Dev helper: dump texts/shapes of a Figma frame (from design/raw/file.json) sorted by position."""
import json, sys
d = json.load(open('design/raw/file.json'))
idx = {}
def index(n, parent=None):
    idx[n['id']] = n
    for c in n.get('children', []): index(c, n)
index(d['document'])
def hexc(p):
    c = p['color']; a = p.get('opacity', 1) * c.get('a', 1)
    h = '#%02x%02x%02x' % tuple(round(c[k] * 255) for k in 'rgb')
    return h + (f'@{a:.2f}' if a < 0.99 else '')
def fills(n, key='fills'):
    return ','.join(hexc(p) if p['type'] == 'SOLID' else p['type'] for p in n.get(key, []) if p.get('visible', True))
root = idx[sys.argv[1]]; ox, oy = root['absoluteBoundingBox']['x'], root['absoluteBoundingBox']['y']
mode = sys.argv[2] if len(sys.argv) > 2 else 'text'
rows = []
def walk(n):
    if not n.get('visible', True): return
    b = n.get('absoluteBoundingBox') or {}
    pos = f"x{round(b.get('x',0)-ox)} y{round(b.get('y',0)-oy)} w{round(b.get('width',0))} h{round(b.get('height',0))}"
    if n['type'] == 'TEXT':
        s = n.get('style', {})
        lh = s.get('lineHeightPx'); ls = s.get('letterSpacing', 0)
        st = f"{s.get('fontFamily')} {s.get('fontWeight')}{' i' if s.get('italic') else ''} {s.get('fontSize')}/{round(lh,1) if lh else '-'} ls{round(ls,2)} {s.get('textCase','')} {s.get('textAlignHorizontal','')[:1]} {fills(n)}"
        rows.append((b.get('y',0), f"{n['id']} [{pos}] {st} :: {n.get('characters','')!r}"))
    elif mode == 'all' and n['type'] in ('RECTANGLE','FRAME','GROUP','VECTOR','ELLIPSE','INSTANCE','LINE'):
        r = n.get('cornerRadius', '')
        eff = ';'.join(f"{e['type']}" for e in n.get('effects', []) if e.get('visible', True))
        rows.append((b.get('y',0), f"{n['id']} [{pos}] {n['type']} '{n['name'][:28]}' fill={fills(n)} stroke={fills(n,'strokes')}/{n.get('strokeWeight','')} r={r} {eff}"))
    for c in n.get('children', []): walk(c)
walk(root)
for _, r in sorted(rows, key=lambda t: t[0]): print(r)
