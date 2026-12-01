"""
Dev tool (fallback when the Figma render quota is exhausted): for case-study
visuals that are essentially one photo/screenshot, download the original image
fill (GET /v1/files/:key/images) and crop it like Figma does, instead of
rendering the layer. Figures made of "image + caption" become image + caption.

    python3 scripts/figma-raw-images.py
"""
import json, os, subprocess
from PIL import Image

KEY = 'kODQyXFoTeqE7EPR2Wg3CF'
RAW = 'design/raw/fills'
OUT = 'assets-src/img'
os.makedirs(RAW, exist_ok=True)

d = json.load(open('design/raw/file.json'))
fills = json.load(open('design/raw/imagefills.json'))['meta']['images']
render = json.load(open('design/raw/render-list.json'))
done = {f[:-4].replace('--', '/') for f in os.listdir('design/raw/renders')}

def walk(n):
    yield n
    for c in n.get('children', []):
        if c.get('visible', True):
            yield from walk(c)

idx = {n['id']: n for n in walk(d['document'])}
bb = lambda n: n.get('absoluteBoundingBox') or {'width': 0, 'height': 0, 'x': 0, 'y': 0}

def image_fill(n):
    return next((f for f in n.get('fills', []) if f.get('type') == 'IMAGE' and f.get('visible', True)), None)

def crop(im, fill, w, h):
    """Reproduce Figma's scale modes for a w×h box."""
    mode = fill.get('scaleMode', 'FILL')
    if mode in ('CROP', 'STRETCH') and fill.get('imageTransform'):
        (a, _, tx), (_, d_, ty) = fill['imageTransform']
        box = (round(tx * im.width), round(ty * im.height), round((tx + a) * im.width), round((ty + d_) * im.height))
        return im.crop(box)
    if mode == 'FIT':
        return im
    # FILL: cover-crop to the box ratio
    r = w / h
    if im.width / im.height > r:
        nw = round(im.height * r)
        return im.crop(((im.width - nw) // 2, 0, (im.width - nw) // 2 + nw, im.height))
    nh = round(im.width / r)
    return im.crop((0, (im.height - nh) // 2, im.width, (im.height - nh) // 2 + nh))

captions, made = {}, []
for nid, name in render.items():
    if name in done or os.path.exists(f'{OUT}/{name}.jpg'):
        continue
    n = idx[nid]
    area = bb(n)['width'] * bb(n)['height'] or 1
    imgs = [k for k in walk(n) if image_fill(k)]
    if not imgs:
        continue
    big = max(imgs, key=lambda k: bb(k)['width'] * bb(k)['height'])
    texts = [k for k in walk(n) if k['type'] == 'TEXT']
    vectors = sum(1 for k in walk(n) if k['type'] in ('VECTOR', 'BOOLEAN_OPERATION'))
    ratio = bb(big)['width'] * bb(big)['height'] / area
    figure = len(imgs) == 1 and len(texts) == 1 and ratio > 0.6
    if not (figure or (ratio > 0.8 and len(texts) <= 2 and vectors <= 6)):
        continue
    fill = image_fill(big)
    url = fills.get(fill['imageRef'])
    if not url:
        continue
    src = f'{RAW}/{fill["imageRef"]}'
    if not os.path.exists(src):
        subprocess.run(['curl', '-sSfL', '-o', src, url], check=True)
    im = Image.open(src).convert('RGB')
    im = crop(im, fill, bb(big)['width'], bb(big)['height'])
    if im.width > 2880:
        im = im.resize((2880, round(im.height * 2880 / im.width)), Image.LANCZOS)
    os.makedirs(os.path.dirname(f'{OUT}/{name}'), exist_ok=True)
    im.save(f'{OUT}/{name}.jpg', quality=88, optimize=True)
    made.append(name)
    if figure:
        captions[name] = texts[0]['characters'].strip()

# Add captions to the content blocks of figure images.
content = json.load(open('content/content.json'))
for p in content['projects']:
    for b in p.get('caseStudy', {}).get('blocks', []):
        items = b['items'] if b['type'] == 'gallery' else [b] if b['type'] == 'image' else []
        for it in items:
            if it['image'] in captions:
                it['caption'] = captions[it['image']]
json.dump(content, open('content/content.json', 'w'), ensure_ascii=False, indent=2)
print(len(made), 'images from original fills;', len(captions), 'with captions')
