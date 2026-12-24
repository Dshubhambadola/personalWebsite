"""Gully cricketers: one rig, soft-skinned body parts, swappable hair, hats and clothes, and every animation.

blender --background --python Blender/create_players.py
Writes Blender/Gully_Cricket_Players.blend and public/assets/players.bin (a deflated GLB).
"""
import bpy, math, os, tempfile, zlib
from pathlib import Path
from mathutils import Vector, Matrix
bpy.ops.wm.read_factory_settings(use_empty=True)
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public/assets'
OUT.mkdir(parents=True, exist_ok=True)
FPS = 30
V = Vector

# ---------------------------------------------------------------- materials (names are read by the game)
def material(name, c, rough=.8):
    m = bpy.data.materials.new(name); m.diffuse_color = (*c, 1); m.use_nodes = True
    p = m.node_tree.nodes.get('Principled BSDF'); p.inputs['Base Color'].default_value = (*c, 1); p.inputs['Roughness'].default_value = rough
    return m
M = {n: material(n, c) for n, c in {
    'Skin': (.43, .23, .12), 'Jersey': (.035, .24, .49), 'Trim': (.9, .72, .25), 'Trousers': (.045, .07, .11), 'Shoes': (.78, .77, .7),
    'Sole': (.25, .24, .22), 'Hair': (.02, .014, .01), 'EyeWhite': (.9, .88, .82), 'EyeDark': (.02, .014, .012), 'Mouth': (.17, .04, .03), 'Accent': (.75, .3, .1),
    'BatWood': (.65, .40, .16), 'BatGrip': (.045, .065, .055)}.items()}

# ---------------------------------------------------------------- skeleton: same landmarks as before
REST = {
    'Hips': ((0, 0, .93), (0, 0, 1.08), None), 'Spine': ((0, 0, 1.08), (0, 0, 1.40), 'Hips'), 'Head': ((0, 0, 1.40), (0, 0, 1.70), 'Spine'),
    'Bat': ((.34, -.12, 1.06), (.34, -.12, .15), None)}
for side, s in [('L', 1), ('R', -1)]:
    REST['UpperArm' + side] = ((s * .21, 0, 1.39), (s * .285, .015, 1.10), 'Spine')
    REST['Forearm' + side] = ((s * .285, .015, 1.10), (s * .24, .14, .84), 'UpperArm' + side)
    REST['Hand' + side] = ((s * .24, .14, .84), (s * .24, .17, .77), 'Forearm' + side)
    REST['Thigh' + side] = ((s * .11, 0, .94), (s * .12, .015, .52), 'Hips')
    REST['Calf' + side] = ((s * .12, .015, .52), (s * .12, 0, .10), 'Thigh' + side)
    REST['Foot' + side] = ((s * .12, 0, .10), (s * .12, .18, .10), 'Calf' + side)
arm = bpy.data.armatures.new('Cricket Skeleton'); rig = bpy.data.objects.new('CricketPlayer', arm); bpy.context.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig; rig.select_set(True); bpy.ops.object.mode_set(mode='EDIT')
for n, (a, b, p) in REST.items():
    bone = arm.edit_bones.new(n); bone.head = a; bone.tail = b
    if p: bone.parent = arm.edit_bones[p]
bpy.ops.object.mode_set(mode='OBJECT'); rig.select_set(False)

# ---------------------------------------------------------------- mesh helpers
def skin(name, verts, faces, weights, mat):
    """weights: one {bone: weight} per vertex."""
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in verts], [], faces); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); me.materials.append(M[mat])
    for i, w in enumerate(weights):
        total = sum(w.values())
        for b, x in w.items():
            g = o.vertex_groups.get(b) or o.vertex_groups.new(name=b); g.add([i], x / total, 'REPLACE')
    m = o.modifiers.new('Skeleton', 'ARMATURE'); m.object = rig; o.parent = rig
    for p in me.polygons: p.use_smooth = True
    return o
def loft(name, rings, mat, n=14, caps=(True, True)):
    """rings: (centre, right axis radius, forward axis radius, weights, optional (right, forward) axes, optional squareness)."""
    verts, faces, weights = [], [], []
    for r in rings:
        c, rx, ry, w = V(r[0]), r[1], r[2], r[3]
        ax, ay = r[4] if len(r) > 4 and r[4] else (V((1, 0, 0)), V((0, 1, 0)))
        sq = r[5] if len(r) > 5 else 1
        for i in range(n):
            a = i / n * math.tau; ca, sa = math.cos(a), math.sin(a)
            verts.append(c + ax * rx * math.copysign(abs(ca) ** sq, ca) + ay * ry * math.copysign(abs(sa) ** sq, sa)); weights.append(w)
    for k in range(len(rings) - 1):
        for i in range(n):
            j = (i + 1) % n; faces.append((k * n + i, k * n + j, (k + 1) * n + j, (k + 1) * n + i))
    for end, k in ((0, 0), (1, len(rings) - 1)):
        if caps[end]:
            verts.append(V(rings[k][0])); weights.append(rings[k][3]); c = len(verts) - 1
            for i in range(n):
                j = (i + 1) % n; faces.append((c, k * n + j, k * n + i) if end == 0 else (c, k * n + i, k * n + j))
    o = skin(name, verts, faces, weights, mat); fix(o); return o
def fix(o):
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT'); o.select_set(False)
def ball(name, loc, scale, bone, mat, seg=14, rings=9, shape=None):
    """An ellipsoid; shape(v) can push unit-sphere points around before scaling."""
    verts, faces = [], []
    for k in range(rings + 1):
        t = k / rings * math.pi
        for i in range(seg):
            a = i / seg * math.tau; p = V((math.sin(t) * math.cos(a), math.sin(t) * math.sin(a), math.cos(t)))
            if shape: p = V(shape(p))
            verts.append(V((loc[0] + p.x * scale[0], loc[1] + p.y * scale[1], loc[2] + p.z * scale[2])))
    for k in range(rings):
        for i in range(seg):
            j = (i + 1) % seg; faces.append((k * seg + i, (k + 1) * seg + i, (k + 1) * seg + j, k * seg + j))
    o = skin(name, verts, faces, [{bone: 1}] * len(verts), mat)
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=.0005); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT'); o.select_set(False)
    return o
def box(name, loc, size, bone, mat, bevel=.02):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o = bpy.context.object; o.name = name; o.dimensions = size
    bpy.ops.object.transform_apply(location=True, rotation=False, scale=True); be = o.modifiers.new('Soft', 'BEVEL'); be.width = bevel; be.segments = 3; bpy.ops.object.modifier_apply(modifier=be.name)
    me = o.data; verts = [v.co.copy() for v in me.vertices]; faces = [tuple(p.vertices) for p in me.polygons]; bpy.data.objects.remove(o)
    return skin(name, verts, faces, [{bone: 1}] * len(verts), mat)
def axes(a, b):
    y = (V(b) - V(a)).normalized(); x = V((1, 0, 0)); x -= y * x.dot(y); x.normalize(); return x, y.cross(x)
def tube(name, path, mat, n=12, caps=(True, True)):
    """path: (point, radius, weights). Rings face along the path."""
    rings = []
    for i, (p, r, w) in enumerate(path):
        a = path[max(0, i - 1)][0]; b = path[min(len(path) - 1, i + 1)][0]
        rx, ry = r if isinstance(r, tuple) else (r, r); rings.append((p, rx, ry, w, axes(a, b)))
    return loft(name, rings, mat, n, caps)
mix = lambda a, b, t: tuple(V(a).lerp(V(b), t))

# ---------------------------------------------------------------- body
S, H = {'Spine': 1}, {'Hips': 1}
loft('Body_Shirt', [((0, .005, .955), .176, .128, H), ((0, .005, 1.00), .172, .126, {'Hips': .8, 'Spine': .2}), ((0, .008, 1.09), .164, .118, {'Hips': .4, 'Spine': .6}), ((0, .012, 1.20), .180, .124, S), ((0, .012, 1.30), .204, .128, S), ((0, .004, 1.375), .206, .116, S), ((0, -.002, 1.42), .160, .092, S), ((0, -.004, 1.452), .090, .070, S)], 'Jersey', 20, (False, True))
loft('Body_Collar', [((0, .0, 1.425), .118, .088, S), ((0, .0, 1.452), .100, .082, S), ((0, .0, 1.474), .084, .076, S), ((0, .0, 1.474), .060, .058, S)], 'Trim', 18, (False, False))
loft('Body_Stripe', [((0, .012, 1.245), .1925, .1290, S), ((0, .012, 1.250), .1960, .1305, S), ((0, .012, 1.292), .2065, .1315, S), ((0, .012, 1.297), .2050, .1295, S)], 'Trim', 20, (False, False))
loft('Body_Neck', [((0, .0, 1.42), .056, .056, S), ((0, .004, 1.49), .052, .054, {'Spine': .4, 'Head': .6}), ((0, .010, 1.55), .058, .060, {'Head': 1})], 'Skin', 12, (False, False))
# A long kurta for the elders, replacing the jersey.
loft('Kurta_Shirt', [((0, .010, .66), .235, .175, {'Hips': 1}), ((0, .010, .80), .212, .160, H), ((0, .006, .96), .186, .138, H), ((0, .008, 1.09), .172, .126, {'Hips': .4, 'Spine': .6}), ((0, .012, 1.20), .184, .128, S), ((0, .012, 1.30), .206, .130, S), ((0, .004, 1.375), .207, .117, S), ((0, -.002, 1.42), .160, .092, S), ((0, -.004, 1.455), .088, .070, S)], 'Jersey', 20, (False, True))
box('Kurta_Placket', (0, .137, 1.27), (.030, .012, .26), 'Spine', 'Trim', .004)
# A dupatta or shawl across one shoulder.
tube('Shawl_Wrap', [((.15, .10, .92), (.05, .018), H), ((.10, .150, 1.08), (.055, .018), {'Hips': .3, 'Spine': .7}), ((-.02, .160, 1.22), (.058, .018), S), ((-.12, .120, 1.35), (.06, .02), S), ((-.155, .0, 1.435), (.065, .022), S), ((-.12, -.12, 1.33), (.06, .02), S), ((-.10, -.145, 1.12), (.058, .018), S), ((-.10, -.15, .90), (.05, .016), H)], 'Accent', 10)
for side, s in [('L', 1), ('R', -1)]:
    U, F, HD, T, C, FT = [{b + side: 1} for b in ('UpperArm', 'Forearm', 'Hand', 'Thigh', 'Calf', 'Foot')]
    sh, el, wr = REST['UpperArm' + side][0], REST['Forearm' + side][0], REST['Hand' + side][0]
    half = {'UpperArm' + side: .5, 'Forearm' + side: .5}
    inner = V(sh) + V((-s * .045, 0, .012))
    # Sleeve: rolls over the shoulder and flares at the hem.
    tube('Body_Sleeve' + side, [(tuple(inner), .058, {'Spine': .75, 'UpperArm' + side: .25}), (mix(sh, el, .02), .069, {'Spine': .3, 'UpperArm' + side: .7}), (mix(sh, el, .25), .068, U), (mix(sh, el, .55), .066, U), (mix(sh, el, .70), .069, U)], 'Jersey', 14, (True, False))
    tube('Body_Cuff' + side, [(mix(sh, el, .66), .0695, U), (mix(sh, el, .70), .0715, U), (mix(sh, el, .73), .0705, U), (mix(sh, el, .73), .050, U)], 'Trim', 14, (False, False))
    tube('Body_Arm' + side, [(mix(sh, el, .5), .043, U), (mix(sh, el, .88), .041, U), (el, .040, half), (mix(el, wr, .14), .042, F), (mix(el, wr, .35), .043, F), (mix(el, wr, .75), .033, F), (wr, .030, {'Forearm' + side: .5, 'Hand' + side: .5}), (mix(wr, (s * .24, .17, .77), .3), .030, HD)], 'Skin', 12, (False, True))
    tube('Kurta_Sleeve' + side, [(mix(sh, el, .5), .066, U), (mix(sh, el, .9), .060, U), (el, .058, half), (mix(el, wr, .3), .057, F), (mix(el, wr, .82), .056, F), (mix(el, wr, .82), .035, F)], 'Jersey', 12, (False, False))
    # A soft fist: palm, curled fingers and a thumb.
    ball('Body_Palm' + side, (s * .24, .160, .795), (.036, .040, .050), 'Hand' + side, 'Skin', 12, 8)
    ball('Body_Fingers' + side, (s * .238, .188, .770), (.033, .030, .034), 'Hand' + side, 'Skin', 10, 7)
    ball('Body_Thumb' + side, (s * .208, .178, .800), (.014, .026, .017), 'Hand' + side, 'Skin', 8, 6)
    tube('Band_Wrist' + side, [(mix(el, wr, .80), .037, F), (mix(el, wr, .82), .040, F), (mix(el, wr, .93), .038, F), (mix(el, wr, .95), .034, F)], 'Accent', 12, (False, False))
    hip, kn, an = V(REST['Thigh' + side][0]), REST['Calf' + side][0], REST['Foot' + side][0]
    knee = {'Thigh' + side: .5, 'Calf' + side: .5}
    top = hip + V((-s * .012, 0, .035))
    tube('Shorts_Leg' + side, [(tuple(top), (.098, .120), {'Hips': .8, 'Thigh' + side: .2}), (mix(hip, kn, .10), (.100, .112), {'Hips': .35, 'Thigh' + side: .65}), (mix(hip, kn, .35), (.092, .098), T), (mix(hip, kn, .72), (.090, .094), T), (mix(hip, kn, .84), (.092, .096), T), (mix(hip, kn, .84), (.060, .060), T)], 'Trousers', 14, (True, False))
    tube('Shorts_Hem' + side, [(mix(hip, kn, .78), (.0920, .0965), T), (mix(hip, kn, .84), (.0945, .0985), T), (mix(hip, kn, .855), (.0925, .0965), T)], 'Trim', 14, (False, False))
    tube('Shorts_Calf' + side, [(mix(hip, kn, .74), .062, T), (mix(hip, kn, .93), .055, T), (kn, .054, knee), (mix(kn, an, .12), .053, C), (mix(kn, an, .30), .054, C), (mix(kn, an, .70), .039, C), (an, .034, {'Calf' + side: .6, 'Foot' + side: .4})], 'Skin', 12, (False, False))
    tube('Shorts_Sock' + side, [(mix(kn, an, .66), .0425, C), (mix(kn, an, .70), .0455, C), (mix(kn, an, .95), .041, C), (tuple(V(an) + V((0, .01, -.02))), .040, FT)], 'EyeWhite', 12, (False, False))
    tube('Pants_Leg' + side, [(tuple(top), (.098, .120), {'Hips': .8, 'Thigh' + side: .2}), (mix(hip, kn, .10), (.098, .110), {'Hips': .35, 'Thigh' + side: .65}), (mix(hip, kn, .45), (.084, .090), T), (mix(hip, kn, .88), (.071, .074), T), (kn, (.069, .071), knee), (mix(kn, an, .15), (.067, .069), C), (mix(kn, an, .55), (.061, .064), C), (mix(kn, an, .93), (.060, .066), C), (mix(kn, an, .93), (.036, .036), C)], 'Trousers', 14, (True, False))
    tube('Pants_Stripe' + side, [(mix(hip, kn, .2) if False else tuple(hip + V((s * .088, 0, -.08))), (.012, .016), T), (tuple(V(mix(hip, kn, .6)) + V((s * .072, 0, 0))), (.012, .016), T), (tuple(V(kn) + V((s * .062, 0, 0))), (.012, .016), knee), (tuple(V(mix(kn, an, .55)) + V((s * .053, 0, 0))), (.012, .016), C), (tuple(V(mix(kn, an, .9)) + V((s * .052, 0, 0))), (.012, .016), C)], 'Trim', 8)
    # Trainers with a toe cap and a proper sole.
    foot = lambda p, s=s: (p.x * (1 + .10 * max(0, p.y)), p.y, max(p.z, -.55) if p.y > -9 else p.z)
    ball('Body_Shoe' + side, (s * .12, .060, .074), (.056, .142, .062), 'Foot' + side, 'Shoes', 14, 9, foot)
    ball('Body_ShoeHeel' + side, (s * .12, -.010, .092), (.047, .060, .060), 'Foot' + side, 'Shoes', 12, 7)
    ball('Body_ShoeFlash' + side, (s * .12, .050, .082), (.0585, .060, .036), 'Foot' + side, 'Accent', 14, 7)
    loft('Body_Sole' + side, [((s * .12, .062, .018), .054, .142, FT, None, .8), ((s * .12, .062, .024), .060, .149, FT, None, .8), ((s * .12, .062, .044), .060, .149, FT, None, .8), ((s * .12, .062, .050), .055, .143, FT, None, .8)], 'Sole', 18)
loft('Shorts_Seat', [((0, .004, 1.000), .172, .125, H), ((0, .002, .95), .178, .130, H), ((0, .0, .90), .176, .128, H), ((0, .0, .862), .140, .112, H), ((0, .0, .845), .08, .08, H)], 'Trousers', 20)

# ---------------------------------------------------------------- head: larger than life, so faces read from across the lane
HC = V((0, .012, 1.640))
face = lambda p: (p.x * (1 - .16 * max(0, -p.z) ** 1.5), p.y * (1 + .05 * max(0, -p.z)), p.z)
ball('Head_Face', HC, (.128, .134, .158), 'Head', 'Skin', 20, 14, face)
ball('Head_Nose', (0, .150, 1.622), (.020, .026, .023), 'Head', 'Skin', 10, 7)
for s in (-1, 1):
    ball('Head_Ear', (s * .126, .004, 1.632), (.018, .028, .036), 'Head', 'Skin', 10, 7)
    ball('Head_EyeWhite', (s * .050, .120, 1.660), (.0285, .018, .031), 'Head', 'EyeWhite', 12, 8)
    ball('Head_Pupil', (s * .048, .1335, 1.658), (.0145, .010, .0175), 'Head', 'EyeDark', 10, 7)
    ball('Head_Glint', (s * .048 + .005, .1425, 1.665), (.0042, .003, .0046), 'Head', 'EyeWhite', 6, 5)
    tube('Head_Brow', [((s * .022, .1400, 1.702), (.0065, .007), {'Head': 1}), ((s * .050, .1335, 1.713), (.0085, .008), {'Head': 1}), ((s * .080, .1130, 1.703), (.006, .006), {'Head': 1})], 'Hair', 8)
tube('Head_Smile', [((-.040, .1290, 1.575), (.005, .006), {'Head': 1}), ((-.022, .1385, 1.564), (.0075, .009), {'Head': 1}), ((0, .1415, 1.560), (.008, .0105), {'Head': 1}), ((.022, .1385, 1.564), (.0075, .009), {'Head': 1}), ((.040, .1290, 1.575), (.005, .006), {'Head': 1})], 'Mouth', 8)
# ---- hair, hats and extras; the game shows a few of these per person
def cap(lift=0, front=.30, low=-.25, rough=True):
    """Hair shell: keep points above a line that dips at the back."""
    def f(p):
        a = math.atan2(p.x, p.y); tuft = .05 * math.sin(a * 9 + 1) * max(0, p.y) if rough else 0
        limit = front - (front - low) * max(0, min(1, (.55 - p.y) / 1.2)) + tuft
        return (p.x, p.y, max(p.z, limit) + lift)
    return f
ball('Hair_Short', HC + V((0, -.008, .012)), (.136, .140, .160), 'Head', 'Hair', 22, 14, cap(0, .42, -.30))
ball('Hair_Side', HC + V((0, -.008, .012)), (.137, .141, .160), 'Head', 'Hair', 22, 14, cap(0, .46, -.35))
ball('Hair_SideQuiff', HC + V((.030, .078, .140)), (.092, .058, .040), 'Head', 'Hair', 14, 9)
curls = [(math.cos(a) * r, math.sin(a) * r - .02, z) for z, r, n, o in [(.03, .128, 11, 0), (.085, .115, 9, .3), (.135, .075, 6, .1), (.165, .0, 1, 0)] for a in [(i / n * math.tau + o) for i in range(n)]]
ball('Hair_CurlyBase', HC + V((0, -.008, .012)), (.134, .137, .156), 'Head', 'Hair', 18, 11, cap(0, .44, -.20))
for i, (x, y, z) in enumerate(curls):
    if y > .09 and z < .06: continue
    ball('Hair_Curly%d' % i, HC + V((x, y, z)), (.045, .045, .042), 'Head', 'Hair', 9, 6)
ball('Hair_Long', HC + V((0, -.010, .012)), (.139, .143, .162), 'Head', 'Hair', 22, 14, cap(0, .44, -.62))
tube('Hair_LongPlait', [((0, -.135, 1.64), .040, {'Head': 1}), ((0, -.165, 1.56), .038, {'Head': 1}), ((0, -.170, 1.48), .034, {'Head': .6, 'Spine': .4}), ((0, -.165, 1.39), .031, {'Head': .2, 'Spine': .8}), ((0, -.155, 1.30), .025, S), ((0, -.150, 1.25), .012, S)], 'Hair', 10)
ball('Hair_LongTie', (0, -.153, 1.285), (.030, .030, .013), 'Spine', 'Accent', 10, 6)
ball('Hair_Bun', HC + V((0, -.010, .012)), (.138, .142, .161), 'Head', 'Hair', 22, 14, cap(0, .45, -.45))
ball('Hair_BunKnot', HC + V((0, -.150, .070)), (.062, .055, .058), 'Head', 'Hair', 12, 8)
ball('Hat_Cap', HC + V((0, -.004, .020)), (.143, .147, .162), 'Head', 'Trim', 22, 12, cap(0, .13, .0, False))
loft('Hat_CapPeak', [((0, .115, 1.703), .105, .03, {'Head': 1}), ((0, .185, 1.693), .098, .075, {'Head': 1}, None, .8), ((0, .185, 1.685), .096, .073, {'Head': 1}, None, .8), ((0, .115, 1.694), .100, .03, {'Head': 1})], 'Accent', 18)
ball('Hat_CapButton', HC + V((0, -.004, .183)), (.014, .014, .010), 'Head', 'Accent', 8, 5)
for i in range(5):  # layered turban folds
    t = i / 4; tilt = .06
    loft('Hat_Turban%d' % i, [((0, -.005 - tilt * t, 1.690 + t * .085 - .024), (.150 - .035 * t) * .92, (.156 - .035 * t) * .92, {'Head': 1}), ((0, -.005 - tilt * t, 1.690 + t * .085), .158 - .045 * t, .164 - .045 * t, {'Head': 1}), ((0, -.005 - tilt * t, 1.690 + t * .085 + .024), (.150 - .045 * t) * .92, (.156 - .045 * t) * .92, {'Head': 1})], 'Accent', 18)
ball('Hat_TurbanBase', HC + V((0, -.004, .016)), (.142, .147, .160), 'Head', 'Accent', 20, 12, cap(0, .22, -.05, False))
ball('Hat_TurbanTop', (0, -.045, 1.775), (.128, .134, .062), 'Head', 'Accent', 18, 9)
for s in (-1, 1):
    tube('Face_Moustache', [((s * .002, .1490, 1.592), (.010, .010), {'Head': 1}), ((s * .026, .1430, 1.588), (.0115, .011), {'Head': 1}), ((s * .050, .1270, 1.580), (.005, .006), {'Head': 1})], 'Hair', 8)
    # Spectacles: two rims and an arm each side.
    ring = [((s * .050 + math.cos(a) * .040, .1475 - abs(math.cos(a)) * .006, 1.660 + math.sin(a) * .037), .0042, {'Head': 1}) for a in [i / 14 * math.tau for i in range(15)]]
    tube('Face_Specs', ring, 'EyeDark', 6, (False, False))
    tube('Face_Specs', [((s * .089, .138, 1.665), .004, {'Head': 1}), ((s * .128, .01, 1.665), .004, {'Head': 1})], 'EyeDark', 6)
tube('Face_Specs', [((-.012, .150, 1.664), .004, {'Head': 1}), ((.012, .150, 1.664), .004, {'Head': 1})], 'EyeDark', 6)
beard = lambda p: (p.x, p.y, min(p.z, -.12 - .30 * max(0, p.y)))
ball('Face_Beard', HC + V((0, .004, -.004)), (.133, .140, .168), 'Head', 'Hair', 20, 12, beard)

# ---------------------------------------------------------------- bat: a blade with a spine, shoulders and a taped grip
G = V((.34, -.12, 0)); B = {'Bat': 1}
loft('BatBlade', [(G + V((0, 0, .255)), .050, .016, B, None, .55), (G + V((0, 0, .268)), .061, .024, B, None, .55), (G + V((0, 0, .36)), .0625, .030, B, None, .6), (G + V((0, 0, .60)), .0615, .026, B, None, .6), (G + V((0, 0, .78)), .059, .022, B, None, .6), (G + V((0, 0, .820)), .040, .020, B, None, .7), (G + V((0, 0, .832)), .021, .019, B)], 'BatWood', 20)
tube('BatGrip', [(G + V((0, 0, .82)), .019, B), (G + V((0, 0, .84)), .0215, B), (G + V((0, 0, .95)), .021, B), (G + V((0, 0, 1.055)), .021, B), (G + V((0, 0, 1.068)), .024, B), (G + V((0, 0, 1.080)), .018, B)], 'BatGrip', 12)

# ---------------------------------------------------------------- posing: absolute bone matrices, solved with two-bone IK
def matrix(a, b, roll=0):
    a, b = V(a), V(b); y = (b - a).normalized(); x = V((1, 0, 0)); x -= y * x.dot(y)
    if x.length < .01: x = V((0, 1, 0)); x -= y * x.dot(y)
    x.normalize(); z = x.cross(y).normalized(); m = Matrix((x, y, z)).transposed().to_4x4()
    if roll: m = m @ Matrix.Rotation(roll, 4, 'Y')
    m.translation = a; return m
REST_M = {n: arm.bones[n].matrix_local.copy() for n in REST}
def ik(a, b, l1, l2, hint):
    a, b = V(a), V(b); axis = b - a; d = max(.0001, min(axis.length, l1 + l2 - .001)); axis.normalize()
    h = V(hint) - a; h -= axis * h.dot(axis)
    if h.length < .0001: h = axis.cross(V((1, 0, 0)))
    h.normalize(); along = (l1 * l1 - l2 * l2 + d * d) / (2 * d); height = max(0, l1 * l1 - along * along) ** .5
    return a + axis * along + h * height
LENS = {n: (V(b) - V(a)).length for n, (a, b, p) in REST.items()}
def rz(v, yaw): return Matrix.Rotation(math.radians(yaw), 3, 'Z') @ V(v)
def pose(body=(0, 0, .88), yaw=72, lean=5, headyaw=0, feet=None, hands=None, bat=None, side=0, nod=0, twist=0, elbows=None, prop=None):
    """body: hip position. lean: forward tilt. side: sideways tilt. twist: shoulders relative to hips. nod: head tilt."""
    hip = V(body); a, b = math.radians(lean), math.radians(side); up = V((math.sin(b), math.sin(a), math.cos(a) * math.cos(b))).normalized()
    waist = hip + up * .15; neck = waist + up * .32; look = V((math.sin(b) * .5, math.sin(a * .35 + math.radians(nod)), 1)).normalized(); head = neck + look * .30
    chest = yaw + twist
    mats = {'Hips': matrix(hip, waist, math.radians(yaw)), 'Spine': matrix(waist, neck, math.radians(chest)), 'Head': matrix(neck, head, math.radians(headyaw))}
    for sd, s in [('L', 1), ('R', -1)]:
        shoulder = neck + rz((s * .21, 0, -.01), chest)
        wrist = V(hands[sd] if hands else (s * .29, .24, .89)); reach = wrist - shoulder; far = LENS['UpperArm' + sd] + LENS['Forearm' + sd] - .004
        if reach.length > far: wrist = shoulder + reach.normalized() * far
        elbow = ik(shoulder, wrist, LENS['UpperArm' + sd], LENS['Forearm' + sd], shoulder + rz(elbows[sd] if elbows else (s * .30, -.30, -.30), chest))
        finger = wrist + ((V(bat[1]).normalized() * .02 + V((0, .025, -.065))) if bat else ((wrist - elbow).normalized() * .055 + V((0, .02, -.02))))
        mats['UpperArm' + sd] = matrix(shoulder, elbow); mats['Forearm' + sd] = matrix(elbow, wrist); mats['Hand' + sd] = matrix(wrist, finger)
        pelvis = hip + rz((s * .11, 0, .01), yaw); foot = feet[sd] if feet else (s * .15, .02, .10, 0)
        ankle = V(foot[:3]); toe = ankle + rz((0, .18, foot[4] if len(foot) > 4 else 0), foot[3])
        knee = ik(pelvis, ankle, LENS['Thigh' + sd], LENS['Calf' + sd], pelvis + rz((0, .8, -.25), foot[3] * .5 + yaw * .5))
        mats['Thigh' + sd] = matrix(pelvis, knee); mats['Calf' + sd] = matrix(knee, ankle); mats['Foot' + sd] = matrix(ankle, toe)
    mats['Bat'] = matrix(bat[0], V(bat[0]) + V(bat[1]).normalized() * .91) if bat else matrix(prop[0], V(prop[0]) + V(prop[1]).normalized() * .91) if prop else REST_M['Bat']
    for n, (a, b, parent) in REST.items():
        local = (mats[parent] @ REST_M[parent].inverted() @ REST_M[n]) if parent else REST_M[n]
        loc, rot, scale = (local.inverted() @ mats[n]).decompose(); p = rig.pose.bones[n]; p.rotation_mode = 'QUATERNION'; p.location = loc; p.rotation_quaternion = rot; p.scale = (1, 1, 1)
def smooth(x): return x * x * (3 - 2 * x)
def blend(a, b, t):
    if isinstance(a, dict): return {k: blend(a[k], b[k], t) for k in a}
    if isinstance(a, (list, tuple)): return tuple(blend(x, y, t) for x, y in zip(a, b))
    return a + (b - a) * t
def keys_at(keys, t, fast=()):
    if t <= keys[0][0]: return keys[0][1]
    for (a, p), (b, q) in zip(keys, keys[1:]):
        if t <= b:
            k = (t - a) / (b - a); return blend(p, q, k * k if b in fast else smooth(k))
    return keys[-1][1]
def mirror(d):
    # Swap left and right, so throwing and bowling are right-handed.
    m = dict(d); flip = lambda p: (-p[0], p[1], p[2], *(-v if i == 0 else v for i, v in enumerate(p[3:])))
    for k in ('hands', 'feet'): m[k] = {'L': flip(d[k]['R']), 'R': flip(d[k]['L'])}
    m['body'] = (-d['body'][0], d['body'][1], d['body'][2])
    for k in ('yaw', 'side', 'twist'):
        if k in d: m[k] = -d[k]
    return m
def over(base, **kw): d = blend(base, base, 0); d.update(kw); return d

# ---------------------------------------------------------------- batting. Contact is at 0.30s in every clip.
def batting(t, kind='Ready'):
    base = {'body': (0, 0, .86), 'yaw': 72, 'lean': 8, 'twist': 0, 'headyaw': 0, 'feet': {'R': (.055, .24, .10, -62), 'L': (-.055, -.23, .10, -65)}, 'grip': (.36, -.08, 1.00), 'direction': (0, -.10, -1)}
    if kind == 'Ready':  # weight shifts and the bat taps the crease
        tap = max(0, math.sin(t * math.tau / 1.2)) ** 3; base['body'] = (0, math.sin(t * math.tau / 2.4) * .012, .86 + math.sin(t * math.tau / 1.2) * .006); base['grip'] = (.36, -.08, 1.00 + tap * .05); base['direction'] = (0, -.10 - tap * .16, -1); d = base
    else:
        back = over(base, body=(0, -.05, .87), yaw=82, twist=10, grip=(.37, -.30, 1.16), direction=(0, -.8, -.6))
        contact = over(base, body=(.055, .10, .83), yaw=57, lean=12, grip=(.34, .15, 1.19), direction=(0, 0, -1), feet={'R': (.07, .46, .10, -45), 'L': (-.055, -.23, .10, -62)})
        follow = over(contact, body=(0, .11, .87), yaw=22, twist=-14, lean=8, grip=(.12, .26, 1.57), direction=(-.32, .82, .47))
        hold = None
        if kind == 'CoverDrive':
            contact.update(body=(.20, .06, .81), yaw=44, grip=(.50, .13, 1.16), direction=(-.30, .04, -.95), feet={'R': (.22, .42, .10, -37), 'L': (-.055, -.23, .10, -62)})
            follow = over(contact, body=(.10, .11, .87), yaw=3, twist=0, grip=(.23, .28, 1.44), direction=(.84, .30, .32))
        elif kind == 'LegGlance':
            contact.update(body=(-.02, .07, .83), yaw=85, grip=(.14, .14, 1.16), direction=(.38, .02, -.925)); follow = over(contact, yaw=100, grip=(.02, .12, 1.43), direction=(-.84, .34, .28))
        elif kind == 'Pull':
            back.update(grip=(.28, -.23, 1.32), direction=(-.4, -.7, -.2)); contact.update(body=(-.02, -.02, .80), yaw=23, lean=5, grip=(-.12, .15, .91), direction=(.90, 0, -.44), feet={'R': (.05, .22, .10, -30), 'L': (-.16, -.28, .10, -60)})
            follow = over(contact, body=(-.01, .015, .87), yaw=-28, twist=-12, grip=(-.11, .13, 1.32), direction=(.9, -.22, .33))
        elif kind == 'Cut':  # back foot across, arms thrown at the ball
            back.update(body=(.06, -.08, .86), yaw=92, grip=(.34, -.26, 1.38), direction=(-.1, -.75, .45)); contact.update(body=(.10, -.06, .79), yaw=84, lean=14, twist=6, grip=(-.02, .05, 1.10), direction=(.72, -.12, -.68), feet={'R': (.03, .20, .10, -70), 'L': (.16, -.24, .10, -88)})
            follow = over(contact, body=(.08, .0, .84), yaw=60, twist=-6, grip=(.14, .22, 1.44), direction=(.10, .55, .62))
        elif kind == 'Loft':
            back.update(grip=(.34, -.25, 1.23), direction=(0, -.9, -.43)); contact.update(grip=(.34, .02, 1.174), direction=(0, .25, -.968), yaw=48); follow = over(contact, body=(0, .15, .91), yaw=12, twist=-10, lean=-4, grip=(.13, .19, 1.58), direction=(-.20, .32, .92)); hold = over(follow, lean=-6, grip=(.08, .10, 1.62), direction=(-.30, -.35, .88))
        elif kind == 'Helicopter':  # whipped from under the ball and swirled overhead
            back.update(body=(-.02, -.08, .84), grip=(.34, -.32, 1.20), direction=(.05, -.95, -.25)); contact.update(body=(.02, .02, .78), grip=(.34, .02, 1.174), direction=(0, .25, -.968), yaw=46, lean=16)
            follow = over(contact, body=(-.02, .08, .90), yaw=4, twist=-20, lean=-8, grip=(.02, .30, 1.60), direction=(-.75, .25, .55)); hold = over(follow, yaw=-10, grip=(.02, .05, 1.74), direction=(.55, -.80, .20))
        elif kind == 'Defend':  # bat and pad together, soft hands
            back.update(grip=(.32, -.18, 1.12), direction=(0, -.45, -.85)); contact.update(body=(.09, .14, .80), lean=20, yaw=60, grip=(.34, .035, 1.185), direction=(0, .10, -.995), feet={'R': (.12, .46, .10, -48), 'L': (-.055, -.23, .10, -62)}); follow = over(contact, grip=(.34, .06, 1.170), direction=(0, .02, -1))
        keys = [(0, base), (.14, back), (.30, contact), (.62, follow)] + ([(.86, hold)] if hold else []) + [(1.12 if not hold else 1.30, base)]
        d = keys_at(keys, t, (.30,))
    direction = V(d['direction']).normalized(); g = V(d['grip']); hands = {'R': g + direction * .055, 'L': g + direction * .15}  # front hand on top
    pose(d['body'], -d['yaw'], d['lean'], 0, d['feet'], hands, (g, direction), twist=-d['twist'], elbows={'R': (-.16, .34, -.30), 'L': (.34, -.06, -.34)})

# ---------------------------------------------------------------- moving, fielding, bowling, celebrating
def gait(t, period, stride, lift, height, lean, arms, bounce, bat=False):
    cycle = t / period * math.tau; feet, hands = {}, {}
    for sd, s in [('L', 1), ('R', -1)]:
        a = cycle + (0 if s == 1 else math.pi); y = math.cos(a) * stride; up = max(0, math.sin(a)) * lift
        feet[sd] = (s * .10, y - .02, .10 + up, 0, -max(0, -math.cos(a + .5)) * .12 * (lift > .1)); swing = -math.cos(a) * arms
        hands[sd] = (s * (.27 - .05 * abs(math.cos(a))), swing + .06, 1.06 + max(0, swing) * .55 + (0 if lift > .1 else -.08))
    tw = math.cos(cycle) * (12 if lift > .1 else 5); b = None
    if bat: hands['L'] = (.27, .10 + math.cos(cycle) * .10, .96); g = V(hands['L']) + V((0, 0, .03)); b = (g + V((0, -.09, .03)), (.05, .93, -.28))
    pose((0, 0, height + math.cos(cycle * 2) * bounce), 0, lean, 0, feet, hands, b, twist=tw)
def field(t, kind):
    if kind == 'Run': return gait(t, .64, .36, .24, .85, 13, .27, .022)
    if kind == 'RunBat': return gait(t, .56, .38, .26, .84, 16, .27, .024, True)
    if kind == 'Walk': return gait(t, .9, .21, .07, .90, 3, .16, .008)
    base = {'body': (0, 0, .76), 'yaw': 0, 'twist': 0, 'lean': 20, 'side': 0, 'nod': -6, 'feet': {'L': (.24, .06, .10, -12), 'R': (-.24, -.03, .10, 12)}, 'hands': {'L': (.20, .34, .72), 'R': (-.20, .34, .72)}}
    stand = over(base, body=(0, 0, .925), lean=2, nod=0, feet={'L': (.13, .03, .10, -10), 'R': (-.13, -.02, .10, 10)}, hands={'L': (.28, .05, .86), 'R': (-.28, .05, .86)})
    if kind == 'Field':
        k = math.sin(t * math.pi); d = over(base, body=(k * .015, 0, .76 + abs(k) * .008))
    elif kind == 'Idle':
        k = math.sin(t / 3 * math.tau); d = over(stand, body=(k * .012, 0, .925 + k * .003), side=k * 1.2, hands={'L': (.225, -.02, 1.02), 'R': (-.225, -.02, 1.02)})
    elif kind == 'Catch':
        reach = over(base, body=(0, .04, .90), lean=4, nod=-10, hands={'L': (.055, .46, 1.36), 'R': (-.055, .46, 1.36)}); close = over(base, body=(0, -.02, .83), lean=6, nod=6, hands={'L': (.045, .22, 1.18), 'R': (-.045, .22, 1.18)})
        d = keys_at([(0, base), (.23, reach), (.46, close), (1, over(close, body=(0, 0, .90)))], t)
    elif kind == 'Gather':
        low = over(base, body=(0, .02, .54), lean=42, hands={'L': (.06, .42, .16), 'R': (-.06, .42, .16)}, nod=-14); d = keys_at([(0, base), (.26, low), (.60, over(base, lean=10, body=(0, 0, .86), hands={'L': (.07, .26, 1.12), 'R': (-.07, .26, 1.12)})), (1, base)], t)
    elif kind == 'Throw':
        load = over(base, body=(0, -.10, .88), yaw=-62, lean=-6, nod=0, feet={'L': (.10, .34, .13, -20), 'R': (-.10, -.26, .10, -70)}, hands={'L': (.12, .48, 1.42), 'R': (-.28, -.42, 1.50)})
        go = over(load, body=(0, .14, .87), yaw=16, lean=18, feet={'L': (.10, .40, .10, -8), 'R': (-.12, -.24, .15, -20)}, hands={'L': (.26, .06, 1.10), 'R': (-.12, .46, 1.66)}); end = over(go, yaw=34, lean=32, feet={'L': (.10, .40, .10, -8), 'R': (-.14, .12, .20, -6)}, hands={'L': (.28, -.04, 1.08), 'R': (.12, .46, .86)})
        d = keys_at([(0, base), (.16, load), (.30, go), (.48, end), (.95, base)], t, (.30,))
    elif kind == 'Dive':  # full stretch along the ground, forwards
        push = over(base, body=(0, .16, .62), lean=46, nod=-24, hands={'L': (.10, .70, .62), 'R': (-.10, .70, .62)}, feet={'L': (.14, -.10, .10, 0), 'R': (-.14, -.24, .12, 0)})
        flat = over(push, body=(0, .42, .20), lean=84, nod=-50, hands={'L': (.09, 1.42, .13), 'R': (-.09, 1.42, .13)}, feet={'L': (.13, -.38, .16, 0), 'R': (-.13, -.36, .20, 0)})
        d = keys_at([(0, base), (.12, push), (.30, flat), (.78, over(flat, body=(0, .46, .19))), (1.15, over(base, body=(0, .30, .56), lean=36)), (1.45, base)], t)
    elif kind == 'Cheer':
        k = abs(math.sin(t * math.pi * 2)); s = math.sin(t * math.pi * 2)
        d = over(stand, body=(0, 0, .84 + k * .22), lean=-3, nod=8, feet={'L': (.14, .02, .10 + k * .15, -10), 'R': (-.14, .0, .10 + k * .15, 10)}, hands={'L': (.24 + s * .04, .08, 1.86 + k * .10), 'R': (-.24 + s * .04, .08, 1.86 + k * .10)})
    elif kind == 'Clap':
        k = abs(math.sin(t * math.pi * 3)); d = over(stand, lean=4, hands={'L': (.035 + k * .13, .30, 1.20 + k * .02), 'R': (-.035 - k * .13, .30, 1.20 + k * .02)})
    elif kind == 'Upset':
        k = smooth(min(1, t / .5)); d = blend(stand, over(stand, lean=12, nod=-20, body=(0, 0, .90), hands={'L': (.115, .06, 1.68), 'R': (-.115, .06, 1.68)}), k)
    elif kind == 'Sit':
        k = math.sin(t / 3 * math.tau); d = over(stand, body=(0, -.16, .50), lean=8 + k, feet={'L': (.13, .26, .10, -8), 'R': (-.13, .24, .10, 8)}, hands={'L': (.14, .20, .62), 'R': (-.14, .20, .62)})
    elif kind == 'Six':
        d = keys_at([(0, stand), (.35, over(stand, lean=-2, hands={'L': (.20, .04, 1.92), 'R': (-.20, .04, 1.92)})), (1.7, over(stand, lean=-2, hands={'L': (.20, .04, 1.92), 'R': (-.20, .04, 1.92)})), (2.1, stand)], t)
    elif kind == 'Four':
        w = math.sin(max(0, t - .3) * math.tau * 1.1); d = keys_at([(0, stand), (.3, over(stand, hands={'L': (.26, .05, .88), 'R': (.05 + w * .30, .42, 1.24)})), (1.8, over(stand, hands={'L': (.26, .05, .88), 'R': (.05 + w * .30, .42, 1.24)})), (2.1, stand)], t)
    elif kind == 'Out':
        up = over(stand, hands={'L': (.26, .05, .88), 'R': (-.20, .20, 1.90)}); d = keys_at([(0, stand), (.45, stand), (.8, up), (1.8, up), (2.1, stand)], t)
    elif kind == 'Wide':
        w = over(stand, hands={'L': (.76, .05, 1.42), 'R': (-.76, .05, 1.42)}); d = keys_at([(0, stand), (.3, w), (1.7, w), (2.1, stand)], t)
    else: d = base
    # Batters keep hold of the bat: raised in triumph, tucked under an arm to clap, dropped in despair.
    hl = d['hands']['L']; prop = {'Cheer': (V(hl) + V((0, .02, .02)), (.22, .05, 1)), 'Clap': ((.27, .16, 1.17), (.05, -.75, -.5)), 'Upset': ((.46, -.25, .06), (.25, 1, 0)), 'Idle': ((.36, .13, .93), (.02, .02, -1))}.get(kind)
    if kind in ('Throw', 'Four', 'Out'): d = mirror(d)
    pose(d['body'], d['yaw'], d['lean'], 0, d['feet'], d['hands'], None, d['side'], d['nod'], d['twist'], prop=prop)
def bowl(t):
    base = {'body': (0, 0, .91), 'yaw': 0, 'lean': 8, 'side': 0, 'feet': {'L': (.11, .12, .10, 0), 'R': (-.11, -.18, .14, 0)}, 'hands': {'L': (.24, .16, 1.06), 'R': (-.24, .12, 1.08)}}
    gather = over(base, body=(0, -.03, 1.00), yaw=-38, lean=-9, feet={'L': (.12, .18, .30, -10), 'R': (-.12, .02, .26, -40)}, hands={'L': (.05, .30, 1.74), 'R': (-.13, .02, 1.42)})
    plant = over(base, body=(0, .10, .92), yaw=-46, lean=-10, side=6, feet={'L': (.10, .52, .10, -6), 'R': (-.12, -.20, .10, -50)}, hands={'L': (.13, .50, 1.66), 'R': (-.20, -.46, 1.30)})
    release = over(base, body=(0, .20, .93), yaw=10, lean=17, side=9, feet={'L': (.10, .48, .10, -4), 'R': (-.12, -.22, .20, -10)}, hands={'L': (.24, .22, 1.10), 'R': (-.08, .40, 1.93)})
    follow = over(base, body=(0, .28, .83), yaw=44, lean=42, feet={'L': (.10, .48, .10, -4), 'R': (-.10, .30, .34, 0)}, hands={'L': (.30, -.10, 1.12), 'R': (.14, .56, .72)})
    d = keys_at([(0, base), (.20, gather), (.44, plant), (.66, release), (.86, follow), (1.3, over(base, body=(0, .12, .90)))], t, (.66,)); d = mirror(d)
    pose(d['body'], d['yaw'], d['lean'], 0, d['feet'], d['hands'], None, d['side'], -d['lean'] * .5)

rig.animation_data_create()
def bake(name, duration, fn):
    act = bpy.data.actions.new(name); rig.animation_data.action = act
    for f in range(round(duration * FPS) + 1):
        fn(f / FPS)
        for p in rig.pose.bones: p.keyframe_insert('location', frame=f); p.keyframe_insert('rotation_quaternion', frame=f)
    track = rig.animation_data.nla_tracks.new(); track.name = name; track.strips.new(name, 0, act); track.mute = True; rig.animation_data.action = None
    for p in rig.pose.bones: p.location = (0, 0, 0); p.rotation_quaternion = (1, 0, 0, 0)
bake('Ready', 2.4, batting)
for name in ['Drive', 'CoverDrive', 'LegGlance', 'Pull', 'Cut', 'Defend']: bake(name, 1.12, lambda t, n=name: batting(t, n))
for name in ['Loft', 'Helicopter']: bake(name, 1.30, lambda t, n=name: batting(t, n))
bake('Bowl', 1.3, bowl)
for name, dur in [('Field', 2), ('Idle', 3), ('Run', .64), ('RunBat', .56), ('Walk', .9), ('Catch', 1), ('Gather', 1), ('Throw', .95), ('Dive', 1.45), ('Cheer', 1), ('Clap', 1 / 1.5), ('Upset', 1.6), ('Sit', 3), ('Six', 2.1), ('Four', 2.1), ('Out', 2.1), ('Wide', 2.1)]: bake(name, dur, lambda t, n=name: field(t, n))
for track in rig.animation_data.nla_tracks: track.mute = False
bpy.context.scene.render.fps = FPS
bpy.ops.object.select_all(action='SELECT')
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT / 'Blender/Gully_Cricket_Players.blend'), compress=True)
glb = os.path.join(tempfile.mkdtemp(), 'players.glb')
bpy.ops.export_scene.gltf(filepath=glb, export_format='GLB', export_animations=True, export_animation_mode='NLA_TRACKS', export_skins=True, export_anim_slide_to_zero=True, export_texcoords=False)
data = open(glb, 'rb').read(); (OUT / 'players.bin').write_bytes(zlib.compress(data, 9))
print('PLAYERS_READY', len(data), len(zlib.compress(data, 9)), [t.name for t in rig.animation_data.nla_tracks], 'GLB', glb)
