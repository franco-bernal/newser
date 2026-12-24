# Arma ella.bin (malla + barras) para Spark. hornea.py -- salida.bin medidas.rs barras.json
import sys; sys.path[:0]=['/srv/taller3d/trabajo/editor','/srv/taller3d/trabajo']
import bpy,bmesh,numpy as np,json,struct,math
from mathutils import Vector; from mathutils.bvhtree import BVHTree; from mathutils.kdtree import KDTree
import motor as M; import pelo; import barras2 as B2
SAL,RS,BJ=sys.argv[sys.argv.index('--')+1:][:3]; DEF=json.load(open('/srv/taller3d/trabajo/editor/fabrica.json')); C=M.C; HU=M.HU; ix=M.ix
bpy.ops.wm.read_factory_settings(use_empty=True)
NOM=["pelvis","lumbar","torax","pecho","cuello","cabeza"]+[x+s for s in "RL" for x in ("clav","brazo","ante","mano","muslo","pierna","pie","dedos")]; ID={n:i for i,n in enumerate(NOM)}
def h22(h): return ID[h] if h in ID else ID['mano'+h[-1]]
M22=np.zeros((len(HU),22)); [M22.__setitem__((i,h22(h)),1) for i,h in enumerate(HU)]
# ---- pose de reposo del juego (misma que esperan los pasos) ----
def rot(e,g): e=np.array(e,float); e/=np.linalg.norm(e); a=np.radians(g); X=np.array([[0,-e[2],e[1]],[e[2],0,-e[0]],[-e[1],e[0],0]]); return np.eye(3)+np.sin(a)*X+(1-np.cos(a))*X@X
def lleva(a,b): a=a/np.linalg.norm(a); b=b/np.linalg.norm(b); v=np.cross(a,b); n=np.linalg.norm(v); return np.eye(3) if n<1e-9 else rot(v,np.degrees(np.arctan2(n,a@b)))
DIR={'brazo':(.0871,.0039,-.2019),'ante':(.0426,-.0422,-.2054),'mano':(-.006,-.020,-.10),'muslo':(-.0060,.0099,-.4563),'pierna':(-.0035,.0100,-.4335)}
TW={'ante':20,'mano':46}; G=[None]*len(HU); T=np.zeros((len(HU),3)); ax=M.B0-M.A0
for i,h in enumerate(HU):
    p=M.PA[i]; T[i]=M.A0[i] if p<0 else T[p]+G[p]@(M.A0[i]-M.A0[p]); b,s=h[:-1],1 if h[-1]=='L' else -1
    if b in DIR:
        d_=np.array(DIR[b])*[s,1,1]; G[i]=lleva(ax[i],d_)
        if b in('ante','mano'): G[i]=rot(d_,s*TW[b])@G[i]
    elif b in('pie','dedos'): G[i]=rot((0,0,1),-7*s)
    elif b[:-1] in('indice','medio','anular','menique','pulgar'):
        S=h[-1]; L_=[M.B0[ix[d+'1'+S]]-M.A0[ix[d+'1'+S]] for d in('indice','medio','anular','menique')]; med=L_[1]/np.linalg.norm(L_[1]); tr=M.A0[ix['menique1'+S]]-M.A0[ix['indice1'+S]]; tr-=(tr@med)*med; tr/=np.linalg.norm(tr); nor=np.cross(med,tr)
        ej=np.mean([np.cross(M.B0[ix[d+'1'+S]]-M.A0[ix[d+'1'+S]],M.B0[ix[d+'3'+S]]-M.A0[ix[d+'3'+S]]) for d in('indice','medio','anular','menique')],0); ej/=np.linalg.norm(ej); d,k=b[:-1],int(b[-1])
        if d=='pulgar': R=rot(np.cross(ax[ix['pulgar1'+S]],med),22) if k==1 else np.eye(3)
        else: j=('indice','medio','anular','menique').index(d); f=L_[j]/np.linalg.norm(L_[j]); ab=np.degrees(np.arctan2(f@tr,f@med)); cl=(5+2.5*j,9+2.5*j,5+1.5*j)[k-1]; R=rot(ej,cl)@lleva(f,med*.82+f*.18) if k==1 else rot(ej,cl)
        G[i]=G[p]@R
    else: G[i]=np.eye(3) if p<0 else G[p]
G=np.array(G)
def posa(X,w): r=np.zeros_like(X); [r.__iadd__(w[:,i:i+1]*((X-M.A0[i])@G[i].T+T[i])) for i in range(len(HU)) if w[:,i].any()]; return r
def gira(D,w): r=np.zeros_like(D); [r.__iadd__(w[:,i:i+1]*(D@G[i].T)) for i in range(len(HU)) if w[:,i].any()]; return r
# ---- barras sobre la malla base ----
TODO=[(n,f) for n,_,_,f in M.BARRAS]+[('g_'+n,f) for n,_,f in M.GESTOS]; print('barras',len(TODO)); DC={n:f(C) for n,f in TODO}; CD=C+sum(DC[n]*v for n,v in DEF.items() if n in DC)
def normales(P,Fq): n=np.zeros_like(P); f=np.cross(P[Fq[:,2]]-P[Fq[:,0]],P[Fq[:,3]]-P[Fq[:,1]]); [np.add.at(n,Fq[:,i],f) for i in range(4)]; return n/np.maximum(np.linalg.norm(n,axis=1),1e-12)[:,None]
V=dict(p=[],n=[],u=[],w=[],c=[],m=[],s=[],o=[]); IXO=[]; IXA=[]; DV={n:[] for n,_ in TODO}; NV=0
def pon(P,N,U,w,c,m,D,F,s=None,o=None,alfa=False):
    """Agrega una pieza. P,N sin posar; w pesos de 52 huesos; D barra->desplazamiento."""
    global NV
    n=len(P); V['p'].append(posa(P,w)); g=gira(N,w); V['n'].append(g/np.maximum(np.linalg.norm(g,axis=1),1e-9)[:,None]); V['u'].append(U); V['w'].append(w@M22); V['c'].append(np.broadcast_to(c,(n,4))); V['m'].append(np.full(n,m)); V['s'].append(np.zeros(n) if s is None else s); V['o'].append(np.ones(n) if o is None else o)
    for k,_ in TODO: DV[k].append(gira(D[k],w) if k in D else np.zeros((n,3)))
    (IXA if alfa else IXO).append(np.asarray(F).reshape(-1)+NV); print('pieza',m,n,'puntos',np.asarray(F).size//3,'triangulos'); NV+=n
def tri(Q): Q=np.asarray(Q); t=np.vstack([Q[:,[0,1,2]],Q[:,[0,2,3]]]); return t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])]
def parte(Q): us=np.unique(Q); mp=-np.ones(max(us.max()+1,1),int); mp[us]=np.arange(len(us)); return us,mp[Q]
kd=KDTree(len(C)); [kd.insert(p,i) for i,p in enumerate(C)]; kd.balance(); kdd=KDTree(len(C)); [kdd.insert(p,i) for i,p in enumerate(CD)]; kdd.balance()
def vecinos(X,t=kd,k=6):
    I=np.zeros((len(X),k),int); K=np.zeros((len(X),k)); 
    for i,p in enumerate(X):
        q=t.find_n(p,k); I[i]=[j for _,j,_ in q]; K[i]=[1/(d+2e-3) for _,_,d in q]
    return I,K/K.sum(1)[:,None]
def trae(A,I,K): return (A[I]*K[...,None]).sum(1)
# coordenadas de corte: cuello y muneca del traje, labios
W=M.W; fz=lambda *h: sum(W[:,ix[x]] for x in h); PF=C[:,2]-.22*0; 
corte=(C[:,2]+.20*(-C[:,1]*-1+.0)*-1*0-(1.392-.0))*0
cue=(C[:,2]+(C[:,1]+.02)*-.12-1.392)*12; mu=[]
for s in 'LR': a=M.A0[ix['mano'+s]]; e=ax[ix['ante'+s]]/np.linalg.norm(ax[ix['ante'+s]]); d=(C-a)@e; mu.append(np.where(fz('ante'+s,'mano'+s,*[x+s for x in M._dedos('mano')[1:]])>.5,(d+.004)*12,-1))
cor=np.clip(np.maximum(cue*(np.abs(C[:,0])<.14)-(np.abs(C[:,0])>=.14),np.maximum(*mu)),-1.9,1.9)
ax_=np.abs(C[:,0])/.0246; LZ=1.4668; dz=C[:,2]-LZ; sup=.0092*(1-np.clip(ax_,0,1)**2.0)+.0002-.0013*np.exp(-(ax_/.16)**2); inf=.0106*(1-np.clip(ax_,0,1)**2.2); lab=np.minimum(np.minimum(sup-dz,dz+inf),(1.0-ax_)*.02)*300; lab=np.where(C[:,1]<-.120,np.clip(lab,-1.9,1.9),-1.9)
gx=M.gau; rub=sum(gx(C,(s*.046,-.115,1.503),(.019,.05,.014)) for s in(1,-1))+.6*gx(C,(0,-.165,1.501),(.011,.015,.009)); som=sum(.8*gx(C,(s*.036,-.13,1.5440),(.016,.03,.0048))+.7*gx(C,(s*.0445,-.13,1.5305),(.008,.03,.0045)) for s in(1,-1))
d=(CD-[0,-.03,1.535]); a_=np.abs(d[:,0]); lim=np.where(a_<.06,.064-.30*np.maximum(a_-.030,0)-.022*M.ss(.030,.056,a_),.033-1.6*(a_-.06)); cab=np.where(d[:,1]<-.045,M.ss(lim-.002,lim+.012,d[:,2]),M.ss(-.05,-.03,d[:,2])*(d[:,1]>.03)+M.ss(.02,.038,d[:,2])*(d[:,1]<=.03))*(C[:,2]>1.46)*(1-M._or)
col=np.c_[np.clip(rub,0,1),np.clip(som,0,1),np.clip(cab,0,1),np.clip(sum(gx(C,(s*.0315,-.131,1.5200),(.0125,.02,.0050)) for s in(1,-1))+.5*sum(gx(C,(s*.022,-.128,1.5245),(.006,.02,.006)) for s in(1,-1)),0,1)]*255
Nb=normales(C,M.FA); fn=M._or*0+1
# --- cabeza y cuello (fina) ---
ce=C[M.FA].mean(1); q=M.FA[(ce[:,2]>1.352)&(np.abs(ce[:,0])<.115)]; 
q=q[~((np.abs(ce[(ce[:,2]>1.352)&(np.abs(ce[:,0])<.115)][:,0])<.03)&(np.isin(q,np.where((C[:,1]>-.118)&(C[:,2]>1.45)&(C[:,2]<1.485)&(np.abs(C[:,0])<.03)&(C[:,1]<-.09))[0]).any(1)))] if False else q
us,Q=parte(q); US0=us; pon(C[us],Nb[us],np.c_[cor,lab][us],W[us],col[us],0,{k:DC[k][us] for k in DC},tri(Q))
# --- manos ---
ma=np.maximum(*mu); c0=ma[M.F0].max(1); q=M.F0[c0>-.12]; us,Q=parte(q); pon(C[us],Nb[us],np.c_[cor,np.full(len(C),-1.9)][us],W[us],np.array([30,0,0,0.]),0,{k:DC[k][us] for k in DC},tri(Q))
# --- traje: malla gruesa, apenas inflada y alisada ---
S_=M.suave(C,10); wt=(M.ss(.55,.75,C[:,2])*fz('pelvis','lumbar','torax','pecho','musloL','musloR','clavL','clavR'))[:,None]; Ct=C*(1-wt)+S_*wt; pe_=(np.exp(-((C[:,2]-.795)/.055)**4)*np.exp(-(C[:,0]/.060)**4)*fz('pelvis','musloL','musloR'))[:,None]; Ct=Ct*(1-pe_)+M.suave(Ct,46)*pe_; pc_=(sum(M.gau(C,(s*.082,-.150,1.175),(.030,.05,.030)) for s in (1,-1)))[:,None]; pc_=np.clip(pc_*1.4,0,1); Ct=Ct*(1-pc_)+M.suave(Ct,16)*pc_; Ct=Ct+Nb*.0016
q=M.F0[(cor[M.F0].min(1)<.12)&(C[M.F0][:,:,2].max(1)>.27)]; us,Q=parte(q); pon(Ct[us],Nb[us],np.c_[cor,np.zeros(len(C))][us],W[us],np.array([255.,255,255,255]),1,{k:DC[k][us] for k in DC},tri(Q))
# --- botas: volumen cerrado alrededor de pie y pierna baja ---
def bota(s):
    m=(C[:,0]*s>0); f=M.FA[(m[M.FA].all(1))&(C[M.FA][:,:,2].max(1)<.335)]; us,Q=parte(f); P=C[us]+Nb[us]*(.0045+.004*(1-M.ss(.02,.10,C[us][:,2])))[:,None]; 
    me=bpy.data.meshes.new('b'); me.from_pydata(P.tolist(),[],Q.tolist()); bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.holes_fill(bm,edges=[e for e in bm.edges if e.is_boundary]); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new('b',me); bpy.context.scene.collection.objects.link(o)
    r=o.modifiers.new('r','REMESH'); r.mode='VOXEL'; r.voxel_size=.0042; k=o.modifiers.new('k','SMOOTH'); k.iterations=14; k.factor=.5; d=o.modifiers.new('d','DECIMATE'); d.ratio=.085
    dg=bpy.context.evaluated_depsgraph_get(); e=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); e.calc_loop_triangles(); P=np.array([v.co[:] for v in e.vertices]); F=np.array([t.vertices[:] for t in e.loop_triangles]); N=np.array([v.normal[:] for v in e.vertices]); return P,F,N
for s in (1,-1):
    P,F,N=bota(s); P[:,2]=np.maximum(P[:,2],.004); ti=P[:,2]>.325; P[ti,2]=.330; I,K=vecinos(P); w=trae(W,I,K); D={k:trae(DC[k],I,K) for k in DC}
    pon(P,N,P[:,[0,2]]*4,w,np.array([34.,30,29,255]),4,D,F)
    # suela y taco: contorno del pie extruido
    B=P[P[:,2]<.030][:,:2]; from_=B.mean(0); an=np.arctan2(B[:,0]-from_[0],B[:,1]-from_[1]); n=36; R=[]
    e=np.array([(np.array([math.sin(t),math.cos(t)])) for t in np.linspace(-math.pi,math.pi,n,endpoint=False)]); R=np.array([((B-from_)@u).max() for u in e]); con=[]
    for i,u in enumerate(e):
        v2=e[(i+1)%n]; A=np.array([u,v2]); con.append(np.linalg.solve(A,np.array([R[i],R[(i+1)%n]]))+from_)
    con=np.array(con); zs=[.010,.008,-.022,-.022]; esc=[.99,1.03,1.03,.9]; pts=[];nr=[]
    for z,k in zip(zs,esc):
        for c_ in con: q_=from_+(c_-from_)*k; arco=max(0,1-((c_[1]+.005)/.030)**2) if z<0 else 0; pts.append([q_[0],q_[1],z+arco*.012]); o_=(c_-from_)/np.linalg.norm(c_-from_); nr.append([o_[0],o_[1],-.2 if k!=.9 else -1.])
    pts=np.array(pts); f=[]; 
    for r in range(3):
        for i in range(n): a,b=r*n+i,r*n+(i+1)%n; f+=[(a,a+n,b),(b,a+n,b+n)]
    c0_=3*n; f+=[(c0_,c0_+i+1,c0_+i) for i in range(1,n-1)]
    I,K=vecinos(pts); pon(pts,np.array(nr),pts[:,:2]*4,trae(W,I,K),np.array([26.,25,25,255]),5,{k:trae(DC[k],I,K)*[1,1,1] for k in DC},np.array(f)[:,::-1] if s==1 and False else np.array(f))
# --- falda tableada y cinturon ---
TB=((fz('pelvis','lumbar','torax')+fz('musloL','musloR'))>.6)&(C[:,2]>.66)&(C[:,2]<1.08); BP=CD[TB]; Zt,Zb=1.012,.715; NT=26; COLS=[]; ce_=np.array([0,-.02])
_an=np.arctan2(BP[:,0]-ce_[0],-(BP[:,1]-ce_[1])); _rd=np.hypot(BP[:,0]-ce_[0],BP[:,1]-ce_[1])
def radio(t,z,da=.17,z0=.016,z1=.022): d=np.abs((_an-t+math.pi)%(2*math.pi)-math.pi); m=(BP[:,2]>z-z0)&(BP[:,2]<z+z1)&(d<da); return _rd[m].max() if m.any() else .12
FI=11; ang=[]; 
for i in range(NT): a0=2*math.pi*i/NT; da=2*math.pi/NT; ang+=[(a0,.0),(a0+da*.62,.0),(a0+da*.66,-1.),(a0+da*.98,-1.)]
zz=np.linspace(Zt,Zb,FI); R0=np.array([[radio(t,z) if z<Zt-.03 else radio(t,z,.09,.010,.010) for t,_ in ang] for z in zz]); R0=np.maximum.accumulate(R0,0); R0=(np.roll(R0,2,1)+np.roll(R0,1,1)*1+R0*2+np.roll(R0,-1,1)+np.roll(R0,-2,1))/6
P=[];U=[];NN=[]; L=len(ang)+1
for r,z in enumerate(zz):
    k=r/(FI-1)
    for j in range(L):
        t,pl=ang[j%len(ang)]; t=t+(2*math.pi if j==len(ang) else 0); rr=R0[r][j%len(ang)]+.0048+.0022*min(1,k*4)+.034*k**1.2+pl*(.0004+.0110*k); P.append([ce_[0]+math.sin(t)*rr,ce_[1]-math.cos(t)*rr,z]); U.append([t/(2*math.pi)*1.0,(Zt-z)*1.05]); NN.append([math.sin(t),-math.cos(t),.25])
P=np.array(P); Q=np.array([[r*L+j,(r+1)*L+j,(r+1)*L+j+1,r*L+j+1] for r in range(FI-1) for j in range(L-1)]); Nf=normales(P,Q); Nf*=np.sign((Nf*np.array(NN)).sum(1))[:,None]; Nf=Nf*.6+np.array(NN)*.4
kk=np.clip((Zt-P[:,2])/(Zt-Zb),0,1); I,K=vecinos(np.c_[P[:,0]*.92,(P[:,1]+.02)*.92-.02,P[:,2]],kdd,10); okh=np.array([[TB[i] for i in r] for r in I]); K=K*okh+1e-9; K/=K.sum(1)[:,None]; D={k:trae(DC[k],I,K) for k in DC}
# la falda sigue a la cadera: las barras de ancho se suavizan alrededor
for k in D: X_=D[k].reshape(FI,L,3); X_=(np.roll(X_[:,:-1],1,1)+X_[:,:-1]+np.roll(X_[:,:-1],-1,1))/3; D[k]=np.concatenate([X_,X_[:,:1]],1).reshape(-1,3)
Pb=P-sum(D[n]*v for n,v in DEF.items() if n in D); w=np.zeros((len(P),len(HU))); t_=M.ss(0,1,np.clip((.93-P[:,2])/.17,0,1)); e_=M.ss(0,1,np.clip((P[:,0]+.05)/.10,0,1)); wb=trae(W*(np.isin(np.arange(len(HU)),[ix[h] for h in ('pelvis','lumbar','torax')])[None]),I,K); wb/=np.maximum(wb.sum(1),1e-9)[:,None]; kb=np.clip(1-(Zt-P[:,2])/.08,0,1)[:,None]; w=wb*kb; w[:,ix['pelvis']]+=1-kb[:,0]; w*=(1-t_)[:,None]; w[:,ix['musloL']]+=t_*e_; w[:,ix['musloR']]+=t_*(1-e_)
pon(Pb,Nf,np.array(U),w,np.array([255.]*4),3,D,tri(Q),s=t_*1.0,o=.62+.38*(np.array([a for _ in range(FI) for a in [p+1 for _,p in ang]+[1]])))
P2=[];N2=[];NC=40
for z,k in ((Zt+.017,.0012),(Zt+.015,.0046),(Zt-.016,.0062),(Zt-.018,.0040)):
    r1=np.array([radio(2*math.pi*j/NC,z,.12,.014,.014) for j in range(NC)]); r1=np.maximum(r1,np.maximum(np.roll(r1,1),np.roll(r1,-1))*.985); r1=(np.roll(r1,1)+2*r1+np.roll(r1,-1))/4
    for j in range(NC): t=2*math.pi*j/NC; rr=r1[j]+k+.0022; P2.append([math.sin(t)*rr,ce_[1]-math.cos(t)*rr,z]); N2.append([math.sin(t),-math.cos(t),0])
P2=np.array(P2); Q=np.array([[r*NC+j,(r+1)*NC+j,(r+1)*NC+(j+1)%NC,r*NC+(j+1)%NC] for r in range(3) for j in range(NC)]); I,K=vecinos(P2,kdd,10); D={k:trae(DC[k],I,K) for k in DC}; w=trae(W*(np.isin(np.arange(len(HU)),[ix[h] for h in ('pelvis','lumbar','torax')])[None]),I,K); w/=w.sum(1)[:,None]; pon(P2-sum(D[n]*v for n,v in DEF.items() if n in D),np.array(N2),P2[:,[0,2]]*3,w,np.array([40.,30,24,255]),11,D,tri(Q))
PUNTOS_={}
def cabeza_en(p): return int(((C[US0]-np.array(p))**2).sum(1).argmin())
_f=lambda x,z:M.cerca(x,z)
for n,x,z in (('pelo',0,1.6040),('punta',0,1.504),('base',0,1.4935),('ls',0,1.4765),('boca',0,1.467),('li',0,1.4562),('menton',0,1.4225)): PUNTOS_[n]=cabeza_en(_f(x,z))
for n,x,z in (('oi',.0205,1.5335),('oe',.0462,1.535),('os',.033,1.5402),('ob',.033,1.5285),('ala',.0156,1.499),('com',.0243,1.467),('cup',.0055,1.4772),('puente',.0088,1.526)):
    for s,l in ((1,'L'),(-1,'R')): PUNTOS_[n+l]=cabeza_en(_f(x,z)*[s,1,1])
for n,z in (('b1',1.545),('b2',1.515),('b3',1.486),('b4',1.462),('b5',1.442),('b6',1.428)):
    m_=(np.abs(C[US0][:,2]-z)<.0035)&(C[US0][:,1]<-.036)&(C[US0][:,0]>0)&(M._or[US0]<.5); i_=np.flatnonzero(m_); k_=i_[C[US0][i_,0].argmax()]; PUNTOS_[n+'L']=int(k_); PUNTOS_[n+'R']=cabeza_en(C[US0][k_]*[-1,1,1])
for n,x,z in (('frente',0,1.592),('glabela',0,1.558),('nasion',0,1.5425),('puentem',0,1.523),('surco',0,1.4475),('mentonf',0,1.436)): PUNTOS_[n]=cabeza_en(_f(x,z))
for n,p in (('bajo',(0,-.110,1.424)),('garganta',(0,-.080,1.395)),('gon',(.056,-.055,1.455)),('oido',(.071,-.062,1.518))): PUNTOS_[n]=cabeza_en(p)
# --- ojos ---
wc=np.zeros((1,len(HU))); wc[0,ix['cabeza']]=1; cabz=[f for n,f in TODO if n=='cabeza'][0]; cll=[f for n,f in TODO if n=='cuello_largo'][0]
for s in (1,-1):
    o=M.OJO*[s,1,1]; NA,NB=28,13; P=[[0,-1,0]]
    for r in range(1,NB+1): b=r/NB*1.62; P+=[[math.sin(b)*math.sin(2*math.pi*j/NA),-math.cos(b),math.sin(b)*math.cos(2*math.pi*j/NA)] for j in range(NA)]
    N=np.array(P); P=N*M.RO; f=[(0,1+(j+1)%NA,1+j) for j in range(NA)]+[t for r in range(NB-1) for j in range(NA) for t in ((1+r*NA+j,1+r*NA+(j+1)%NA,1+(r+1)*NA+j),(1+r*NA+(j+1)%NA,1+(r+1)*NA+(j+1)%NA,1+(r+1)*NA+j))]
    X=P+o; w=np.repeat(wc,len(X),0); D={'ojo_fondo':np.tile([0,.0036,0],(len(P),1)),'ojo_tamano':P*.22,'ojo_separacion':np.tile([s*.0035,0,0],(len(P),1)),'ojo_altura':np.tile([0,0,.0045],(len(P),1)),'cabeza':(X-[0,-.03,1.43])*.07,'cuello_largo':np.tile([0,0,.018],(len(P),1))}
    PUNTOS_[f'pupila{"L" if s==1 else "R"}']=NV; sombra=1-.55*M.ss(.12,.62,N[:,2]); pon(X,N,.5+P[:,[0,2]]/.0063*.235,w,np.array([255.]*4),7,D,np.array(f),o=sombra)
# --- pestanas y delineado: siguen al borde del parpado ---
bv=BVHTree.FromPolygons(C.tolist(),M.FA.tolist())
def borde(s,arr):
    r=[]; o=M.OJO*[s,1,1]
    for x in np.linspace(.0200,.0470,30):
        ok=None
        for dz_ in np.arange(0,.010,.00015):
            z=1.5340+dz_*(1 if arr else -1); h=bv.ray_cast(Vector((s*x,-.4,z)),Vector((0,1,0)))[0]; dd=M.RO**2-(x-o[0]*s)**2-(z-o[2])**2; yo=o[1]-math.sqrt(dd) if dd>0 else 9
            if h is not None and h[1]<yo-.00005 and h[1]<-.10: ok=np.array(h) if dz_>.0007 else None; break
        if ok is not None: r.append(ok)
    r=np.array(r)
    for _ in range(3): r[1:-1]=(r[:-2]+2*r[1:-1]+r[2:])/4
    return r
rg=np.random.default_rng(4)
for s in (1,-1):
    o=M.OJO*[s,1,1]; P=[];F=[];RA=[]
    for arr,n_,lg in ((True,64,.0080),(False,26,.0032)):
        b=borde(s,arr); print('borde',arr,len(b))
        if len(b)<8: continue
        if arr:
            k0=len(P)
            for i,p in enumerate(b): t=i/(len(b)-1); g=.0011*(.45+.75*t); q0=p+np.array([0,-.0003,-.0001]); q1=p+np.array([s*.0004*t,-.0001,g]); h=bv.ray_cast(Vector((q1[0],-.4,q1[2])),Vector((0,1,0)))[0]; q1=np.array(h)+[0,-.00035,0] if h else q1; P+=[q0,q1]; RA+=[p,p]
            F+=[t for i in range(len(b)-1) for t in ((k0+2*i,k0+2*i+1,k0+2*i+2),(k0+2*i+1,k0+2*i+3,k0+2*i+2))]
        for i in range(n_):
            t=(i+rg.random()*.6)/n_*(len(b)-1); j=min(int(t),len(b)-2); p=b[j]+(b[j+1]-b[j])*(t-j); f_=t/(len(b)-1); up=np.array([0,0,1. if arr else -1.]); si=np.array([s*(f_-.35)*1.1,0,0]); fr=np.array([0,-1.,0]); l=lg*(.5+.6*f_)*(.85+.3*rg.random()); d1=fr+si*.6-up*.1; d2=fr*.35+si*.6+up*.95; k0=len(P); an=np.array([.00020,0,0])
            m_=p+d1*l*.45*.75+d2*l*.10; e__=p+d1*l*.5+d2*l*.5; P+=[p-an,p+an,m_-an*.7,m_+an*.7,e__]; RA+=[p]*5; F+=[(k0,k0+1,k0+2),(k0+1,k0+3,k0+2),(k0+2,k0+3,k0+4)]
    P=np.array(P); RA=np.array(RA); D={n:f(RA) for n,f in TODO if n.startswith(('ojo_','g_')) or n in('parpado','cabeza','cuello_largo','epicanto')}; pon(P,np.tile([0,-1.,.3],(len(P),1)),np.zeros((len(P),2)),np.repeat(wc,len(P),0),np.array([10.,8,8,255]),8,D,np.array(F))
# --- cejas: tira pegada a la piel, dibujada pelo por pelo en el sombreador ---
bvd=BVHTree.FromPolygons(CD.tolist(),M.FA.tolist())
for s in (1,-1):
    P=[];U=[];T_=[];H_=[]; n=22; ne=5
    for i in range(n):
        t=i/(n-1)
        for j in range(ne): h=j/(ne-1)*2-1; x=.0125+.0420*t; z=1.5588+.0030*math.sin(min(t/.7,1)*1.57)-max(t-.7,0)*.012+h*.0052*(1-.45*t**1.6); P.append([s*x,0,z]); U.append([h,t]); [PUNTOS_.__setitem__(q_+('L' if s==1 else 'R'),NV+i*ne+j) for q_,i_ in (('c1',2),('c2',14),('c3',20)) if i==i_ and j==2]; T_.append(t); H_.append(h*(1-.45*t**1.6))
    def baja(P,b): return np.array([(lambda r:np.array(r[0])+np.array(r[1])*.0007)(b.ray_cast(Vector((p[0],-.4,p[2])),Vector((0,1,0)))) for p in P])
    X=baja(P,bv); M.CEJA=dict(t=np.array(T_),h=np.array(H_)); M._cache.clear(); D={k:f(X) for k,f in TODO}
    for k in ('ceja_altura','ceja_inclinacion','ceja_arco','ceja_grosor','ceja_separacion','ceja_largo'): Y=X+D[k]; D[k]=baja(Y,bv)-X
    f=np.array([t for i in range(n-1) for j in range(ne-1) for t in ((i*ne+j,i*ne+j+1,(i+1)*ne+j),(i*ne+j+1,(i+1)*ne+j+1,(i+1)*ne+j))]); pon(X,np.array([np.array(bv.find_nearest(Vector(p))[1]) for p in X]),np.array(U),np.repeat(wc,len(X),0),np.array([128.]*4),10,D,f,alfa=True); M.CEJA=None
# --- pelo: guias sobre la forma de fabrica, sin contar las orejas (asi salen entre el pelo) ---
fo=M.FA[~np.isin(M.FS,(4,5))]; pelo.FR=0; k=(CD[:,2].max()-1.5344)/.107; g=pelo.crea(CD,fo,np.array([0,-.03*k-.0,1.5344+.0006])+[0,0,-.002],bpy.data.materials.new('x'),k=k,largo=.60,guias=740,hijos=0)
# mechones de adelante, iguales a cada lado: nacen en la sien y caen delante de la oreja
def mechon(x0,y0,z0,dx,l):
    r=[]
    for s in (1,-1):
        h=np.array(bvd0.find_nearest(Vector((s*x0,y0,z0)))[0]); c_=[h]; d=np.array([s*.30,-.05,-.9]); x=h.copy()
        for i in range(47):
            a=.28; d=d/np.linalg.norm(d)*(1-a)+np.array([s*dx*(1 if x[2]>1.545 else -.9),.03 if x[2]<1.47 else 0,-1.])*a; d/=np.linalg.norm(d); x=x+d*l/47; q_=bvd0.find_nearest(Vector(x)); hp,hn=np.array(q_[0]),np.array(q_[1]); e_=(x-hp)@hn
            if e_<.006: x=x+hn*(.006-e_)
            c_.append(x.copy())
        c_=np.array(c_)
        for _ in range(6): c_[1:-1]=(c_[:-2]+2*c_[1:-1]+c_[2:])/4
        r.append(c_)
    return r
bvd0=BVHTree.FromPolygons(CD.tolist(),M.FA.tolist()); fr=[]
rr=np.random.default_rng(8)
for i in range(5): t=i/4; fr+=mechon(.056+.010*t+rr.normal()*.001,-.092+.022*t,1.592-.016*t,-.02+.05*rr.random(),.34+.16*rr.random())
def cortina(x0,z0,ab,l,vol):
    r=[]
    for s in (1,-1):
        h=np.array(bvd0.find_nearest(Vector((s*x0,-.135,z0)))[0]); c_=[h]; x=h.copy(); d=np.array([s*.75,-.45,-.05]); d/=np.linalg.norm(d)
        for i in range(47):
            t=i/46; ob=np.array([s*(ab*(1-t)**.6+.02),-.10*(1-t)+.05*t,-1.0*(.25+.75*min(1,t*2.2))]); d=d*.80+ob/np.linalg.norm(ob)*.20; d/=np.linalg.norm(d); x=x+d*l/47; q_=bvd0.find_nearest(Vector(x)); hp,hn=np.array(q_[0]),np.array(q_[1]); e_=(x-hp)@hn; m_=vol*min(1,.35+t*2)
            if e_<m_: x=x+hn*(m_-e_)
            elif e_>m_*1.35 and x[2]>1.475: x=x-hn*(e_-m_*1.35)*.7
            c_.append(x.copy())
        c_=np.array(c_)
        for _ in range(8): c_[1:-1]=(c_[:-2]+2*c_[1:-1]+c_[2:])/4
        r.append(c_)
    return r
for i in range(16): t=i/15; fr+=cortina(.003+.028*t+rr.normal()*.0008,1.606-.010*t,.62+.16*rr.random(),.125+.075*t+.025*rr.random(),.0050+.0045*rr.random())
g=np.concatenate([g,np.array(fr)]); PU=18; NGU=len(g); print('guias',g.shape); hw=[];P=[];N=[];U=[];CC=[];F=[];SS=[]; ojz=1.5344
for G_,c_ in enumerate(g):
    sg_=np.linalg.norm(np.diff(c_,axis=0),axis=1); la=np.r_[0,np.cumsum(sg_)]*1.0; Lr=la[-1]*(.84+.16*((G_*.6180)%1)); en=lambda t:np.array([np.interp(t*Lr,la,c_[:,e]) for e in range(3)]); b0=len(P)
    for i in range(PU):
        t=(i/(PU-1))**1.3; p=en(t); ta=en(min(1,t+.04))-en(max(0,t-.04)); ta/=np.linalg.norm(ta)+1e-9; cen=np.array([0,-.02 if p[2]>ojz else .0,min(p[2],ojz+.065)]); n=p-cen; n-=ta*(n@ta); n/=np.linalg.norm(n)+1e-9; l=np.cross(ta,n); an=(.0100 if t>.12 else .0074+.0217*t)*(1-.5*max(0,(t-.7)/.3))*(.85+.3*((G_*.377)%1))*(.62 if G_>=NGU-42 else 1)
        for d_ in (-1,1): P.append(p+l*an*d_+n*.0013*(G_%3)); q_=n+l*d_*.55; N.append(q_/np.linalg.norm(q_)); U.append([d_,t]); CC.append([G_%251,*(127.5+127.5*ta)]); SS.append(np.clip((ojz-.01-p[2])/.42,0,1)); hw.append(p)
    F+=[t for i in range(PU-1) for t in ((b0+2*i,b0+2*i+2,b0+2*i+1),(b0+2*i+1,b0+2*i+2,b0+2*i+3))]
NC_=48; rasgo=np.array([np.r_[c_[0]*1.2,c_[len(c_)//2],c_[-1]*.8] for c_ in g]); PELO_SIGUE={'cara_ancho','frente','cuello_grueso','hombros','torso','busto','craneo_alto','craneo_ancho','craneo_fondo','frente_alto','frente_plana','sienes','piernas_largo'}; rk=np.random.default_rng(2); cen_=rasgo[rk.choice(NGU,NC_,replace=False)]
for _ in range(25): dd=((rasgo[:,None]-cen_[None])**2).sum(2); a_c=dd.argmin(1); cen_=np.array([rasgo[a_c==q].mean(0) if (a_c==q).any() else cen_[q] for q in range(NC_)])
dd=np.sqrt(((rasgo[:,None]-cen_[None])**2).sum(2)); o2=dd.argsort(1)[:,:2]; d1=dd[np.arange(NGU),o2[:,0]]; d2=dd[np.arange(NGU),o2[:,1]]; mz=np.clip(d1/(d1+d2),0,.5)
GRUPO=np.repeat(np.c_[o2,np.round(mz*255)],PU*2,0).astype(int); print('grupos',NC_,np.bincount(o2[:,0],minlength=NC_).min())
P=np.array(P); hw=np.array(hw); ba=np.clip((1.44-hw[:,2])/.12,0,1); w=np.zeros((len(P),len(HU))); w[:,ix['cabeza']]=1-.6*ba; w[:,ix['pecho']]=.6*ba; I,K=vecinos(hw,kdd,4); dist=np.linalg.norm(hw-CD[I[:,0]],axis=1); ca=np.exp(-(dist/.045)**2)[:,None]
D={k:trae(DC[k]*(1-M._or)[:,None],I,K)*ca for k in DC if k in PELO_SIGUE}; D['cuello_largo']=np.array([[0,0,.018]])*(1-ba*.75)[:,None]; D['cabeza']=(hw-[0,-.03,1.43])*.07*(1-ba)[:,None]
pon(P-sum(D[n]*v for n,v in DEF.items() if n in D),np.array(N),np.array(U),w,np.array(CC),9,D,np.array(F),s=np.array(SS),alfa=True)
# ---- huesos y sus barras ----
JP=np.array([T[ix[n]] for n in NOM]); JD={}
jd=np.zeros((22,3)); 
def dj(k):
    r=np.zeros((22,3))
    for n in NOM:
        s=1 if n[-1]=='L' else -1; b=n[:-1]
        if k=='piernas_largo' and b in('pierna','pie','dedos'): r[ID[n]]=G[ix['muslo'+n[-1]]]@(M.A0[ix['pierna'+n[-1]]]-M.A0[ix['muslo'+n[-1]]])*.08+(G[ix['pierna'+n[-1]]]@(M.A0[ix['pie'+n[-1]]]-M.A0[ix['pierna'+n[-1]]])*.08 if b!='pierna' else 0)
        if k=='hombros' and b in('brazo','ante','mano'): r[ID[n]]=[s*.0163,0,0]
        if k=='cuello_largo' and n=='cabeza': r[ID[n]]=[0,0,.018]
    return r
for k in ('piernas_largo','hombros','cuello_largo'): JD[k]=dj(k)
# ---- escribir ----
p=np.concatenate(V['p']); piso=p[:,2].min(); print('piso',piso,'puntos',len(p)); assert len(p)<65536; p[:,2]-=piso; JP[:,2]-=piso; n=np.concatenate(V['n']); u=np.concatenate(V['u']); w=np.concatenate(V['w']); c=np.concatenate(V['c']); m=np.concatenate(V['m']); s=np.concatenate(V['s']); o=np.concatenate(V['o']); I=np.concatenate(IXO+IXA).astype('<u2'); OP=sum(x.size for x in IXO)
pd_=p+sum(np.concatenate(DV[k])*v for k,v in DEF.items() if k in DV); It=np.concatenate(IXO).reshape(-1,3); mt=m[It[:,0]]; bo=BVHTree.FromPolygons(pd_.tolist(),It[(mt!=8)&(mt!=7)&(mt!=3)&(mt!=11)].tolist()); bp_=BVHTree.FromPolygons(pd_.tolist(),It[(mt==0)].tolist()); ri=np.random.default_rng(1); R_=ri.normal(size=(40,3)); R_/=np.linalg.norm(R_,axis=1)[:,None]
nd=np.zeros_like(pd_); f_=np.cross(pd_[It[:,1]]-pd_[It[:,0]],pd_[It[:,2]]-pd_[It[:,0]]); [np.add.at(nd,It[:,e],f_) for e in range(3)]; nd/=np.maximum(np.linalg.norm(nd,axis=1),1e-12)[:,None]
for q in np.flatnonzero(np.isin(m,(0,1,4,5,11))):
    nn=nd[q]; o0=Vector(pd_[q]+nn*.0007); c0_=0; far=.055 if m[q]==0 else .11
    for r_ in R_:
        d_=r_+nn; l_=math.sqrt(d_@d_)
        if l_<1e-3: continue
        h_=(bp_ if m[q]==0 and pd_[q][2]>1.25 else bo).ray_cast(o0,Vector(d_/l_),far)
        if h_[0] is not None: c0_+=1-(h_[3]/far)**.7*.85
    o[q]=max(.34 if m[q]==0 else .12,1-c0_/len(R_)*(1.0 if m[q]==0 else 1.15))
print('oclusion media',o[m==0].mean().round(3),o[m==0].min().round(3))
# puntos ordenados: juntos los que comparten barras ya lo estan por pieza
rec=np.zeros(len(p),dtype=[('p','<i2',3),('m','u1'),('s','u1'),('n','i1',3),('o','i1'),('u','<i2',2),('j','u1',4),('w','u1',4),('c','u1',4)]); rec['p']=np.round(p*14000); rec['m']=m; rec['s']=np.round(np.clip(s,0,1)*255); rec['n']=np.round(np.clip(n,-1,1)*127); rec['o']=np.round(np.clip(o,0,1)*127); rec['u']=np.clip(np.round(u*16000),-32767,32767); j=np.argsort(-w,1)[:,:4]; ww=np.take_along_axis(w,j,1); ww/=ww.sum(1)[:,None]; wi=np.round(ww*255).astype(int); wi[:,0]+=255-wi.sum(1); rec['j']=np.where(wi>0,j,0); rec['w']=wi; hp=np.flatnonzero(m==9); assert (wi[hp][:,2:]==0).all(); rec['j'][hp,2]=GRUPO[:,0]; rec['j'][hp,3]=GRUPO[:,1]; rec['w'][hp,2]=GRUPO[:,2]; rec['c']=np.round(np.clip(c,0,255))
def planos(d):
    # x, y, z por separado, en diferencias y con los bytes altos y bajos aparte: comprime mucho mejor
    r=b''
    for e in range(3): q=np.diff(np.r_[0,d[:,e].astype(int)]).astype('<i2').view('<u2'); r+=(q>>8).astype('u1').tobytes()+(q&255).astype('u1').tobytes()
    return r
out=bytearray(b'ELL3'+struct.pack('<IIII',len(p),I.size,OP,len(TODO)+0)); out+=rec.tobytes()+I.tobytes(); out+=b'\0'*(-len(out)%4); info=[]
for k,_ in TODO:
    d=np.concatenate(DV[k]); mx=np.abs(d).max(); es=max(mx/32000,8e-6); q=np.round(d/es).astype('<i2'); on=np.abs(d).max(1)>(4e-5 if mx<.003 else 9e-5); e=np.flatnonzero(np.diff(np.r_[0,on.astype(int),0])); tr=[]
    for a,b in zip(e[::2],e[1::2]):
        if tr and a-tr[-1][1]<4: tr[-1][1]=b
        else: tr.append([a,b])
    tr=[(a,b-a) for a,b in tr]; dat=np.concatenate([q[a:a+l] for a,l in tr]) if tr else np.zeros((0,3),'<i2'); jq=JD.get(k); out+=struct.pack('<fIII',es,len(tr),len(dat),0 if jq is None else 1); out+=np.array(tr,'<u2').tobytes()+planos(dat); out+=b'\0'*(-len(out)%4)
    if jq is not None: out+=jq.astype('<f4').tobytes()
    info.append((k,round(mx*1000,2),len(dat)))
out+=JP.astype('<f4').tobytes(); open(SAL,'wb').write(out); print(info); print(len(p),'puntos',I.size//3,'triangulos',len(out),'bytes')
LIMI=B2.limites()
json.dump({"puntos":PUNTOS_,"barras":[[n,g_,e,*LIMI[n]] for n,g_,e,_ in M.BARRAS],"aspecto":B2.ASPECTO,"gestos":[[n,e] for n,e,_ in M.GESTOS],"fabrica":DEF,"colores":json.load(open("/srv/taller3d/trabajo/editor/colores.json"))},open(BJ,'w'),ensure_ascii=False)
open(RS,'w').write("//! Dónde se dobla cada hueso de Ella, en metros. Lo escribe herramientas/ella-propia/hornea.py.\npub const HUESOS: usize = 22;\n/// pelvis, lumbar, tórax, pecho, cuello, cabeza y por lado (derecha, izquierda): clavícula, brazo, antebrazo, mano, muslo, pierna, pie, dedos.\npub const PIV: [[f32; 3]; HUESOS] = ["+", ".join("["+", ".join("%.5f"%x for x in q)+"]" for q in JP)+"];\n"); print(np.c_[JP].round(3).tolist())
