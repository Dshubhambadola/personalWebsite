"""Packs the lane, plus an auto-rickshaw, a street dog and a resting cow, into one small file for the game.

blender --background Blender/Gully_Cricket_Environment.blend --python Blender/export_lane.py
Writes public/assets/lane.bin: deflated JSON header + 16-bit positions, 8-bit normals and indices, one mesh per material.
"""
import bpy, json, math, struct, zlib
from pathlib import Path
from mathutils import Vector
ROOT = Path(__file__).resolve().parents[1]
V = Vector
SKIP = ('4 RUNS', 'Batter height', 'Bowler height', 'Fielder_', 'Tennis', 'Cricket_bat', 'Cricket bat', 'Bat handle', 'Bat_handle', 'Tree crown', 'Tree_crown')
groups, blob = [], bytearray()

def pad(n=4):
    while len(blob) % n: blob.append(0)
def write(name, material, colour, rough, corners, extra=None):
    """corners: flat list of (position, normal) in game axes, three per triangle."""
    seen, verts, index = {}, [], []
    for p, n in corners:
        k = (round(p[0], 4), round(p[1], 4), round(p[2], 4), round(n[0], 2), round(n[1], 2), round(n[2], 2))
        if k not in seen: seen[k] = len(verts); verts.append((p, n))
        index.append(seen[k])
    lo = [min(v[0][i] for v in verts) for i in range(3)]; hi = [max(v[0][i] for v in verts) for i in range(3)]; size = [max(1e-5, hi[i] - lo[i]) for i in range(3)]
    pad(); at = len(blob)
    for p, _ in verts: blob.extend(struct.pack('<3H', *[round((p[i] - lo[i]) / size[i] * 65535) for i in range(3)]))
    pad(); normals = len(blob)
    for _, n in verts: blob.extend(struct.pack('<3b', *[max(-127, min(127, round(n[i] * 127))) for i in range(3)]))
    pad(); idx = len(blob); wide = len(verts) > 65535
    blob.extend(struct.pack('<%d%s' % (len(index), 'I' if wide else 'H'), *index))
    groups.append({'name': name, 'material': material, 'color': [round(c, 4) for c in colour], 'rough': round(rough, 3), 'verts': len(verts), 'count': len(index), 'pos': at, 'normal': normals, 'index': idx, 'wide': wide, 'min': [round(v, 5) for v in lo], 'size': [round(v, 5) for v in size], **(extra or {})})
def corners_of(o, dg, origin=V((0, 0, 0))):
    e = o.evaluated_get(dg); me = e.to_mesh(); me.calc_loop_triangles(); mw = o.matrix_world; nm = mw.to_3x3().inverted_safe().transposed(); normals = me.corner_normals; out = []
    flip = mw.determinant() < 0
    for t in me.loop_triangles:
        for l in (reversed(t.loops) if flip else t.loops):
            p = mw @ me.vertices[me.loops[l].vertex_index].co - origin; n = (nm @ normals[l].vector).normalized()
            out.append(((p.x, p.z, -p.y), (n.x, n.z, -n.y)))  # Blender z-up to game y-up
    e.to_mesh_clear(); return out

# ---------------------------------------------------------------- the lane itself
dg = bpy.context.evaluated_depsgraph_get(); by, used, brick = {}, 0, None
for o in [o for o in bpy.context.scene.objects if o.type in ('MESH', 'CURVE', 'FONT') and not o.hide_render]:
    if o.name.startswith(SKIP): continue
    if 'brick wicket' in o.name.lower().replace('_', ' '):
        if brick is None: brick = o
        continue
    m = o.material_slots[0].material if o.material_slots else None
    if m is None: continue
    by.setdefault(m.name, (m, []))[1].extend(corners_of(o, dg)); used += 1
def look(m):
    p = m.node_tree.nodes.get('Principled BSDF') if m.use_nodes else None
    return (tuple(p.inputs['Base Color'].default_value)[:3], p.inputs['Roughness'].default_value) if p else (tuple(m.diffuse_color)[:3], .8)
for name, (m, corners) in sorted(by.items()): write('lane', name, *look(m), corners)
c = brick.matrix_world.translation.copy(); write('brick', brick.material_slots[0].material.name, *look(brick.material_slots[0].material), corners_of(brick, dg, c))
lane_objects = used

# ---------------------------------------------------------------- small helpers for the extra props
def mesh(verts, faces, smooth=True):
    me = bpy.data.meshes.new('p'); me.from_pydata([tuple(v) for v in verts], [], faces); me.update(); o = bpy.data.objects.new('p', me); bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=.0004); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT'); o.select_set(False)
    for p in o.data.polygons: p.use_smooth = smooth
    return o
def loft(rings, n=18, sq=1, caps=(True, True), axis='y'):
    """rings: (centre, half width, half height) swept along one axis, with optional squareness as a fourth value."""
    verts, faces = [], []
    for r in rings:
        c, w, h = V(r[0]), r[1], r[2]; s = r[3] if len(r) > 3 else sq
        for i in range(n):
            a = i / n * math.tau; ca, sa = math.cos(a), math.sin(a); u, v = w * math.copysign(abs(ca) ** s, ca), h * math.copysign(abs(sa) ** s, sa)
            verts.append(c + (V((u, 0, v)) if axis == 'y' else V((0, u, v)) if axis == 'x' else V((u, v, 0))))
    for k in range(len(rings) - 1):
        for i in range(n): j = (i + 1) % n; faces.append((k * n + i, k * n + j, (k + 1) * n + j, (k + 1) * n + i))
    if caps[0]: faces.append(tuple(range(n)))
    if caps[1]: faces.append(tuple(range((len(rings) - 1) * n, len(rings) * n)))
    return mesh(verts, faces)
def rod(a, b, r, r2=None, n=10):
    a, b = V(a), V(b); d = (b - a).normalized(); x = d.cross(V((0, 0, 1)) if abs(d.z) < .9 else V((1, 0, 0))).normalized(); y = d.cross(x); verts = []
    for c, rr in ((a, r), (b, r2 or r)):
        for i in range(n): t = i / n * math.tau; verts.append(c + x * math.cos(t) * rr + y * math.sin(t) * rr)
    return mesh(verts, [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(range(n)), tuple(range(n, 2 * n))])
def ball(c, s, seg=14, rings=9):
    verts, faces = [], []
    for k in range(rings + 1):
        t = k / rings * math.pi
        for i in range(seg): a = i / seg * math.tau; verts.append(V(c) + V((math.sin(t) * math.cos(a) * s[0], math.sin(t) * math.sin(a) * s[1], math.cos(t) * s[2])))
    for k in range(rings):
        for i in range(seg): j = (i + 1) % seg; faces.append((k * seg + i, (k + 1) * seg + i, (k + 1) * seg + j, k * seg + j))
    return mesh(verts, faces)
def slab(c, s, bevel=.02):
    bpy.ops.mesh.primitive_cube_add(size=1, location=c); o = bpy.context.object; o.dimensions = s; bpy.ops.object.transform_apply(location=True, rotation=False, scale=True); b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 2; return o
def wheel(c, r, w):
    c = V(c); prof = [(r * .62, -w * .5), (r * .90, -w * .5), (r, -w * .28), (r, w * .28), (r * .90, w * .5), (r * .62, w * .5)]; n = 22; verts, faces = [], []
    for i in range(n):
        a = i / n * math.tau
        for rr, x in prof: verts.append(c + V((x, math.cos(a) * rr, math.sin(a) * rr)))
    m = len(prof)
    for i in range(n):
        for k in range(m): faces.append((i * m + k, i * m + (k + 1) % m, ((i + 1) % n) * m + (k + 1) % m, ((i + 1) % n) * m + k))
    return mesh(verts, faces)
def prop(name, parts, pivot=(0, 0, 0)):
    """parts: list of (material name, colour, roughness, [objects])."""
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
    for material, colour, rough, objects in parts:
        corners = []
        for o in objects: corners.extend(corners_of(o, dg, V(pivot)))
        write(name, material, colour, rough, corners, {'pivot': [round(pivot[0], 4), round(pivot[2], 4), round(-pivot[1], 4)]})

# ---------------------------------------------------------------- auto-rickshaw, nose towards +y
GREEN, YELLOW, BLACK, STEEL, CREAM = (.02, .22, .10), (.78, .45, .04), (.018, .02, .02), (.45, .45, .43), (.7, .62, .45)
tub = [loft([((0, -1.18, .62), .56, .24, .45), ((0, -1.12, .62), .63, .29, .45), ((0, -.35, .60), .65, .29, .45), ((0, .10, .55), .64, .24, .45)]), loft([((0, .02, .40), .60, .07, .4), ((0, .60, .40), .50, .07, .4), ((0, .95, .42), .34, .08, .5)]), loft([((0, .74, .66), .40, .32, .55), ((0, .92, .66), .37, .33, .6), ((0, 1.08, .63), .30, .27, .75), ((0, 1.18, .60), .19, .17, .9)]), loft([((0, 1.02, .40), .13, .10), ((0, 1.18, .42), .15, .11), ((0, 1.34, .38), .12, .08), ((0, 1.42, .32), .05, .04)])]
hood = [loft([((0, -1.16, 1.18), .55, .32, .5), ((0, -1.10, 1.24), .63, .42, .45), ((0, -.55, 1.27), .65, .45, .42)], caps=(True, False)), loft([((0, -.56, 1.62), .65, .10, .4), ((0, .20, 1.63), .63, .10, .4), ((0, .72, 1.58), .54, .08, .45), ((0, .84, 1.54), .47, .04, .5)])]
trim = [rod((s * .60, .02, .74), (s * .60, .05, 1.58), .022) for s in (-1, 1)] + [rod((s * .40, .84, .92), (s * .45, .76, 1.54), .022) for s in (-1, 1)] + [slab((0, -.42, .78), (1.08, .50, .12), .05), slab((0, -.66, 1.02), (1.08, .12, .46), .05), slab((0, .30, .72), (.44, .30, .09), .03), wheel((-.52, -.78, .24), .24, .12), wheel((.52, -.78, .24), .24, .12), wheel((0, 1.20, .24), .24, .11), rod((-.27, .72, .98), (.27, .72, .98), .016)]
prop('rickshaw', [('Auto green', GREEN, .42, tub), ('Auto hood', YELLOW, .62, hood), ('Auto black', BLACK, .7, trim), ('Auto steel', STEEL, .35, [wheel((-.585, -.78, .24), .13, .02), wheel((.585, -.78, .24), .13, .02), rod((-.32, 1.10, .47), (.32, 1.10, .47), .018), rod((-.36, .845, 1.24), (.36, .845, 1.24), .010)]), ('Auto lamp', (.95, .85, .6), .3, [ball((0, 1.17, .76), (.085, .05, .085)), ball((-.31, .98, .72), (.045, .035, .045)), ball((.31, .98, .72), (.045, .035, .045))]), ('Auto stripe', CREAM, .6, [slab((s * .655, -.55, .70), (.012, 1.05, .05), .003) for s in (-1, 1)])])

# ---------------------------------------------------------------- street dog, facing +y, made of parts the game can move
TAN, PALE, DARK = (.42, .23, .10), (.72, .56, .36), (.03, .02, .018)
prop('dog-body', [('Dog coat', TAN, .9, [loft([((0, -.30, .44), .03, .04), ((0, -.27, .44), .085, .10), ((0, -.10, .43), .092, .105), ((0, .10, .43), .105, .125), ((0, .22, .46), .085, .115), ((0, .30, .53), .055, .07), ((0, .34, .57), .03, .04)], 14)]), ('Dog pale', PALE, .9, [ball((0, .16, .375), (.075, .13, .08))])], (0, 0, .43))
prop('dog-head', [('Dog coat', TAN, .9, [ball((0, .38, .64), (.075, .085, .072)), ball((-.062, .345, .715), (.022, .014, .045)), ball((.062, .345, .715), (.022, .014, .045)), ball((0, .315, .565), (.056, .07, .07))]), ('Dog pale', PALE, .9, [loft([((0, .42, .618), .046, .042), ((0, .49, .608), .036, .033), ((0, .525, .605), .024, .022)], 10)]), ('Dog dark', DARK, .5, [ball((0, .530, .618), (.018, .014, .014), 8, 6), ball((-.034, .443, .662), (.011, .009, .012), 8, 6), ball((.034, .443, .662), (.011, .009, .012), 8, 6)])], (0, .30, .56))
for name, x, y in (('dog-leg0', -.060, .185), ('dog-leg1', .060, .185), ('dog-leg2', -.060, -.215), ('dog-leg3', .060, -.215)): prop(name, [('Dog coat', TAN, .9, [rod((x, y, .43), (x, y - .01, .21), .042, .024), rod((x, y - .01, .22), (x, y, .06), .024, .019)]), ('Dog pale', PALE, .9, [ball((x, y + .015, .028), (.026, .042, .027), 8, 6)])], (x, y, .40))
prop('dog-tail', [('Dog coat', TAN, .9, [rod((0, -.29, .47), (0, -.40, .57), .024, .020), rod((0, -.40, .57), (0, -.41, .70), .020, .015), rod((0, -.41, .70), (0, -.34, .77), .015, .009)])], (0, -.28, .47))

# ---------------------------------------------------------------- a cow resting on the pavement, facing +y
WHITE, PATCH, HORN, PINK = (.66, .58, .47), (.23, .11, .05), (.12, .09, .06), (.55, .30, .25)
prop('cow-body', [('Cow coat', WHITE, .9, [loft([((0, -.86, .30), .10, .12), ((0, -.78, .32), .27, .26), ((0, -.45, .36), .37, .33), ((0, .0, .37), .38, .35), ((0, .38, .41), .30, .33), ((0, .60, .50), .19, .23), ((0, .74, .62), .12, .15)], 18), ball((0, .30, .74), (.13, .20, .12)), loft([((-.24, .34, .10), .07, .07), ((-.26, .62, .08), .06, .055), ((-.20, .72, .07), .05, .05)], 10), loft([((.24, .34, .10), .07, .07), ((.28, .56, .08), .06, .055), ((.22, .68, .07), .05, .05)], 10), loft([((.30, -.62, .12), .10, .10), ((.36, -.30, .09), .07, .065), ((.33, -.14, .07), .05, .05)], 10)]), ('Cow patch', PATCH, .9, [ball((.17, -.20, .50), (.24, .30, .215)), ball((-.20, -.55, .42), (.185, .22, .20)), rod((.05, -.86, .42), (.16, -.98, .10), .018, .012), ball((.17, -.99, .08), (.03, .05, .04), 8, 6)])], (0, 0, 0))
prop('cow-head', [('Cow coat', WHITE, .9, [loft([((0, .68, .70), .10, .12), ((0, .80, .78), .115, .13), ((0, .94, .74), .095, .105), ((0, 1.06, .67), .070, .075), ((0, 1.12, .64), .062, .060)], 14), ball((-.165, .74, .80), (.085, .025, .040), 10, 6), ball((.165, .74, .80), (.085, .025, .040), 10, 6)]), ('Cow pink', PINK, .7, [ball((0, 1.125, .635), (.064, .035, .055), 12, 8)]), ('Cow horn', HORN, .5, [rod((-.075, .76, .89), (-.135, .76, 1.00), .022, .014), rod((-.135, .76, 1.00), (-.105, .78, 1.09), .014, .005), rod((.075, .76, .89), (.135, .76, 1.00), .022, .014), rod((.135, .76, 1.00), (.105, .78, 1.09), .014, .005), ball((-.088, .885, .81), (.014, .018, .018), 8, 6), ball((.088, .885, .81), (.014, .018, .018), 8, 6)]), ('Cow patch', PATCH, .9, [ball((.05, .80, .80), (.085, .10, .115))])], (0, .66, .66))

head = json.dumps({'version': 1, 'groups': groups}, separators=(',', ':')).encode()
raw = struct.pack('<I', len(head)) + head; raw += b' ' * (-len(raw) % 4) if len(raw) % 4 else b''
out = ROOT / 'public/assets/lane.bin'; out.write_bytes(zlib.compress(raw + bytes(blob), 9))
print('LANE_READY objects', lane_objects, 'groups', len(groups), 'raw', len(raw) + len(blob), 'packed', out.stat().st_size, 'triangles', sum(g['count'] for g in groups) // 3)
