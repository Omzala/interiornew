"""Small modelling kit on top of Blender: every helper returns an object tagged with a material key."""
import bpy, bmesh, math, random
import numpy as np
from mathutils import Vector, Matrix, Euler
from mathutils.geometry import tessellate_polygon

pi = math.pi
MATS = {}          # key -> bpy material
COL = None         # current collection (room)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MATS.clear()

def collection(name):
    global COL
    COL = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(COL)
    return COL

def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16)/255 for i in (0, 2, 4)]
    return tuple(x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4 for x in c)

def material(key, color='#cccccc', rough=.8, metal=0, emit=None, power=0, trans=0, spec=.5):
    m = bpy.data.materials.new(key); m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = (*srgb(color), 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Specular IOR Level'].default_value = spec
    if trans: b.inputs['Transmission Weight'].default_value = trans
    if emit:
        b.inputs['Emission Color'].default_value = (*srgb(emit), 1)
        b.inputs['Emission Strength'].default_value = power
    MATS[key] = m
    return m

def add(name, verts, faces, mat, smooth=None, uv=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], [tuple(f) for f in faces])
    me.validate(); me.update()
    ob = bpy.data.objects.new(name, me)
    COL.objects.link(ob)
    if mat: me.materials.append(MATS[mat])
    ob['mat'] = mat
    if smooth is not None: shade(ob, smooth)
    return ob

def shade(ob, angle=35):
    me = ob.data
    if angle is None: return ob
    me.polygons.foreach_set('use_smooth', [True]*len(me.polygons))
    bm = bmesh.new(); bm.from_mesh(me)
    lim = math.radians(angle)
    for e in bm.edges:
        e.smooth = len(e.link_faces) == 2 and e.calc_face_angle(0) < lim
    bm.to_mesh(me); bm.free()
    return ob

def fix_normals(ob):
    bm = bmesh.new(); bm.from_mesh(ob.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(ob.data); bm.free(); return ob

def place(ob, loc=(0, 0, 0), rot=(0, 0, 0), scale=1):
    s = (scale,)*3 if isinstance(scale, (int, float)) else scale
    ob.matrix_world = Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4() @ Matrix.Diagonal((*s, 1))
    return ob

def apply(ob):
    ob.data.transform(ob.matrix_world); ob.matrix_world = Matrix.Identity(4)
    if ob.data.polygons and ob.matrix_world.determinant() < 0: ob.data.flip_normals()
    return ob

def modify(ob, kind, **kw):
    m = ob.modifiers.new(kind.lower(), kind)
    for k, v in kw.items(): setattr(m, k, v)
    return m

def bake_mods(ob):
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), depsgraph=dg)
    old = ob.data; ob.modifiers.clear(); ob.data = me
    bpy.data.meshes.remove(old); return ob

def group_transform(obs, loc=(0, 0, 0), rot=(0, 0, 0), scale=1):
    M = Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4() @ Matrix.Scale(scale, 4)
    for o in obs: o.matrix_world = M @ o.matrix_world
    return obs

# ---------------------------------------------------------------- primitives
def box(w, d, h, mat, loc=(0, 0, 0), bevel=0, seg=2, rot=(0, 0, 0), name='box', sub=0):
    x, y = w/2, d/2
    v = [(-x,-y,0),(x,-y,0),(x,y,0),(-x,y,0),(-x,-y,h),(x,-y,h),(x,y,h),(-x,y,h)]
    f = [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
    ob = add(name, v, f, mat)
    if bevel:
        modify(ob, 'BEVEL', width=bevel, segments=seg, limit_method='ANGLE', harden_normals=False)
        bake_mods(ob)
    shade(ob, 40)
    return place(ob, loc, rot)

def soft_box(w, d, h, mat, r=.08, loc=(0, 0, 0), rot=(0, 0, 0), puff=0, levels=2, name='cushion'):
    """Upholstery block: beveled cage + subdivision, optionally puffed in the middle."""
    x, y, z = w/2, d/2, h/2
    v = [(sx*x, sy*y, sz*z) for sz in (-1, 1) for sx, sy in ((-1,-1),(1,-1),(1,1),(-1,1))]
    f = [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
    ob = add(name, v, f, mat)
    bm = bmesh.new(); bm.from_mesh(ob.data)
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(r, x*.9, y*.9, z*.95), segments=2, profile=.7, affect='EDGES')
    big = [e for e in bm.edges if e.calc_length() > max(.22, 2.2*r)]
    if big: bmesh.ops.subdivide_edges(bm, edges=big, cuts=2, use_grid_fill=True)
    if puff:
        for p in bm.verts:
            kx, ky = 1-min(1, abs(p.co.x)/x)**2.2, 1-min(1, abs(p.co.y)/y)**2.2
            p.co.z += math.copysign(puff*kx*ky, p.co.z)
    bm.to_mesh(ob.data); bm.free()
    if levels:
        modify(ob, 'SUBSURF', levels=levels, render_levels=levels); bake_mods(ob)
    shade(ob, 180)
    return place(ob, (loc[0], loc[1], loc[2]+z), rot)

def lathe(pts, mat, seg=32, loc=(0, 0, 0), smooth=40, name='lathe', rot=(0, 0, 0)):
    n = len(pts); v = []; f = []
    for i in range(seg):
        a = 2*pi*i/seg
        for r, z in pts: v.append((r*math.cos(a), r*math.sin(a), z))
    for i in range(seg):
        j = (i+1) % seg
        for k in range(n-1): f.append((i*n+k, j*n+k, j*n+k+1, i*n+k+1))
    ob = fix_normals(add(name, v, f, mat)); shade(ob, smooth)
    return place(ob, loc, rot)

def cyl(r, h, mat, loc=(0, 0, 0), seg=32, bevel=0, r2=None, rot=(0, 0, 0), name='cyl', bseg=2):
    r2 = r if r2 is None else r2
    if bevel:
        pts = [(0, 0), (r-bevel, 0)] + [(r-bevel+bevel*math.sin(t), bevel-bevel*math.cos(t)) for t in np.linspace(0, pi/2, bseg+1)[1:]]
        pts += [(r2-bevel+bevel*math.cos(t), h-bevel+bevel*math.sin(t)) for t in np.linspace(0, pi/2, bseg+1)] + [(0, h)]
    else: pts = [(0, 0), (r, 0), (r2, h), (0, h)]
    return lathe(pts, mat, seg, loc, 40, name, rot)

def ball(r, mat, loc=(0, 0, 0), seg=20, scale=(1, 1, 1), name='ball', rot=(0, 0, 0)):
    pts = [(r*math.sin(t), -r*math.cos(t)) for t in np.linspace(0, pi, seg//2+1)]
    pts[0] = (0, -r); pts[-1] = (0, r)
    ob = lathe(pts, mat, seg, smooth=180, name=name)
    return place(ob, loc, rot, scale)

def tube(path, r, mat, seg=8, name='tube', closed=False, taper=None):
    P = [Vector(p) for p in path]; n = len(P); v = []; f = []
    up = Vector((0, 0, 1)); prev = None
    for i, p in enumerate(P):
        a, b = P[(i-1) % n if closed else max(0, i-1)], P[(i+1) % n if closed else min(n-1, i+1)]
        t = (b-a).normalized()
        if prev is None:
            ref = up if abs(t.dot(up)) < .95 else Vector((1, 0, 0)); nrm = t.cross(ref).normalized()
        else: nrm = (prev - t*prev.dot(t)).normalized()
        prev = nrm; bi = t.cross(nrm); rr = r*(taper(i/(n-1)) if taper else 1)
        for k in range(seg):
            a_ = 2*pi*k/seg; v.append(p + (nrm*math.cos(a_)+bi*math.sin(a_))*rr)
    for i in range(n if closed else n-1):
        j = (i+1) % n
        for k in range(seg):
            m = (k+1) % seg; f.append((i*seg+k, i*seg+m, j*seg+m, j*seg+k))
    if not closed: f += [tuple(reversed(range(seg))), tuple((n-1)*seg+k for k in range(seg))]
    ob = add(name, v, f, mat); shade(ob, 50); return ob

def spline(pts, n=24):
    """Catmull-Rom through pts."""
    P = [Vector(p) for p in pts]; P = [P[0]*2-P[1]] + P + [P[-1]*2-P[-2]]; out = []
    segs = len(P)-3
    for i in range(n+1):
        u = i/n*segs; k = min(segs-1, int(u)); t = u-k; a, b, c, d = P[k:k+4]
        out.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return out

# ---------------------------------------------------------------- arches and walls (drawn in x/z, depth along y)
def arch_path(w, h, seg=40, z0=0):
    r = w/2; zc = z0+h-r
    return [(-r, z0), (-r, z0+(zc-z0)*.5)] + [(-r*math.cos(t), zc+r*math.sin(t)) for t in np.linspace(0, pi, seg+1)] + [(r, z0+(zc-z0)*.5), (r, z0)]

def arch_normals(w, h, seg=40, z0=0):
    return [(-1, 0)]*2 + [(-math.cos(t), math.sin(t)) for t in np.linspace(0, pi, seg+1)] + [(1, 0)]*2

def sweep_arch(w, h, profile, mat, x=0, y=0, seg=40, z0=0, name='arch', smooth=30, axis='y'):
    """profile: list of (outward offset, depth). Strip runs around the opening; exact for round arches."""
    P, N = arch_path(w, h, seg, z0), arch_normals(w, h, seg, z0); m = len(profile); v = []; f = []
    for (px, pz), (nx, nz) in zip(P, N):
        for o, d in profile: v.append((x+px+nx*o, y+d, pz+nz*o))
    for i in range(len(P)-1):
        for k in range(m-1): f.append((i*m+k, i*m+k+1, (i+1)*m+k+1, (i+1)*m+k))
    ob = add(name, v, f, mat); shade(ob, smooth)
    if axis == 'x': place(ob, (0, 0, 0), (0, 0, pi/2)); apply(ob)
    return ob

def panel(outer, holes, mat, y=0, flip=False, name='panel'):
    """Flat polygon with holes in the x/z plane at depth y. Faces -y unless flipped."""
    loops = [[Vector((p[0], 0, p[1])) for p in outer]] + [[Vector((p[0], 0, p[1])) for p in h] for h in holes]
    tri = tessellate_polygon([[Vector((q.x, q.z, 0)) for q in l] for l in loops])
    v = [(q.x, y, q.z) for l in loops for q in l]
    ob = add(name, v, tri, mat)
    me = ob.data; bm = bmesh.new(); bm.from_mesh(me)
    want = 1 if flip else -1
    for fc in bm.faces:
        fc.normal_update()
        if fc.normal.y*want < 0: fc.normal_flip()
    bmesh.ops.dissolve_limit(bm, angle_limit=.001, verts=bm.verts[:], edges=bm.edges[:]); bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bm.to_mesh(me); bm.free()
    return ob

def rect(x0, x1, z0, z1): return [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]

def quad(a, b, c, d, mat, name='quad'): return add(name, [a, b, c, d], [(0, 1, 2, 3)], mat)

def flutes(length, h, mat, r=.03, n=None, name='flutes', seg=6):
    """Half-round reeding along +x, facing -y."""
    n = n or round(length/(2*r)); r = length/n/2; v = []; f = []
    prof = [(-r*math.cos(t), -r*math.sin(t)) for t in np.linspace(0, pi, seg+1)]; k = 0
    for i in range(n):
        cx = (2*i+1)*r
        for px, py in prof: v += [(cx+px, py, 0), (cx+px, py, h)]
        for j in range(seg): a = k+2*j; f.append((a, a+2, a+3, a+1))
        k += 2*(seg+1)
    ob = add(name, v, f, mat); shade(ob, 60); return ob

def fluted_curve(path, h, mat, pitch=.06, depth=.018, name='fluted', seg=5, z0=0):
    """Reeded skin that follows a floor path (list of (x, y)), outside on the left-hand normal."""
    P = [Vector((p[0], p[1], 0)) for p in path]; L = [0]
    for a, b in zip(P, P[1:]): L.append(L[-1]+(b-a).length)
    n = round(L[-1]/pitch); tot = n*seg; v = []; f = []
    def at(s):
        s = min(max(s, 0), L[-1]); i = max(0, min(len(P)-2, np.searchsorted(L, s)-1)); t = (s-L[i])/max(1e-9, L[i+1]-L[i])
        return P[i].lerp(P[i+1], t)
    for i in range(tot+1):
        s = L[-1]*i/tot; p = at(s); d = (at(s+.02)-at(s-.02)).normalized(); nr = Vector((-d.y, d.x, 0))
        q = p+nr*depth*abs(math.sin(pi*i/seg)); v += [(q.x, q.y, z0), (q.x, q.y, z0+h)]
    f = [(2*i, 2*i+1, 2*i+3, 2*i+2) for i in range(tot)]
    ob = add(name, v, f, mat); shade(ob, 60); return ob

def curtain(w, h, mat, folds=9, amp=.055, loc=(0, 0, 0), rot=(0, 0, 0), res=8, gather=0, seed=0, name='curtain', rows=8):
    rnd = random.Random(seed); ph = [rnd.uniform(-.5, .5) for _ in range(folds+1)]; n = folds*res; v = []; f = []
    for j in range(rows+1):
        t = j/rows; z = h*(1-t); pinch = 1-gather*math.exp(-((t-.62)/.16)**2)
        for i in range(n+1):
            u = i/n; k = u*folds; q = ph[int(min(folds-1, k))]
            v.append((w*(u-.5)*pinch, amp*(.55+.45*t)*math.sin(2*pi*k+q*t)+.012*math.sin(5*k+3*t), z))
    for j in range(rows):
        for i in range(n): a = j*(n+1)+i; f.append((a, a+n+1, a+n+2, a+1))
    ob = add(name, v, f, mat); shade(ob, 180); return place(ob, loc, rot)

def leaf(L, W, mat, bend=.25, fold=.15, seg=5, name='leaf', tip=.35):
    v = []; f = []
    for i in range(seg+1):
        t = i/seg; w = W/2*math.sin(pi*min(1, t**.8))**.75*(1-.25*t) if 0 < t < 1 else .001
        z = -bend*L*t*t; x = L*t
        v += [(x, -w, z+fold*w), (x, 0, z), (x, w, z+fold*w)]
    for i in range(seg): a = 3*i; f += [(a, a+3, a+4, a+1), (a+1, a+4, a+5, a+2)]
    ob = add(name, v, f, mat); shade(ob, 180); return ob

def join(obs, name):
    """Join objects (same material) into one mesh."""
    vs = []; fs = []; sm = []; k = 0; mat = obs[0]['mat']
    bm = bmesh.new()
    for o in obs:
        me = o.data.copy(); me.transform(o.matrix_world)
        if o.matrix_world.determinant() < 0: me.flip_normals()
        bm.from_mesh(me); bpy.data.meshes.remove(me)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for o in obs: bpy.data.objects.remove(o, do_unlink=True)
    me.materials.append(MATS[mat]); ob = bpy.data.objects.new(name, me); COL.objects.link(ob); ob['mat'] = mat
    return ob
