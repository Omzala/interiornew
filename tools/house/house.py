"""The Anvee house: facade, living room, reception, cafe and a terrace with a hichko (swing).
Rooms are modelled on real Anvee projects. Units are metres; X east, Y into the house, Z up."""
from lib import *
import lib
PAINT = dict(facade='#b9cdbd', living='#e5bfb2', office='#5e2a40', cafe='#46213a', terrace='#b9cdbd')
W, H, STEP, DEP, HT = 2.2, 3.1, .2, .16, 3.7
ROOMS = dict(living=(.62, 7.0, -5.4, 2.6), office=(7.4, 13.6, -2.6, 5.4), cafe=(14.0, 20.4, -5.4, 2.6))
OBS = []           # (object, atlas, part)

def orient(ob, want):
    """Flip faces so their normals agree with want(center) -> direction."""
    bm = bmesh.new(); bm.from_mesh(ob.data); M = ob.matrix_world
    for f in bm.faces:
        f.normal_update()
        if (M.to_3x3() @ f.normal).dot(Vector(want(M @ f.calc_center_median()))) < 0: f.normal_flip()
    bm.to_mesh(ob.data); bm.free(); return ob

def reg(obs, atlas, part, tint=None, uv=1.0, weight=1.0):
    obs = obs if isinstance(obs, (list, tuple)) else [obs]
    for o in obs:
        o['atlas'] = atlas; o['part'] = part; o['uvs'] = uv; o['w'] = weight
        if tint: o['tint'] = tint
        OBS.append(o)
    return obs

def materials(p=PAINT):
    for k, v in p.items(): material(k, v, .95, spec=.2)
    material('ceilcafe', '#e0b7a6', .95, spec=.1)
    material('floor', '#d3cabd', .14, spec=.5)
    material('ceil', '#efe6dc', .95, spec=.1)
    material('oak', '#b98a5c', .55); material('walnut', '#6b4630', .5)
    material('boucle', '#ebe3d6', 1, spec=.1); material('fabric', '#c98a3a', .9, spec=.2); material('turq', '#1d7a94', .9, spec=.2)
    material('rug', '#d9c8ae', 1, spec=.05); material('stone', '#e6dccd', .5); material('brass', '#c79a55', .25, 1)
    material('linen', '#f2ebdf', 1, spec=0); material('leaf', '#5b6b3c', .6); material('dark', '#2a1f22', .6)
    material('glow', '#fff4e2', .5, emit='#ffd3a0', power=0); material('misc', '#cccccc', .8); material('celadon', '#a9c2b0', .6)
    material('door', '#5a2a3f', .5); material('caster', '#33402a', 1)

TINTS = {}
def tinted(hexcol, rough=.7):
    """misc objects carry their own colour (becomes a vertex colour in the export)."""
    k = 'misc_' + hexcol.lstrip('#')
    if k not in MATS: material(k, hexcol, rough, spec=.3)
    TINTS[k] = hexcol; return k

# ------------------------------------------------------------------ architecture
def opening(o=0, w=W, h=H, seg=40, z0=0): return list(reversed(arch_path(w+2*o, h+o, seg, z0)))

def step_profile(n, dep, thick, r=.02):
    """Outermost lip to innermost jamb with a small soft radius on every step."""
    prof = []; o = n*STEP; d = 0
    arc = lambda ox, dx: [(ox + r*(1-math.sin(t)), dx + r*(1-math.cos(t))) for t in np.linspace(0, pi/2, 4)]
    for k in range(n+1):
        prof += arc(o, d); end = d+dep if k < n else thick
        if k < n: o -= STEP; d = end; prof += [(o+STEP, d)]
        else: prof += [(o, end)]
    return prof

def facade():
    o = 3*STEP+.02
    a = sweep_arch(W, H, step_profile(3, DEP, .62), 'facade', seg=48, name='facade_arch')
    orient(a, lambda c: (-c.x*.6, -1, (1.9-c.z)*.6 if c.z > 1.9 else 0))
    w = panel(rect(-9.5, 6.5, 0, 9.2), [opening(o, seg=48)], 'facade', 0, name='facade_wall')
    f = quad((-9.5, -8, 0), (6.5, -8, 0), (6.5, 0, 0), (-9.5, 0, 0), 'floor', 'floor_out')
    t = quad((-W/2-.64, 0, 0), (W/2+.64, 0, 0), (W/2+.64, .62, 0), (-W/2-.64, .62, 0), 'floor', 'floor_sill')
    s = [box(6.2-o-W/2+.3 if x > 0 else 9.5-W/2-o, .03, .14, 'facade', ((6.5+W/2+o)/2 if x > 0 else -(9.5+W/2+o)/2, -.015, 0), .006, name='plinth') for x in (-1, 1)]
    reg([a], 'arch', 'facade', weight=1.6); reg([w], 'arch', 'facade', weight=.8); reg([f], 'arch', 'floor_front', weight=.75); reg([t], 'arch', 'floor_front'); reg(s, 'arch', 'facade', weight=1.6)

def side_wall(x, y0, y1, face, wins, mat, name):
    hs = [[(-c+px, pz) for px, pz in opening(0, WW, WH, 28, .02)] for c in wins]
    ob = panel(rect(-y1, -y0, 0, HT), hs, mat, 0, name=name)
    place(ob, (x, 0, 0), (0, 0, -pi/2)); apply(ob); orient(ob, lambda c: (face, 0, 0))
    return ob
WW, WH = 1.5, 2.95

def window(x, c, out, mat):
    """Deep reveal, slim dark frame and glazing bars. out = +1 for east walls."""
    r = sweep_arch(WW, WH, [(0, 0), (0, .3)], mat, z0=.02, seg=28, name='reveal')
    place(r, (x, c, 0), (0, 0, -pi/2 if out > 0 else pi/2)); apply(r); orient(r, lambda p: (0, c-p.y, 1.6-p.z))
    fr = sweep_arch(WW, WH, [(0, .2), (-.05, .2), (-.05, .25), (0, .25)], 'dark', z0=.02, seg=28, name='frame', smooth=20)
    place(fr, (x, c, 0), (0, 0, -pi/2 if out > 0 else pi/2)); apply(fr); fix_normals(fr)
    X = x+.225*out; bars = [fr]
    bars.append(box(.04, .035, WH-.06, 'dark', (X, c, .04)))
    for z in (.95, 1.7): bars.append(box(.04, WW-.06, .035, 'dark', (X, c, z)))
    bars.append(box(.04, WW-.02, .035, 'dark', (X, c, WH-WW/2)))
    return r, bars

def shell(key, wins, east):
    y0, y1, x0, x1 = ROOMS[key]; part = key
    first, last = key == 'living', key == 'cafe'
    ent = panel(rect(x0, x1, 0, HT), [opening(0 if first else 0)], key, y0, flip=True, name=key+'_south')
    far = panel(rect(x0, x1, 0, HT), [opening(.24)], key, y1, name=key+'_north')
    nxt = {'living': 7.4, 'office': 14.0, 'cafe': 20.8}[key]
    arch = sweep_arch(W, H, [(.24+.015, 0), (.24+.004, .004), (.24, .015), (.24, .14), (.015, .14), (.004, .144), (0, .155), (0, nxt-y1)], key, y=y1, seg=48, name=key+'_arch')
    orient(arch, lambda c: (-c.x*.6, -1, (1.9-c.z)*.6 if c.z > 1.9 else 0))
    west = side_wall(x0, y0, y1, 1, wins if not east else [], key, key+'_west')
    eastw = side_wall(x1, y0, y1, -1, wins if east else [], key, key+'_east')
    ceil = quad((x0, y1, HT), (x1, y1, HT), (x1, y0, HT), (x0, y0, HT), 'ceilcafe' if key == 'cafe' else key, key+'_ceil')
    fl = quad((x0, y0, 0), (x1, y0, 0), (x1, y1, 0), (x0, y1, 0), 'floor', key+'_floor')
    th = quad((-W/2-.27, y1, 0), (W/2+.27, y1, 0), (W/2+.27, nxt, 0), (-W/2-.27, nxt, 0), 'floor', key+'_sill')
    X = x1 if east else x0; out = 1 if east else -1
    for c in wins:
        r, bars = window(X, c, out, key); reg([r], 'arch', part+'_east' if east else part, weight=.8); reg(bars, 'arch', part+'_east' if east else part, weight=.35)
    # skirting + picture rail, broken at the openings
    trims = []
    def run(a, b, along, at, face):
        if b-a < .05: return
        if along == 'x':
            trims.append((box(b-a, .022, .13, key, ((a+b)/2, at+face*.011, 0), .005, 1), at)); trims.append((box(b-a, .03, .03, key, ((a+b)/2, at+face*.015, HT-.34), .006, 1), at))
        else:
            trims.append((box(.022, b-a, .13, key, (at+face*.011, (a+b)/2, 0), .005, 1), at)); trims.append((box(.03, b-a, .03, key, (at+face*.015, (a+b)/2, HT-.34), .006, 1), at))
    run(x0, -W/2-.25, 'x', y1, -1); run(W/2+.25, x1, 'x', y1, -1); run(x0, -W/2, 'x', y0, 1); run(W/2, x1, 'x', y0, 1)
    edges = [y0]+[e for c in wins for e in (c-WW/2, c+WW/2)]+[y1]
    for a, b in zip(edges[::2], edges[1::2]): run(a, b, 'y', X, -out)
    run(y0, y1, 'y', x0 if east else x1, out)
    for t, at in trims:
        side = 'south' if at == y0 else ('east' if at == x1 else ('west' if at == x0 else 'north'))
        reg([t], 'arch', part+('_'+side if key == 'living' and side in ('south', 'east') else ''), weight=1.6)
    reg([ent], 'arch', part+'_south' if key == 'living' else part, weight=.8); reg([far], 'arch', part, weight=1.25); reg([arch], 'arch', part, weight=1.9)
    reg([west], 'arch', part, weight=1.15 if key != 'cafe' else 1.15); reg([eastw], 'arch', part+'_east' if key == 'living' else part, weight=1.0)
    reg([ceil], 'arch', part+'_ceil', weight=.8); reg([fl, th], 'arch', 'floor' if key != 'living' else 'floor_living', weight=1.2)

# ------------------------------------------------------------------ furniture builders
def pleats(x, y, h, w, seed, axis='y'):
    return curtain(w, h, 'linen', folds=max(4, round(w/.085)), amp=.035, res=5, rows=3, loc=(x, y, .08), rot=(0, 0, pi/2 if axis == 'y' else 0), seed=seed)

def sofa(x, y, rot, w=2.55, n=3):
    o = []; d = .96
    o += [soft_box(w, d, .24, 'boucle', .07, (0, 0, .1), levels=1)]
    cw = (w-.44)/n
    for i in range(n):
        cx = -w/2+.22+cw*(i+.5)
        o += [soft_box(cw-.012, .74, .2, 'boucle', .07, (cx, -.09, .32), puff=.02, levels=1)]
        o += [soft_box(cw-.03, .24, .5, 'boucle', .09, (cx, .29, .46), (-.16, 0, 0), puff=.0, levels=1)]
    o += [soft_box(w, .2, .7, 'boucle', .08, (0, .41, .12), levels=1)]
    for s in (-1, 1): o += [soft_box(.24, d, .5, 'boucle', .1, (s*(w/2-.12), 0, .12), levels=1)]
    for sx in (-1, 1):
        for sy in (-1, 1): o += [cyl(.022, .11, 'walnut', (sx*(w/2-.14), sy*(d/2-.12), 0), 10)]
    return group_transform(o, (x, y, 0), (0, 0, rot))

def pillow(mat, x, y, z, rot, s=.46, t=.13):
    return soft_box(s, t, s, mat, .05, (x, y, z), rot, levels=1, puff=0)

def tub_chair(x, y, rot, mat='fabric'):
    """Low curved lounge chair, as in the Hiya Horizon living room."""
    o = []; seg = 26
    # seat
    s = cyl(.36, .2, mat, (0, -.02, .24), 36, .07, bseg=3); s.scale = (1.02, 1, 1); o += [s]
    # wrap-around back: section swept around 220 degrees, higher at the back
    v = []; f = []; m = 12
    for i in range(seg+1):
        u = i/seg; a = math.radians(-20+220*u); up = .5-.5*math.cos(2*pi*u); ht = .2+.24*up**.8; th = .085
        for k in range(m):
            t = 2*pi*k/m; c, sn = math.cos(t), math.sin(t)
            rr = .42+th*abs(c)**.8*math.copysign(1, c); zz = .27+ht/2+(ht/2+.05)*abs(sn)**.8*math.copysign(1, sn)
            rr += .07*max(0, zz-.3)
            v.append((rr*math.cos(a), rr*math.sin(a), zz))
    for i in range(seg):
        for k in range(m): q = (k+1) % m; f.append((i*m+k, i*m+q, (i+1)*m+q, (i+1)*m+k))
    f += [tuple(reversed(range(m))), tuple(seg*m+k for k in range(m))]
    b = add('tub', v, f, mat); fix_normals(b); shade(b, 180); o += [b]
    for a in (45, 135, 225, 315):
        a = math.radians(a); o += [tube([(.27*math.cos(a), .27*math.sin(a), .26), (.34*math.cos(a), .34*math.sin(a), 0)], .02, 'walnut', 8, taper=lambda t: 1-.45*t)]
    return group_transform(o, (x, y, 0), (0, 0, rot))

def scallop_table(x, y, r=.62, h=.36):
    o = [cyl(r, .075, 'stone', (0, 0, h-.075), 64, .03, bseg=4)]
    n = 7
    for i in range(n): a = 2*pi*i/n; o += [cyl(.135, h-.07, 'stone', (.26*math.cos(a), .26*math.sin(a), 0), 20)]
    return group_transform(o, (x, y, 0))

def fig_tree(x, y, h=2.4, seed=3, n=46, pot='#efe7db'):
    rnd = random.Random(seed); o = []; t = tinted(pot, .5)
    o += [lathe([(0, 0), (.2, 0), (.25, .06), (.27, .3), (.25, .44), (.225, .44), (.22, .4), (0, .4)], t, 36, (x, y, 0))]
    stems = [spline([(x, y, .38), (x+.05, y-.03, h*.4), (x-.02, y+.02, h*.7), (x+.06, y, h*.93)], 14), spline([(x, y, .38), (x-.07, y+.05, h*.34), (x-.2, y+.08, h*.62), (x-.27, y+.04, h*.8)], 14)]
    for s in stems: o += [tube(s, .018, tinted('#6d5540'), 7, taper=lambda t: 1-.5*t)]
    for i in range(n):
        s = stems[i % 5 == 0 or i % 3 == 0]; u = .42+.58*((i*.618) % 1); p = Vector(s[int(u*(len(s)-1))]); a = i*2.4+rnd.uniform(-.3, .3)
        l = leaf(rnd.uniform(.24, .36), rnd.uniform(.15, .21), 'leaf', bend=.3, fold=.22, seg=4)
        o += [place(l, p, (rnd.uniform(-.25, .25), rnd.uniform(-.75, .15), a))]
    return o

def olive(x, y, h=2.25, seed=4, n=270):
    rnd = random.Random(seed); o = [lathe([(0, 0), (.17, 0), (.22, .05), (.24, .34), (.21, .42), (.19, .42), (.185, .38), (0, .38)], tinted('#d9cbbb', .8), 32, (x, y, 0))]
    tr = spline([(x, y, .36), (x-.04, y, h*.42), (x+.03, y+.02, h*.66), (x, y, h*.8)], 12); o += [tube(tr, .022, tinted('#77624c'), 7, taper=lambda t: 1-.4*t)]
    for k in range(5):
        a = k*1.256+.3; o += [tube(spline([tr[7], Vector(tr[9])+Vector((.12*math.cos(a), .12*math.sin(a), .08)), Vector((x+.32*math.cos(a), y+.32*math.sin(a), h*(.84+.07*(k % 3))))], 6), .009, tinted('#77624c'), 5)]
    L = []
    for i in range(n):
        a = rnd.uniform(0, 2*pi); r = .46*rnd.random()**.55; z = h*.86+rnd.gauss(0, .2)
        L.append(place(leaf(.15, .05, 'leaf', bend=.15, seg=2), (x+r*math.cos(a), y+r*math.sin(a), z), (rnd.uniform(-.8, .8), rnd.uniform(-1.0, .6), a+rnd.uniform(-.6, .6))))
    return o+[join(L, 'olive_leaves')]

def vase(x, y, z, pts, col, seg=28, rough=.4): return lathe(pts, tinted(col, rough), seg, (x, y, z))
def books(x, y, z, cols, rot=0):
    o = []; k = z
    for i, c in enumerate(cols): h = .024+.012*((i*7) % 3)/2; o += [box(.26-.02*i, .19-.012*i, h, tinted(c, .8), (x, y, k), .003, 1, (0, 0, rot+.13*i))]; k += h+.001
    return o
def stems(x, y, z, seed, n=5, h=.7, col='#8a6f52', bud='#e2b0a0'):
    rnd = random.Random(seed); o = []
    for i in range(n):
        a = i*2.4; e = (x+.22*h*math.cos(a)*rnd.uniform(.6, 1.3), y+.22*h*math.sin(a)*rnd.uniform(.6, 1.3), z+h*rnd.uniform(.75, 1.1)); m = (x+.03*math.cos(a), y+.03*math.sin(a), z+h*.45)
        o += [tube(spline([(x, y, z), m, e], 7), .0035, tinted(col), 4)]
        for k in range(4): t = .55+.15*k; q = Vector(m).lerp(Vector(e), (t-.45)/.55 if t > .45 else 0); o += [ball(.016, tinted(bud), q+Vector((rnd.uniform(-.02, .02), rnd.uniform(-.02, .02), .01)), 6)]
    return o

# ------------------------------------------------------------------ living room (after Hiya Horizon)
def living():
    P = 'living_f'
    X, Y = -3.3, 6.42
    reg(sofa(X, Y, 0), 'furn', P, weight=1.25)
    for (px, c, r) in ((-4.25, 'misc:#8c5a45', .12), (-3.95, 'fabric', -.1), (-2.62, 'misc:#cdb9a2', .1), (-2.34, 'misc:#8c5a45', -.14)):
        m = tinted(c[5:]) if c.startswith('misc') else c
        reg(pillow(m, px, 6.36, .53, (-.28, r, 0), .44), 'furn', P)
    # daybed with bolsters on the west side
    db = [soft_box(.74, 1.85, .2, 'boucle', .06, (0, 0, .27), puff=.012, levels=1), box(.72, 1.86, .07, 'oak', (0, 0, .2), .015)]
    for s in (-1, 1): db += [cyl(.115, .72, 'boucle', (-.36, s*.8, .585), 22, .04, rot=(0, pi/2, 0), bseg=3)]
    for sx in (-1, 1):
        for sy in (-1, 1): db += [cyl(.022, .2, 'oak', (sx*.29, sy*.8, 0), 10)]
    reg(group_transform(db, (-4.78, 4.15, 0)), 'furn', P)
    reg(tub_chair(-2.05, 3.35, math.radians(205)), 'furn', P, weight=1.2); reg(tub_chair(-3.35, 2.75, math.radians(170)), 'furn', P, weight=1.2)
    reg(scallop_table(-3.2, 4.55), 'furn', P, weight=1.2)
    # rug: rounded slab, planar uv for the wave pattern
    rg = cyl(1, .018, 'rug', (0, 0, .001), 72, .006); rg.scale = (1.95, 1.75, 1); rg.location = (-3.2, 4.5, .001); reg(rg, 'furn', P, weight=1.1)
    # table things: wooden bowl, book, small vase
    z = .361
    reg(vase(-3.42, 4.45, z, [(0, 0), (.07, 0), (.14, .05), (.165, .1), (.155, .1), (.12, .05), (0, .03)], '#7b4a33', rough=.5), 'furn', P)
    for i, (dx, dy) in enumerate(((0, 0), (.06, .03), (-.05, .04), (.01, -.06))): reg(ball(.038, tinted('#5d3526', .5), (-3.42+dx, 4.45+dy, z+.075+.01*i), 12), 'furn', P)
    reg(books(-3.0, 4.72, z, ['#e9dfd0', '#7a2f50'], .4), 'furn', P)
    reg(vase(-2.98, 4.36, z, [(0, 0), (.035, 0), (.055, .05), (.045, .12), (.018, .16), (.022, .185), (.014, .185), (0, .16)], '#a9c2b0'), 'furn', P); reg(stems(-2.98, 4.36, z+.16, 2, 3, .3), 'furn', P)
    # nested arch relief behind the sofa
    for k, (w, h, dep) in enumerate(((2.7, 2.95, .1), (2.26, 2.73, .065), (1.82, 2.51, .03))):
        a = sweep_arch(w-.44, h-.22, [(.22, 0), (.22, -dep+.01), (.21, -dep), (.012, -dep), (0, -dep+.012), (0, 0)], 'living', x=X, y=7.0, seg=40, name='relief')
        def face(c, ri=(w-.44)/2, zc=h-.22-(w-.44)/2, d=dep):      # which way each strip of the moulding looks
            up = c.z > zc; rad = Vector((c.x-X, 0, c.z-zc if up else 0)); R_ = rad.length; rad.normalize()
            return rad*((R_-ri-.11)/.11) + Vector((0, -1, 0))*(((7.0-c.y)-d/2)/(d/2))
        orient(a, face); reg(a, 'arch', 'living', weight=2.6)
    # fig tree, floor lamp, side table
    reg(fig_tree(-4.98, 6.45), 'furn', P)
    lx, ly = -1.72, 6.55
    reg([cyl(.15, .02, 'brass', (lx, ly, 0), 32, .006), cyl(.01, 1.5, 'brass', (lx, ly, .02), 10)], 'furn', P)
    reg(lathe([(.15, 0), (.2, 0), (.155, .27), (.145, .27)], 'glow', 32, (lx, ly, 1.42), name='shade'), 'furn', 'living_glow')
    # pebble pendants over the table
    for i, (x, y, z, r) in enumerate(((-3.3, 4.35, 2.35, .23), (-3.0, 4.75, 2.02, .17), (-3.55, 4.8, 1.86, .13))):
        b = ball(r, 'glow', (x, y, z), 24, (1, .94, 1.22), rot=(.12*(i-1), .1, 0)); reg(b, 'furn', 'living_glow')
        reg([tube([(x, y, z+r*1.2), (x, y, HT)], .005, 'dark', 5), cyl(.022, .05, 'brass', (x, y, z+r*1.17), 12)], 'furn', P)
    reg(cyl(.26, .03, 'boucle', (-3.28, 4.63, HT-.03), 40, .008), 'furn', P)
    # slatted screen with wooden beads by the arch
    for i in range(7):
        y = 5.62+i*.2; reg(box(.05, .022, HT, 'walnut', (-1.36, y, 0), .004, 1), 'furn', P)
        for k in range(3):
            z = .7+((i*3+k*5) % 11)*.2+.35*k
            if (i+k) % 2 == 0: reg(ball(.062, 'oak', (-1.36, y, min(3.2, z)), 12), 'furn', P)
    # relief art on the west wall: overlapping stone shapes in an oak frame (after Vrund Palace)
    A = []; ay, az, s = 4.15, 1.3, 1.45; xw = -5.4
    for (dy, dz, ww, hh) in ((0, 0, s, .05), (0, s-.05, s, .05)): A += [box(.05, ww, hh, 'oak', (xw+.025, ay, az+dz), .006, 1)]
    for sd in (-1, 1): A += [box(.05, .05, s, 'oak', (xw+.025, ay+sd*(s/2-.025), az), .006, 1)]
    A += [box(.02, s-.06, s-.06, tinted('#d8c6b4', .9), (xw+.012, ay, az+.03))]
    def slab(pts, col, d):
        ob = panel([(p[0], p[1]) for p in pts], [], tinted(col, .8), 0); place(ob, (xw+d, ay, az+s/2), (0, 0, pi/2)); apply(ob); orient(ob, lambda c: (1, 0, 0)); return ob
    circ = lambda cx, cz, r, a0=0, a1=2*pi, n=36: [(cx+r*math.cos(t), cz+r*math.sin(t)) for t in np.linspace(a0, a1, n, endpoint=a1-a0 < 6)]
    A += [slab(circ(.2, .12, .43), '#e9e1d3', .036), slab(circ(.2, .12, .2), '#c98f7c', .04), slab([(-.69, -.69)]+[(x, -.38+.16*math.sin(x*4.2+.6)) for x in np.linspace(-.69, .69, 28)]+[(.69, -.69)], '#a9c2b0', .038), slab([(-.69, .69), (-.69, .05)]+[(-.69+.62*math.sin(t), .69-.64*math.cos(t)) for t in np.linspace(0, pi/2, 16)], '#7a2f50', .037)]
    reg(A, 'furn', P)
    # curtains on the east windows
    for c in WINS['living']:
        for sd in (-1, 1): reg(pleats(2.6-.09, c+sd*(WW/2+.12), 3.18, .42, int(c*10)+sd), 'furn', 'living_east_f', weight=.7)
    reg(tube([(2.51, 1.0, 3.22), (2.51, 6.7, 3.22)], .012, 'brass', 8), 'furn', 'living_east_f')
    reg(olive(1.78, 6.1), 'furn', P)

WINS = dict(living=[2.45, 5.15], office=[9.15, 11.85], cafe=[15.75, 18.45])

# ------------------------------------------------------------------ reception (after Manjalpur, Racecourse and Ahmedabad offices)
def office():
    P = 'office_f'
    # fluted reception desk: straight front, big rounded corner
    cx, cy, R = 2.35, 10.95, .62          # corner centre
    path = [(4.55, cy-R)] + [(x, cy-R) for x in np.linspace(4.2, cx, 8)] + [(cx-R*math.sin(t), cy-R*math.cos(t)) for t in np.linspace(0, pi/2, 22)[1:]] + [(cx-R, y) for y in np.linspace(cy, 12.35, 7)[1:]]
    path = [Vector((p[0], p[1], 0)) for p in path]
    sk = fluted_curve([(p.x, p.y) for p in path], 1.0, 'celadon', pitch=.062, depth=.02, z0=.05); orient(sk, lambda c: (-1, -1, 0) if c.x < 4.2 else (0, -1, 0)); reg(sk, 'furn', P, weight=1.35)
    def ribbon(off0, off1, z0, z1, mat, name):      # slab following the desk path
        v = []; f = []
        for i, p in enumerate(path):
            a, b = path[max(0, i-1)], path[min(len(path)-1, i+1)]; t = (b-a).normalized(); n = Vector((t.y, -t.x, 0)) * -1
            n = Vector((-t.y, t.x, 0))
            for o_, z_ in ((off0, z0), (off0, z1), (off1, z1), (off1, z0)): q = p+n*o_; v.append((q.x, q.y, z_))
        m = 4; k = len(path)
        for i in range(k-1):
            for j in range(m): q = (j+1) % m; f.append((i*m+j, i*m+q, (i+1)*m+q, (i+1)*m+j))
        f += [tuple(range(m)), tuple((k-1)*m+j for j in range(m))]
        ob = fix_normals(add(name, v, f, mat)); shade(ob, 40); return ob
    s = 1 if (path[1]-path[0]).cross(Vector((0, -1, 0))).z > 0 else -1
    reg(ribbon(.055, -.36, 1.05, 1.1, 'stone', 'desk_top'), 'furn', P, weight=1.2); reg(ribbon(.0, -.03, 0, .05, 'dark', 'desk_kick'), 'furn', P, weight=.4)
    reg(ribbon(-.02, -.05, .05, 1.05, 'oak', 'desk_back'), 'furn', P, weight=.4); reg(ribbon(-.1, -.72, .72, .76, 'oak', 'desk_work'), 'furn', P, weight=.6)
    # on the desk
    z = 1.101
    reg(vase(2.05, 10.62, z, [(0, 0), (.06, 0), (.085, .05), (.08, .13), (.06, .13), (.06, .11), (0, .11)], '#efe7db'), 'furn', P)
    rnd = random.Random(8)
    for i in range(16):
        a = i*2.4; reg(place(leaf(rnd.uniform(.16, .26), .045, 'leaf', bend=.55, fold=.1, seg=4), (2.05, 10.62, z+.1), (0, rnd.uniform(-1.25, -.5), a)), 'furn', P)
    reg(books(3.25, 10.42, z, ['#e9dfd0', '#a9c2b0', '#d58f33'], .1), 'furn', P)
    reg([cyl(.045, .015, 'brass', (2.72, 10.42, z), 20), ball(.036, 'brass', (2.72, 10.42, z+.02), 14, (1, 1, .75)), cyl(.006, .012, 'brass', (2.72, 10.42, z+.045), 8)], 'furn', P)
    # desk lamp with a small dome
    reg([cyl(.07, .018, 'brass', (3.95, 10.5, z), 24, .005), cyl(.007, .34, 'brass', (3.95, 10.5, z), 8)], 'furn', P)
    reg(lathe([(.02, .11), (.1, .06), (.135, 0), (.128, 0), (.095, .05), (.015, .1)], 'brass', 28, (3.95, 10.5, z+.33)), 'furn', P); reg(ball(.035, 'glow', (3.95, 10.5, z+.36), 12), 'furn', 'office_glow')
    # slatted timber wall behind the desk, with the arch mark in brass
    x0, x1 = 1.62, 4.95
    fl = flutes(x1-x0, 3.1, 'oak', r=.032, seg=4); fl.location = (x0, 13.565, .13); reg(fl, 'furn', P, weight=1.1)
    reg([box(x1-x0+.08, .05, .05, 'walnut', ((x0+x1)/2, 13.57, 3.23), .006, 1), box(.04, .06, 3.1, 'walnut', (x0-.02, 13.57, .13), .006, 1), box(.04, .06, 3.1, 'walnut', (x1+.02, 13.57, .13), .006, 1)], 'furn', P)
    mx, mz = 3.28, 1.62; M = []
    for (w, h, r) in ((.86, 1.06, .012), (.66, .9, .007)):
        M.append(tube([(mx+a, 13.5, mz+b) for a, b in arch_path(w, h, 28)], r, 'brass', 8))
    M += [tube([(mx-.22, 13.5, mz+.03), (mx, 13.5, mz+.72), (mx+.22, 13.5, mz+.03)], .012, 'brass', 8), tube([(mx-.135, 13.5, mz+.3), (mx+.135, 13.5, mz+.3)], .009, 'brass', 8), tube([(mx-.52, 13.5, mz), (mx+.52, 13.5, mz)], .012, 'brass', 8)]
    reg(M, 'furn', P)
    # timber raft and a slim linear light over the desk
    for i in range(13): reg(box(3.3, .05, .1, 'oak', (3.2, 10.15+i*.17, 3.42), .004, 1), 'furn', P, weight=.7)
    reg([box(2.3, .07, .07, 'dark', (3.1, 10.75, 2.52), .008, 1)]+[tube([(3.1+sx, 10.75, 2.58), (3.1+sx, 10.75, 3.46)], .004, 'dark', 5) for sx in (-1, 1)], 'furn', P)
    reg(box(2.24, .05, .012, 'glow', (3.1, 10.75, 2.507)), 'furn', 'office_glow')
    # geometric felt and timber wall with light lines (Racecourse meeting room)
    s_, gy, gz, X = .56, 8.0, .62, 5.4
    cols = ['#a9c2b0', 'oak', '#e5d6c8', '#4e6f5f', '#a9c2b0', 'oak', '#d9c3b4', '#4e6f5f']; rr = random.Random(5)
    for r in range(4):
        for c in range(6):
            y, z_ = gy+c*s_, gz+r*s_; q = [(y+.006, z_+.006), (y+s_-.006, z_+.006), (y+s_-.006, z_+s_-.006), (y+.006, z_+s_-.006)]
            split = (r*5+c*3) % 7 in (0, 3); pick = lambda: cols[rr.randrange(len(cols))]
            polys = [[q[0], q[1], q[2]], [q[0], q[2], q[3]]] if split else [q]
            for k, pl in enumerate(polys):
                col = pick(); d = .02+.012*rr.randrange(3)+.008*k; mat = col if col == 'oak' else tinted(col, .95); n = len(pl)
                v = [(X-d, a, b) for a, b in pl]+[(X, a, b) for a, b in pl]; f = [tuple(range(n))]+[(i, (i+1) % n, n+(i+1) % n, n+i) for i in range(n)]
                reg(fix_open(add('felt', v, f, mat), (-1, 0, 0)), 'furn', P, weight=.9)
            if split: reg(tube([(X-.05, *q[0]), (X-.05, *q[2])], .009, 'glow', 6), 'furn', 'office_glow')
    # bench
    reg([box(.5, 2.5, .36, tinted('#efe7db', .6), (5.12, 9.7, 0), .02), soft_box(.54, 2.52, .12, 'fabric', .045, (5.1, 9.7, .36), levels=1, puff=.01)], 'furn', P)
    reg(pillow(tinted('#a9c2b0', .95), 5.2, 8.72, .47, (0, .3, pi/2), .4, .12), 'furn', P)
    reg(fig_tree(4.95, 13.05, 2.2, seed=9, n=34, pot='#a9c2b0'), 'furn', P)
    for c in WINS['office']:
        for sd in (-1, 1): reg(pleats(-2.6+.09, c+sd*(WW/2+.12), 3.18, .42, int(c*10)+sd), 'furn', P, weight=.7)
    reg(tube([(-2.51, 7.7, 3.22), (-2.51, 13.3, 3.22)], .012, 'brass', 8), 'furn', P)
    # two stools and a small table by the windows
    for (x, y) in ((-1.55, 11.3), (-1.75, 12.5)): reg([soft_box(.46, .46, .2, 'boucle', .08, (x, y, .26), levels=1), cyl(.19, .27, 'walnut', (x, y, 0), 28, .02)], 'furn', P)

def fix_open(ob, d):
    fix_normals(ob); bm = bmesh.new(); bm.from_mesh(ob.data); bm.faces.ensure_lookup_table(); big = max(bm.faces, key=lambda f: f.calc_area()); big.normal_update()
    if big.normal.dot(Vector(d)) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    bm.to_mesh(ob.data); bm.free(); return ob

# ------------------------------------------------------------------ cafe (after Krishnapark, Waghodia)
def cafe_chair(x, y, rot):
    o = []
    for sx in (-1, 1):
        o += [tube([(sx*.2, -.2, .43), (sx*.235, -.25, 0)], .018, 'oak', 6, taper=lambda t: 1-.35*t)]
        o += [tube(spline([(sx*.2, .2, 0), (sx*.195, .19, .43), (sx*.2, .25, .84)], 6), .018, 'oak', 6)]
        o += [tube([(sx*.2, -.2, .4), (sx*.2, .2, .4)], .014, 'oak', 6)]
    o += [soft_box(.46, .46, .075, 'turq', .035, (0, -.01, .425), levels=1, puff=.008)]
    v = []; f = []; n = 12       # curved upholstered back
    for i in range(n+1):
        a = math.radians(-34+68*i/n); 
        for (r, z) in ((.5, .6), (.5, .86), (.545, .865), (.545, .595)): v.append((r*math.sin(a), .265-.52+r*math.cos(a)+(z-.6)*.12, z))
    for i in range(n):
        for k in range(4): q = (k+1) % 4; f.append((i*4+k, i*4+q, (i+1)*4+q, (i+1)*4+k))
    f += [(0, 1, 2, 3), tuple(n*4+k for k in (3, 2, 1, 0))]
    b = fix_normals(add('back', v, f, 'turq')); modify(b, 'BEVEL', width=.016, segments=2, limit_method='ANGLE', angle_limit=math.radians(50)); bake_mods(b); shade(b, 60); o += [b]
    return group_transform(o, (x, y, 0), (0, 0, rot))

def woven_pendant(x, y, z, r=.36):
    """Ribbed basket shade: flat ribbons, so the bulb throws a radial pattern on the ceiling."""
    o = []; n = 30; prof = [(r*(.2+.8*math.sin(pi*(.06+.86*t))**.62), r*1.06*(1-2*t)) for t in np.linspace(0, 1, 13)]
    v = []; f = []; wd = .0085
    for i in range(n):
        a = 2*pi*i/n; ca, sa = math.cos(a), math.sin(a); b = len(v)
        for (rr, zz) in prof: v += [(x+rr*ca-wd*sa, y+rr*sa+wd*ca, z+zz), (x+rr*ca+wd*sa, y+rr*sa-wd*ca, z+zz)]
        for k in range(len(prof)-1): f.append((b+2*k, b+2*k+1, b+2*k+3, b+2*k+2))
    rib = add('ribs', v, f, 'dark'); orient(rib, lambda c: (c.x-x, c.y-y, 0)); o.append(rib)
    for k in (0, 3, 6, 9, 12):
        rr, zz = prof[k]; o.append(tube([(x+rr*math.cos(t), y+rr*math.sin(t), z+zz) for t in np.linspace(0, 2*pi, 28, endpoint=False)], .006, 'dark', 5, closed=True))
    o += [tube([(x, y, z+r*1.05), (x, y, HT)], .006, 'dark', 5), cyl(.05, .09, 'brass', (x, y, z+r*.98), 16, .01), cyl(.018, r*.6, 'brass', (x, y, z+r*.45), 10)]
    return o

def place_setting(x, y, z, a):
    t = tinted('#efe9df', .35); o = [lathe([(0, .004), (.085, .004), (.13, .016), (.128, .02), (.084, .009), (0, .009)], t, 20, (x, y, z)), lathe([(0, .01), (.05, .01), (.085, .024), (.083, .028), (.05, .015), (0, .015)], tinted('#a9c2b0', .4), 16, (x, y, z+.002))]
    n = Vector((math.cos(a), math.sin(a), 0)); o.append(box(.05, .19, .008, tinted('#7a2f50', .9), Vector((x, y, z))+n*.19, .003, 1, (0, 0, a))); return o

def cafe():
    P = 'cafe_f'; X = -5.4
    # banquette: channel tufted back, timber plinth
    y0, y1 = 14.75, 19.75; L = y1-y0
    reg(box(.5, L, .3, 'oak', (X+.27, (y0+y1)/2, 0), .01, 1), 'furn', P, weight=.7)
    reg(soft_box(.62, L, .17, 'turq', .05, (X+.35, (y0+y1)/2, .3), levels=1, puff=.01), 'furn', P, weight=1.1)
    n = 16
    for i in range(n): reg(soft_box(.13, L/n+.004, .56, 'turq', .055, (X+.1, y0+L/n*(i+.5), .46), (0, -.1, 0), levels=1), 'furn', P)
    # planter ledge along the top
    reg(box(.24, L+.1, .16, 'oak', (X+.12, (y0+y1)/2, 1.04), .008, 1), 'furn', P); rnd = random.Random(21); L_ = []
    for i in range(170):
        yy = y0+.1+(L-.2)*rnd.random(); L_.append(place(leaf(rnd.uniform(.16, .32), rnd.uniform(.022, .045), 'leaf', bend=.7, fold=.1, seg=3), (X+.12+rnd.uniform(-.05, .05), yy, 1.18), (rnd.uniform(-.3, .3), rnd.uniform(-1.35, -.45), rnd.uniform(-pi, pi))))
    reg(join(L_, 'ferns'), 'furn', P, weight=.8)
    # chevron timber panels above
    for (yc, w) in ((15.6, 1.5), (17.25, 1.5), (18.9, 1.5)):
        reg([box(.03, w, 1.5, 'walnut', (X+.015, yc, 1.55), .004, 1)], 'furn', P, weight=.6)
        for k in range(9):
            for sd in (-1, 1):
                z = 1.6+k*.165; hh = .1; a_, b_ = (yc, z), (yc+sd*(w/2-.03), z+.36); pts = [a_, b_, (b_[0], min(3.02, b_[1]+hh)), (a_[0], a_[1]+hh)]
                pts = [(p[0], min(3.02, p[1])) for p in pts]
                if pts[2][1]-pts[1][1] < .01: continue
                v = [(X+.055, *p) for p in pts]+[(X+.03, *p) for p in pts]; f = [(0, 1, 2, 3)]+[(i, (i+1) % 4, 4+(i+1) % 4, 4+i) for i in range(4)]
                reg(fix_open(add('chev', v, f, 'oak'), (1, 0, 0)), 'furn', P, weight=.8)
    # tables, chairs, woven lamps
    for i, y in enumerate((15.6, 17.25, 18.9)):
        tx = -4.18; reg([box(.86, .92, .035, 'oak', (tx, y, .725), .012, 2), cyl(.035, .7, 'dark', (tx, y, .02), 16), cyl(.24, .02, 'dark', (tx, y, 0), 32, .006)], 'furn', P, weight=1.15)
        for (dx, a) in ((-.24, pi/2), (.24, -pi/2)): reg(place_setting(tx+dx, y, .76, a), 'furn', P)
        reg([lathe([(0, 0), (.036, 0), (.042, .07), (.038, .07), (.034, .008), (0, .008)], tinted('#e8c9a0', .3), 18, (tx, y+.16, .76)), ball(.016, 'glow', (tx, y+.16, .793), 8, (1, 1, 1.5))], 'furn', P)
        reg(cafe_chair(tx+.78, y-.02, -pi/2+.08*(i-1)), 'furn', P, weight=1.1)
        reg(woven_pendant(tx, y, 2.12+.06*(i % 2)), 'furn', P); reg(ball(.055, 'glow', (tx, y, 2.14+.06*(i % 2)), 14), 'furn', 'cafe_glow')
    # lit arch niche with shelves on the north wall
    nx, y = -3.2, 20.4; W_, H_ = 1.7, 2.5
    fr = sweep_arch(W_, H_, [(.09, 0), (.09, -.05), (.082, -.058), (.008, -.058), (0, -.05), (0, 0)], 'oak', x=nx, y=y, z0=.0, seg=32); fix_normals(fr); reg(fr, 'furn', P)
    bk = panel(opening(0, W_, H_, 32), [], tinted('#7a2f50', .9), 0); place(bk, (nx, y-.012, 0)); apply(bk); reg(orient(bk, lambda c: (0, -1, 0)), 'furn', P, weight=1.2)
    for z in (.78, 1.22, 1.66): reg(box(W_-.03, .22, .03, 'oak', (nx, y-.12, z), .005, 1), 'furn', P)
    reg(box(W_, .4, .75, 'oak', (nx, y-.2, 0), .01, 1), 'furn', P); reg(box(W_+.1, .46, .04, 'stone', (nx, y-.23, .75), .008, 2), 'furn', P)
    rnd = random.Random(2); cs = ['#efe9df', '#a9c2b0', '#d58f33', '#e2b0a0', '#c79a55', '#1f7f86']
    for z in (.81, 1.25, 1.69):
        x = nx-W_/2+.16
        while x < nx+W_/2-.12:
            h = rnd.uniform(.12, .27); r = rnd.uniform(.03, .058)
            if z > 1.5 and abs(x-nx) > .62: x += .1; continue
            reg(lathe([(0, 0), (r, 0), (r*1.08, h*.4), (r*rnd.uniform(.5, .95), h*.72), (r*.38, h*.86), (r*.42, h), (0, h)], tinted(cs[rnd.randrange(6)], .35), 12, (x, y-.12+rnd.uniform(-.03, .03), z)), 'furn', P); x += 2*r+rnd.uniform(.03, .07)
    for c in WINS['cafe']:
        for sd in (-1, 1): reg(pleats(2.6-.09, c+sd*(WW/2+.12), 3.18, .42, int(c*10)+sd), 'furn', P, weight=.6)
    reg(tube([(2.51, 14.3, 3.22), (2.51, 20.1, 3.22)], .012, 'brass', 8), 'furn', P); reg(olive(1.8, 19.55, seed=12), 'furn', P)

# ------------------------------------------------------------------ terrace with the hichko
SWING = Vector((0, 23.9, 2.86))
def terrace():
    P = 'terrace'; y0, y1 = 20.8, 26.4
    reg(quad((-7, y0, 0), (7, y0, 0), (7, y1, 0), (-7, y1, 0), 'floor', 'terrace_floor'), 'arch', 'floor', weight=.9)
    bk = panel(rect(-7, 7, 0, 5.2), [opening(0)], 'terrace', y0, flip=True); reg(bk, 'arch', 'terrace', weight=.4)
    # jaali parapet: pierced diamond lattice (front skin and hole walls; the back is never seen)
    pw, ph, t = 1.2, .98, .07
    for k in range(-4, 5):
        holes = []; sx_, sz_ = .2, .19
        for r in range(4):
            for c in range(6 if r % 2 == 0 else 5):
                cx, cz = -.5+(.1 if r % 2 else 0)+c*sx_, .22+r*sz_; holes.append([(cx-.072, cz), (cx, cz-.082), (cx+.072, cz), (cx, cz+.082)])
        v = []; f = []; X = k*(pw+.1)
        pn = panel(rect(-pw/2, pw/2, .05, ph), holes, 'terrace', 0); place(pn, (X, y1-t, 0)); apply(pn); reg(pn, 'arch', 'terrace', weight=.5)
        for h in holes:
            for (a, b) in zip(h, h[1:]+h[:1]): i = len(v); v += [(X+a[0], y1-t, a[1]), (X+b[0], y1-t, b[1]), (X+b[0], y1, b[1]), (X+a[0], y1, a[1])]; f.append((i, i+1, i+2, i+3))
        inner = add('jaali_in', v, f, 'terrace'); cs_ = [((sum(p[0] for p in h)/4)+X, sum(p[1] for p in h)/4) for h in holes]
        orient(inner, lambda c: min(((q[0]-c.x, 0, q[1]-c.z) for q in cs_), key=lambda d: d[0]**2+d[2]**2)); reg(inner, 'arch', 'terrace', weight=.3)
        reg(box(.1, .14, ph+.08, 'terrace', (X+pw/2+.05, y1-.035, 0), .008, 1), 'arch', 'terrace', weight=.4)
    reg(box(14, .2, .07, 'terrace', (0, y1-.035, ph+.02), .012, 2), 'arch', 'terrace', weight=.6)
    # pergola that carries the swing
    S_ = SWING
    for sx in (-1, 1): reg(box(.14, .14, 3.0, 'walnut', (sx*1.75, S_.y, 0), .01, 1), 'furn', P)
    reg([box(4.1, .13, .17, 'walnut', (0, S_.y, 2.96), .012, 1)]+[box(.07, 2.6, .11, 'walnut', (-1.8+i*.6, S_.y, 3.13), .006, 1) for i in range(7)], 'furn', P)
    # the swing itself (separate part so it can move)
    sw = [box(1.62, .62, .05, 'walnut', (0, S_.y, .5), .014, 2), soft_box(1.5, .54, .1, 'fabric', .035, (0, S_.y, .55), levels=1, puff=.012)]
    for sx in (-1, 1):
        sw += [cyl(.085, .5, 'fabric', (sx*.66, S_.y-.25, .73), 18, .03, rot=(-pi/2, 0, 0), bseg=3)]
        for sy in (-1, 1): sw += [tube([(sx*.74, S_.y+sy*.25, .53), (sx*.74, S_.y+sy*.03, 1.5), (sx*.74, S_.y, S_.z+.1)], .008, 'brass', 6)]
        for z in (1.5, 1.72, 1.94, 2.2, 2.46): sw += [ball(.024, 'brass', (sx*.74, S_.y, z), 10)]
        sw += [ball(.045, 'brass', (sx*.74, S_.y, 2.72), 14, (1, 1, 1.3))]
    reg(sw, 'furn', 'swing', weight=1.2)
    # lanterns and planters
    for (x, y, h) in ((-1.45, 21.75, .42), (-1.72, 22.15, .28), (1.55, 21.95, .36)):
        reg([box(.2, .2, .02, 'brass', (x, y, 0), .003, 1), box(.2, .2, .02, 'brass', (x, y, h), .003, 1)]+[box(.014, .014, h, 'brass', (x+a*.09, y+b*.09, 0)) for a in (-1, 1) for b in (-1, 1)]+[tube([(x-.05, y, h+.02), (x, y, h+.12), (x+.05, y, h+.02)], .005, 'brass', 5)], 'furn', P); reg(cyl(.045, h*.42, 'glow', (x, y, .02), 16, .008), 'furn', 'terrace_glow')
    for (x, y, sd) in ((-2.75, 24.9, 31), (2.75, 25.1, 17), (3.7, 23.2, 5)): reg(olive(x, y, 2.4, seed=sd, n=230), 'furn', P)

# ------------------------------------------------------------------ front doors: two arched leaves, modelled shut
def doors():
    r = W/2; zc = H-r; T = .07; Y = .5
    for sd in (-1, 1):
        o = []; n = 24
        pts = [(0, 0), (r-.004, 0), (r-.004, zc)]+[((r-.004)*math.cos(t), zc+(r-.004)*math.sin(t)) for t in np.linspace(0, pi/2, n)[1:]]; pts = [(sd*max(.003, a), b) for a, b in pts]
        if sd < 0: pts = pts[::-1]
        for yy, fl in ((Y, False), (Y+T, True)): o.append(panel(pts, [], 'door', yy, flip=fl))
        v = []; f = []
        for a, b in zip(pts, pts[1:]+pts[:1]): i = len(v); v += [(a[0], Y, a[1]), (b[0], Y, b[1]), (b[0], Y+T, b[1]), (a[0], Y+T, a[1])]; f.append((i, i+1, i+2, i+3))
        c = (sd*r/2, Y+T/2, 1.4); o.append(orient(add('edge', v, f, 'door'), lambda q, c=c: (q.x-c[0], 0, q.z-c[2])))
        # reeded infill inside a plain frame; reeds follow the arch at the top
        m, pitch = .13, .062; x = m
        while x < r-m-.02:
            rr = r-m; top = zc+math.sqrt(max(0, rr*rr-(x+pitch/2)**2)); fl = flutes(pitch, top-1.32, 'door', r=pitch/2, n=1, seg=5); fl.location = (sd*(x+pitch/2)-pitch/2, Y-.001, 1.32); o.append(fl); 
            fl = flutes(pitch, .98, 'door', r=pitch/2, n=1, seg=5); fl.location = (sd*(x+pitch/2)-pitch/2, Y-.001, .16); o.append(fl); x += pitch
        o.append(box(r-2*m, .02, .012, 'brass', (sd*r/2, Y-.004, 1.225), .003, 1))
        for k in range(5): o.append(ball(.017, 'brass', (sd*(m+.03+k*(r-2*m-.06)/4), Y-.006, 1.235), 10, (1, .6, 1)))
        # half-moon pulls that make a full ring when shut
        o.append(tube([(sd*(.03+.115*math.sin(t)), Y-.05, 1.62+.17*math.cos(t)) for t in np.linspace(.12, pi-.12, 18)], .011, 'brass', 8))
        for z in (1.62+.165, 1.62-.165): o.append(tube([(sd*.045, Y-.05, z), (sd*.045, Y, z)], .009, 'brass', 6))
        reg(o, 'furn', 'door_l' if sd < 0 else 'door_r', weight=1.5)

# ------------------------------------------------------------------ cut faces, only shown in the drawing-to-room model
def cuts():
    material('cut', '#3a1431', 1); x0, x1, y0, y1, h, t, n, b = -5.4, 2.6, .62, 7.0, HT, .2, .4, -.16
    q = [((x0-t, y1, h), (x1, y1, h), (x1, y1+n, h), (x0-t, y1+n, h), (0, 0, 1)), ((x0-t, y0, h), (x0, y0, h), (x0, y1, h), (x0-t, y1, h), (0, 0, 1)),
         ((x1, y1, b), (x1, y1+n, b), (x1, y1+n, h), (x1, y1, h), (1, 0, 0)), ((x0-t, y0, b), (x0, y0, b), (x0, y0, h), (x0-t, y0, h), (0, -1, 0)),
         ((x0-t, y0, b), (x1, y0, b), (x1, y0, 0), (x0-t, y0, 0), (0, -1, 0)), ((x1, y0, b), (x1, y1, b), (x1, y1, 0), (x1, y0, 0), (1, 0, 0))]
    for a, b_, c, d, nrm in q: reg(orient(quad(a, b_, c, d, 'cut', 'cut'), lambda p, nrm=nrm: nrm), 'arch', 'cut', weight=.1)
