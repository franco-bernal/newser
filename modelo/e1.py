# Base CC0 -> esqueleto, pesos y malla fina guardados en nueva/base.npz
import sys; sys.path.insert(0,'/srv/taller3d/trabajo')
from comun import *
import numpy as np
NIV=1
limpia(); d=trae('GEO-body_female_realistic'); b=d['GEO-body_female_realistic']; b.location=(0,0,0); m=b.data
fs=np.array([x.value for x in m.attributes['.sculpt_face_set'].data]); fc=np.array([p.center[:] for p in m.polygons])
cen=lambda k: fc[fs==k].mean(0)
J={'pelvis':(0,.0,.90),'lumbar':(0,.0,1.0),'torax':(0,.005,1.12),'pecho':(0,.012,1.24),'cuello':(0,-.005,1.375),'cabeza':(0,-.03,1.445),'fin':(0,-.03,1.64)}
B=[('pelvis','pelvis','lumbar',None),('lumbar','lumbar','torax','pelvis'),('torax','torax','pecho','lumbar'),('pecho','pecho','cuello','torax'),('cuello','cuello','cabeza','pecho'),('cabeza','cabeza','fin','cuello')]
L={'clav':(.02,-.02,1.345),'hombro':(.163,.012,1.322),'codo':(.240,.034,1.058),'muneca':(.341,-.032,.862),'palma':(.392,-.058,.778),'cadera':(.088,.0,.865),'rodilla':(.107,.004,.455),'tobillo':(.124,.032,.085),'bola':(.150,-.068,.018),'punta':(.166,-.130,.012)}
D={'indice':(76,77,78,79),'medio':(72,73,74,75),'anular':(68,69,70,71),'menique':(64,65,66,67),'pulgar':(80,81,82,83)}
for s,sg in (('L',1),('R',-1)):
    for k,v in L.items(): J[k+s]=(v[0]*sg,v[1],v[2])
    B+=[('clav'+s,'clav'+s,'hombro'+s,'pecho'),('brazo'+s,'hombro'+s,'codo'+s,'clav'+s),('ante'+s,'codo'+s,'muneca'+s,'brazo'+s),('mano'+s,'muneca'+s,'palma'+s,'ante'+s),
        ('muslo'+s,'cadera'+s,'rodilla'+s,'pelvis'),('pierna'+s,'rodilla'+s,'tobillo'+s,'muslo'+s),('pie'+s,'tobillo'+s,'bola'+s,'pierna'+s),('dedos'+s,'bola'+s,'punta'+s,'pie'+s)]
    for n,ks in D.items():
        q=[cen(k) for k in ks]; e=q[1]-q[0]; e/=np.linalg.norm(e); g=q[2]-q[1]; 
        p=[q[0]-e*.012,(q[0]+q[1])/2,(q[1]+q[2])/2,q[3]]
        for i,v in enumerate(p): J[f'{n}{i}{s}']=(v[0]*sg,v[1],v[2])
        for i in range(3): B.append((f'{n}{i+1}{s}',f'{n}{i}{s}',f'{n}{i+1}{s}','mano'+s if i==0 else f'{n}{i}{s}'))
ar=bpy.data.armatures.new('esq'); ao=bpy.data.objects.new('esq',ar); bpy.context.scene.collection.objects.link(ao)
bpy.context.view_layer.objects.active=ao; bpy.ops.object.mode_set(mode='EDIT')
for n,a,z,p in B:
    e=ar.edit_bones.new(n); e.head=J[a]; e.tail=J[z]; 
    if p: e.parent=ar.edit_bones[p]
bpy.ops.object.mode_set(mode='OBJECT')
# pesos sobre la malla base con la forma esculpida
b.modifiers[0].levels=0
for o in bpy.context.selected_objects: o.select_set(False)
b.select_set(True); ao.select_set(True); bpy.context.view_layer.objects.active=ao
bpy.ops.object.parent_set(type='ARMATURE_AUTO')
for md in list(b.modifiers):
    if md.type=='ARMATURE': b.modifiers.remove(md)
sin=[v.index for v in m.vertices if not v.groups]; print('SIN PESO',len(sin))
b.modifiers[0].levels=NIV; dg=bpy.context.evaluated_depsgraph_get(); q=bpy.data.meshes.new_from_object(b.evaluated_get(dg),preserve_all_data_layers=True,depsgraph=dg)
nl=np.empty(len(q.vertices)*3); q.vertices.foreach_get('normal',nl); n=len(q.vertices); co=np.empty(n*3); q.vertices.foreach_get('co',co); co=co.reshape(-1,3)
li=np.empty(len(q.loops),'i'); q.loops.foreach_get('vertex_index',li); fa=li.reshape(-1,4)
uv=np.empty(len(q.loops)*2,'f'); q.uv_layers[0].data.foreach_get('uv',uv)
hu=[x[0] for x in B]; ix={g.index:hu.index(g.name) for g in b.vertex_groups if g.name in hu}
W=np.zeros((n,len(hu)),'f')
for v in q.vertices:
    for g in v.groups:
        if g.group in ix: W[v.index,ix[g.group]]=g.weight
s=W.sum(1); print('PESO 0:',(s<1e-4).sum()); W/=np.maximum(s,1e-6)[:,None]
fs2=np.repeat(fs,np.array([p.loop_total for p in m.polygons])*4**(NIV-1)); assert len(fs2)==len(fa); print('CARAS',len(fa),fs2 is not None)
N0=len(m.vertices); F0=[list(p.vertices) for p in m.polygons]; print('N0',N0,n,'coincide',all(np.linalg.norm(co[i]-np.array(m.vertices[i].co[:]))<.02 for i in range(0,N0,97)))
np.savez('/srv/taller3d/trabajo/editor/base1.npz',co=co,nl=nl.reshape(-1,3),N0=N0,F0=np.array([f if len(f)==4 else f+[f[-1]] for f in F0]),fs0=fs,fa=fa,uv=uv.reshape(-1,2),W=W,fs=fs2,hu=np.array(hu),pa=np.array([hu.index(x[3]) if x[3] else -1 for x in B]),a=np.array([J[x[1]] for x in B]),z=np.array([J[x[2]] for x in B]))
