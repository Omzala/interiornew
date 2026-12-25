"""bake.py <atlas> <mood> <res> <spp> [threads] : irradiance (light without surface colour) -> raw .npy"""
import os; HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'out'); ROOT = os.path.abspath(os.path.join(HERE, '..', '..')); os.makedirs(OUT, exist_ok=True)
import sys, time; sys.path.insert(0, HERE)
import bpy, numpy as np
from lib import *; import lib
atlas, mood, res, spp = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); th = int(sys.argv[5]) if len(sys.argv) > 5 else 0
S = OUT; t0 = time.time()
bpy.ops.wm.open_mainfile(filepath=S+'/house.blend'); sc = bpy.context.scene
from light import light
light(mood)
o = bpy.data.objects; o['J_glow'].visible_shadow = False; o['J_glow'].visible_diffuse = False
for f in ('visible_shadow', 'visible_diffuse', 'visible_glossy'): setattr(o['J_leafd'], f, False)
img = bpy.data.images.new('bake', res, res, alpha=True, float_buffer=True); img.colorspace_settings.name = 'Non-Color'
for m in bpy.data.materials:
    if not m.node_tree: continue
    nt = m.node_tree; b = nt.nodes.get('Principled BSDF')
    if b: b.inputs['Metallic'].default_value = 0
    n = nt.nodes.new('ShaderNodeTexImage'); n.image = img; nt.nodes.active = n
    for x in nt.nodes: x.select = x == n
names = dict(arch=['J_front', 'J_rooms'], furn=['J_furn', 'J_glow', 'J_leafd'])[atlas]
sc.render.engine = 'CYCLES'; c = sc.cycles; c.samples = spp; c.use_adaptive_sampling = False; c.max_bounces = 8; c.diffuse_bounces = 7; c.glossy_bounces = 1; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 6; c.use_denoising = False
if th: sc.render.threads_mode = 'FIXED'; sc.render.threads = th
sc.render.bake.margin = 6; sc.render.bake.margin_type = 'EXTEND'; sc.render.bake.use_clear = False
acc = np.zeros((res, res, 4), np.float32)
for k in names:      # every group bakes alone with no margin, then they are merged by coverage
    img.pixels.foreach_set(np.zeros(res*res*4, np.float32)); img.update()
    bpy.ops.object.select_all(action='DESELECT'); ob = o[k]; ob.select_set(True); bpy.context.view_layer.objects.active = ob; ob.data.uv_layers.active = ob.data.uv_layers['lm']
    for l in ob.data.uv_layers: l.active_render = l.name == 'lm'
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, use_clear=True, margin=0, uv_layer='lm')
    a = np.empty(res*res*4, np.float32); img.pixels.foreach_get(a); a = a.reshape(res, res, 4); m = a[..., 3] > .5; acc[m] = a[m]; print('baked', k, round(float(m.mean()), 3), round(time.time()-t0, 1), flush=True)
a = acc[::-1]
np.save(f'{S}/raw_{atlas}_{mood}_{res}.npy', a.astype(np.float16)); m = a[..., 3] > .5; print('BAKED', atlas, mood, res, 'cover', round(float(m.mean()), 3), 'p99', round(float(np.percentile(a[m][:, :3], 99)), 2), 'mean', round(float(a[m][:, :3].mean()), 3), round(time.time()-t0, 1))
