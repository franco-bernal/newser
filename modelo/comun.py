import bpy,math
from mathutils import Vector
P='/srv/taller3d/descargas/bases/hbm/human-base-meshes-bundle-v1.4.1/human_base_meshes_bundle.blend'
def limpia(): bpy.ops.wm.read_factory_settings(use_empty=True)
def trae(*pref):
    with bpy.data.libraries.load(P) as (a,b): b.objects=[o for o in a.objects if any(o==p or o.startswith(p+'.') for p in pref)]
    for o in b.objects: bpy.context.scene.collection.objects.link(o)
    return {o.name:o for o in b.objects}
def mat(n,c,r=.5,sss=0,spec=.5):
    m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=r
    b.inputs['Subsurface Weight'].default_value=sss; b.inputs['Subsurface Radius'].default_value=(1,.35,.2); b.inputs['Subsurface Scale'].default_value=.006
    b.inputs['Specular IOR Level'].default_value=spec
    return m
def luz(n,loc,tgt,e,s,c=(1,1,1)):
    d=bpy.data.lights.new(n,'AREA'); d.energy=e; d.size=s; d.color=c; o=bpy.data.objects.new(n,d); o.location=loc
    o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); bpy.context.scene.collection.objects.link(o)
def estudio(z,k=1):
    s=bpy.context.scene; w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.045,.055,.08,1); w.node_tree.nodes['Background'].inputs[1].default_value=1
    luz('k',(-1.6*k,-2.2*k,z+1.3*k),(0,0,z),70*k*k,1.0*k,(1,.95,.9)); luz('f',(2.2*k,-1.8*k,z+.2*k),(0,0,z),18*k*k,1.6*k,(.8,.9,1)); luz('r',(1.2*k,2.2*k,z+1.2*k),(0,0,z),80*k*k,.8*k,(.75,.88,1))
def foto(ruta,tgt,ang,dist,lente,w,h,mu=32,alt=0):
    s=bpy.context.scene
    c=bpy.data.objects.get('cam')
    if not c: c=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); s.collection.objects.link(c)
    s.camera=c; c.data.lens=lente; c.data.sensor_width=36; c.data.sensor_fit='VERTICAL'; c.data.sensor_height=36; c.data.clip_start=.01
    a=math.radians(ang); t=Vector(tgt); c.location=t+Vector((math.sin(a)*dist,-math.cos(a)*dist,alt)); c.rotation_euler=(t-c.location).to_track_quat('-Z','Y').to_euler()
    s.render.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.samples=mu; s.cycles.use_denoising=True; s.cycles.max_bounces=6; s.cycles.transparent_max_bounces=4; s.render.threads_mode='FIXED'; s.render.threads=2
    s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - Medium High Contrast'; s.view_settings.exposure=-.12; s.render.resolution_x=w; s.render.resolution_y=h; s.render.film_transparent=False; s.render.filepath=ruta; bpy.ops.render.render(write_still=True)
