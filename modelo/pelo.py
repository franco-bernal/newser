# Pelo largo liso con raya al medio: guias que caminan sobre la cabeza y caen, mas mechones hijos
import bpy,numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
FR=.12
def crea(c,fa,centro,mat,largo=.62,guias=1300,hijos=14,sem=1,k=1.0,tras=True):
    bv=BVHTree.FromPolygons(c.tolist(),fa.tolist()); rg=np.random.default_rng(sem); C=np.array(centro); G=[]
    PASO=.0125*k; NP=int(largo/.0125)
    while len(G)<guias:
        u=rg.normal(size=3); u/=np.linalg.norm(u)
        if u[2]<-.25: continue
        p,n,_,_=bv.ray_cast(Vector(C+u*.3*k),Vector(-u))
        if p is None: continue
        p=np.array(p); q=(p-C)/k
        if q[2]>.03 and rg.random()<.22: 
            p2=bv.ray_cast(Vector(C+np.array([rg.normal()*.003,q[1],.3])),Vector((0,0,-1)))[0]
            if p2 is not None: p=np.array(p2); q=(p-C)/k
        # linea del pelo: frente, sien, detras de la oreja, nuca
        ax=abs(q[0]); lim=.066-.30*max(ax-.030,0)**1.0 if ax<.06 else .057-1.6*(ax-.06)
        if q[1]<-.045 and q[2]<lim: continue
        if -.045<=q[1]<.03 and q[2]<.012+(.03 if q[1]<-.02 else 0): continue
        if q[1]>=.03 and q[2]<-.045: continue
        sg=1 if q[0]>=0 else -1; n=np.array(n); vol=(.004+.011*rg.random())*k
        frente=(q[1]<-.05) and ax>.012 and rg.random()<FR
        d=np.array([sg*1.0,.75+.5*rg.random(),.05]) if not frente else np.array([sg*1.0,.12,-.25]); 
        if q[1]>.03: d=np.array([sg*.35*min(ax/.04,1),.5,-.4])
        P=[p.copy()]; x=p+n*vol*.35
        for i in range(NP):
            P.append(x.copy()); r=(x-C)/k
            g=np.array([0,0,-1.0]); a=.16+.14*min(i/10,1)
            if r[2]<-.03: a=.34
            if tras and not frente and r[1]<.015 and -.05<r[2]<.075 and abs(r[0])>.045: g=np.array([sg*.05,1.25,-.75]); a=.38
            if frente: g=np.array([sg*(.25 if r[2]>.0 else -.03),-.05 if r[2]>.03 else .02,-1.0]); a=.22
            d=d/np.linalg.norm(d)*(1-a)+g*a; d/=np.linalg.norm(d); x=x+d*PASO
            h=bv.find_nearest(Vector(x),.08*k)
            if h[0] is not None:
                hp,hn=np.array(h[0]),np.array(h[1]); dist=(x-hp)@hn; v=vol*min(.5+i*.12,1)
                if r[2]>(-.035 if not frente else -.012) and dist>v*1.25 and dist<.05*k: x=x-hn*(dist-v*1.25)*.6
                if dist<v: x=x+hn*(v-dist); t=d-min(d@hn,0)*hn; d=t/max(np.linalg.norm(t),1e-6)
        G.append(np.array(P)*1.0)
    G=np.array(G); 
    for _ in range(3): G[:,1:-1]=(G[:,:-2]+2*G[:,1:-1]+G[:,2:])/4
    N,M=G.shape[:2]; t=np.linspace(0,1,M)[None,:,None]; T=[]
    T.append(G)
    for h in range(hijos):
        a=rg.normal(size=(N,1,3))*np.array([.0032,.0032,.0022])*k; b=rg.normal(size=(N,1,3))*np.array([.0036,.0036,.001])*k; f=rg.random((N,1,1))*6.28
        T.append(G+a*(1-t*.55)+b*t**2+np.sin(t*5+f)*.0006*k*t)
    H=np.concatenate(T); L=.80+.20*rg.random(len(H)); idx=(np.linspace(0,1,M)[None]*L[:,None])*(M-1); i0=np.minimum(idx.astype(int),M-2); fr=(idx-i0)[...,None]; r=np.arange(len(H))[:,None]; H=H[r,i0]*(1-fr)+H[r,i0+1]*fr
    cu=bpy.data.hair_curves.new('pelo'); cu.add_curves([M]*len(H)); cu.attributes['position'].data.foreach_set('vector',H.astype('f').ravel())
    ra=cu.attributes.get('radius') or cu.attributes.new('radius','FLOAT','POINT'); ra.data.foreach_set('value',np.tile(.00012*k*(1-.75*np.linspace(0,1,M)**3),len(H)).astype('f'))
    cu.materials.append(mat); o=bpy.data.objects.new('pelo',cu); bpy.context.scene.collection.objects.link(o); print('PELO',len(H),M); return G
def material(col=(.86,.86,.90)):
    m=bpy.data.materials.new('pelo'); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=.34; b.inputs['Anisotropic'].default_value=.6; b.inputs['Specular IOR Level'].default_value=.45; b.inputs['Transmission Weight'].default_value=0
    return m
