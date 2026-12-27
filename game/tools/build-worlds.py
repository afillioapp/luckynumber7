#!/usr/bin/env python3
"""Draws the maps of worlds 2 to 7 and the globe in the time portal, and writes js/map-worlds.js.
   python3 tools/build-worlds.py <data folder> [preview folder]      (needs numpy, scipy, pillow)
   Same data folder and same tools as build-map.py. Real heights: the Valley of Mexico, the Nevada desert, the Carpathians, the Atlantic sea floor, Mount Olympus.
   The Underworld is invented, and so are the insets, the pictures and the colours."""
import sys, os, json, math, base64, io, importlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
M = importlib.import_module('build-map')
Panel, mosaic, rgb, BAYER, INK, P, ART, put = M.Panel, M.mosaic, M.rgb, M.BAYER, M.INK, M.P, M.ART, M.put
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'js', 'map-worlds.js')
ramp = lambda s: np.array([rgb('#'+c) for c in s.split()], float)

# ---------- pictures: one letter per colour, as in build-map.py, plus a few glowing ones ----------
P.update({'c': rgb('#7df0e0'), 'C': rgb('#2f9aa0'), 'v': rgb('#8a5ad0'), 'V': rgb('#c9a0ff'), 'n': rgb('#6dff8a'), 'N': rgb('#2f9a50'), 'p': rgb('#e88aa8'), 'P': rgb('#a84a6a'), 'u': rgb('#4a90e8'), 'U': rgb('#a8d8ff'), 'f': rgb('#ff8a2a'), 'F': rgb('#ffd860'), 'm': rgb('#8a8478'), 'M': rgb('#c8c0b0')})
ART.update({k: v.strip('\n').split('\n') for k, v in {
'pyramid': """
........kkkkk........
........krrrk........
........kwkwk........
......kkkkkkkkk......
......kttMwMttk......
....kkkkkMwMkkkkk....
....kttttMwMttttk....
..kkkkkkkMwMkkkkkkk..
..kttttttMwMttttttk..
kkkkkkkkkMwMkkkkkkkkk
kBBBBBBBBMwMBBBBBBBBk
kkkkkkkkkkkkkkkkkkkkk""",
'maguey': """
k...k...k
kk.kLk.kk
kLkkLkkLk
.kLkLkLk.
..kGLGk..
.kkGGGkk.
.kkkkkkk.""",
'canoe': """
......kk.....
......ko.....
.....krrk....
k....krrk...k
kBkkkkkkkkkBk
.kBttttttBBk.
..kkkkkkkkk..""",
'volcano': """
......WW.....
.....WWwW....
......Ww.....
....kkRRkk...
....kwRfwk...
...kwwwRwwk..
...kwWwwWwk..
..ksSwWsSssk.
.kssSSssSsssk
kssssSsssSsssk""",
'jaguar': """
kk...........k
kykkkkkkkkk..k
kyyyykykyyykkk
kkyyyyyyykyyk.
.kkykyykyyyyk.
..kykkkkkykyk.
..kk.....kkkk.""",
'heron': """
.kk....
ywwk...
.kwk...
..kwkk.
..kwwwk
...kwWk
...k.k.
...k.k.""",
'ufo': """
......kkkkk......
.....kcUUcck.....
....kcUwUcCck....
..kkkkkkkkkkkkk..
.kSSSSSSSSSSSssk.
kSnSSFSSnSSFSSnsk
.kkssssssssssskk.
...kkkkkkkkkkk...
......nnnnn......
.....nnnnnnn.....
.....nnnnnnn.....
....nnnnnnnnn....""",
'cow': """
k.k......
kkkkkkkk.
pwwkkwwwk
kkwwwwkwk
..kwwwwk.
..k.kk.k.""",
'dish': """
.kk.......
.kMkk...k.
..kwMkkk..
..kwwMkk..
...kwwwMk.
....kkkkk.
.....kk...
....kssk..
...kssssk.""",
'motel': """
kkk............
kFkkkkkkkkkkkk.
kFkrrrrrrrrrrrk
kFkkkkkkkkkkkkk
kFkMMkMFFMkMMMk
kkkMMkMFFMkMMMk
.k.kkkkkkkkkkkk""",
'sign': """
kkkkkkkkk
kyyykyyyk
kyyykyyyk
kyyyyyyyk
kyyykyyyk
kkkkkkkkk
...kBk...
...kBk...""",
'church': """
.....k.....
....kkk....
.....k.....
....kBk....
....kbk....
...kBBbk...
...kBBbk...
..kBBBbbk..
..kkkkkkkk.
..kMyMkbbbk
..kMyMkMMMk
..kMkMMMkMk
..kkkkkkkkk""",
'castle': """
.......k..........
.......kr.........
......kkk....k....
......kBk...kkk...
..k..kBBbk..kBk...
.kkk.kkkkk.kBBbk..
.kBk.kmsmk.kkkkk..
kBBbkkmymk.kmsmkk.
kkkkkmmsmkkkmymkkk
kmsmkmmmmkskmsmmsk
kmymkmsmmkmkmmmmsk
kmmmmmmkkkmmmmmmsk
kmmmmmkdddkmmmmmsk
.kkkkkkkkkkkkkkkk.""",
'bat': """
k...........k
kk...k.k...kk
kkkk.kkk.kkkk
.kkkkkrkkkkk.
..k.kkkkk.k..
......k......""",
'wolf': """
..k.......
.kkk......
kskk....k.
kkssk..ks.
..kssssk..
..kssssk..
..k.kk.k..""",
'grave': """
..kkk..
.kMMMk.
kMMkMMk
kMkkkMk
kMMkMMk
kMMkMMk
kGGGGGk""",
'coral': """
..p..p...
p.pp.p.p.
pp.p.ppp.
.ppppp...
..pPp..p.
...PppPp.
...PP....
..kPPk...""",
'wreck': """
....k.........
...kwk....k...
...kk....kk...
....kk..kWk...
.k...k..k.....
kBkkkkkkkkkk..
kbBBkBBBBkBbk.
.kbbbkkbbbbk..
..kkkkkkkkk...""",
'kraken': """
....kkkkk....
...kvvvvvk...
..kvVvvvvvk..
..kvwkvwkvk..
..kvvvvvvvk..
k..kvvvvvk..k
vk.kvkvkvk.kv
kvkvk.k.kvkvk
.kvk.kvk.kvk.
..k..k.k..k..""",
'kelp': """
.G..L.
.L.G..
G..L.G
.L..G.
.G.L..
..GG.G
.LG.L.
..GL..""",
'dome': """
.......F.......
.....kkkkk.....
...kkUUcUckk...
..kUUcFFFcUck..
.kUcFkFkFkFcck.
.kUcFFFFFFFcck.
kUcFwkwkwkwFcCk
kUcFwkwkwkwFcCk
kcFFFFFFFFFFFCk
kkkkkkkkkkkkkkk""",
'clam': """
..kkkkk..
.kpwpwpk.
kpwpwpwpk
.kkkkkkk.
.kPwwwPk.
..kkkkk..""",
'ferry': """
...kk........
..kdvk....k..
..kddk...k...
..kddkk.k....
k.kdddkk...kF
kkkkkkkkkkkkF
.kbbBbbBbbk..
..kkkkkkkk...""",
'deadtree': """
m..m...m.
.m.m.mm..
..mmm..m.
m..mm.m..
.mm.mm...
...mm....
...ms....
..mssm...""",
'gate': """
..k..........k..
.kmk...kk...kmk.
.kkk.kkFFkk.kkk.
kmmmkkkkkkkkmmmk
kmskfk.kk.kfkmsk
kmskk.k..k.kkmsk
kmskk.k.vk.kkmsk
kmskk.k..k.kkmsk
kmskk.k.vk.kkmsk
kkkkkkkkkkkkkkkk""",
'hound': """
kk.kk.kk.....
kRkRkkRk....k
kskkskks...k.
kksksksskkkk.
..kssssssssk.
..kssssssssk.
..ksk.kksskk.
..kk...kk.kk.""",
'flame': """
...k...
..kRk..
.kRfk..
.kfFRk.
kRFFfk.
kRFwFk.
.kfFk..""",
'lily': """
.w.w.
wWFWw
.wWw.
..G..
.GG..""",
'throne': """
....k.......k....
...kvk..k..kvk...
...kvk.kVk.kvk...
..kkkkkkVkkkkkk..
..kddkddVddkddk..
..kdvdddkdddvdk..
.kkddkddddkddkkk.
.kdddkkkkkkkdddk.
.kdvdddkukdddvdk.
kkddddkUuUkddddkk
kdddddkUuUkdddddk
kkkkkkkkkkkkkkkkk""",
'cage': """
...kkkkk...
..k.k.k.k..
.k..k.k..k.
.k.kwwwk.k.
.k.wkwkw.k.
.k.kwwwk.k.
.k..k.k..k.
.kkkkkkkkk.""",
'temple': """
........k........
......kkykk......
....kkwwyww kk...
..kkwwwwywwwwkk..
kkkkkkkkkkkkkkkkk
kyyyyyyyyyyyyyyyk
.kwWk.kwWk.kwWkk.
.kwWk.kwWk.kwWk..
.kwWk.kwWk.kwWk..
.kwWk.kwWk.kwWk..
kkkkkkkkkkkkkkkkk
kwwwwwwwwwwwwwwWk
kkkkkkkkkkkkkkkkk""".replace(' ', 'w'),
'column': """
kkkkkkk
kyMMMyk
.kwwMk.
.kwwMk.
.kwwMk.
.kwwMk.
kkkkkkk""",
'eagle': """
kk.........kk
kBkk.....kkBk
.kBBkkwkkBBk.
..kBBBwBBBk..
...kkBBBkk...
.....kBk.....
.....k.k.....""",
'bolt': """
...kkkk
..kFFk.
.kFFk..
kFFFFk.
.kkFFk.
..kFk..
.kFk...
.kk....""",
'cloud': """
......kkkk.......
...kkkwwwwkk.....
..kwwwwwwwwwkkk..
.kwwwwwwwwwwwwwk.
kwwWWwwwwWWwwwwWk
.kWWWWWWWWWWWWWk.
..kkkkkkkkkkkkk..""",
'olive': """
...kkkk...
..kLLGGk..
.kLGLLGgk.
kLLGkGGGgk
kGGkLGkGgk
.kkkBkkkk.
...kBk....
..kkBbk...""",
'harp': """
kk....kk
kyk..kyk
kyFMFMyk
kyFMFMyk
.kFMFMk.
.kyyyyk.
..kkkk.."""}.items()})

# ---------- the painter ----------
def noise(w, h, s, seed): return nd.gaussian_filter(np.random.default_rng(seed).normal(size=(h, w)), s, mode='wrap')*s*3.5
def grid(w, h): yy, xx = np.mgrid[0:h, 0:w]; return yy, xx, BAYER[yy % 4, xx % 4]
def relief(H, km, r, gain=11, base=2.2, high=0, span=1):
    """Light from the north-west on heights in metres, in five tones."""
    yy, xx, t = grid(H.shape[1], H.shape[0]); gy, gx = np.gradient(H); lit = np.clip((gx+gy)/(km*gain), -1, 1); lit = np.sign(lit)*np.abs(lit)**0.75
    return r[np.clip(np.round(base+lit*2.1+t*0.75+np.clip((H-high)/span, 0, 1)*0.5), 0, 4).astype(int)]
def edge(m): return m & (nd.minimum_filter(m.astype(int), footprint=[[0, 1, 0], [1, 1, 1], [0, 1, 0]]) == 0)
def ripples(c, sea, r, off=None):
    """The engraver's lines along a shore, and little waves."""
    yy, xx, t = grid(c.shape[1], c.shape[0]); d = nd.distance_transform_edt(sea)
    c[sea & (d < 5)] = r[3]; c[sea & (d >= 1) & (d < 2.3)] = r[4]; c[sea & (d >= 4) & (d < 5)] = r[4]
    k = (xx+yy//14*9) % 23; c[sea & (d > 9) & ((yy % 14 == 5) & (k < 4) | (yy % 14 == 4) & ((k == 4) | (k == 22)))] = r[3]
def curve(pts, n=40):
    """A smooth line through points."""
    p = np.array([pts[0]]+list(pts)+[pts[-1]], float); out = []
    for i in range(1, len(p)-2):
        t = np.linspace(0, 1, n, endpoint=False)[:, None]; a, b, c, d = p[i-1:i+3]; out.append(0.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t**2+(3*b-a-3*c+d)*t**3))
    return np.vstack(out+[p[-1:]])
def band(w, h, pts, wide):
    im = Image.new('L', (w*4, h*4)); d = ImageDraw.Draw(im); q = curve(pts)*4
    for i, (x, y) in enumerate(q): r = (wide(i/len(q)) if callable(wide) else wide)*2; d.ellipse((x-r, y-r, x+r, y+r), fill=255)
    return np.asarray(im.resize((w, h), Image.BOX)) > 110
def img(c): return Image.fromarray(np.clip(c, 0, 255).astype('uint8'))
def frame(im, x, y, w, h, paper, tick):
    d = ImageDraw.Draw(im); d.rectangle((x, y, x+w-1, y+h-1), outline=INK)
    for k in (1, 2): d.rectangle((x+k, y+k, x+w-1-k, y+h-1-k), outline=paper)
    d.rectangle((x+3, y+3, x+w-4, y+h-4), outline=INK)
    for i in range(4, w-4):
        if i//10 % 2: [im.putpixel((x+i, yy), tick) for yy in (y+1, y+2, y+h-3, y+h-2)]
    for i in range(4, h-4):
        if i//10 % 2: [im.putpixel((xx, y+i), tick) for xx in (x+1, x+2, x+w-3, x+w-2)]
def inset(im, sub, x, y, paper, tick):
    w, h = sub.size; sh = Image.new('L', im.size); ImageDraw.Draw(sh).rectangle((x-2, y, x+w+8, y+h+8), fill=120); im.paste(Image.new('RGB', im.size, (10, 6, 8)), (0, 0), sh)
    im.paste(sub, (x, y)); frame(im, x-4, y-4, w+8, h+8, paper, tick)
def finish(im, paper, tick, stops, names, insets=()):
    """Darker corners, the frame, and everything measured in % of the page."""
    W, H = im.size; a = np.asarray(im, float); yy, xx, t = grid(W, H); d = np.hypot((xx/W-0.5)*1.9, (yy/H-0.5)*1.7)
    im = img(a*(1-0.09*np.clip(np.floor((d-0.72)*7+t+0.5), 0, 4))[..., None]); frame(im, 0, 0, W, H, paper, tick)
    q = im.quantize(96, dither=0); b = io.BytesIO(); q.save(b, 'PNG', optimize=True); pc = lambda x, y: [round(float(x)/W*100, 2), round(float(y)/H*100, 2)]
    return im, {'w': W, 'h': H, 'stops': [pc(*s) for s in stops], 'names': [pc(*n[:2])+[n[2]] for n in names], 'insets': [pc(*i) for i in insets], 'src': 'data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()}
def field(p):
    yy, xx = np.mgrid[0:p.h, 0:p.w]; lon, lat = p.back(xx+0.5, yy+0.5); return p.heights(lon, lat), lon, lat
def geo(p, lon, lat): x, y, _ = p.at(lon, lat); return float(x)+p.x, float(y)+p.y

# ---------- 2: the Valley of Mexico, with the lake that is gone now ----------
def aztec(tall):
    W, H = (200, 220) if tall else (620, 264); mh = 134 if tall else H
    p = Panel((0, 0, W, mh), (-98.70, 19.34) if tall else (-98.86, 19.38), 0.86 if tall else 0.355, HEIGHTS['aztec']); h, lon, lat = field(p); yy, xx, t = grid(W, mh)
    n = noise(W, mh, 7, 3)*0.16
    c = relief(h, p.km, ramp('4a6a2c 65873a 83a24a a2bb5e c0cf7c'), 60)
    dry = (h < 2420) & (n+t*0.3 > 0.05); c[dry] = relief(h, p.km, ramp('8a7a3a a8944a c4ac5c d8c274 e8d890'), 60)[dry]
    wood = (h > 2650+t*160) & (h < 3900); c[wood] = relief(h, p.km, ramp('1f4228 2c5a33 3d7340 549050 72aa62'), 70)[wood]
    rock = h > 3950+t*200; c[rock] = relief(h, p.km, ramp('6a5a50 8a766a a8958a c4b4a8 e0d4c8'), 80)[rock]
    snow = h > 4500+t*200; c[snow] = relief(h, p.km, ramp('9aa8b8 bcc8d2 d8e0e4 eef2f0 ffffff'), 120, 2.9)[snow]
    # the lake filled the flat floor of the valley: five waters in one
    lake = (nd.gaussian_filter(h, 1.2 if tall else 3) < 2246) & (lon > -99.22) & (lon < -98.86) & (lat > 19.18) & (lat < 19.86); lab, k = nd.label(lake)
    if k: size = nd.sum(lake, lab, range(1, k+1)); lake = np.isin(lab, [i+1 for i, v in enumerate(size) if v > (30 if tall else 260)])
    lake = nd.binary_closing(nd.binary_opening(lake, iterations=1), iterations=2); sea = ramp('1f6a78 2a7f88 3a969a 5ab0a8 8fd0bc'); c[lake] = sea[np.clip(1.4+t[lake]*0.9, 0, 3).astype(int)]; ripples(c, lake, sea); c[edge(~lake) & nd.binary_dilation(lake)] = INK
    im = img(c); pic = lambda k, lo, la, dx=0, dy=0: put(im, k, geo(p, lo, la)[0]+dx, geo(p, lo, la)[1]+dy)
    d = ImageDraw.Draw(im); X, Y = geo(p, -99.133, 19.437); r = 4 if tall else 9
    for a, b in ((-1, 0.1), (0.1, -1.1), (0.3, 1.5)): d.line((X, Y, X+a*r*2.6, Y+b*r*2.6), fill=rgb('#e8d8a0'), width=1)
    d.ellipse((X-r, Y-r*0.8, X+r, Y+r*0.8), fill=rgb('#d8c480'), outline=INK)
    if not tall:
        put(im, 'pyramid', X, Y-6)
        for k, lo, la in (('volcano', -98.622, 19.05), ('canoe', -99.0, 19.42), ('canoe', -99.06, 19.31), ('heron', -98.99, 19.5), ('maguey', -98.55, 19.55), ('maguey', -98.42, 19.5), ('maguey', -98.2, 19.48), ('maguey', -98.63, 19.6), ('jaguar', -98.35, 19.62), ('maguey', -98.12, 19.12), ('oak', -98.7, 19.28), ('pine', -98.66, 19.38), ('pine', -98.7, 19.42), ('pine', -99.3, 19.2), ('jaguar', -99.33, 19.3), ('pine', -98.05, 19.27), ('heron', -99.12, 19.62), ('maguey', -98.9, 19.12)): pic(k, lo, la)
    else:
        for k, lo, la in (('volcano', -98.622, 19.03), ('maguey', -98.4, 19.6), ('jaguar', -98.05, 19.5), ('pine', -99.35, 19.3)): pic(k, lo, la)
    # the island city, drawn as its own people drew their towns
    w, q = (180, 66) if tall else (150, 170); s = Image.new('RGB', (w, q)); y2, x2, t2 = grid(w, q); c = sea[np.clip(1.6+t2*0.9, 0, 3).astype(int)]; k = (x2+y2//10*7) % 19; c[(y2 % 10 == 5) & (k < 4)] = sea[4]; s = img(c); d = ImageDraw.Draw(s)
    cx, cy = w/2, q/2; rx, ry = (62, 25) if tall else (52, 62); road = rgb('#efe0b0')
    for a in ((0, cy, w, cy), (cx, 0, cx, q)): d.line(a, fill=INK, width=5); d.line(a, fill=road, width=3)
    d.ellipse((cx-rx-1, cy-ry-1, cx+rx+1, cy+ry+1), fill=INK); d.ellipse((cx-rx, cy-ry, cx+rx, cy+ry), fill=rgb('#c9b26a'))
    rn = np.random.default_rng(4)
    for gy in range(int(cy-ry), int(cy+ry), 7):
        for gx in range(int(cx-rx), int(cx+rx), 8):
            if ((gx+3-cx)/rx)**2+((gy+3-cy)/ry)**2 < 0.86: v = rn.random(); d.rectangle((gx, gy, gx+5, gy+4), fill=rgb('#5a8a3a' if v < 0.42 else '#fbf0d0' if v < 0.75 else '#d86a48' if v < 0.9 else '#3f9aa0'), outline=rgb('#6a5a2a'))
    for a in ((cx-rx, cy, cx+rx, cy), (cx, cy-ry, cx, cy+ry)): d.line(a, fill=road, width=3)
    d.line((cx-rx*0.62, cy-ry*0.7, cx+rx*0.66, cy+ry*0.66), fill=tuple(int(v) for v in sea[2]), width=2)
    at = ((cx-34, cy), (cx+30, cy)) if tall else ((cx-12, cy-40), (cx+4, cy+28))
    for (a, b) in at: d.rectangle((a-15, b-9, a+15, b+11), fill=road, outline=INK); put(s, 'pyramid', a, b)
    for a, b in (((14, 12), (166, 54)) if tall else ((18, 24), (132, 146), (20, 140), (130, 26))): put(s, 'canoe', a, b)
    im2 = Image.new('RGB', (W, H), rgb('#1f3a22')); im2.paste(im, (0, 0)); ix, iy = (10, 144) if tall else (12, 14); pap, tk = rgb('#e8d9a0'), rgb('#2f6a3a'); inset(im2, s, ix, iy, pap, tk)
    G = lambda lo, la: geo(p, lo, la); T = [(ix+a, iy+b) for a, b in at]
    stops = [G(-98.24, 19.32), G(-98.30, 19.06), G(-99.10, 19.255), G(-98.86, 19.50), T[0], G(-98.83, 19.70), T[1]]
    return finish(im2, pap, tk, stops, [G(-98.62, 19.13 if not tall else 19.1)+('Popocatépetl',), G(-99.02, 19.56)+('Lake Texcoco',), G(-98.38, 19.40)+('Tlaxcalans',)], [(ix+w/2, iy+q)])

# ---------- 3: Groom Lake, and what is under it ----------
def area51(tall):
    W, H = (200, 220) if tall else (620, 264); mh = 122 if tall else H
    p = Panel((0, 0, W, mh), (-115.72, 37.45) if tall else (-115.50, 37.43), 0.46 if tall else 0.235, HEIGHTS['area51']); h, lon, lat = field(p); yy, xx, t = grid(W, mh)
    c = relief(h, p.km, ramp('0d2420 153a30 1f5244 2f6e58 4a9472'), 95, 1.7)
    line = np.zeros_like(h, bool); q = np.floor(h/(140 if tall else 100)); line[:, 1:] |= q[:, 1:] != q[:, :-1]; line[1:] |= q[1:] != q[:-1]; c[line] = c[line]*0.62+np.array(rgb('#4fe08a'))*0.38       # contour lines on a green screen
    X, Y = geo(p, -115.80, 37.28); rx, ry = (9, 7) if tall else (22, 17); g = ((xx-X)/rx)**2+((yy-Y)/ry)**2+noise(W, mh, 5, 2)*0.12 < 1; c[g] = ramp('9fb890 b4caa0 c8dab4')[np.clip(1+t[g]*1.6, 0, 2).astype(int)]; c[edge(g)] = INK
    k = 20 if tall else 44; c[(xx % k == 0) | (yy % k == 0)] = c[(xx % k == 0) | (yy % k == 0)]*0.8+np.array(rgb('#6dff8a'))*0.2
    im = img(c); d = ImageDraw.Draw(im); G = lambda lo, la: geo(p, lo, la)
    # the Extraterrestrial Highway, the dirt road, the fence
    hw = [G(*a) for a in ((-116.35, 37.72), (-116.0, 37.71), (-115.743, 37.647), (-115.55, 37.55), (-115.40, 37.50), (-115.2, 37.54), (-114.9, 37.5), (-114.6, 37.6))]
    for col, wd in ((INK, 5), (rgb('#c8b070'), 3)): d.line([tuple(v) for v in curve(hw)], fill=col, width=wd-(1 if tall else 0))
    dirt = curve([G(*a) for a in ((-115.55, 37.55), (-115.63, 37.42), (-115.68, 37.35), (-115.76, 37.27))])
    for i in range(0, len(dirt)-2, 4): d.line((tuple(dirt[i]), tuple(dirt[i+2])), fill=rgb('#e8d890'))
    x0, y0 = G(-115.95, 37.38); x1, y1 = G(-115.64, 37.13); d.rectangle((x0, y0, x1, mh+4), outline=rgb('#ff6a4a'))
    for a in range(int(x0), int(x1), 6): d.line((a, y0-2, a, y0+2), fill=rgb('#ff6a4a'))
    d.line((X-rx*0.5, Y+ry*1.1, X+rx*0.7, Y-ry*0.6), fill=rgb('#2b2f38'), width=1 if tall else 3)
    L = (('motel', -115.80, 37.70), ('ufo', -115.95, 37.52), ('cow', -115.95, 37.47)) if tall else (('motel', -115.88, 37.62), ('ufo', -116.03, 37.52), ('cow', -116.03, 37.455), ('dish', -115.97, 37.26), ('dish', -115.72, 37.24), ('sign', -115.60, 37.34), ('sign', -115.45, 37.56), ('cactus', -115.55, 37.24), ('cactus', -115.45, 37.33), ('cactus', -115.55, 37.64), ('skull', -115.50, 37.44), ('cactus', -116.05, 37.65), ('cactus', -115.98, 37.6))
    for k2, lo, la in L: put(im, k2, *G(lo, la))
    # the base in section
    w, q = (180, 74) if tall else (226, 206); s = Image.new('RGB', (w, q)); y2, x2, t2 = grid(w, q); n = noise(w, q, 4, 8); top = 12 if tall else 34
    c = ramp('1a1410 2a2018 3a2c20 4a3a2a')[np.clip(1.6+n*0.5+t2*0.8+((y2+n*4)//13 % 2)*0.6, 0, 3).astype(int)]; c[y2 < top] = ramp('07131a 0c2226')[(t2[y2 < top] > 0.2).astype(int)]; s = img(c); d = ImageDraw.Draw(s); st, gl = rgb('#5a6a70'), rgb('#6dff8a')
    d.line((0, top, w, top), fill=rgb('#c8dab4'), width=2)
    for a, b in ((20, 5), (60, 14), (110, 6), (150, 16), (190, 8), (212, 20)):
        if b < top-3 and a < w: s.putpixel((a, b), rgb('#ffffff'))
    def room(x, y, a, b, col): d.rectangle((x, y, x+a, y+b), fill=rgb(col), outline=st); d.rectangle((x-1, y-1, x+a+1, y+b+1), outline=INK); d.line((x+4, y+2, x+a-4, y+2), fill=gl)
    if tall: R = [(8, 16, 46, 22, '#16382f'), (66, 16, 46, 22, '#16324a'), (124, 16, 48, 22, '#1c3a24'), (60, 46, 62, 24, '#3a1420')]; d.line((90, 38, 90, 46), fill=gl, width=3)
    else: R = [(12, 50, 84, 42, '#16382f'), (128, 50, 86, 42, '#16324a'), (12, 108, 96, 42, '#1c3a24'), (98, 160, 116, 40, '#3a1420')]
    if tall: d.line((54, 28, 124, 28), fill=st, width=3)
    else:
        d.rectangle((106, top, 118, 180), fill=rgb('#0d1a1c'), outline=st); [d.line((107, v, 117, v), fill=st) for v in range(top+4, 178, 6)]; d.rectangle((107, 118, 117, 130), fill=rgb('#ffe45c'), outline=INK)
        d.polygon(((30, top), (30, 22), (44, 14), (74, 14), (88, 22), (88, top)), fill=rgb('#8a9a98'), outline=INK); d.rectangle((44, 22, 74, top-1), fill=rgb('#20302c'), outline=INK)
    for r_ in R: room(*r_)
    if tall: put(s, 'ufo', 158, 27); spots = [(28, 28), (88, 27), (138, 28), (92, 60)]
    else:
        for a in range(134, 206, 14): d.rectangle((a, 62, a+8, 86), fill=rgb('#7ad8e8'), outline=INK); d.rectangle((a+2, 66, a+5, 78), fill=rgb('#3f8a4a'))
        for a in (22, 34, 74, 84): d.rectangle((a, 76, a+6, 87), fill=rgb('#a8e05a' if a % 4 else '#e88aa8'), outline=INK)
        put(s, 'ufo', 30, 128); put(s, 'ufo', 74, 132); [d.ellipse((a, 172, a+12, 190), fill=rgb('#8a2a3a'), outline=INK) for a in (106, 122, 176, 194)]; spots = [(56, 72), (170, 72), (60, 124), (156, 180)]
    im2 = Image.new('RGB', (W, H), rgb('#0a1a16')); im2.paste(im, (0, 0)); ix, iy = (10, 134) if tall else (382, 20); pap, tk = rgb('#d8c040'), rgb('#1a1a1a'); inset(im2, s, ix, iy, pap, tk)
    T = [(ix+a, iy+b) for a, b in spots]; X, Y = G(-115.82, 37.225)
    stops = [G(-115.743, 37.647), G(-115.655, 37.385), (X, min(Y, mh-10)), *T]
    return finish(im2, pap, tk, stops, [G(-116.05, 37.34)+('Restricted area',), G(-115.6 if tall else -115.42, 37.27)+('Nevada',)], [(ix+w/2, iy+q)])

# ---------- 4: the Borgo Pass by night ----------
def castle(tall):
    W, H = (200, 220) if tall else (620, 264); mh = 124 if tall else H
    p = Panel((0, 0, W, mh), (24.78, 47.22) if tall else (25.02, 47.19), 0.42 if tall else 0.19, HEIGHTS['castle']); h, lon, lat = field(p); yy, xx, t = grid(W, mh)
    c = relief(h, p.km, ramp('241026 38183a 50264a 6a3856 8c5068'), 105, 2.0); f = (h > 620+t*160) & (h < 1500); c[f] = relief(h, p.km, ramp('140e24 1e1a38 2c2a4c 403c62 5a547c'), 105, 2.0)[f]
    s_ = h > 1480+t*160; c[s_] = relief(h, p.km, ramp('6a6488 8a84a4 a8a4c0 c8c4d8 e8e4f0'), 120, 2.4)[s_]
    low = np.minimum(h, 1e9) < nd.minimum_filter(nd.gaussian_filter(h, 2), 25)+14; mist = low & (noise(W, mh, 6, 5) > -0.1); c[mist] = c[mist]*0.55+np.array(rgb('#b8a8c8'))*0.45*(0.8+0.4*(t[mist][:, None] > 0))
    im = img(c); d = ImageDraw.Draw(im); G = lambda lo, la: geo(p, lo, la)
    way = [G(*a) for a in ((24.2, 47.05), (24.50, 47.135), (24.68, 47.20), (24.82, 47.235), (24.98, 47.265), (25.12, 47.31), (25.35, 47.34), (25.8, 47.42))]
    for col, wd in ((INK, 4), (rgb('#c8a070'), 2)): d.line([tuple(v) for v in curve(way)], fill=col, width=wd-(1 if tall else 0))
    rn = np.random.default_rng(6)
    if not tall:
        for i in range(400):
            x, y = int(rn.integers(8, 612)), int(rn.integers(8, 250))
            if 700 < h[y, x] < 1400 and rn.random() < 0.2: put(im, 'pine', x, y)
    X, Y = G(24.99, 47.37) if not tall else G(24.96, 47.36)
    d.ellipse((X-14, Y-3, X+14, Y+10), fill=rgb('#2a1a30')); put(im, 'castle', X, Y)
    for k2, lo, la in ((('church', 24.44, 47.18), ('bat', 24.7, 47.36), ('wolf', 24.75, 47.13)) if tall else (('church', 24.44, 47.17), ('church', 24.62, 47.12), ('bat', 24.72, 47.32), ('bat', 24.62, 47.36), ('bat', 25.07, 47.40), ('wolf', 24.80, 47.14), ('wolf', 24.86, 47.12), ('grave', 24.40, 47.10), ('grave', 24.36, 47.12), ('wagon', 24.72, 47.23))): put(im, k2, *G(lo, la))
    x, y = (180, 20) if tall else (40, 34); r = 8 if tall else 17; d.ellipse((x-r-3, y-r-3, x+r+3, y+r+3), fill=rgb('#6a3a50')); d.ellipse((x-r, y-r, x+r, y+r), fill=rgb('#f0e0c0')); [d.ellipse((x+a*r, y+b*r, x+a*r+r*0.3, y+b*r+r*0.3), fill=rgb('#d0b8a0')) for a, b in ((-0.5, -0.3), (0.2, 0.2), (0, -0.7))]
    # the castle in section
    w, q = (180, 72) if tall else (240, 206); y2, x2, t2 = grid(w, q); s = img(ramp('1a0c20 28122c 3a1a3a')[np.clip(1+t2*1.3+(1-y2/q)*0.9-0.4, 0, 2).astype(int)]); d = ImageDraw.Draw(s); wl, lt = rgb('#6a5a6c'), rgb('#ffcf6a')
    def hall(x, y, a, b, col, roof=0):
        if roof: d.polygon(((x-4, y), (x+a/2, y-roof), (x+a+4, y)), fill=rgb('#5a1a2c'), outline=INK)
        d.rectangle((x-3, y, x+a+3, y+b+3), fill=wl, outline=INK); d.rectangle((x, y+3, x+a, y+b), fill=rgb(col), outline=INK)
        for bx in range(int(x)-1, int(x+a), 7): d.point((bx, y+1), fill=rgb('#a89aa8'))
    if tall:
        d.rectangle((0, 48, w, q), fill=rgb('#2a1c22')); hall(6, 22, 32, 24, '#3a2030', 12); hall(44, 26, 34, 20, '#4a3020', 0); hall(84, 14, 34, 32, '#5a1838', 9); hall(128, 20, 46, 26, '#6a1420', 14); hall(56, 52, 60, 14, '#141a24')
        spots = [(22, 35), (61, 37), (101, 32), (86, 60), (151, 35)]
    else:
        d.polygon(((0, 140), (40, 132), (200, 128), (240, 138), (240, q), (0, q)), fill=rgb('#2a1c22')); put(s, 'bat', 30, 24); put(s, 'bat', 118, 14)
        hall(12, 92, 44, 40, '#3a2030', 24); hall(66, 104, 56, 28, '#4a3020'); hall(76, 50, 46, 48, '#5a1838', 34); hall(136, 66, 90, 66, '#6a1420', 40); hall(60, 156, 110, 36, '#141a24')
        d.rectangle((26, 112, 42, 132), fill=rgb('#6b4224'), outline=INK); [d.line((a, 113, a, 131), fill=INK) for a in (31, 37)]
        for a in (142, 160, 196, 214): d.rectangle((a, 78, a+6, 100), fill=lt, outline=INK)
        for a in (82, 108): d.rectangle((a, 60, a+6, 76), fill=rgb('#ff8ab0'), outline=INK)
        for a in (70, 106): d.rectangle((a, 114, a+8, 128), fill=rgb('#b98a4a'), outline=INK)
        for a in (68, 146): d.polygon(((a, 174), (a+4, 168), (a+14, 168), (a+18, 174), (a+14, 188), (a+4, 188)), fill=rgb('#6b4224'), outline=INK)
        d.rectangle((150, 122, 212, 126), fill=rgb('#9a6638'), outline=INK); spots = [(34, 114), (94, 118), (99, 64), (116, 176), (181, 104)]
    im2 = Image.new('RGB', (W, H), rgb('#160a18')); im2.paste(im, (0, 0)); ix, iy = (10, 134) if tall else (366, 20); pap, tk = rgb('#c9a86a'), rgb('#6a1424'); inset(im2, s, ix, iy, pap, tk)
    T = [(ix+a, iy+b) for a, b in spots]
    return finish(im2, pap, tk, [G(24.50, 47.135), G(24.98, 47.265), T[0], T[1], T[2], T[3], T[4]], [G(24.66 if tall else 24.52, 47.42 if not tall else 47.30)+('Transylvania',), G(24.88, 47.06)+('Carpathians',)], [(ix+w/2, iy+q)])

# ---------- 5: the Atlantic without its water ----------
def atlantis(tall):
    W, H = (200, 220) if tall else (620, 264); mh = 130 if tall else H
    p = Panel((0, 0, W, mh), (-15.5, 35.2) if tall else (-19.2, 35.4), 14 if tall else 5.4, HEIGHTS['atlantis']); h, lon, lat = field(p); yy, xx, t = grid(W, mh)
    lvl = np.clip((h+5600)/5600, 0, 1); deep = ramp('082438 0c3450 124a68 1c6480 2e8294 4fa6aa 86ccc0'); gy, gx = np.gradient(h); lit = np.clip((gx+gy)/(p.km*42), -1, 1); lit = np.sign(lit)*np.abs(lit)**0.7
    c = deep[np.clip(np.round(lvl*4.6+lit*1.7+t*0.8+0.3), 0, 6).astype(int)]; land = h > 0; land = nd.binary_opening(land) | ((h > 300) & (not tall))
    c[land] = relief(h, p.km, ramp('7a7a48 989458 b4ac6c ccc488 e4dcac'), 26)[land]; c[edge(land)] = INK; o = nd.distance_transform_edt(~land); c[(o >= 2) & (o < 3)] = deep[6]
    im = img(c); d = ImageDraw.Draw(im); G = lambda lo, la: geo(p, lo, la)
    if tall: S5 = [(140, 56), (104, 72), (100, 108), (58, 90), (40, 42)]; L = (('whale', 78, 24), ('kelp', 118, 84), ('coral', 126, 40), ('wreck', 78, 110), ('kraken', 22, 112))
    else: S5 = [(500, 104), (440, 168), (372, 222), (330, 128), (256, 58)]; L = (('coral', 484, 122), ('coral', 470, 88), ('kelp', 424, 184), ('kelp', 432, 144), ('kelp', 458, 188), ('kelp', 412, 160), ('clam', 352, 236), ('clam', 392, 204), ('clam', 400, 232), ('wreck', 312, 148), ('wreck', 352, 106), ('kraken', 232, 84), ('kraken', 288, 34), ('whale', 414, 52), ('ship', 446, 26), ('serpent', 274, 190), ('coral', 300, 228), ('palm', 552, 214), ('kelp', 244, 216), ('coral', 232, 150))
    for k2, x, y in L: put(im, k2, x, y)
    # the city of rings
    w, q = (180, 68) if tall else (200, 178); y2, x2, t2 = grid(w, q); cx, cy = (w/2, q/2) if not tall else (w*0.5, q/2); rr = np.hypot(x2-cx, (y2-cy)*(1.9 if tall else 1.05)); u = w/200 if not tall else 0.66; c = deep[np.clip(2.2+t2*1.0+noise(w, q, 6, 4)*0.4, 0, 4).astype(int)]
    for a, b in ((80, 66), (54, 40), (28, 0)):
        m = (rr < a*u) & (rr >= b*u); g = np.array([rgb('#c08a5a'), rgb('#d8a878'), rgb('#f0d0a0')], float); c[m] = g[np.clip(1+t2[m]*1.7, 0, 2).astype(int)]; c[edge(m)] = INK
    s = img(c); d = ImageDraw.Draw(s); wa = tuple(int(v) for v in deep[4])
    d.rectangle((cx-3, cy, cx+3, q), fill=wa, outline=INK); d.rectangle((0, cy-2, w, cy+2), fill=rgb('#f0d0a0'), outline=INK)
    for i in range(44):
        a = i/22*math.pi if i < 22 else i/11*math.pi; r = (73 if i < 22 else 47)*u; x, y = cx+math.cos(a)*r, cy+math.sin(a)*r/(1.9 if tall else 1.05)
        if abs(x-cx) > 7 and abs(y-cy) > 6: d.rectangle((x-3, y-2, x+2, y+2), fill=rgb(('#fff3dc', '#e88a7a', '#5ac0b8', '#ffd98a')[i % 4]), outline=INK)
    put(s, 'dome', cx, cy); pts = [(cx-(62 if tall else 60), cy), (cx, cy+(0 if tall else 0))]
    if not tall: put(s, 'dome', cx-60, cy); [put(s, k2, x, y) for k2, x, y in (('coral', 14, 164), ('kelp', 188, 20), ('kelp', 180, 166), ('coral', 16, 16))]
    im2 = Image.new('RGB', (W, H), rgb('#082030')); im2.paste(im, (0, 0)); ix, iy = (10, 142) if tall else (14, 16); pap, tk = rgb('#e8dcb8'), rgb('#1f6a78'); inset(im2, s, ix, iy, pap, tk)
    N = [G(-28 if not tall else -26.5, 0)]; N = [G(-17.0 if tall else -16.4, 32.0)+('Madeira',), G(-7.2, 39.8 if not tall else 40)+('Iberia',), (400 if not tall else 100, 90 if not tall else 14, 'Atlantic Ocean')]
    return finish(im2, pap, tk, S5+[(ix+a, iy+b) for a, b in pts], N, [(ix+w/2, iy+q)])

# ---------- 6: five rivers and no sun ----------
def under(tall):
    W, H = (200, 220) if tall else (620, 264); sx, sy = W/620, H/264; yy, xx, t = grid(W, H); k = 0.5 if tall else 1; Q = lambda l: [(a*sx, b*sy) for a, b in l]
    h = noise(W, H, 16*k, 11)*230+noise(W, H, 6*k, 12)*90+noise(W, H, 2.5*k, 13)*30; c = relief(h, 1, ramp('0c0a1a 161230 221c46 32285e 483a7c'), 26*(2 if tall else 1), 1.9)
    def zone(x, y, a, b, r, seed): m = ((xx/sx-x)/a)**2+((yy/sy-y)/b)**2+noise(W, H, 6*k, seed)*0.16 < 1; c[m] = relief(h, 1, ramp(r), 30, 2.2)[m]; return m
    zone(330, 78, 92, 44, '4a4a5e 66667a 86869a a8a8b8 cacad4', 21); el = zone(476, 62, 66, 40, '2a6a4a 3f8a58 62a868 90c47c c8e09a', 22)
    pit = zone(430, 206, 74, 42, '1a0508 34080c 5a1210 8a2414 c0481c', 23)
    d2 = np.hypot((xx/sx-430)/64, (yy/sy-206)/35)
    for i in range(1, 5): c[pit & (np.abs(d2-i*0.22) < (0.03 if not tall else 0.06))] = rgb('#ff8a2a')
    c[d2 < 0.14] = rgb('#05020a')
    def river(pts, wide, r, glow=None):
        m = band(W, H, Q(pts), (lambda a: wide(a)*(0.42 if tall else 1)) if callable(wide) else wide*(0.42 if tall else 1)); g = ramp(r)
        if glow: o = nd.distance_transform_edt(~m); q = (o > 0) & (o < 5+t*4); c[q] = c[q]*0.6+np.array(rgb(glow))*0.4
        c[m] = g[np.clip(1.5+t[m]*1.1+noise(W, H, 3, 31)[m]*0.4, 0, 3).astype(int)]; c[edge(~m) & nd.binary_dilation(m)] = INK; return m
    river([(-10, 96), (60, 104), (120, 74), (190, 40), (270, 18), (380, 14), (520, 14), (640, 30)], 7, '2a3a66 3a5488 527aac 86b0d8')                      # Lethe
    river([(640, 120), (560, 124), (470, 128), (400, 140), (330, 132), (262, 142), (182, 150)], 7, '8a1a08 d8480c ff8a1a ffe070', '#c0300c')              # Phlegethon
    river([(640, 236), (580, 210), (540, 178), (470, 158), (380, 166), (320, 206), (250, 232), (176, 214)], 6, '5a90b8 86c0dc b8e4f0 f0ffff', '#4a80b0')     # Cocytus
    river([(170, -10), (186, 50), (170, 110), (184, 170), (172, 220), (188, 275)], lambda a: 27+4*math.sin(a*9), '0a1a2c 12304a 1c4a68 34789a', '#2a6a9a')    # Styx
    river([(-10, 190), (40, 176), (90, 196), (172, 184)], 9, '16281e 24422c 3a6440 5a8a58')                                                                # Acheron
    im = img(c); put_ = lambda k2, x, y: put(im, k2, x*sx, y*sy)
    L = (('ferry', 178, 208), ('gate', 250, 100), ('skull', 40, 140), ('flame', 380, 126), ('throne', 560, 160), ('hound', 268, 60), ('lily', 340, 62)) if tall else (('skull', 34, 146), ('skull', 112, 150), ('deadtree', 30, 60), ('deadtree', 60, 44), ('deadtree', 104, 40), ('deadtree', 130, 126), ('deadtree', 92, 128), ('grave', 76, 156), ('grave', 56, 72), ('ferry', 178, 98), ('ferry', 192, 186), ('gate', 250, 96), ('hound', 276, 66), ('hound', 232, 70), ('flame', 230, 122), ('flame', 292, 118), ('flame', 540, 104), ('flame', 368, 116), ('lily', 306, 60), ('lily', 326, 98), ('lily', 372, 52), ('lily', 356, 104), ('lily', 396, 84), ('lily', 296, 88), ('lily', 384, 100), ('olive', 440, 50), ('olive', 510, 48), ('olive', 516, 80), ('harp', 450, 84), ('column', 500, 36), ('cage', 376, 196), ('cage', 488, 214), ('flame', 400, 226), ('flame', 462, 186), ('flame', 452, 234), ('skull', 300, 186), ('skull', 340, 236), ('deadtree', 270, 192), ('deadtree', 250, 174), ('deadtree', 590, 60), ('throne', 566, 160), ('skull', 598, 188), ('bat', 420, 30), ('bat', 590, 90), ('bat', 300, 244))
    for a in L: put_(*a)
    pap, tk = rgb('#8a80b0'), rgb('#1c1438'); S7 = Q([(84, 104), (180, 142), (250, 100), (346, 80), (478, 62), (430, 206), (566, 166)])
    if tall: S7 = [(26, 88), (57, 126), (82, 74), (112, 40), (160, 56), (138, 172), (180, 128)]
    return finish(im, pap, tk, S7, [tuple(a) for a in ((180*sx, 26*sy, 'River Styx'), (60*sx, 194*sy, 'River Acheron'), (290*sx, 226*sy, 'River Cocytus'), (300*sx, 20*sy, 'River Lethe'), (520*sx, 124*sy, 'River Phlegethon'))])

# ---------- 7: Mount Olympus above a sea of clouds ----------
def gods(tall):
    W, H = (200, 220) if tall else (620, 264)
    p = Panel((0, 0, W, H), (22.352, 40.083) if tall else (22.372, 40.083), 0.062 if tall else 0.034, HEIGHTS['gods']); h, lon, lat = field(p); yy, xx, t = grid(W, H); n = noise(W, H, 14 if not tall else 8, 9)*130+noise(W, H, 5, 10)*40
    c = relief(h, p.km, ramp('6a7a58 8c9a6a b0b480 d0cc9c ece4c0'), 700, 2.3); hi = h > 2150+t*250; c[hi] = relief(h, p.km, ramp('a08a78 c0aa90 dcc8a8 f2e4c8 fffaf0'), 700, 2.5)[hi]
    lv = h+n-1650; cl = ramp('a8b8d8 c4d0e8 dfe6f4 f4f6fc ffffff'); m = lv < 0; bump = nd.gaussian_filter(noise(W, H, 9 if not tall else 5, 14)+noise(W, H, 4, 15)*0.5, 1); gy, gx = np.gradient(bump); lit = np.clip((gx+gy)*5, -1, 1)
    c[m] = cl[np.clip(np.round(2.6+lit*2+t*0.7), 0, 4).astype(int)][m]; o = nd.distance_transform_edt(m); c[m & (o < 2)] = cl[4]; c[~m & (nd.distance_transform_edt(~m) < 3)] *= 0.86
    im = img(c); G = lambda lo, la: geo(p, lo, la)
    TOP = G(22.3586, 40.0868); S7 = [(82, 196), (34, 128), (70, 72), (152, 172), (166, 98), (128, 36), TOP] if tall else [(74, 190), (142, 84), (206, 170), (282, 214), (520, 176), (452, 70), TOP]
    def isle(x, y, r):
        d = ImageDraw.Draw(im)
        for a, b, e in ((-0.7, 0.2, 0.55), (0.7, 0.2, 0.55), (0, 0.3, 0.75), (-0.3, -0.05, 0.6), (0.35, -0.05, 0.6)): d.ellipse((x+a*r-e*r-1, y+b*r-e*r*0.55-1, x+a*r+e*r+1, y+b*r+e*r*0.55+1), fill=rgb('#8a9ac0'))
        for a, b, e in ((-0.7, 0.2, 0.55), (0.7, 0.2, 0.55), (0, 0.3, 0.75), (-0.3, -0.05, 0.6), (0.35, -0.05, 0.6)): d.ellipse((x+a*r-e*r, y+b*r-e*r*0.55, x+a*r+e*r, y+b*r+e*r*0.55), fill=rgb('#ffffff'))
    for x, y in S7[:6]: isle(x, y+(5 if tall else 8), 16 if tall else 34)
    if tall: L = (('temple', S7[6][0], S7[6][1]-10), ('eagle', 40, 30), ('olive', 100, 190), ('column', 20, 134))
    else: L = (('temple', S7[6][0], S7[6][1]-20), ('column', 46, 190), ('column', 102, 190), ('eagle', 60, 60), ('eagle', 396, 34), ('eagle', 560, 110), ('olive', 116, 82), ('olive', 168, 86), ('lily', 184, 174), ('lily', 230, 174), ('lily', 206, 188), ('bolt', S7[6][0]-26, S7[6][1]-26), ('bolt', S7[6][0]+26, S7[6][1]-26), ('harp', 494, 176), ('column', 546, 176), ('column', 428, 70), ('column', 476, 70), ('flame', 256, 216), ('flame', 308, 216), ('cloud', 590, 40), ('cloud', 24, 30), ('cloud', 594, 224), ('cloud', 392, 246), ('cloud', 270, 40))
    for a in L: put(im, *a)
    pap, tk = rgb('#fff4d0'), rgb('#c9982c'); X, Y = TOP
    return finish(im, pap, tk, S7, [G(22.32, 40.055)+('Mount Olympus',), ((560, 30) if not tall else (160, 206))+('Thessaly',)])

# ---------- the globe ----------
def globe():
    W, H = 360, 180; yy, xx, t = grid(W, H); lon, lat = xx-179.5, 89.5-yy; h = HEIGHTS['globe'](lon, lat); im = Image.new('L', (W*6, H*6)); d = ImageDraw.Draw(im)
    for l in M.LAND: d.polygon([((a+180)*6, (90-b)*6) for a, b in l], fill=255)
    for l in M.LAKES: d.polygon([((a+180)*6, (90-b)*6) for a, b in l], fill=0)
    land = np.asarray(im.resize((W, H), Image.BOX)) > 118; r = lambda s: relief(h, 111, ramp(s), 14, 2.2)
    c = ramp('123a5c 1a5078 246890 3a88a8')[np.clip(np.round(3+h/2600+t*0.8), 0, 3).astype(int)]; a = np.abs(lat+t*5); lo0, la0 = lon, lat; lon = lon+noise(W, H, 5, 41)*4; lat = lat+noise(W, H, 5, 42)*3; c[land] = r('2a5a30 3a7238 528c44 74a854 9cc070')[land]
    dry = land & (((a > 14) & (a < 33) & (lon > -18) & (lon < 74)) | ((lat+t*4 < -18) & (lat > -31) & (lon > 113) & (lon < 146)) | ((lat > 24) & (lat < 42) & (lon > -120) & (lon < -101)) | ((lat < -16) & (lat > -29) & (lon > 12) & (lon < 26)) | ((lat > 36) & (lat < 46) & (lon > 52) & (lon < 112)) | ((lat < -36) & (lon > -72) & (lon < -64)))
    c[dry] = r('9a6a34 b88444 d0a058 e4bc74 f2d898')[dry]; cold = land & (a > 56) & (lat > 0); c[cold] = r('4a6a5a 648472 86a08c acc0aa d0dcc8')[cold]
    ice = (land & ((a > 72) | (la0 < -60) | (h > 4300) | ((la0 > 60) & (lo0 > -56) & (lo0 < -18)))) | (la0+t*5 > 83); c[ice] = r('a8bccc c4d4de dce6ec f0f6f8 ffffff')[ice]
    q = img(c).quantize(48, dither=0); b = io.BytesIO(); q.save(b, 'PNG', optimize=True); return img(c), 'data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()

HEIGHTS = {'aztec': mosaic(9, 113, 118, 226, 229, 0.7), 'area51': mosaic(10, 179, 187, 394, 399, 0.9), 'castle': mosaic(10, 579, 586, 356, 361, 0.9), 'atlantis': mosaic(6, 25, 32, 23, 27, 1.2), 'gods': mosaic(11, 1148, 1154, 772, 776, 0.6), 'globe': mosaic(3, 0, 7, 0, 7, 1.5)}
if __name__ == '__main__':
    art = {}
    for name, f in (('aztec', aztec), ('area51', area51), ('castle', castle), ('atlantis', atlantis), ('underworld', under), ('olympus', gods)):
        for k, tall in (('wide', False), ('tall', True)):
            im, art.setdefault(name, {})[k] = f(tall)
            if len(sys.argv) > 2: im.resize((im.width*2, im.height*2), 0).save(f'{sys.argv[2]}/{name}-{k}.png')
    im, art['globe'] = globe()
    if len(sys.argv) > 2: im.resize((720, 360), 0).save(f'{sys.argv[2]}/globe.png')
    open(OUT, 'w').write('/* Generated by tools/build-worlds.py. Geography: Natural Earth and Terrain Tiles; drawing: ours. */\n(function (root) { Object.assign(root.MLC.MapArt = root.MLC.MapArt || {}, '+json.dumps(art, separators=(',', ':'))+'); })(window);\n')
    print(os.path.getsize(OUT))
