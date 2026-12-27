#!/usr/bin/env python3
"""Draws the journey map of the Wild West as pixel art and writes js/map-west.js.
   python3 tools/build-map.py <data folder> [preview folder]      (needs numpy, scipy, pillow)
   The data folder holds real geography, not kept in this repo:
     ne_50m_*.json   coastlines, lakes, rivers, borders: Natural Earth (public domain), naturalearthdata.com
     t/<z>-<x>-<y>.png   heights: Terrain Tiles on AWS (terrarium), s3.amazonaws.com/elevation-tiles-prod
   The colours, pictures, frames and layout are ours."""
import sys, os, json, math, base64, io
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
SRC = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'js', 'map-west.js')
R = 6371.0
rgb = lambda h: tuple(int(h[i:i+2], 16) for i in (1, 3, 5))

# ---------- real geography ----------
def lines(name, keep=lambda p: True):
    for f in json.load(open(f'{SRC}/{name}.json'))['features']:
        g = f['geometry']
        if not g or not keep(f['properties']): continue
        c, t = g['coordinates'], g['type']
        for l in ([c] if t == 'LineString' else c if t in ('MultiLineString', 'Polygon') else [r for p in c for r in p]):
            if len(l) > 1: yield np.array([p[:2] for p in l], float)
def rank(n): return lambda p: (p.get('scalerank') if p.get('scalerank') is not None else 99) <= n
LAND, LAKES = list(lines('ne_50m_land')), list(lines('ne_50m_lakes', rank(3)))
RIVERS = list(lines('ne_50m_rivers_lake_centerlines', rank(6))); BIG = list(lines('ne_50m_rivers_lake_centerlines', rank(4)))
STATES = list(lines('ne_50m_admin_1_states_provinces_lines')); BORDERS = list(lines('ne_50m_admin_0_boundary_lines_land'))

def mosaic(z, x0, x1, y0, y1, fit):
    m = np.zeros(((y1-y0+1)*256, (x1-x0+1)*256))
    for x in range(x0, x1+1):
        for y in range(y0, y1+1):
            a = np.asarray(Image.open(f'{SRC}/t/{z}-{x}-{y}.png').convert('RGB'), float)
            m[(y-y0)*256:(y-y0+1)*256, (x-x0)*256:(x-x0+1)*256] = a[..., 0]*256 + a[..., 1] + a[..., 2]/256 - 32768
    m = nd.gaussian_filter(m, fit)
    def sample(lon, lat):
        n = 256*2**z; px = (lon+180)/360*n - x0*256; la = np.radians(np.clip(lat, -80, 80)); py = (1-np.arcsinh(np.tan(la))/math.pi)/2*n - y0*256
        return nd.map_coordinates(m, [py, px], order=1, mode='nearest')
    return sample

# ---------- palettes: five tones each, shadow to light ----------
RAMP = {k: np.array([rgb(c) for c in v.split()], float) for k, v in {
    'forest': '#4c5a34 #64733f #7f8b4c #98a05a #b4b56f', 'plains': '#8f7a42 #b09a55 #ccb669 #dcc97e #ecdc9a', 'desert': '#8a4a2c #b06a3c #cd8a50 #dfa668 #efc488',
    'boreal': '#3e5040 #566a50 #728564 #90a07c #b0ba98', 'snow': '#8c93a0 #b3b8bd #d3d3cb #e8e5d8 #faf6ea', 'jungle': '#3a5a36 #4f7540 #6c904c #8aa85a #aabf72'}.items()}
SEA = [rgb(c) for c in ('#35606b', '#3f6f78', '#4c7f85', '#5f9391', '#7dab9f')]
INK, PAPER, RED = rgb('#3a2414'), rgb('#e9d5a4'), rgb('#a3271f')
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]])/16 - 0.47

class Panel:
    """A window on the world: box in pixels, the place in its middle, and kilometres per pixel (equal-area projection)."""
    def __init__(s, box, mid, km, heights):
        s.x, s.y, s.w, s.h = box; s.lon0, s.lat0 = mid; s.km = km; s.heights = heights
    def at(s, lon, lat):
        l, p, p0 = np.radians(np.asarray(lon, float)-s.lon0), np.radians(np.asarray(lat, float)), math.radians(s.lat0)
        c = np.sin(p0)*np.sin(p)+np.cos(p0)*np.cos(p)*np.cos(l); k = np.sqrt(2/np.maximum(1+c, 0.05))*R/s.km
        return k*np.cos(p)*np.sin(l)+s.w/2, s.h/2-k*(np.cos(p0)*np.sin(p)-np.sin(p0)*np.cos(p)*np.cos(l)), c
    def back(s, x, y):
        X, Y = (x-s.w/2)*s.km/R, (s.h/2-y)*s.km/R; r = np.maximum(np.hypot(X, Y), 1e-9); c = 2*np.arcsin(np.minimum(r/2, 1)); p0 = math.radians(s.lat0)
        return s.lon0+np.degrees(np.arctan2(X*np.sin(c), r*np.cos(p0)*np.cos(c)-Y*np.sin(p0)*np.sin(c))), np.degrees(np.arcsin(np.clip(np.cos(c)*np.sin(p0)+Y*np.sin(c)*np.cos(p0)/r, -1, 1)))
    def path(s, l, k=1):
        x, y, c = s.at(l[:, 0], l[:, 1]); ok = c > 0.1
        if ok.sum() < 2: return []
        x, y = x[ok], y[ok]
        if x.max() < -40 or x.min() > s.w+40 or y.max() < -40 or y.min() > s.h+40: return []
        return list(zip((x*k).tolist(), (y*k).tolist()))
    def mask(s, polys, k=6):
        im = Image.new('L', (s.w*k, s.h*k)); d = ImageDraw.Draw(im)
        for l in polys:
            q = s.path(l, k)
            if len(q) > 2: d.polygon(q, fill=255)
        return np.asarray(im.resize((s.w, s.h), Image.BOX)) > 118
    def stroke(s, ls, dash=None):
        """1-pixel lines, optionally dashed (on, off)."""
        m = np.zeros((s.h, s.w), bool)
        for l in ls:
            q = s.path(l); n = 0; last = None
            for a, b in zip(q, q[1:]):
                L = max(1, int(max(abs(b[0]-a[0]), abs(b[1]-a[1]))*2))
                for i in range(L):
                    p = (int(a[0]+(b[0]-a[0])*i/L), int(a[1]+(b[1]-a[1])*i/L))
                    if p == last: continue
                    last = p; n += 1
                    if (not dash or n % sum(dash) < dash[0]) and 0 <= p[0] < s.w and 0 <= p[1] < s.h: m[p[1], p[0]] = True
        return m
    def draw(s):
        yy, xx = np.mgrid[0:s.h, 0:s.w]; lon, lat = s.back(xx+0.5, yy+0.5); land = s.mask(LAND); lake = s.mask(LAKES) & land; land &= ~lake
        H = s.heights(lon, lat); wob = nd.gaussian_filter(np.random.default_rng(7).normal(size=(s.h, s.w)), 3)*9
        t = BAYER[yy % 4, xx % 4]
        # light from the north-west on the real mountains
        gy, gx = np.gradient(np.maximum(H, 0)); lit = np.clip((gx+gy)*-1.0/(s.km*11), -1, 1); lit = np.sign(lit)*np.abs(lit)**0.75
        tone = np.clip(np.round(2.35 - lit*-2.1 + t*0.75 + np.clip(H, 0, 3000)/3000*0.35), 0, 4).astype(int)
        # what grows there
        a, b = lon+wob*0.35+t*2.2, lat+wob*0.22+t*1.4
        kind = np.where(a < -99, 'plains', 'forest').astype('<U8')
        kind[(a > -99) & (a < -91) & (b > 36) & (b < 47)] = 'plains'
        kind[(a < -101.5) & (a > -121) & (b < 41.5) & (b > 22)] = 'desert'; kind[(a < -110) & (a > -120.5) & (b > 40) & (b < 43)] = 'desert'
        kind[(a < -113) & (b > 43.5) & (b < 60)] = 'forest'; kind[(a < -121) & (b > 38)] = 'forest'; kind[(a > -109) & (a < -104.5) & (b > 37) & (b < 45) & (H > 2100)] = 'forest'
        kind[b > 49.5] = 'boreal'; kind[(b < 23.5) & (a > -106)] = 'jungle'; kind[(a > -82.5) & (b < 27)] = 'jungle'
        if s.lon0 > -30: kind[:] = 'forest'; kind[b < 44.4] = 'plains'; kind[(b < 43) & (a > 7)] = 'forest'
        kind[H > (2050 if s.lon0 > -30 else 1450 if s.lat0 > 55 else 3000)] = 'snow'; kind[(b > 60) & (H > 1250)] = 'snow'
        c = np.zeros((s.h, s.w, 3))
        for k, r in RAMP.items(): m = kind == k; c[m] = r[tone[m]]
        # the sea: deep and shallow, with the engraver's lines along the coast
        off = nd.distance_transform_edt(~land); deep = np.clip(2.6-np.maximum(-H, 0)/1900+t*0.9, 0, 3).astype(int)
        water = np.array(SEA, float)[deep]; water[off < 6.5] = SEA[3]; water[(off >= 1) & (off < 2.3)] = SEA[4]; water[(off >= 4) & (off < 5)] = SEA[4]
        water[(off >= 8) & (off < 9) & ((xx+yy) % 3 > 0)] = SEA[3]
        wave = (yy % 14 == 5) & ((xx+yy//14*9) % 23 < 4) | (yy % 14 == 4) & (((xx+yy//14*9) % 23 == 4) | ((xx+yy//14*9) % 23 == 22)); water[wave & (off > 11)] = SEA[3]
        c[~land] = water[~land]; c[lake] = SEA[3]
        edge = land & (nd.minimum_filter(land.astype(int), footprint=[[0, 1, 0], [1, 1, 1], [0, 1, 0]]) == 0); 
        lines_ = [(STATES, (1, 2), 0.72)] if s.lon0 < -30 else []
        for ls, dash, k in lines_: m = s.stroke(ls, dash) & land & ~edge; c[m] *= k
        m = s.stroke(RIVERS if s.km < 12 else BIG+[l for l in RIVERS if len(l) > 40]) & land; c[m] = SEA[2]
        m = s.stroke(BORDERS, (5, 2)) & land & ~edge; c[m] = rgb('#8a3a24')
        c[edge] = INK
        s.im = Image.fromarray(c.astype('uint8')); s.land = land
        return s

# ---------- our own little pictures ----------
P = {'k': INK, 'b': rgb('#6b4224'), 'B': rgb('#9a6638'), 't': rgb('#c99a5c'), 'w': rgb('#fbf3dc'), 'W': rgb('#d8ccb0'), 'g': rgb('#35502c'), 'G': rgb('#557a3a'), 'L': rgb('#86a654'), 'r': RED, 'R': rgb('#d8483a'),
     'y': rgb('#f2bd4a'), 'Y': rgb('#ffe28a'), 's': rgb('#6f7680'), 'S': rgb('#a9b0b6'), 'd': rgb('#2b2f38'), 'e': rgb('#8fb8b0'), 'q': rgb('#27505c'), 'o': rgb('#d87a30')}
ART = {k: v.strip('\n').split('\n') for k, v in {
'train': """
.........WW..............
.......WWwW..............
......Ww.................
.....k.k....kkkkk........
.....kdk.y..krrrk.kkkkkkk
...kkkdkkkkkkrwrk.kttttBk
..kddsdddddddrwrk.kBtBtBk
..kdsssssssddrrrkkkBBBBBk
.kkddddddddddrrrkkkbbbbbk
krrkkkkkkkkkkkkkk.kkkkkkk
r..kSk.kSk.kSkkSk.kSk.kSk
....k...k...k..k...k...k.""",
'bison': """
...kkkkk.....
.kkbbbbbkkkk.
kSbbbbbbBBBBk
kbbbbbbbBBBBk
kbkbbbbBBBBBk
.kkbbkkkkkkBk
...kk.k..k.k.
...k..k..k.k.""",
'cactus': """
...kk...
..kGLk..
.kkGLk..
kGkGLkkk
kGkGLkGk
kGGGLkGk
.kkGLGGk
..kGLkk.
..kGLk..
..kGLk..""",
'pine': """
...k...
..kGk..
..kGk..
.kgGGk.
.kgGGk.
kgggGGk
.kkbkk.""",
'oak': """
..kkk..
.kGLLk.
kgGGLLk
kgGGGLk
.kggGk.
..kbk..""",
'wagon': """
..kkkkkkkkk....
.kwwWwwWwwWk...
.kwwWwwWwwWk...
.kwwWwwWwwWk...
.kBBBBBBBBBkkk.
..kbbbbbbbk..k.
..kk..k..kk....
.kttk.k.kttk...
.kttk...kttk...
..kk.....kk....""",
'boat': """
......k..k........
......r..r........
......k..k........
....kkkkkkkkk.....
....kwkwkwkwk.kkk.
..kkkkkkkkkkkkrrrk
..kwkwkwkwkwkkrkrk
kkkkkkkkkkkkkkrrrk
.kwwwwwwwwwwwkkkk.
..kkkkkkkkkkkk....""",
'ship': """
.......k..........
...k...kr.........
...kr..k....k.....
..wk..wwk..kr.....
.wwk.wwwk.wwk.....
.wWk.wwWk.wWk.....
wwWkwwwWkwwWk.....
wWWkwwWWkwWWk...k.
...k...k...k..kk..
.kkkkkkkkkkkkkk...
.kBtBtBtBtBtBk....
..kbbbbbbbbbk.....
...kkkkkkkkk......""",
'whale': """
.....w.w......
......w.......
...kkkkkk...k.
.kkssssssk.ksk
kssssssssskssk
kskssssssssssk
.kSSSSSSsskkk.
..kkkkkkkk....""",
'serpent': """
.kkk....................
kGLLk....kkk.....kkk....
kGkGLk..kGLLk...kGLLk..k
kGGGGk.kGGkGLk.kGGkGLkkG
.kkkGGkkGk..kGkkGk..kGGk
.R..kGGGk....kGGk....kk.
.....kkk......kk........""",
'derrick': """
.....k.....
....kkk....
....k.k....
....kBk....
...k.k.k...
...kBBBk...
...k.k.k...
..k.B.B.k..
..kBBBBBk..
..k.B.B.k..
.k..k.k..k.
.kkkkkkkkk.""",
'cabin': """
.........kk..
.....kkkkSk..
...kkwwwwkk..
..kwwwwwwwwk.
.kwwwwwwwwwwk
kkkkkkkkkkkkk
.kBBBBBBBBBk.
.kbbkykbkkbk.
.kBBkykBkoBk.
.kbbbbbbkkbk.
.kkkkkkkkkkk.""",
'gold': """
...kkk....
..kYYyk.k.
.kYyyykkYk
kYyyyykyyk
kyyyykyyyk
.kkkkkkkk.""",
'palm': """
.kkk.kkk..
kGLLkLLGk.
kkGLLLGkk.
kGLkbkLGk.
kGk.kbkGk.
.k..kbkk..
....kbk...
...kbk....
...kbk....
..kttttk..""",
'casino': """
......kk.......
......kr.......
.....kkk.......
....kyYyk......
...kyYyyyk.....
.kkkkkkkkkkkk..
kwwwwwwwwwwwwk.
kwkwkwkkkwkwkw.
kwkwkwkrkwkwkw.
kwwwwwkrkwwwwk.
kkkkkkkkkkkkkk.""",
'skull': """
kk.........kk
kwkk.kkk.kkwk
.kwwkwwwkwwk.
..kkwwwwwkk..
...kkwwwkk...
...kwkwkwk...
....kwwwk....
....kwWwk....
.....kkk.....""",
'yacht': """
....k.....
...wk.....
..wwkw....
..wwkww...
.wwwkwww..
....k.....
kkkkkkkkk.
.krrrrrk..
..kkkkk..."""}.items()}
def put(im, name, x, y):
    a = ART[name]; w = max(map(len, a)); x = int(round(x-w/2)); y = int(round(y-len(a)/2))
    for j, row in enumerate(a):
        for i, ch in enumerate(row):
            if ch in P and 0 <= x+i < im.width and 0 <= y+j < im.height: im.putpixel((x+i, y+j), P[ch])

def compass(im, cx, cy, r):
    d = ImageDraw.Draw(im); d.ellipse((cx-r*0.72, cy-r*0.72, cx+r*0.72, cy+r*0.72), outline=INK); d.ellipse((cx-r*0.55, cy-r*0.55, cx+r*0.55, cy+r*0.55), outline=rgb('#b98a4a'))
    for k in [1, 3, 5, 7, 0, 2, 4, 6]:
        t = k*math.pi/4; l = r*(0.62 if k % 2 else 1.12); side = r*0.2; tip = (cx+math.sin(t)*l, cy-math.cos(t)*l)
        for sg, col in ((-1, INK), (1, RED if k == 0 else rgb('#d9b878'))): d.polygon([(cx, cy), tip, (cx+math.sin(t+sg*0.785)*side*1.3, cy-math.cos(t+sg*0.785)*side*1.3)], fill=col)
    for i, row in enumerate(['k..k', 'kk.k', 'k.kk', 'k..k']):
        for j, ch in enumerate(row):
            if ch == 'k': im.putpixel((int(cx-2+j), int(cy-r*1.12-6+i)), INK)

def neatline(im, x, y, w, h):
    """The black and white degree frame of an old atlas."""
    d = ImageDraw.Draw(im); d.rectangle((x, y, x+w-1, y+h-1), outline=INK); d.rectangle((x+1, y+1, x+w-2, y+h-2), outline=PAPER); d.rectangle((x+2, y+2, x+w-3, y+h-3), outline=PAPER); d.rectangle((x+3, y+3, x+w-4, y+h-4), outline=INK)
    for i in range(x+4, x+w-4):
        if ((i-x)//10) % 2:
            for yy in (y+1, y+2, y+h-3, y+h-2): im.putpixel((i, yy), INK)
    for i in range(y+4, y+h-4):
        if ((i-y)//10) % 2:
            for xx in (x+1, x+2, x+w-3, x+w-2): im.putpixel((xx, i), INK)

def rail(p, pts):
    """A railway: a dark line with sleepers."""
    q = p.path(np.array(pts, float)); m = []
    for a, b in zip(q, q[1:]):
        L = max(1, int(math.hypot(b[0]-a[0], b[1]-a[1]))); m += [(a[0]+(b[0]-a[0])*i/L, a[1]+(b[1]-a[1])*i/L, b[0]-a[0], b[1]-a[1]) for i in range(L)]
    for i, (x, y, dx, dy) in enumerate(m):
        for s in ([-1, 0, 1] if i % 3 == 0 else [0]):
            X, Y = (int(x), int(y+s)) if abs(dx) > abs(dy) else (int(x+s), int(y))
            if 0 <= X < p.w and 0 <= Y < p.h: p.im.putpixel((X, Y), INK)

# ---------- the pages ----------
if __name__ == '__main__':
    WORLD = mosaic(4, 0, 7, 4, 7, 0.9); NORTH = mosaic(6, 1, 10, 13, 20, 2.6); COAST = mosaic(6, 31, 35, 21, 25, 0.7)
    STOPS = [('main', -103.6, 31.2), ('main', -90.1, 30.2), ('north', -139.4, 64.05), ('main', -87.7, 41.9), ('main', -82.2, 22.9), ('coast', 7.4, 43.75), ('main', -115.1, 36.2)]
    NAMES = [('main', -96.8, 36.6, 'United States'), ('main', -103.2, 25.6, 'Mexico'), ('main', -123, 27, 'Pacific Ocean'), ('main', -90.3, 25.7, 'Gulf of Mexico'), ('main', -65, 28.5, 'Atlantic Ocean')]
    def page(W, H, main, north, coast, extra):
        im = Image.new('RGB', (W, H)); pan = {'main': Panel(*main, WORLD).draw(), 'north': Panel(*north, NORTH).draw(), 'coast': Panel(*coast, COAST).draw()}
        m, n, c = pan['main'], pan['north'], pan['coast']
        rail(m, [(-122, 37.9), (-121.4, 38.6), (-119.8, 39.5), (-117, 40.9), (-114, 41.2), (-112, 41.3), (-109, 41.6), (-105.5, 41.3), (-101, 41.1), (-96, 41.3), (-91.5, 41.7), (-87.9, 41.9), (-83.5, 41.6), (-79.9, 40.5), (-76, 40.4), (-74.2, 40.7)])
        rail(m, [(-87.8, 41.7), (-89, 39.5), (-89.5, 36.5), (-90, 33), (-90.1, 30.3)])
        for name, lon, lat in extra['main']: x, y, _ = m.at(lon, lat); put(m.im, name, float(x), float(y))
        for name, lon, lat in extra['north']: x, y, _ = n.at(lon, lat); put(n.im, name, float(x), float(y))
        for name, lon, lat in extra['coast']: x, y, _ = c.at(lon, lat); put(c.im, name, float(x), float(y))
        im.paste(m.im, (m.x, m.y))
        if extra.get('compass'): compass(im, *extra['compass'])
        for p in (n, c):                                          # an inset casts a shadow and has a frame of its own
            sh = Image.new('L', (W, H)); ImageDraw.Draw(sh).rectangle((p.x-2, p.y, p.x+p.w+8, p.y+p.h+8), fill=110); im.paste(Image.new('RGB', (W, H), (20, 12, 8)), (0, 0), sh)
            im.paste(p.im, (p.x, p.y)); neatline(im, p.x-4, p.y-4, p.w+8, p.h+8)
        # age: darker corners, a few stains and folds
        a = np.asarray(im, float); yy, xx = np.mgrid[0:H, 0:W]; d = np.hypot((xx/W-0.5)*1.9, (yy/H-0.5)*1.7); t = BAYER[yy % 4, xx % 4]
        k = 1-0.09*np.clip(np.floor((d-0.72)*7+t+0.5), 0, 4)
        for f in (W//3, 2*W//3): k[:, f] *= 0.9; k[:, f+1] *= 1.05
        a = np.clip(a*k[..., None]*np.array([1.0, 0.985, 0.95]), 0, 255); im = Image.fromarray(a.astype('uint8')); neatline(im, 0, 0, W, H)
        def spot(p, lon, lat): q = pan[p]; x, y, _ = q.at(lon, lat); return [round((float(x)+q.x)/W*100, 2), round((float(y)+q.y)/H*100, 2)]
        q = im.quantize(96, dither=0); buf = io.BytesIO(); q.save(buf, 'PNG', optimize=True)
        boxes = [[round(v, 2) for v in ((p.x+p.w/2)/W*100, (p.y+p.h)/H*100)] for p in (n, c)]
        return im, {'w': W, 'h': H, 'stops': [spot(*s) for s in STOPS], 'names': [spot(*s[:3])+[s[3]] for s in NAMES], 'insets': boxes, 'src': 'data:image/png;base64,'+base64.b64encode(buf.getvalue()).decode()}

    COMMON = [('bison', -100.5, 43), ('bison', -98.3, 43.8), ('bison', -100.4, 39.4), ('cactus', -111.8, 32.6), ('cactus', -109, 29.3), ('cactus', -106.6, 27), ('skull', -108.5, 35), ('pine', -121.8, 44.5), ('pine', -120.4, 46), ('pine', -118, 50.2), ('pine', -88, 49.2), ('pine', -84, 49.3), ('pine', -73, 47.5), ('pine', -70, 46),
              ('oak', -84, 33.2), ('oak', -81.8, 34.6), ('oak', -86.8, 34.6), ('oak', -84.4, 37.6), ('oak', -92.7, 35.5), ('palm', -81, 27.2), ('derrick', -96.6, 32.8)]
    wide = page(620, 264, ((0, 0, 620, 264), (-97, 36.6), 15.5), ((10, 10, 132, 122), (-141, 62.3), 15.7), ((478, 10, 132, 122), (6.9, 44.6), 6.8), {
        'main': COMMON+[('train', -111.3, 43.3), ('wagon', -104.5, 38.4), ('boat', -86.2, 27.4), ('ship', -71.5, 29.6), ('serpent', -119, 21.5), ('whale', -70, 38.2), ('palm', -76.7, 20.7)],
        'north': [('cabin', -146, 66.2), ('gold', -135, 62.4), ('pine', -150, 64.6), ('pine', -153, 65.6), ('pine', -132, 64.8), ('pine', -130, 63.6), ('pine', -142.6, 66.8), ('pine', -157, 62.8), ('whale', -147, 57.6)],
        'coast': [('casino', 7.8, 45.0), ('yacht', 6.6, 42.4), ('oak', 4.6, 46.2), ('oak', 5.2, 45), ('oak', 9.8, 45.2), ('oak', 3.6, 44.6)], 'compass': (84, 178, 20)})
    tall = page(200, 220, ((0, 0, 200, 132), (-96.8, 35.8), 28), ((10, 138, 84, 72), (-141, 62.3), 24), ((106, 138, 84, 72), (7.2, 44.5), 10), {
        'main': [('bison', -99, 44.6), ('cactus', -110, 29), ('pine', -120.6, 46.4), ('pine', -84.5, 49.5), ('oak', -83.5, 34.2), ('train', -111, 43.6), ('ship', -68, 29.5), ('serpent', -126, 28)],
        'north': [('cabin', -148.5, 66.2), ('gold', -133.5, 62.2), ('pine', -155, 64), ('whale', -148, 57)], 'coast': [('casino', 7.6, 45.7), ('yacht', 6, 42.2), ('oak', 4.4, 45.6)]})
    if len(sys.argv) > 2:
        for n, p in (('wide', wide), ('tall', tall)): p[0].resize((p[0].width*3, p[0].height*3), 0).save(f'{sys.argv[2]}/{n}.png')
    open(OUT, 'w').write('/* Generated by tools/build-map.py. Geography: Natural Earth and Terrain Tiles; drawing: ours. */\n(function (root) { root.MLC.MapArt = root.MLC.MapArt || {}; root.MLC.MapArt.west = '+json.dumps({'wide': wide[1], 'tall': tall[1]}, separators=(',', ':'))+'; })(window);\n')
    print(os.path.getsize(OUT), [p[1]['stops'] for p in (wide, tall)])
