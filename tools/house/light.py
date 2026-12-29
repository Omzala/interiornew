"""Four times of day. az: 0 = south (in front of the facade), + = east."""
from lib import *
import lib
from house import SCONCES, TERRACE_GLOBES
SUNS = dict(
  morning=dict(el=27, az=64, p=8.2, c='#ffd3a4', sky='#cfdeec', skyp=.8, fill=26, lamp=0),
  noon=dict(el=36, az=-62, p=8.4, c='#ffeacb', sky='#dbe8f2', skyp=1.15, fill=48, lamp=0),
  evening=dict(el=11, az=-80, p=5.0, c='#ffc18c', sky='#c9cedb', skyp=.46, fill=15, lamp=.9),
  night=dict(el=38, az=-40, p=.2, c='#cbd5ea', sky='#93a5c2', skyp=.4, fill=5, lamp=1.05))      # dusk, lamps on
# the facade gets its own sun angle (light linking), chosen for the shadow it draws on the steps
HERO = dict(morning=(47, 38), noon=(56, -30), evening=(16, -56), night=(40, -42))

def lamp(kind, loc, power, col, size=.05, spot=None, rot=None, name='lamp'):
    l = bpy.data.lights.new(name, kind); l.energy = power; l.color = srgb(col)
    if kind == 'AREA': l.shape = 'RECTANGLE'; l.size, l.size_y = size
    else: l.shadow_soft_size = size
    if spot: l.spot_size, l.spot_blend = spot
    o = bpy.data.objects.new(name, l); bpy.context.scene.collection.objects.link(o); o.location = loc
    if rot: o.rotation_euler = rot
    o.visible_camera = False; o.visible_glossy = False
    return o

def light(mood, tree=True, lamps=True):
    s = SUNS[mood]; sc = bpy.context.scene
    el, az = math.radians(s['el']), math.radians(s['az'])
    d = Vector((math.sin(az)*math.cos(el), -math.cos(az)*math.cos(el), math.sin(el)))
    su = lamp('SUN', (0, 0, 20), s['p'], s['c'], name='sun'); su.data.angle = math.radians(.9); su.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    h_el, h_az = (math.radians(v) for v in HERO[mood])
    hd = Vector((math.sin(h_az)*math.cos(h_el), -math.cos(h_az)*math.cos(h_el), math.sin(h_el)))
    hs = lamp('SUN', (0, -5, 20), dict(morning=6.2, noon=6.4, evening=4.2, night=.4)[mood], dict(morning='#fff0dc', noon='#fff6ea', evening='#ffcb9d', night='#c3cfe6')[mood], name='sun_hero'); hs.data.angle = math.radians(1.1); hs.rotation_euler = hd.to_track_quat('Z', 'Y').to_euler()
    front, rest = bpy.data.collections.new('L_front'), bpy.data.collections.new('L_rest')
    for o in sc.objects:
        if o.type == 'MESH': (front if o.name.startswith(('facade', 'floor_out', 'floor_sill', 'plinth', 'door', 'J_front', 'J_leafd')) else rest).objects.link(o)
    hs.light_linking.receiver_collection = front; su.light_linking.receiver_collection = rest
    for o in sc.objects:
        if o.type == 'MESH' and o.get('mat') == 'glow': o.visible_shadow = False
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']
    bg.inputs[0].default_value = (*srgb(s['sky']), 1); bg.inputs[1].default_value = s['skyp']
    # daylight fill: stands in for light bounced from outside through the glazing
    if s['fill']:
        for (x, y, rx) in ((2.45, 2.45, 1), (2.45, 5.15, 1), (-2.45, 9.15, -1), (-2.45, 11.85, -1), (2.45, 15.75, 1), (2.45, 18.45, 1)):
            lamp('AREA', (x, y, 1.6), s['fill'], s['sky'], (1.35, 2.6), rot=(0, math.radians(90*rx), 0))
        for (x, y) in ((-1.4, 3.8), (1.4, 10.5), (-1.4, 17.2)): lamp('AREA', (x, y, 3.62), s['fill']*.8, '#fff1e4', (6, 4.6), rot=(0, 0, 0))
    k = s['lamp']
    if k and lamps:
        warm = '#ffdfbd'
        for (p, e, z) in (((-3.3, 4.35, 2.35), 26, .2), ((-3.0, 4.75, 2.02), 16, .15), ((-3.55, 4.8, 1.86), 11, .11), ((-1.72, 6.55, 1.52), 30, .08)): lamp('POINT', p, e*k, warm, z)
        lamp('AREA', (-3.3, 6.86, 3.42), 9*k, warm, (2.2, .06), rot=(math.radians(-20), 0, 0))
    return d
_light = light
def light(mood, tree=True, lamps=True):
    d = _light(mood, tree, lamps); k = SUNS[mood]['lamp']
    if k and lamps:
        w = '#ffdfbd'
        lamp('AREA', (3.1, 10.75, 2.5), 34*k, w, (2.2, .05)); lamp('POINT', (3.95, 10.5, 1.42), 5*k, w, .03)
        lamp('AREA', (3.28, 13.42, 3.3), 16*k, w, (3.1, .05), rot=(math.radians(28), 0, 0)); lamp('AREA', (5.2, 9.7, 3.4), 14*k, w, (.05, 3.2), rot=(0, math.radians(-24), 0))
        for i, y in enumerate((15.6, 17.25, 18.9)): lamp('POINT', (-4.18, y, 2.14+.06*(i % 2)), 62*k, w, .022); lamp('POINT', (-4.18, y+.16, .81), .9*k, '#ffb066', .015)
        lamp('AREA', (-3.2, 20.24, 2.36), 7*k, w, (.9, .04)); 
        for z in (1.2, 1.64): lamp('AREA', (-3.2, 20.27, z), 3.2*k, w, (1.5, .04))
        for (x, y, r) in TERRACE_GLOBES: lamp('POINT', (x, y, r), 60*r*k, w, r*.9)
        for (x, z) in SCONCES:
            for up in (0, 1): lamp('SPOT', (x, -.085, z+(.125 if up else -.13)), 17*k, w, .02, spot=(math.radians(74), .7), rot=(math.pi*up, 0, 0))
        for x in (-1.2, 0, 1.2): lamp('POINT', (x, 23.9, 3.3), 10*k, w, .05)
    return d
