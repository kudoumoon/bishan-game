"""Editor-only check. Never run against the actual game project."""
import json
import os
from pathlib import Path
import unreal as ue

root=Path(ue.Paths.convert_relative_path_to_full(ue.Paths.project_dir())).resolve()
if root.name!="SeaCheck" or not (root/"SeaCheck.uproject").exists():
    raise RuntimeError("Use only the separate SeaCheck scratch project.")
out=Path(os.environ['UE_SEA_OUTPUT'])
fbx=Path(os.environ['UE_SEA_INPUT'])/'Joinery.fbx'
world=ue.get_editor_subsystem(ue.UnrealEditorSubsystem).get_editor_world()
actors=ue.get_editor_subsystem(ue.EditorActorSubsystem)
V=ue.Vector
def setp(obj, **props):
    for k,v in props.items():
        obj.set_editor_property(k,v)
    return obj
def execute(s):
    ue.SystemLibrary.execute_console_command(world,s)
execute('Interchange.FeatureFlags.Import.FBX 0')
execute('r.TextureStreaming 0')
execute('r.ScreenPercentage 100')
execute('r.EyeAdaptationQuality 0')
execute('r.AntiAliasingMethod 1')
report={'version':ue.SystemLibrary.get_engine_version(),'parts':{}}
opt=setp(ue.FbxImportUI(),import_mesh=True,import_as_skeletal=False,
    mesh_type_to_import=ue.FBXImportType.FBXIT_STATIC_MESH,
    import_materials=True,import_textures=False,import_animations=False,
    automated_import_should_detect_type=False)
setp(opt.static_mesh_import_data,combine_meshes=False,auto_generate_collision=False,
     generate_lightmap_u_vs=False,transform_vertex_to_absolute=True,convert_scene=True)
task=setp(ue.AssetImportTask(),filename=str(fbx),destination_path='/Game/Inspection',
          replace_existing=True,automated=True,save=True,options=opt)
ue.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])
assets=task.get_objects()
meshes=[m for m in assets if isinstance(m,ue.StaticMesh)]
ue.log("SEA_MESHES "+str([m.get_name() for m in meshes]))
if len(meshes)!=9: raise RuntimeError("Expected nine separate Maya pieces")
def place(mesh):
    actor=actors.spawn_actor_from_class(ue.StaticMeshActor,V(0,0,0))
    comp=actor.get_component_by_class(ue.StaticMeshComponent)
    comp.set_mobility(ue.ComponentMobility.MOVABLE)
    comp.set_static_mesh(mesh)
    return actor
pieces={}
for m in meshes:
    pieces[m.get_name()]=place(m)
    box=m.get_bounding_box()
    def coords(v):return [round(x,3) for x in (v.x,v.y,v.z)]
    report['parts'][m.get_name()]={'min':coords(box.min),'max':coords(box.max),
        'materials':[str(v.material_slot_name) for v in m.get_editor_property('static_materials')]}
(out/'engine-import.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
ue.log("SEA_IMPORT_OK "+str(report['parts']))
# Position relative to the actual imported axes rather than assuming FBX handedness.
def mid(s):
    box=next(v for k,v in report['parts'].items() if k.endswith(s))
    return [(a+b)/2 for a,b in zip(box['min'],box['max'])]
cx,cy,_=mid('MortiseLeg')
bx,by,_=mid('Knot')
plane=place(ue.load_asset('/Engine/BasicShapes/Cube.Cube'))
plane.set_actor_scale3d(V(48,48,.1))
plane.set_actor_location(V(0,0,-5.05),False,False)
def color_mat(name,values):
    lib=ue.MaterialEditingLibrary
    path='/Game/Inspection/'+name
    mat=ue.load_asset(path) if ue.EditorAssetLibrary.does_asset_exist(path) else ue.AssetToolsHelpers.get_asset_tools().create_asset(name,'/Game/Inspection',ue.Material,ue.MaterialFactoryNew())
    lib.delete_all_material_expressions(mat)
    expr=lib.create_material_expression(mat,ue.MaterialExpressionConstant3Vector,-365,-40)
    expr.set_editor_property("constant",ue.LinearColor(*values))
    lib.connect_material_property(expr,'',ue.MaterialProperty.MP_BASE_COLOR)
    lib.connect_material_property(expr,'',ue.MaterialProperty.MP_EMISSIVE_COLOR)
    lib.recompile_material(mat)
    return mat
plane.static_mesh_component.set_material(0,color_mat('SeaFloor',(.019,.119,.14,1.0)))
def point(x,y,z):
    front=1 if (by if abs(by)>abs(bx) else bx)>0 else -1
    return V(x*(1 if cx>0 else -1),y*front,z) if abs(by)>abs(bx) else V(y*front,x*(1 if cy>0 else -1),z)
target=V(0,0,15.3)
for i,(pos,rgb,power) in enumerate([
    ((-46,66,82),(1.,.86,.67,1.),5.2),
    ((-73,39,13),(.76,.88,1.,1.),4.0),
    ((12,65,1),(.85,.93,1.,1.),1.9),
    ((52,-45,39),(1.,.72,.47,1.),3.5),
    ((-40,-30,-25),(.54,.8,1.,1.),1.25)]):
    loc=point(*pos)
    rot=ue.MathLibrary.find_look_at_rotation(loc,target)
    lamp=actors.spawn_actor_from_class(ue.DirectionalLight,loc,rot)
    light=lamp.get_component_by_class(ue.DirectionalLightComponent)
    light.set_mobility(ue.ComponentMobility.MOVABLE)
    lamp.set_actor_rotation(rot,False)
    light.set_specular_scale(.054 if i else .25)
    light.set_intensity(power)
    light.set_light_color(ue.LinearColor(*rgb))
    light.set_cast_shadows(i==0)
def capture(name,loc,aim,fov):
    angle=ue.MathLibrary.find_look_at_rotation(loc,aim)
    cam=actors.spawn_actor_from_class(ue.SceneCapture2D,loc,angle)
    view=cam.get_component_by_class(ue.SceneCaptureComponent2D)
    rt=ue.RenderingLibrary.create_render_target2d(world,1280,720,ue.TextureRenderTargetFormat.RTF_RGBA8)
    setp(view,capture_every_frame=False,capture_on_movement=False,fov_angle=fov,
         capture_source=ue.SceneCaptureSource.SCS_FINAL_COLOR_LDR,texture_target=rt)
    execute('Editor.AsyncAssetCompilationFinishAll')
    if hasattr(ue, 'AutomationLibrary') and hasattr(ue.AutomationLibrary,'finish_loading_before_screenshot'):
        ue.AutomationLibrary.finish_loading_before_screenshot()
    view.capture_scene()
    ue.RenderingLibrary.export_render_target(world,rt,str(out),name+'.png')
    ue.log('SEA_RENDERED '+name)
capture("UEProof",point(-64,116,55),target,36.)
capture("UEJoinery",point(-20,40,25),point(10,8,14),40.)
