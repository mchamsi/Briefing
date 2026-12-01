"""
Dev tool: converts the case-study frames of the Figma file into content.json
blocks + a list of nodes to render as images.

    python3 scripts/figma-case-studies.py            # needs design/raw/file.json
    -> writes projects[].caseStudy in content/content.json
    -> writes design/raw/render-list.json (node id -> image name)
Then run scripts/figma-render.py to download the renders and `npm run images`.

Heuristics (per top-level layer, top to bottom):
  - nav / breadcrumb / footer layers are skipped (the site renders its own)
  - "NN + label + heading" text groups become `section` blocks; a paragraph
    beside them becomes the section's side text
  - layers that only contain text become `text` blocks
  - a row of similar frames that only contain text becomes a `cards` block
  - anything with images or vectors is rendered as an image (alt = its texts)
"""
import json, re

FRAMES = {
    'effia-match': '261:3126', 'effia': '240:99', 'gomycity': '259:2064', 'cube': '259:2625',
    'storycodes': '160:3028', 'matchin': '286:4433', 'gobi': '296:2968',
    'forever-connected': '297:10342', 'cogenis': '297:10343',
}
# Accent colour per case study (from Figma; lightened where needed for WCAG AA on black).
ACCENTS = {
    'effia': '#ED7308', 'effia-match': '#38BF58', 'gomycity': '#5FB0E8', 'cube': '#6EA8FF',
    'storycodes': '#B58CFF', 'matchin': '#16D4F5', 'gobi': '#7FD4FF', 'forever-connected': '#C9A27E',
    'cogenis': '#5A9EE0',
}
d = json.load(open('design/raw/file.json'))

def walk(n):
    yield n
    for c in n.get('children', []):
        if c.get('visible', True):
            yield from walk(c)

def bb(n):
    return n.get('absoluteBoundingBox') or {'x': 0, 'y': 0, 'width': 0, 'height': 0}

def texts(n):
    out = [t for t in walk(n) if t['type'] == 'TEXT' and t.get('characters', '').strip()]
    out.sort(key=lambda t: (round(bb(t)['y'] / 8), bb(t)['x']))
    return out

def clean(s):
    s = s.replace(' ', '\n').replace('\xa0', ' ')
    s = re.sub(r'[ \t]+\n', '\n', s)
    return s.strip()

def kinds(n):
    ks = set()
    for k in walk(n):
        if k is n:
            continue
        if k['type'] in ('VECTOR', 'BOOLEAN_OPERATION', 'STAR', 'POLYGON', 'ELLIPSE', 'LINE', 'INSTANCE'):
            ks.add('vector')
        if any(p.get('type') == 'IMAGE' and p.get('visible', True) for p in k.get('fills', [])):
            ks.add('image')
    if any(p.get('type') == 'IMAGE' for p in n.get('fills', [])):
        ks.add('image')
    return ks

def text_only(n):
    return n['type'] == 'TEXT' or ('children' in n and not kinds(n) and texts(n))

def font_size(t):
    return t.get('style', {}).get('fontSize', 16)

def is_nav(n):
    tx = [t['characters'] for t in texts(n)]
    return n['name'] == 'Frame 86' or tx[:4] == ['About', 'Work', 'Pricing', 'Contact']

def is_footer(n):
    return any('Download CV' in t['characters'] for t in texts(n))

def is_more(n):
    """The 'Discover more / See all projects' block — the site renders its own next-project link."""
    return any(t['characters'].strip().lower() == 'see all projects' for t in texts(n))

def is_quote(n):
    return any(clean(t['characters']).lower().replace('’', "'") == "client's request" for t in texts(n))

def is_crumb(n):
    return any(t['characters'].strip().startswith('Work /') for t in texts(n))

def section_from(ts):
    """['02', 'The ecosystem', 'From request…'] -> section block (or None)."""
    if not ts:
        return None
    first = clean(ts[0]['characters'])
    big = max(ts, key=font_size)
    if re.fullmatch(r'\d{1,2}', first) and len(ts) >= 2:
        rest = [t for t in ts[1:] if t is not big]
        side = '\n\n'.join(clean(t['characters']) for t in rest[1:])
        return {'type': 'section', 'num': first, 'label': clean(rest[0]['characters']) if rest else '', 'title': clean(big['characters']), **({'text': side} if side else {})}
    if font_size(big) >= 30 and len(ts) <= 3:
        others = [clean(t['characters']) for t in ts if t is not big]
        return {'type': 'section', 'label': others[0] if others and len(others[0]) < 40 else '', 'title': clean(big['characters']),
                **({'text': '\n\n'.join(others[1:] if others and len(others[0]) < 40 else others)} if others[1:] or (others and len(others[0]) >= 40) else {})}
    return None

def card_items(n):
    """A layer whose children are frames/groups with only text -> cards."""
    kids = [c for c in n.get('children', []) if c.get('visible', True) and c['type'] in ('FRAME', 'GROUP', 'INSTANCE')]
    if len(kids) < 2 or kinds(n) - {'vector'}:
        return None
    ws = [bb(c)['width'] for c in kids]
    hs = [bb(c)['height'] for c in kids]
    if max(ws) > 1.4 * min(ws) or max(hs) > 1.8 * min(hs):
        return None  # siblings of different shapes are not a card row
    items = []
    for c in sorted(kids, key=lambda c: (round(bb(c)['y'] / 20), bb(c)['x'])):
        ts = texts(c)
        if not ts or kinds(c):
            return None
        vals = [clean(t['characters']) for t in ts]
        sizes = [font_size(t) for t in ts]
        if len(vals) == 1:
            items.append({'text': vals[0]})
        elif len(vals) == 2:
            items.append({'title': vals[0], 'text': vals[1]})
        else:
            # small uppercase-ish first text = tag
            tag = vals[0] if sizes[0] <= min(sizes[1:]) and len(vals[0]) < 40 else None
            body = vals[1:] if tag else vals
            items.append({**({'tag': tag} if tag else {}), 'title': body[0], 'text': '\n\n'.join(body[1:])})
    return items

render = {}

def image_block(n, slug, idx):
    name = f"case/{slug}/{n['id'].replace(':', '-')}"  # stable: named after the Figma layer id
    render[n['id']] = name
    alt = ' · '.join(clean(t['characters']).replace('\n', ' ') for t in texts(n))[:300]
    b = bb(n)
    size = 'full' if b['width'] >= 1600 else 'wide' if b['width'] >= 1100 else 'natural'
    return {'type': 'image', 'image': name, 'alt': alt or f'{slug.replace("-", " ").title()} — design visual', 'size': size}

def convert(slug, fid):
    frame = next(n for n in walk(d['document']) if n['id'] == fid)
    fx, fy = bb(frame)['x'], bb(frame)['y']
    def flatten(nodes):
        out = []
        for c in nodes:
            if not c.get('visible', True):
                continue
            # unwrap big containers (whole-page groups) into their children
            kids_ = [k for k in c.get('children', []) if k.get('visible', True)]
            big_kids = [k for k in kids_ if bb(k)['height'] > 60]
            if (c['type'] in ('GROUP', 'FRAME', 'SECTION') and bb(c)['height'] > 1400
                    and len(kids_) <= 150 and len(big_kids) >= 3 and len(texts(c)) >= 5):
                out += flatten(c['children'])
            else:
                out.append(c)
        return out
    kids = flatten(frame.get('children', []))
    kids.sort(key=lambda c: (bb(c)['y'], bb(c)['x']))
    blocks, idx = [], 0
    pending_section = None
    # Intro: the "CONTEXT" area at the top becomes an `intro` block.
    ctx = next((t for t in walk(frame) if t['type'] == 'TEXT' and t.get('characters', '').strip().upper() == 'CONTEXT'), None)
    consumed = set()
    if ctx:
        cy = bb(ctx)['y']
        region = [n for n in kids if cy - 200 <= bb(n)['y'] <= cy + 300 and bb(n)['height'] < 900 and not is_quote(n) and not is_nav(n) and not is_crumb(n)]
        tx = [clean(t['characters']) for n in region for t in texts(n) if t is not ctx and clean(t['characters']).upper() != 'CONTEXT']
        imgs = [k for n in region for k in walk(n) if any(f.get('type') == 'IMAGE' and f.get('visible', True) for f in k.get('fills', []))]
        short = [t for t in tx if len(t) < 90]
        long_ = [t for t in tx if len(t) >= 90]
        intro = {'type': 'intro', 'label': 'Context', 'title': '', 'subtitle': short[0] if short else '', 'text': '\n\n'.join(long_)}
        if imgs:
            big = max(imgs, key=lambda k: bb(k)['width'] * bb(k)['height'])
            idx += 1
            name = f"case/{slug}/{big['id'].replace(':', '-')}"
            render[big['id']] = name
            intro['image'] = name
            intro['alt'] = f'{slug} product mockup'
        blocks.append(intro)
        consumed = {n['id'] for n in region}
    state = {'section': None, 'idx': idx}

    def emit_text_node(n):
        ts = texts(n)
        sec = section_from(ts)
        b = bb(n)
        if sec:
            blocks.append(sec)
            state['section'] = (sec, b)
            return
        body = '\n\n'.join(clean(t['characters']) for t in ts)
        ps = state['section']
        # paragraph beside a section heading -> the section's side text
        if ps and not ps[0].get('text') and b['y'] < ps[1]['y'] + ps[1]['height'] + 40 and b['x'] > ps[1]['x'] + 300:
            ps[0]['text'] = body
            return
        blocks.append({'type': 'text', 'text': body})
        state['section'] = None

    def handle(n):
        if is_nav(n) or is_crumb(n) or is_footer(n) or is_more(n):
            return
        b = bb(n)
        if b['width'] < 4 or b['height'] < 4:
            return
        kids_ = sorted([c for c in n.get('children', []) if c.get('visible', True)], key=lambda c: (round(bb(c)['y'] / 12), bb(c)['x']))
        if is_quote(n):
            ts = [clean(t['characters']) for t in texts(n)]
            body = max(ts, key=len)
            small = [t for t in ts if t != body and t.lower().replace('’', "'") != "client's request"]
            blocks.append({'type': 'quote', 'label': "Client's request", 'text': body, **({'author': small[0]} if small else {}), **({'role': small[1]} if len(small) > 1 else {})})
            state['section'] = None
            return
        # heading group followed by a card row -> handle the parts separately
        if len(kids_) >= 2 and kids_[0].get('children') and section_from(texts(kids_[0])):
            for c in kids_:
                handle(c)
            return
        cards = card_items(n) if kids_ else None
        if cards and len(cards) >= 2:
            blocks.append({'type': 'cards', 'columns': len(cards) if len(cards) <= 5 else 3, 'items': cards})
            state['section'] = None
            return
        if text_only(n) and len(texts(n)) > 25 and not card_items(n):
            state['idx'] += 1
            blocks.append(image_block(n, slug, state['idx']))  # flowchart/diagram made of text
            state['section'] = None
            return
        if text_only(n):
            # a container of several multi-text groups -> handle each part
            if len(kids_) > 1 and any(len(texts(c)) >= 2 for c in kids_) and not section_from(texts(n)):
                for c in kids_:
                    handle(c)
                return
            if len(kids_) > 1 and any(len(texts(c)) >= 2 and c['type'] != 'TEXT' for c in kids_):
                for c in kids_:
                    handle(c)
                return
            emit_text_node(n)
            return
        state['idx'] += 1
        blocks.append(image_block(n, slug, state['idx']))
        state['section'] = None

    for n in kids:
        if n['id'] not in consumed:
            handle(n)

    # Post-pass 1: "02" + "The ecosystem" + section -> one section
    out = []
    for bl in blocks:
        if bl['type'] == 'section' and not bl.get('num') and len(out) >= 1 and out[-1]['type'] == 'text' and len(out[-1]['text']) < 40:
            prev = out.pop()
            if not bl.get('label'):
                bl['label'] = prev['text']
            else:
                out.append(prev)
            if out and out[-1]['type'] == 'text' and re.fullmatch(r'\d{1,2}', out[-1]['text']):
                bl['num'] = out.pop()['text']
            bl = {'type': 'section', **{k: bl[k] for k in ('num', 'label', 'title', 'text') if bl.get(k)}}
        out.append(bl)
    blocks[:] = out
    # Post-pass 2: runs of "Short title\n\nParagraph" text blocks -> cards
    out = []
    def cardish(bl):
        if bl['type'] != 'text':
            return None
        parts = bl['text'].split('\n\n')
        return {'title': parts[0], 'text': '\n\n'.join(parts[1:])} if len(parts) >= 2 and len(parts[0]) <= 48 else None
    i = 0
    while i < len(blocks):
        run = []
        while i + len(run) < len(blocks) and cardish(blocks[i + len(run)]):
            run.append(cardish(blocks[i + len(run)]))
        if len(run) >= 2:
            out.append({'type': 'cards', 'columns': 3 if len(run) % 3 == 0 or len(run) > 4 else len(run), 'items': run})
            i += len(run)
        else:
            out.append(blocks[i])
            i += 1
    blocks[:] = out
    # Post-pass 3: runs of small ("natural") images -> 2-column gallery
    out, run = [], []
    for bl in blocks + [None]:
        if bl and bl['type'] == 'image' and bl.get('size') == 'natural':
            run.append(bl)
            continue
        if len(run) >= 2:
            out.append({'type': 'gallery', 'columns': 2 if len(run) % 3 else 3, 'items': [{'image': r['image'], 'alt': r['alt']} for r in run]})
        else:
            out += run
        run = []
        if bl:
            out.append(bl)
    blocks[:] = out
    # merge consecutive single-card rows ("cards" of 1 never happen) and consecutive natural images into galleries
    merged = []
    for bl in blocks:
        prev = merged[-1] if merged else None
        if bl['type'] == 'cards' and prev and prev['type'] == 'cards' and prev['columns'] == bl['columns']:
            prev['items'] += bl['items']
            continue
        merged.append(bl)
    return merged

content = json.load(open('content/content.json'))
for p in content['projects']:
    fid = FRAMES[p['slug']]
    blocks = convert(p['slug'], fid)
    for b in blocks:
        if b['type'] == 'intro':
            b['title'] = p['name']
            b['alt'] = f"{p['name']} — product mockup"
    p['caseStudy'] = {
        'accent': ACCENTS.get(p['slug'], '#DAF66E'),
        'seoTitle': f"{p['name']} case study",
        'description': p.get('summary', ''),
        'blocks': blocks,
    }
    print(p['slug'], len(blocks), 'blocks', sum(1 for b in blocks if b['type'] == 'image'), 'images')
json.dump(content, open('content/content.json', 'w'), ensure_ascii=False, indent=2)
json.dump(render, open('design/raw/render-list.json', 'w'), indent=1)
print('render nodes:', len(render))
