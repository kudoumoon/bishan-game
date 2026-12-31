"""Run in a fresh mayapy process. Outputs a standalone look-development test, in cm."""
import json
import math
import re
import sys
from pathlib import Path
import maya.standalone

OUT = Path(sys.argv[1]).resolve()
OUT.mkdir(exist_ok=True, parents=True)
maya.standalone.initialize()
from maya import cmds as c, mel

c.file(new=True, force=True)
c.currentUnit(linear="cm")
c.loadPlugin("fbxmaya")
slots = {}
parts = []
def material(name, color, gloss=0.10):
    node = c.shadingNode("blinn", asShader=True, name=name)
    sg = c.sets(renderable=True, noSurfaceShader=True, empty=True, name=name+"SG")
    c.connectAttr(node+".outColor", sg+".surfaceShader")
    c.setAttr(node+".color", *color, type="double3")
    c.setAttr(node+".eccentricity", 0.49)
    c.setAttr(node+".specularColor", gloss, gloss*.92, gloss*.8, type="double3")
    c.setAttr(node+".reflectivity", 0)
    slots[name] = sg
material("Walnut", (.30,.081,.035))
material("Amber", (.57,.208,.07))
material("Inlay", (.97,.57,.127),.4)
material("Cord", (.78,.032,.011))
material("Peg", (.043,.233,.23))
material("Studio", (.022,.108,.13),0)

def place(item, loc, slot, rot=(0,0,0)):
    c.xform(item, ws=True, translation=loc, rotation=rot)
    c.sets(item, edit=True, forceElement=slots[slot])
    return item

def block(n, size, loc, slot="Walnut", bevel=.09, rot=(0,0,0)):
    item = c.polyCube(name=n,w=size[0],h=size[1],d=size[2],ch=False)[0]
    if bevel:
        c.polyBevel3(item, offset=bevel, segments=3, offsetAsFraction=False,
                     autoFit=True, smoothingAngle=32, ch=False)
    return place(item, loc, slot, rot)

def group(n, meshes):
    obj=c.polyUnite(meshes, name=n, ch=False, mergeUVSets=1)[0] if len(meshes)>1 else c.rename(meshes[0],n)
    c.xform(obj, centerPivots=True)
    c.delete(obj, constructionHistory=True)
    parts.append(obj)
    return obj

def dot(loc, scale, name="petal", slot="Inlay"):
    a=c.polySphere(n=name,r=1,sx=12,sy=8,ch=False)[0]
    c.scale(*scale,a)
    return place(a,loc,slot)

def half_flower(x,y,z,direction):
    return [dot((x+direction*.24,y+dy,z),(.32,.59,.10)) for dy in (-.67,.67)]+[
        dot((x+.83*direction,y,z),(.66,.34,.10)),dot((x,y,z+.1),(.18,.18,.08))]

# A simple four-legged study with a real, open rectangular mortise on the right.
group("SM_Seat", [block("top",(50,3.5,27),(0,29.75,0),"Amber",.42),
                  block("lip",(48.4,.42,25.7),(0,28,0),"Inlay",.095),
                  block("skirt",(46.8,2.4,24.6),(0,26.74,0),"Walnut",.24)])
for index, (x,z) in enumerate([(-19,-9),(19,-9),(-19,9)]):
    group("SM_Leg%d"%index,[block("leg",(5.6,27.9,5.6),(x,13.95,z),"Walnut",.21),
                           block("ankle",(5.74,.41,5.74),(x,2.2,z),"Inlay",.065)])
# Four pieces of timber leave a 3.2 x 2.8 cm opening along the X axis.
foot=[block("heel",(5.6,10.6,5.6),(19,5.3,9),"Walnut",.12),
      block("upper",(5.6,14.5,5.6),(19,20.65,9),"Walnut",.12),
      block("ankle",(5.74,.41,5.74),(19,2.2,9),"Inlay",.065)]
for z in [6.8,11.2]:
    foot.append(block("cheek",(5.6,2.8,1.2),(19,12,z),"Walnut",.045))
foot.extend(half_flower(16.51,12,11.81,1))
group("SM_MortiseLeg",foot)
group("SM_Rails",[block("rearRail",(35,3.65,3.55),(0,12,-9),"Amber",.17),
                  block("leftRail",(3.45,3.55,14),(-19,16,0),"Amber",.13),
                  block("rightRail",(3.45,3.55,14),(19,16,0),"Amber",.13)])
beam=[block("crossBeam",(24,4,4.8),(-4,12,9),"Amber",.15),
      block("tenon",(3.6,2.55,2.92),(9.8,12,9),"Amber",.09)]
beam.extend(half_flower(7.69,12,11.4,-1))
bar=group("SM_LooseTenon",beam)
c.xform(bar,ws=True,pivots=(8,12,9))
peg=group("SM_Pin",[block("pin",(1.28,5.4,1.32),(13.95,17.1,9),"Peg",.06),
                     block("pinHead",(2.12,.88,2.17),(13.95,19.97,9),"Inlay",.09)])
c.xform(peg,ws=True,pivots=(13.95,14.4,9))
knot=[]
for i in range(3):
    knot.append(block("loop",(.45,4.38,5.17),(1.65+i*.53,12,9),"Cord",.185,(0,0,5-i*5)))
knot.append(dot((2.11,12.2,11.63),(.84,.62,.47),"knot","Cord"))
for k in range(2):
    points=[]
    for i in range(29):
        t=i/28
        x=2.09-(7.8+2.5*k)*t
        y=12.26+(.77+1.58*k)*math.sin(5.6*t+k*.6)*t+.61*k*t
        z=11.9+1.9*t+.54*math.sin(7*t)
        points.append((x,y,z))
    strip=c.polyCylinder(n="Tassel",r=.185,h=28,sx=10,sy=28,sz=1,ch=False)[0]
    for vertex in c.ls(strip+".vtx[*]",flatten=True):
        a,b,d=c.pointPosition(vertex,local=True)
        j=max(0,min(28,round(b+14)))
        x,y,z=points[j]
        factor=1-.4*j/28
        c.xform(vertex,os=True,t=(x,y+a*factor,z+d*factor))
    c.sets(strip,edit=True,forceElement=slots['Cord'])
    knot.append(strip)
group("SM_Knot",knot)
report={"version":c.about(version=True),"unit":c.currentUnit(q=True,linear=True),
        "parts":parts,"triangles":c.polyEvaluate(parts,triangle=True),
        "bounds":[round(b,3) for b in c.exactWorldBoundingBox(parts)]}
print("SEA_MAYA",report,flush=True)
c.select(parts,r=True)
mel.eval('FBXResetExport; FBXExportEmbeddedTextures -v false; FBXExportSmoothingGroups -v true; FBXExportInAscii -v true; FBXExportUpAxis y;')
mel.eval('FBXExport -f "'+(OUT/"Joinery.fbx").as_posix()+'" -s;')
# Replace machine-specific FBX document URLs before testing the interchange file.
fbx=OUT/"Joinery.fbx"
data=fbx.read_bytes()
if not data.startswith(b'; FBX'):
    raise RuntimeError("ASCII FBX expected")
data=re.sub(rb'"[a-zA-Z]:[\\/][^"\n\r]*"',lambda m: b'"Joinery.fbx"' if m[0].lower().endswith(b'.fbx"') else b'"."',data)
fbx.write_bytes(data)
# Render helpers are deliberately excluded from the FBX.
block("StudioGround",(3400,.3,3400),(0,-.19,0),"Studio",0)
def aim(node, xyz):
    target=c.spaceLocator()[0]
    c.xform(target,ws=True,t=xyz)
    c.delete(c.aimConstraint(target,node,aimVector=(0,0,-1),upVector=(0,1,0),
                             worldUpType="vector",worldUpVector=(0,1,0)))
    c.delete(target)
cam,shape=c.camera(name="Inspection",focalLength=54,nearClipPlane=.1,farClipPlane=1000)
c.xform(cam,ws=True,t=(-64,59,121))
aim(cam,(0,15.5,0))
c.setAttr(shape+".renderable",1)
c.setAttr("perspShape.renderable",0)
for i,(pos,color,strength) in enumerate([
    ((-54,78,68),(1,.86,.73),1.04),
    ((64,19,73),(.62,.87,1),.65),
    ((44,44,-47),(1,.70,.36),1.05)]):
    light=c.directionalLight(intensity=strength,rgb=color)
    xf=c.listRelatives(light,parent=True)[0]
    c.xform(xf,ws=True,t=pos)
    aim(xf,(0,10,0))
    c.setAttr(light+".useRayTraceShadows",int(i==0))
    if not i:
        c.setAttr(light+".shadowRays",16)
        c.setAttr(light+".lightAngle",8)
fill=c.ambientLight(intensity=.51,rgb=(.84,.86,1))
c.setAttr(fill+".ambientShade",0)
c.setAttr(fill+".useRayTraceShadows",0)
c.setAttr("defaultRenderGlobals.currentRenderer","mayaSoftware",type="string")
c.setAttr("defaultRenderGlobals.imageFormat",32)
c.setAttr("defaultRenderQuality.enableRaytracing",1)
c.setAttr("defaultRenderQuality.edgeAntiAliasing",0)
c.setAttr("defaultResolution.width",1280)
c.setAttr("defaultResolution.height",720)
c.setAttr("defaultResolution.deviceAspectRatio",16/9)
c.select(clear=True)
c.file(rename=str(OUT/"Joinery.ma"))
c.file(save=True,type="mayaAscii",force=True)
# Verify that the actual FBX reopens, not just that an output path exists.
c.file(new=True,force=True)
mel.eval('FBXImport -f "'+(OUT/"Joinery.fbx").as_posix()+'";')
shapes=c.ls(type="mesh",noIntermediate=True)
report['roundtrip']={"meshes":len(shapes),"triangles":c.polyEvaluate(shapes,triangle=True),
                     "bounds":[round(b,3) for b in c.exactWorldBoundingBox(shapes)]}
assert len(shapes)==len(parts) and report['roundtrip']['triangles']==report['triangles']
assert report['roundtrip']['bounds']==report['bounds']
(OUT/"maya-report.json").write_text(json.dumps(report,indent=2),encoding="utf-8")
print("SEA_REIMPORT",report['roundtrip'],flush=True)
maya.standalone.uninitialize()
