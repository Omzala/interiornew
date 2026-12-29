"""Build everything, unwrap into two lightmap atlases, save house.blend and geometry for the web."""
import os; HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'out'); ROOT = os.path.abspath(os.path.join(HERE, '..', '..')); os.makedirs(OUT, exist_ok=True)
import sys, time, json, struct; sys.path.insert(0, HERE)
from house import *; import house
S = OUT
T0 = time.time(); reset(); materials(); collection('all')
facade()
for k in ROOMS: shell(k, WINS[k], k != 'office')
living(); office(); cafe(); terrace(); doors(); entrance(); cuts()
def log(*a): print(*a, round(time.time()-T0, 1), flush=True)
log('built', len(OBS))
CLS = {}
for k in ('facade', 'living', 'office', 'cafe', 'terrace', 'ceilcafe'): CLS[k] = 'paint'
CLS.update(floor='floor', oak='wood', walnut='wood', door='wood', boucle='soft', seat='soft', fabric='fabric', rug='rug', stone='matte', desk='matte', dark='matte', brass='metal', linen='linen', leaf='leaf', glow='glow', cut='cut')
HEX = dict(oak='#c39c70', walnut='#7d5d42', door='#8f7051', boucle='#eee7db', seat='#8a968c', stone='#e6dccd', desk='#e3dacb', dark='#2c2723')

def uv0(ob):
    """Box projection in metres, grain (v) along the longest side."""
    me = ob.data; sc = ob.matrix_world.to_scale(); n = len(me.vertices)
    co = np.empty(n*3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)*np.array(sc)
    lay = me.uv_layers.new(name='uv0', do_init=False); li = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', li)
    if ob['mat'] == 'rug': uv = co[li][:, :2]/np.array([1.95, 1.75])*.5+.5
    else:
        ext = co.max(0)-co.min(0); g = int(np.argmax(ext)); fn = np.empty(len(me.polygons)*3, np.float32); me.polygons.foreach_get('normal', fn); ax = np.abs(fn.reshape(-1, 3)).argmax(1)
        lt = np.empty(len(me.polygons), np.int32); me.polygons.foreach_get('loop_total', lt); fa = np.repeat(ax, lt); p = co[li]; uv = np.zeros((len(li), 2), np.float32)
        for a in range(3):
            o = [i for i in range(3) if i != a]; v_ = g if g != a else o[1]; u_ = [i for i in o if i != v_][0]; m = fa == a
            uv[m, 0] = p[m, u_]; uv[m, 1] = p[m, v_]
    lay.data.foreach_set('uv', uv.astype(np.float32).ravel())

part_ids = {}; metas = []
for o in OBS:
    uv0(o); me = o.data; mat = o['mat']; key = mat if CLS.get(mat, 'matte') in ('paint',) else ''
    cls = CLS.get(mat, 'matte'); tag = f"{o['part']}|{cls}|{key}"; pid = part_ids.setdefault(tag, len(part_ids))
    col = srgb(HEX.get(mat, TINTS.get(mat, '#ffffff'))); gl = max(.02, min(1, 1.35*(1-MATS[mat].node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value))); np_ = len(me.polygons)
    for nm, ty, val in (('pid', 'INT', pid), ('wt', 'FLOAT', float(o['w']))):
        at = me.attributes.new(nm, ty, 'FACE'); at.data.foreach_set('value', [val]*np_)
    at = me.attributes.new('gloss', 'FLOAT', 'FACE'); at.data.foreach_set('value', [gl]*np_)
    at = me.attributes.new('tint', 'FLOAT_VECTOR', 'FACE'); at.data.foreach_set('vector', np.tile(np.array(col, np.float32), np_))
tags = {v: k for k, v in part_ids.items()}

def join_all(obs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.join(); ob = bpy.context.view_layer.objects.active; ob.name = name; ob.data.name = name
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); return ob
FRONT = ('facade', 'floor_out', 'floor_sill', 'plinth')
G = dict(front=[o for o in OBS if o['atlas'] == 'arch' and o.name.startswith(FRONT)], rooms=[o for o in OBS if o['atlas'] == 'arch' and not o.name.startswith(FRONT)],
         glow=[o for o in OBS if o['atlas'] == 'furn' and o['mat'] == 'glow'], leafd=[o for o in OBS if o['atlas'] == 'furn' and str(o['part']).startswith('door')])
G['furn'] = [o for o in OBS if o['atlas'] == 'furn' and o not in G['glow'] and o not in G['leafd']]
J = {k: join_all(v, 'J_'+k) for k, v in G.items()}; log('joined', {k: len(o.data.polygons) for k, o in J.items()})

def unwrap(obs, margin):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs:
        o.select_set(True); l = o.data.uv_layers.new(name='lm'); o.data.uv_layers.active = l
    bpy.context.view_layer.objects.active = obs[0]
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0, area_weight=0, correct_aspect=False, scale_to_bounds=False); log('smart')
    bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
    for o in obs:
        me = o.data; n = len(me.loops); a = np.empty(n*2, np.float32); me.uv_layers['lm'].data.foreach_get('uv', a); w = np.empty(len(me.polygons), np.float32); me.attributes['wt'].data.foreach_get('value', w)
        lt = np.empty(len(me.polygons), np.int32); me.polygons.foreach_get('loop_total', lt); a = a.reshape(-1, 2)*np.repeat(w, lt)[:, None]; me.uv_layers['lm'].data.foreach_set('uv', a.astype(np.float32).ravel())
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.pack_islands(udim_source='CLOSEST_UDIM', rotate=True, rotate_method='AXIS_ALIGNED', scale=True, margin_method='FRACTION', margin=margin, shape_method=('CONCAVE' if margin < .0013 else 'CONCAVE')); bpy.ops.object.mode_set(mode='OBJECT'); log('packed')
    area = 0
    for o in obs:
        me = o.data; a = np.empty(len(me.loops)*2, np.float32); me.uv_layers['lm'].data.foreach_get('uv', a); a = a.reshape(-1, 2); me.calc_loop_triangles(); t = np.empty(len(me.loop_triangles)*3, np.int32); me.loop_triangles.foreach_get('loops', t); q = a[t].reshape(-1, 3, 2)
        d1, d2 = q[:, 1]-q[:, 0], q[:, 2]-q[:, 0]; area += np.abs(d1[:, 0]*d2[:, 1]-d1[:, 1]*d2[:, 0]).sum()/2
    log('atlas coverage', round(float(area), 3))
unwrap([J['front'], J['rooms']], .0014); unwrap([J['furn'], J['glow'], J['leafd']], .0012)
bpy.ops.wm.save_as_mainfile(filepath=S+'/house.blend', compress=True); log('saved')

# ---- geometry export (own writer: one primitive per part/class so the web side stays simple)
prims = {}
for atlas, names in (('arch', ('front', 'rooms')), ('furn', ('furn', 'glow', 'leafd'))):
    for nm in names:
        me = J[nm].data; me.calc_loop_triangles(); nl = len(me.loops)
        tri = np.empty(len(me.loop_triangles)*3, np.int32); me.loop_triangles.foreach_get('loops', tri); tf = np.empty(len(me.loop_triangles), np.int32); me.loop_triangles.foreach_get('polygon_index', tf)
        vi = np.empty(nl, np.int32); me.loops.foreach_get('vertex_index', vi); co = np.empty(len(me.vertices)*3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)[vi]
        nr = np.empty(nl*3, np.float32); me.corner_normals.foreach_get('vector', nr); nr = nr.reshape(-1, 3)
        u0 = np.empty(nl*2, np.float32); me.uv_layers['uv0'].data.foreach_get('uv', u0); u1 = np.empty(nl*2, np.float32); me.uv_layers['lm'].data.foreach_get('uv', u1)
        pid = np.empty(len(me.polygons), np.int32); me.attributes['pid'].data.foreach_get('value', pid); tint = np.empty(len(me.polygons)*3, np.float32); me.attributes['tint'].data.foreach_get('vector', tint); tint = tint.reshape(-1, 3); gls = np.empty(len(me.polygons), np.float32); me.attributes['gloss'].data.foreach_get('value', gls); tint = np.concatenate([tint, gls[:, None]], 1)
        lt = np.empty(len(me.polygons), np.int32); me.polygons.foreach_get('loop_total', lt); lc = np.repeat(tint, lt, axis=0)
        yup = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)
        full = np.concatenate([yup(co), yup(nr), u0.reshape(-1, 2), u1.reshape(-1, 2), lc], 1)
        for p in np.unique(pid[tf]):
            t = tri.reshape(-1, 3)[pid[tf] == p].ravel(); key = np.round(full[t]*np.array([2e4]*3+[400]*3+[4e3]*2+[3e4]*2+[255]*4)).astype(np.int64)
            _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); prims[f'{atlas}|{tags[int(p)]}'] = (full[t][first], inv.reshape(-1).astype(np.uint32))
buf = b''; views = []; accs = []; meshes = []; nodes = []
def view(b, target):
    global buf
    buf += b'\0'*((4-len(buf) % 4) % 4); views.append(dict(buffer=0, byteOffset=len(buf), byteLength=len(b), target=target)); buf += b; return len(views)-1
def acc(a, ty, ct, target, norm=False, mm=False):
    d = dict(bufferView=view(a.tobytes(), target), componentType=ct, count=len(a), type=ty)
    if norm: d['normalized'] = True
    if mm: d['min'] = a.min(0).tolist(); d['max'] = a.max(0).tolist()
    accs.append(d); return len(accs)-1
tv = tt = 0
for name, (v, ix) in sorted(prims.items()):
    v = v.astype(np.float32); cls = name.split('|')[2]; at = dict(POSITION=acc(v[:, :3].copy(), 'VEC3', 5126, 34962, mm=True), NORMAL=acc(v[:, 3:6].copy(), 'VEC3', 5126, 34962))
    if cls in ('wood', 'soft', 'fabric', 'rug', 'matte'): at['TEXCOORD_0'] = acc(np.clip(v[:, 6:8]/12+.5, 0, 1).astype(np.float32) if cls != 'rug' else np.clip(v[:, 6:8], 0, 1).astype(np.float32), 'VEC2', 5126, 34962)
    uv = v[:, 8:10].copy(); uv[:, 1] = 1-uv[:, 1]; at['TEXCOORD_1'] = acc(uv, 'VEC2', 5126, 34962)
    if cls in ('wood', 'soft', 'matte'): c = np.clip(v[:, 10:14], 0, 1); at['COLOR_0'] = acc((c*65535).astype(np.uint16), 'VEC4', 5123, 34962, True)
    if 'TEXCOORD_0' not in at: at['TEXCOORD_0'] = at['TEXCOORD_1']
    meshes.append(dict(name=name, primitives=[dict(attributes=at, indices=acc(ix.astype(np.uint32), 'SCALAR', 5125, 34963), material=0)])); nodes.append(dict(mesh=len(meshes)-1, name=name)); tv += len(v); tt += len(ix)//3
js = dict(asset=dict(version='2.0', generator='anvee-house'), scene=0, scenes=[dict(nodes=list(range(len(nodes))))], nodes=nodes, meshes=meshes, materials=[dict(name='m')], accessors=accs, bufferViews=views, buffers=[dict(byteLength=len(buf))])
j = json.dumps(js, separators=(',', ':')).encode(); j += b' '*((4-len(j) % 4) % 4); buf += b'\0'*((4-len(buf) % 4) % 4)
open(S+'/house.glb', 'wb').write(struct.pack('<4sII', b'glTF', 2, 28+len(j)+len(buf))+struct.pack('<I4s', len(j), b'JSON')+j+struct.pack('<I4s', len(buf), b'BIN\0')+buf)
log('glb', len(prims), 'prims', tv, 'verts', tt, 'tris', len(buf)//1024, 'KB'); print('ALLDONE')
