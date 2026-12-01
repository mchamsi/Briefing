"""
Dev tool: renders the Figma layers listed in design/raw/render-list.json
(produced by figma-case-studies.py) through the Figma REST API, flattens them
on the case-study background, splits very tall renders into tiles, and writes
master images to assets-src/img/case/<slug>/. Then run `npm run images`.

Needs network access to api.figma.com with a Figma token
(header X-Figma-Token; in this repo's cloud environment it is injected).
"""
import json, os, subprocess, time, urllib.error, urllib.request
from PIL import Image

KEY = 'kODQyXFoTeqE7EPR2Wg3CF'
SCALE = 2
MAX_W = 2880          # 1440 css px @2x
TILE_H = 2400         # split renders taller than this (in output pixels)
RAW = 'design/raw/renders'
OUT = 'assets-src/img'
os.makedirs(RAW, exist_ok=True)

render = json.load(open('design/raw/render-list.json'))
token = os.environ.get('FIGMA_TOKEN', 'proxy-injected')

def api(url, tries=8):
    """GET with retry on rate limits (HTTP 429), honouring Retry-After."""
    for attempt in range(tries):
        try:
            req = urllib.request.Request(url, headers={'X-Figma-Token': token})
            with urllib.request.urlopen(req, timeout=300) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code != 429 or attempt == tries - 1:
                raise
            wait = min(int(e.headers.get('Retry-After') or 30), 120)
            print(f'rate limited, waiting {wait}s')
            time.sleep(wait)

# Background colour of each case-study frame (used to flatten transparency).
doc = json.load(open('design/raw/file.json'))
frames = {}
def walk(n):
    yield n
    for c in n.get('children', []):
        yield from walk(c)
for n in doc['document']['children'][0]['children']:
    fill = next((f['color'] for f in n.get('fills', []) if f.get('type') == 'SOLID'), {'r': 0, 'g': 0, 'b': 0})
    frames[n['name'].lower()] = tuple(round(fill[k] * 255) for k in 'rgb')
BG = {'effia-match': frames.get('effia match'), 'forever-connected': frames.get('forever connected'), 'gobi': frames.get('php')}

ids = [] if os.environ.get('OFFLINE') else [i for i, name in render.items() if not os.path.exists(f'{RAW}/{name.replace("/", "--")}.png')]
for start in range(0, len(ids), 6):
    batch = ids[start:start + 6]
    res = api(f'https://api.figma.com/v1/images/{KEY}?ids={",".join(batch)}&format=png&scale={SCALE}')
    for nid, url in res['images'].items():
        if not url:
            print('no render for', nid)
            continue
        subprocess.run(['curl', '-sSfL', '-o', f'{RAW}/{render[nid].replace("/", "--")}.png', url], check=True)
    print(f'rendered {start + len(batch)}/{len(ids)}')

tiles = {}
for nid, name in render.items():
    src = f'{RAW}/{name.replace("/", "--")}.png'
    if not os.path.exists(src):
        continue
    slug = name.split('/')[1]
    im = Image.open(src).convert('RGBA')
    if im.width > MAX_W:
        im = im.resize((MAX_W, round(im.height * MAX_W / im.width)), Image.LANCZOS)
    bg = Image.new('RGBA', im.size, (*(BG.get(slug) or frames.get(slug) or (0, 0, 0)), 255))
    bg.alpha_composite(im)
    im = bg.convert('RGB')
    os.makedirs(os.path.dirname(f'{OUT}/{name}'), exist_ok=True)
    if im.height > TILE_H * 1.25:
        parts = []
        n = -(-im.height // TILE_H)
        h = -(-im.height // n)
        for i in range(n):
            part = f'{name}-{chr(97 + i)}'
            im.crop((0, i * h, im.width, min(im.height, (i + 1) * h))).save(f'{OUT}/{part}.jpg', quality=88, optimize=True)
            parts.append(part)
        tiles[name] = parts
    else:
        im.save(f'{OUT}/{name}.jpg', quality=88, optimize=True)

# Replace tiled images in content.json by consecutive tile blocks.
if tiles:
    content = json.load(open('content/content.json'))
    for p in content['projects']:
        cs = p.get('caseStudy')
        if not cs:
            continue
        out = []
        for b in cs['blocks']:
            if b['type'] == 'image' and b['image'] in tiles:
                for i, part in enumerate(tiles[b['image']]):
                    out.append({**b, 'image': part, 'alt': b['alt'] if i == 0 else '', 'tile': True})
            else:
                out.append(b)
        cs['blocks'] = out
    json.dump(content, open('content/content.json', 'w'), ensure_ascii=False, indent=2)
print('tiled:', {k: len(v) for k, v in tiles.items()})
