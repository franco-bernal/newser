# ver.py -- salida valores.json vistas [chico]
import sys; sys.path[:0]=['/srv/taller3d/trabajo','/srv/taller3d/trabajo/editor']
from comun import *; import motor as M,numpy as np,json
a=sys.argv[sys.argv.index('--')+1:]; v=json.load(open(a[1])); limpia(); q=M.aplica(v); PT=q
def malla(n,c,f,m,s=0):
    me=bpy.data.meshes.new(n); me.from_pydata(c.tolist(),[],f.tolist()); me.materials.append(m); me.polygons.foreach_set('use_smooth',np.ones(len(f),bool)); o=bpy.data.objects.new(n,me); bpy.context.scene.collection.objects.link(o); return o
co=malla('c',q,M.FA,mat('piel',(.80,.56,.46),.42,.2)); L=M.C; c=np.tile([.80,.56,.46],(len(q),1)); lab=np.clip(1.3-((np.abs(L[:,0])/.0245)**2.4+((L[:,2]-1.4668)/np.where(L[:,2]>1.4668,.0088,.0100))**2),0,1)*(L[:,1]<-.125); c=c*(1-lab[:,None]*.75)+np.array([.55,.15,.16])*lab[:,None]*.75
tr=(L[:,2]<1.392)&(M._peso(L,*[h for h in M.HU if h[:-1]=='mano' or h[:-2] in('indice','medio','anular','menique','pulgar')])<.5); c[tr]=(.04,.045,.055)
co.data.color_attributes.new('col','FLOAT_COLOR','POINT').data.foreach_set('color',np.c_[c,np.ones(len(c))].astype('f').ravel()); pm=co.data.materials[0]; vc=pm.node_tree.nodes.new('ShaderNodeVertexColor'); vc.layer_name='col'; pm.node_tree.links.new(vc.outputs[0],pm.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
src=open('/srv/taller3d/trabajo/n6.py').read(); i=src.index("em=bpy.data.materials.new('ojo')"); exec(src[i:src.index("for (o,k),sg in zip(oj,(1,-1)):",i)])
for s in (1,-1):
    o,k=M.ojo(v,s); o=o+M._cabeza(o[None],.07)[0]*0+ (o-np.array([0,-.03,1.43]))*.07*v.get('cabeza',0); k*=1+.07*v.get('cabeza',0); dz=M._hueso(M.C[[int(M._vh.nonzero()[0][0])]],('muslo',),0)[0]
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64,ring_count=48,radius=.0118,location=o); e=bpy.context.object; bpy.ops.object.shade_smooth(); e.scale=(k,k,k); e.data.materials.append(em)
H=PT[:,2].max(); print("alto",PT[:,2].min().round(3),H.round(3),'ojo',M.ojo(v,1)[0].round(4)); zc=M.ojo(v,1)[0][2]-.012
if a[2][0]=='c':
    estudio(zc,.6)
    for o_ in bpy.data.objects:
        if o_.name=='k': o_.data.shape='DISK'; o_.data.size=.9; o_.data.energy=30; o_.location=(-.28,-1.5,zc+.42); o_.rotation_euler=(Vector((0,-.05,zc))-o_.location).to_track_quat('-Z','Y').to_euler()
        if o_.name=='f': o_.data.energy=16
    for x in a[2].split(','): foto(a[0]+x+'.png',(0,-.03,zc),float(x[1:]),1.4,170,360,440,20)
else:
    estudio(1,1.5)
    for x in a[2].split(','): foto(a[0]+x+'.png',(0,-.01,.83),float(x[1:]),6,112,360,780,16)
