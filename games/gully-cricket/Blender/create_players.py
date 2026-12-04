"""Original stylized cricket rig. Frame-baked analytic IK, paired grips and planted feet."""
import bpy, math, os
from pathlib import Path
from mathutils import Vector, Matrix
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
ROOT=Path(__file__).resolve().parents[1]
OUT=str(ROOT/'public/assets')
os.makedirs(OUT,exist_ok=True)
FPS=30
V=lambda x:Vector(x)
def material(n,c):
 m=bpy.data.materials.new(n);m.diffuse_color=(*c,1);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Roughness'].default_value=.82
 return m
skin=material('Skin',(.43,.23,.12));shirt=material('Jersey',(.035,.24,.49));pants=material('Trousers',(.045,.07,.11));shoe=material('Shoes',(.72,.71,.61));hair=material('Hair',(.025,.018,.012));eye=material('Eyes',(.012,.01,.008));wood=material('Bat wood',(.65,.40,.16));grip=material('Bat grip',(.045,.065,.055));piping=material('Shirt piping',(.82,.72,.35))
# Rest landmarks. World-space targets below are converted to local pose transforms.
REST={
'Hips':((0,0,.93),(0,0,1.08),None),
'Spine':((0,0,1.08),(0,0,1.40),'Hips'),
'Head':((0,0,1.40),(0,0,1.70),'Spine'),
'Bat':((.34,-.12,1.06),(.34,-.12,.15),None)}
for side,s in [('L',1),('R',-1)]:
 REST['UpperArm'+side]=((s*.21,0,1.39),(s*.285,.015,1.10),'Spine')
 REST['Forearm'+side]=((s*.285,.015,1.10),(s*.24,.14,.84),'UpperArm'+side)
 REST['Hand'+side]=((s*.24,.14,.84),(s*.24,.17,.77),'Forearm'+side)
 REST['Thigh'+side]=((s*.11,0,.94),(s*.12,.015,.52),'Hips')
 REST['Calf'+side]=((s*.12,.015,.52),(s*.12,0,.10),'Thigh'+side)
 REST['Foot'+side]=((s*.12,0,.10),(s*.12,.18,.10),'Calf'+side)
arm=bpy.data.armatures.new('Cricket Skeleton');rig=bpy.data.objects.new('CricketPlayer',arm);bpy.context.collection.objects.link(rig);bpy.context.view_layer.objects.active=rig;rig.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
for n,(a,b,p)in REST.items():
 bone=arm.edit_bones.new(n);bone.head=a;bone.tail=b
 if p:bone.parent=arm.edit_bones[p]
bpy.ops.object.mode_set(mode='OBJECT');rig.select_set(False)
def bind(o,bone,mat):
 o.data.materials.append(mat);g=o.vertex_groups.new(name=bone);g.add(list(range(len(o.data.vertices))),1,'REPLACE');m=o.modifiers.new('Cricket skeleton','ARMATURE');m.object=rig;o.parent=rig
 for p in o.data.polygons:p.use_smooth=True
 return o
def ell(n,loc,scale,bone,mat):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=10,radius=1,location=loc);o=bpy.context.object;o.name=n;o.scale=scale;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);return bind(o,bone,mat)
def limb(n,a,b,r,bone,mat):
 a,b=V(a),V(b);bpy.ops.mesh.primitive_cone_add(vertices=14,radius1=r*.86,radius2=r,depth=(b-a).length,location=(a+b)/2);o=bpy.context.object;o.name=n;o.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler();bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);return bind(o,bone,mat)
def box(n,loc,size,bone,mat):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=n;o.dimensions=size;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);be=o.modifiers.new('Soft edges','BEVEL');be.width=.025;be.segments=3;bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier=be.name);return bind(o,bone,mat)
ell('Jersey torso',(0,0,1.23),(.205,.115,.225),'Spine',shirt)
ell('Shorts',(0,0,.96),(.175,.12,.13),'Hips',pants)
ell('Neck',(0,0,1.46),(.062,.062,.085),'Head',skin)
ell('Face',(0,.01,1.60),(.103,.095,.135),'Head',skin)
ell('Hair',(0,-.01,1.68),(.108,.095,.065),'Head',hair)
ell('Nose',(0,.106,1.60),(.022,.029,.028),'Head',skin)
for s in [-1,1]:
 ell('Eye',(s*.038,.095,1.635),(.011,.008,.012),'Head',eye)
 ell('Ear',(s*.105,.008,1.61),(.019,.025,.032),'Head',skin)
box('Jersey chest stripe',(0,.109,1.31),(.28,.015,.025),'Spine',piping)
for side,s in [('L',1),('R',-1)]:
 for part,r,m in [('UpperArm',.064,shirt),('Forearm',.041,skin),('Thigh',.079,pants),('Calf',.052,skin)]:
  a,b,_=REST[part+side];limb(part+side+' mesh',a,b,r,part+side,m)
 ell('Elbow'+side,REST['Forearm'+side][0],(.044,.044,.044),'Forearm'+side,skin)
 ell('Knee'+side,REST['Calf'+side][0],(.057,.057,.057),'Calf'+side,skin)
 ell('HandMesh'+side,(s*.24,.155,.80),(.04,.045,.056),'Hand'+side,skin)
 ell('Shoe'+side,(s*.12,.075,.075),(.074,.14,.065),'Foot'+side,shoe)
 box('Sole'+side,(s*.12,.075,.036),(.13,.245,.025),'Foot'+side,piping)
box('BatBlade',(.34,-.12,.54),(.125,.055,.57),'Bat',wood)
limb('BatGrip',(.34,-.12,.87),(.34,-.12,1.06),.022,'Bat',grip)
# Build absolute segment matrices: solving elbows/knees in world space keeps grips and feet fixed.
def matrix(a,b,roll=0):
 a,b=V(a),V(b);y=(b-a).normalized();x=V((1,0,0));x-=y*x.dot(y)
 if x.length<.01:x=V((0,1,0));x-=y*x.dot(y)
 x.normalize();z=x.cross(y).normalized();m=Matrix((x,y,z)).transposed().to_4x4()
 if roll:m=m@Matrix.Rotation(roll,4,'Y')
 m.translation=a;return m
REST_M={n:arm.bones[n].matrix_local.copy() for n in REST}
def ik(a,b,l1,l2,hint):
 a,b=V(a),V(b);axis=b-a;d=max(.0001,min(axis.length,l1+l2-.001));axis.normalize()
 h=V(hint)-a;h-=axis*h.dot(axis)
 if h.length<.0001:h=axis.cross(V((1,0,0)))
 h.normalize();along=(l1*l1-l2*l2+d*d)/(2*d);height=max(0,l1*l1-along*along)**.5
 return a+axis*along+h*height
LENS={n:(V(b)-V(a)).length for n,(a,b,p)in REST.items()}
def rz(v,yaw):return Matrix.Rotation(math.radians(yaw),3,'Z')@V(v)
def pose(body=(0,0,.88),yaw=72,lean=5,headyaw=0,feet=None,hands=None,bat=None):
 hip=V(body);lean=math.radians(lean);up=V((0,math.sin(lean),math.cos(lean)))
 waist=hip+up*.15;neck=waist+up*.32;head=neck+V((0,0,.30))
 mats={'Hips':matrix(hip,waist,math.radians(yaw)),'Spine':matrix(waist,neck,math.radians(yaw)),'Head':matrix(neck,head,math.radians(headyaw))}
 # Head keeps looking down the lane while shoulders are side-on.
 for side,s in [('L',1),('R',-1)]:
  shoulder=neck+rz((s*.21,0,-.01),yaw)
  wrist=V(hands[side] if hands else (s*.29,.24,.89))
  elbow=ik(shoulder,wrist,LENS['UpperArm'+side],LENS['Forearm'+side],shoulder+rz((s*.30,-.30,-.30),yaw))
  finger=wrist+V((0,.025,-.065))
  mats['UpperArm'+side]=matrix(shoulder,elbow);mats['Forearm'+side]=matrix(elbow,wrist);mats['Hand'+side]=matrix(wrist,finger)
  pelvis=hip+rz((s*.11,0,.01),yaw)
  foot=feet[side] if feet else (s*.15,.02,.10,0)
  ankle=V(foot[:3]);toe=ankle+rz((0,.18,0),foot[3]);knee=ik(pelvis,ankle,LENS['Thigh'+side],LENS['Calf'+side],pelvis+rz((0,.8,-.25),yaw))
  mats['Thigh'+side]=matrix(pelvis,knee);mats['Calf'+side]=matrix(knee,ankle);mats['Foot'+side]=matrix(ankle,toe)
 if bat:mats['Bat']=matrix(bat[0],V(bat[0])+V(bat[1]).normalized()*.91)
 else:mats['Bat']=REST_M['Bat']
 # Compute local channels directly from posed parent matrices, without constraint evaluation lag.
 for n,(a,b,parent)in REST.items():
  local=(mats[parent]@REST_M[parent].inverted()@REST_M[n]) if parent else REST_M[n]
  basis=local.inverted()@mats[n];loc,rot,scale=basis.decompose();p=rig.pose.bones[n];p.rotation_mode='QUATERNION';p.location=loc;p.rotation_quaternion=rot;p.scale=(1,1,1)
 return mats

def smooth(x):return x*x*(3-2*x)
def blend(a,b,t):
 if isinstance(a,dict):return{k:blend(a[k],b[k],t)for k in a}
 if isinstance(a,(list,tuple)):return tuple(blend(x,y,t)for x,y in zip(a,b))
 return a+(b-a)*t
def keys_at(keys,t):
 if t<=keys[0][0]:return keys[0][1]
 for (a,p),(b,q)in zip(keys,keys[1:]):
  if t<=b:return blend(p,q,smooth((t-a)/(b-a)))
 return keys[-1][1]

def batting(t,kind='Ready'):
 # Every shot has a distinct foot placement, bat plane and follow-through.
 base={'body':(0,0,.86),'yaw':72,'lean':6,'feet':{'L':(.055,.24,.10,-62),'R':(-.055,-.23,.10,-65)},'grip':(.26,-.12,1.03),'direction':(0,-.10,-1),'roll':0}
 if kind=='Ready':
  base['body']=(0,0,.86+math.sin(t*math.tau/2.4)*.006)
  base['grip']=(.26,-.12,1.03+math.sin(t*math.tau/1.2)*.008)
  d=base
 else:
  back=blend(base,base,0);back.update(body=(0,-.045,.87),yaw=82,grip=(.37,-.30,1.16),direction=(0,-.8,-.6))
  contact=blend(base,base,0);contact.update(body=(.055,.10,.83),yaw=57,lean=10,grip=(.34,.15,1.19),direction=(0,0,-1),feet={'L':(.07,.46,.10,-45),'R':(-.055,-.23,.10,-62)})
  follow=blend(contact,contact,0);follow.update(body=(0,.11,.87),yaw=22,lean=8,grip=(.12,.26,1.57),direction=(-.32,.82,.47))
  if kind=='CoverDrive':
   contact.update(body=(.20,.06,.81),yaw=44,grip=(.50,.13,1.16),direction=(-.30,.04,-.95),feet={'L':(.22,.42,.10,-37),'R':(-.055,-.23,.10,-62)})
   follow.update(body=(.10,.11,.87),yaw=3,grip=(.23,.28,1.44),direction=(.84,.30,.32))
  elif kind=='LegGlance':
   contact.update(body=(-.02,.07,.83),yaw=85,grip=(.14,.14,1.16),direction=(.38,.02,-.925))
   follow.update(yaw=100,grip=(.02,.12,1.43),direction=(-.84,.34,.28))
  elif kind=='Pull':
   back.update(grip=(.28,-.23,1.32),direction=(-.4,-.7,-.2))
   contact.update(body=(-.02,-.02,.80),yaw=23,lean=5,grip=(-.12,.15,.91),direction=(.90,0,-.44),feet={'L':(.05,.22,.10,-30),'R':(-.16,-.28,.10,-60)})
   follow.update(body=(-.01,.015,.87),yaw=-28,grip=(-.11,.13,1.32),direction=(.9,-.22,.33))
  elif kind=='Loft':
   back.update(grip=(.34,-.25,1.23),direction=(0,-.9,-.43))
   contact.update(grip=(.34,.02,1.174),direction=(0,.25,-.968),yaw=48)
   follow.update(body=(0,.15,.91),yaw=12,lean=-2,grip=(.13,.19,1.58),direction=(-.20,.32,.92))
  # Contact at 0.30s for all clips; prepare, plant, strike, follow, settle.
  d=keys_at([(0,base),(.14,back),(.30,contact),(.65,follow),(1.12,base)],t)
 direction=V(d['direction']).normalized();g=V(d['grip']);hands={'L':g+direction*.055,'R':g+direction*.15}
 return pose(d['body'],-d['yaw'],d['lean'],0,d['feet'],hands,(g,direction))

def field(t,kind):
 if kind=='Run':
  cycle=t/.64*math.tau;feet={};hands={}
  for side,s in [('L',1),('R',-1)]:
   a=cycle+(0 if s==1 else math.pi);feet[side]=(s*.12,math.cos(a)*.32,.10+max(0,math.sin(a))*.19,0)
   hands[side]=(s*.24,-math.cos(a)*.23,1.05+math.sin(a)*.035)
  return pose((0,0,.84+math.cos(cycle*2)*.018),0,10,0,feet,hands)
 if kind=='Walk':
  cycle=t/.9*math.tau;feet={};hands={}
  for side,s in [('L',1),('R',-1)]:
   a=cycle+(0 if s==1 else math.pi);feet[side]=(s*.12,math.cos(a)*.20,.10+max(0,math.sin(a))*.07,0);hands[side]=(s*.24,-math.cos(a)*.15,.99)
  return pose((0,0,.90+math.cos(cycle*2)*.008),0,3,0,feet,hands)
 base={'body':(0,0,.77),'lean':14,'hands':{'L':(.22,.29,.80),'R':(-.22,.29,.80)}}
 if kind=='Catch':
  reach={'body':(0,.04,.89),'lean':8,'hands':{'L':(.055,.52,1.25),'R':(-.055,.52,1.25)}}
  close={'body':(0,0,.84),'lean':8,'hands':{'L':(.04,.25,1.18),'R':(-.04,.25,1.18)}}
  d=keys_at([(0,base),(.23,reach),(.48,close),(1,base)],t)
 elif kind=='Gather':
  low={'body':(0,.02,.55),'lean':35,'hands':{'L':(.06,.40,.18),'R':(-.06,.40,.18)}}
  d=keys_at([(0,base),(.35,low),(.68,base),(1,base)],t)
 else:d=base;d['body']=(0,0,.77+math.sin(t*math.pi)*.005)
 return pose(d['body'],0,d['lean'],0,{'L':(.23,.06,.10,-8),'R':(-.23,-.03,.10,8)},d['hands'])

def bowl(t):
 base={'body':(0,0,.93),'yaw':0,'lean':3,'feet':{'L':(.12,.10,.10,0),'R':(-.12,-.16,.10,0)},'hands':{'L':(.23,.12,1.0),'R':(-.23,.15,1.05)}}
 gather={'body':(0,-.03,.94),'yaw':-18,'lean':-8,'feet':{'L':(.12,.05,.10,0),'R':(-.12,.02,.34,0)},'hands':{'L':(.05,.26,1.62),'R':(-.15,-.22,1.65)}}
 plant={'body':(0,.10,.90),'yaw':-22,'lean':-5,'feet':{'L':(.12,.45,.10,0),'R':(-.12,-.20,.17,0)},'hands':{'L':(.12,.42,1.74),'R':(-.17,-.03,1.90)}}
 release={'body':(0,.16,.93),'yaw':14,'lean':17,'feet':{'L':(.12,.45,.10,0),'R':(-.12,-.17,.23,0)},'hands':{'L':(.19,.31,1.12),'R':(-.10,.40,1.88)}}
 follow={'body':(0,.22,.84),'yaw':30,'lean':32,'feet':{'L':(.12,.45,.10,0),'R':(-.13,.30,.26,0)},'hands':{'L':(.25,.23,1.03),'R':(-.06,.54,.83)}}
 d=keys_at([(0,base),(.20,gather),(.44,plant),(.66,release),(.90,follow),(1.3,base)],t)
 return pose(d['body'],d['yaw'],d['lean'],0,d['feet'],d['hands'])
rig.animation_data_create()
def bake(name,duration,fn):
 act=bpy.data.actions.new(name);rig.animation_data.action=act
 for f in range(round(duration*FPS)+1):
  t=f/FPS;fn(t)
  for p in rig.pose.bones:
   p.keyframe_insert('location',frame=f);p.keyframe_insert('rotation_quaternion',frame=f)
 track=rig.animation_data.nla_tracks.new();track.name=name;track.strips.new(name,0,act);track.mute=True;rig.animation_data.action=None
 for p in rig.pose.bones:p.location=(0,0,0);p.rotation_quaternion=(1,0,0,0)
bake('Ready',2.4,lambda t:batting(t))
for name in ['Drive','CoverDrive','LegGlance','Pull','Loft']:bake(name,1.12,lambda t,n=name:batting(t,n))
bake('Bowl',1.3,bowl)
for name,dur in [('Field',2),('Run',.64),('Walk',.9),('Catch',1),('Gather',1)]:bake(name,dur,lambda t,n=name:field(t,n))
# Exporter isolates NLA tracks; unmute for discovery, then restore after export.
for track in rig.animation_data.nla_tracks:track.mute=False
bpy.context.scene.render.fps=FPS
bpy.ops.object.select_all(action='SELECT')
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'Blender/Gully_Cricket_Players.blend'))
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT,'players.glb'),export_format='GLB',export_animations=True,export_animation_mode='NLA_TRACKS',export_skins=True,export_anim_slide_to_zero=True)
print('PLAYERS_READY',list(bpy.data.actions.keys()))
