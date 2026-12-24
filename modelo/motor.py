# Motor propio de personaje: base libre (CC0) + barras. Cada barra es un campo de desplazamiento suave definido con puntos de control.
# Metros, frente = -y, x>0 = su izquierda. Todas las barras van de -1 a 1; 0 = la base.
import numpy as np
Z=np.load('/srv/taller3d/trabajo/editor/base1.npz'); C=Z['co'].astype(float); NL=Z['nl'].astype(float); FA=Z['fa']; W=Z['W'].astype(float); FS=Z['fs']; HU=[str(h) for h in Z['hu']]; PA=Z['pa']; A0=Z['a']; B0=Z['z']; N0=int(Z['N0']); F0=Z['F0']; FS0=Z['fs0']; ix={h:i for i,h in enumerate(HU)}
OJO=np.array([.0329,-.1219,1.5344]); RO=.0119
def _redondea(X):
    e=np.vstack([FA[:,[0,1]],FA[:,[1,2]],FA[:,[2,3]],FA[:,[3,0]]]); e=np.unique(np.sort(e,1),axis=0); g=np.bincount(e.ravel(),minlength=len(X))
    def s(x,n):
        for _ in range(n): y=np.zeros_like(x); np.add.at(y,e[:,0],x[e[:,1]]); np.add.at(y,e[:,1],x[e[:,0]]); x=.5*x+.5*(y.T/g).T
        return x
    a=np.abs(X[:,0]); w=np.zeros(len(X))
    for px,pz,rx,rz,f in ((.031,1.5560,.024,.0080,1),(.0165,1.5490,.0085,.0120,1),(.0125,1.5170,.0050,.0140,.9),(.0250,1.4900,.0110,.0140,1),(.0480,1.4950,.0230,.0200,1),(.0330,1.5130,.0220,.0060,1),(.0160,1.4400,.0240,.0110,.9),(.0440,1.4550,.0220,.0170,.9),(0,1.5050,.0060,.0075,.55),(.0100,1.5030,.0060,.0060,.5)): w=np.maximum(w,f*np.exp(-((a-px)/rx)**4-((X[:,2]-pz)/rz)**4))
    q=np.minimum(np.linalg.norm((X-OJO)*[1,.7,1.25],axis=1),np.linalg.norm((X-OJO*[-1,1,1])*[1,.7,1.25],axis=1)); w*=(X[:,1]<-.055)*np.clip((q-.0140)/.0045,0,1); w=s(w,5)*np.clip((q-.0135)/.003,0,1); return X*(1-w[:,None])+s(X.copy(),22)*w[:,None]
C=_redondea(C)
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
_ho=(FS==17)|np.isin(FS,(2,3,4,5,7,8,22)); _vh=np.zeros(len(C),bool); _vh[FA[_ho].ravel()]=True
def cerca(x,z,yb=None):
    """Punto de la superficie visto de frente en (x,z); con yb, el mas cercano a (x,yb,z)."""
    i=np.where(_vh)[0]
    if yb is not None: return C[i[((C[i]-[x,yb,z])**2).sum(1).argmin()]]
    d=np.hypot(C[i,0]-x,C[i,2]-z); j=i[d<.0032]; j=j if len(j) else i[d.argsort()[:4]]; k=j[C[j,1]<C[j,1].min()+.004]; return C[k[((C[k]-[x,0,z])**2)[:,[0,2]].sum(1).argmin()]]
# ---- puntos de control (derecha se refleja) ----
P={}
for n,x,z in (('frente',0,1.600),('frente2',.034,1.592),('glabela',0,1.558),('nasion',0,1.5425),('puente',0,1.523),('punta',0,1.504),('base',0,1.4935),('filtro',0,1.484),('ls',0,1.4765),('boca',0,1.467),('li',0,1.4565),('surco',0,1.4475),('menton',0,1.436),
  ('ala',.0150,1.499),('ala2',.0085,1.510),('pla',.0095,1.524),('com',.0246,1.467),('lsl',.012,1.4748),('lil',.012,1.4572),('ceja1',.014,1.558),('ceja2',.032,1.563),('ceja3',.051,1.557),('pom',.054,1.512),('pom2',.036,1.512),('mej',.044,1.484),('nlab',.028,1.485),('mentl',.018,1.434),('oi',.0205,1.5335),('oe',.0465,1.535),('os',.033,1.5465),('ob',.033,1.5245)): P[n]=cerca(x,z)
for n,q in (('sien',(.066,-.090,1.562)),('gon',(.056,-.055,1.455)),('mand',(.043,-.095,1.440)),('gon2',(.066,-.055,1.485)),('papada',(0,-.110,1.424)),('papada2',(.028,-.085,1.427)),('papada3',(0,-.088,1.412)),('coron',(0,-.03,1.641)),('nuca',(0,.075,1.56)),('nuca2',(0,.045,1.47)),('lado',(.076,-.01,1.58)),('oreja',(.071,-.062,1.522)),('oreja2',(.066,-.060,1.490)),('detras',(.066,.02,1.50)),('cu1',(.060,-.03,1.42)),('cu2',(0,-.080,1.395)),('cu3',(0,.05,1.42))): P[n]=cerca(q[0],q[2],q[1])
P['obola']=OJO+[0,.030,0]
NP=[];PX=[]
for n,p in P.items():
    NP.append((n,1)); PX.append(p)
    if p[0]>.004: NP.append((n,-1)); PX.append(p*[-1,1,1])
PX=np.array(PX); PI={k:i for i,k in enumerate(NP)}
def _k(a,b): return np.linalg.norm(a[:,None]-b[None],axis=2)**3*1e3
_n=len(PX); _M=np.block([[_k(PX,PX)+1e-7*np.eye(_n),np.c_[np.ones(_n),PX]],[np.c_[np.ones(_n),PX].T,np.zeros((4,4))]]); _Mi=np.linalg.inv(_M)
def campo(mov,X):
    """mov: punto -> (dx,dy,dz) en mm, dx positivo hacia afuera. Devuelve el desplazamiento en X."""
    D=np.zeros((_n+4,3))
    for n,d in mov.items():
        for s in (1,-1):
            if (n,s) in PI: D[PI[(n,s)]]=np.array(d)*[s,1,1]*1e-3
    co=_Mi@D; r=np.zeros_like(X); m=(X[:,2]>1.36)
    if m.any(): Y=X[m]; r[m]=(_k(Y,PX)@co[:_n]+np.c_[np.ones(len(Y)),Y]@co[_n:])*ss(1.375,1.425,Y[:,2]+.10*np.clip(-Y[:,1]-.05,0,.1))[:,None]
    return r
def _ojos(X,f):
    r=np.zeros_like(X)
    for s in (1,-1):
        o=OJO*[s,1,1]; d=(X-o)*[s,1,1]; q=np.linalg.norm(d*[1,.8,1],axis=1); w=(1-ss(.0155,.036,q))*(X[:,1]<-.075); m=w>0
        if m.any(): r[m]+=(f(d[m])-d[m])*[s,1,1]*w[m,None]
    return r
def _esf(d): q=np.linalg.norm(d,axis=1); return q,np.arctan2(d[:,0],-d[:,1]),np.arctan2(d[:,2],np.hypot(d[:,0],d[:,1]))
def _car(q,lo,la): return np.stack([q*np.cos(la)*np.sin(lo),-q*np.cos(la)*np.cos(lo),q*np.sin(la)],1)
def _giro(d,g): a=np.radians(g); return np.stack([d[:,0]*np.cos(a)-d[:,2]*np.sin(a),d[:,1],d[:,0]*np.sin(a)+d[:,2]*np.cos(a)],1)
def _abre(ar,ab): 
    def f(d): q,lo,la=_esf(d); return _car(q,lo,la*np.where(la>0,1+ar,1+ab))
    return f
def _cierra(d):
    q,lo,la=_esf(d); e=.40*np.clip(1-(np.abs(lo-.08)/1.0)**2,0,1); n=np.where(la>0,-.16+(la-e)*1.0,-.18+(la+e)*.9); la2=np.where(np.abs(la)<1.0,np.where(la>0,la-(e+.16)*(1-ss(e,.95,la)),la+(e-.18)*(1-ss(e,.8,-la))),la); return _car(q*(1+.02*(np.abs(la)<.6)),lo,la2)
def _largo(k):
    def f(d): q,lo,la=_esf(d); return _car(q,lo*(1+k),la)
    return f
_or=np.zeros(len(C)); _or[FA[np.isin(FS,(4,5))].ravel()]=1
_ed=np.vstack([FA[:,[0,1]],FA[:,[1,2]],FA[:,[2,3]],FA[:,[3,0]]]); _ed=np.unique(np.sort(_ed,1),axis=0); _dg=np.bincount(_ed.ravel(),minlength=len(C))
def suave(x,n):
    x=np.asarray(x,float)
    for _ in range(n): y=np.zeros_like(x); np.add.at(y,_ed[:,0],x[_ed[:,1]]); np.add.at(y,_ed[:,1],x[_ed[:,0]]); x=.5*x+.5*(y.T/_dg).T
    return x
_ors=np.clip(suave(_or,4)*1.35-.35,0,1)*_or
def _oreja(X,modo):
    r=np.zeros_like(X); s=np.sign(X[:,0])
    if len(X)==len(C): e=_ors
    else: return r
    if modo=='punta': t=np.clip((X[:,2]-1.512)/.022,0,1); u=t**1.5*e; r[:,1]=-(X[:,1]+.040)*.85*t**1.1*e+u*.017; r[:,2]=u*.024; r[:,0]=s*u*.007
    else: o=np.stack([s*.068,np.full(len(X),-.05),np.full(len(X),1.508)],1); r=(X-o)*.25*e[:,None]
    return r
def _peso(X,*hs):
    """Peso de los huesos en X, tomado del punto mas cercano de la base."""
    return _pw(X)[:,[ix[h] for h in hs]].sum(1)
_cache={}
def _pw(X):
    k=id(X)
    if k in _cache and _cache[k][0] is X: return _cache[k][1]
    if len(X)==len(C) and np.array_equal(X,C): w=W
    else:
        import mathutils; t=mathutils.kdtree.KDTree(len(C)); [t.insert(p,i) for i,p in enumerate(C)]; t.balance(); w=np.zeros((len(X),W.shape[1]))
        for i,p in enumerate(X):
            q=t.find_n(p,4); f=np.array([1/(d+1e-4) for _,_,d in q]); w[i]=(W[[j for _,j,_ in q]]*f[:,None]).sum(0)/f.sum()
    _cache[k]=(X,w); return w
def gau(X,p,r): return np.exp(-(((X-np.array(p))/np.array(r))**2).sum(1))
TOR=('pelvis','lumbar','torax','pecho','clavL','clavR'); 
def _hueso(X,nombres,largo=0,grueso=0):
    """Alarga o engrosa tramos; lo que cuelga del tramo se mueve entero."""
    w=_pw(X); r=np.zeros_like(X); P0=A0.copy(); d=np.zeros_like(A0)
    ax=B0-A0; ax=ax/np.linalg.norm(ax,axis=1)[:,None]
    for i,h in enumerate(HU):
        p=PA[i]
        if p>=0: d[i]=d[p]+( (A0[i]-A0[p])@ax[p]*ax[p]*largo if HU[p][:-1] in nombres else 0)
    for i,h in enumerate(HU):
        m=w[:,i]>1e-4
        if not m.any(): continue
        v=X[m]-A0[i]; t=(v@ax[i])[:,None]*ax[i]; e=np.tile(d[i],(m.sum(),1)); 
        if h[:-1] in nombres: e=e+t*largo+(v-t)*grueso
        r[m]+=e*w[m,i:i+1]
    return r
def _dedos(n): return [n]+[f'{d}{j}' for d in('indice','medio','anular','menique','pulgar') for j in (1,2,3)] if n=='mano' else ['pie','dedos']
def _escala(X,raiz,hijos,k):
    w=_pw(X); r=np.zeros_like(X)
    for s in 'LR': o=A0[ix[raiz+s]]; q=sum(w[:,ix[h+s]] for h in hijos if h+s in ix); r+=(X-o)*k*q[:,None]
    return r
def _cuerpo(X,q):
    r=np.zeros_like(X); tw=_peso(X,*TOR); mu=_peso(X,'musloL','musloR'); z=X[:,2]; x=X[:,0]
    if q=='cintura': f=.15*np.exp(-((z-1.055)/.085)**2)*tw; r[:,0]=x*f; r[:,1]=(X[:,1]+.05)*f*.7
    if q=='cadera': f=.10*np.exp(-((z-.83)/.105)**2)*np.clip(tw+mu,0,1); r[:,0]=x*f; r[:,1]=(X[:,1]-.0)*f*.45
    if q=='busto':
        for s in (1,-1): r+=(gau(X,(s*.082,-.115,1.185),(.075,.075,.075))*tw)[:,None]*(X-[s*.078,-.05,1.20])*[.18,.30,.14]
    if q=='gluteos':
        for s in (1,-1): r+=gau(X,(s*.085,.085,.835),(.08,.06,.075))[:,None]*np.array([0,.014,.004])
    if q=='gluteos_alto':
        for s in (1,-1): r+=gau(X,(s*.082,.085,.800),(.075,.060,.070))[:,None]*np.array([0,.004,.017])+gau(X,(s*.090,.070,.745),(.060,.050,.035))[:,None]*np.array([0,-.007,.004])
    if q=='hombros': f=.10*ss(1.16,1.31,z)*tw*(1-ss(1.36,1.40,z)); r[:,0]=x*f; b=_peso(X,*[h for h in HU if h[:-1] in('brazo','ante','mano') or h[:-2] in('indice','medio','anular','menique','pulgar')]); r[:,0]+=np.sign(x)*.163*.10*b
    if q=='torso': f=.08*tw*ss(1.08,1.20,z)*(1-ss(1.33,1.40,z)); r[:,0]=x*f; r[:,1]=X[:,1]*f*.6
    return r
def _cabeza(X,k):
    w=_peso(X,'cabeza'); o=np.array([0,-.03,1.43]); return (X-o)*k*w[:,None]
def _cuello(X,modo):
    z=X[:,2]; k=ss(1.33,1.385,z)*(1-ss(1.42,1.475,z-.25*np.clip(-X[:,1]-.05,0,.1)))*(abs(X[:,0])<.12)*(1-ss(-.075,-.10,X[:,1])*ss(1.41,1.43,z)); r=np.zeros_like(X)
    if modo=='grueso': r[:,0]=X[:,0]*.18*k; r[:,1]=(X[:,1]+.022)*.13*k
    else: r[:,2]=.018*ss(1.355,1.43,z)
    return r
def _alza(d,*ns): return {n:(0,0,d) for n in ns}
BOCA=('com','ls','li','lsl','lil','boca')
CEJA=None
def _ceja(X,m):
    r=np.zeros_like(X)
    if CEJA is None or len(X)!=len(CEJA['t']): return r
    t,h=CEJA['t'],CEJA['h']; r[:,2]={'z':np.full(len(t),.0050),'g':(t-.45)*.010,'a':np.sin(np.clip(t/.7,0,1)*1.57)*.0040-np.clip(t-.7,0,1)*.010,'h':h*.0022}[m]; return r
# ---- gestos: se guardan igual que las barras, pero van de 0 a 1 ----
GESTOS=[]
# ---- las barras: nombre, grupo, etiqueta, funcion(X) para +1 ----
def cp(m): return lambda X:campo(m,X)
BARRAS=[
('cara_ancho','Cara','Ancho de la cara',cp({'pom':(5,0,0),'sien':(3.5,0,0),'gon2':(5,0,0),'gon':(4.5,0,0),'mej':(3.5,0,0),'mand':(3,0,0),'oreja':(4,0,0),'oreja2':(4,0,0),'lado':(3,0,0),'mentl':(1,0,0),'ceja3':(1.5,0,0),'oe':(0,0,0)})),
('mandibula','Cara','Mandíbula',cp({'gon':(9,0,-1),'mand':(8,0,0),'gon2':(5,0,0),'mej':(3.2,0,0),'mentl':(2.5,0,0),'oreja2':(1.5,0,0)})),
('menton_ancho','Cara','Ancho del mentón',cp({'mentl':(5,.5,0),'mand':(3.5,0,0)})),
('menton_largo','Cara','Largo del mentón',cp({'menton':(0,0,-6),'mentl':(0,0,-5.5),'papada':(0,0,-4),'mand':(0,0,-3.5),'surco':(0,0,-2.5),'gon':(0,0,-1)})),
('menton_adelante','Cara','Mentón hacia adelante',cp({'menton':(0,-5,0),'mentl':(0,-4,0),'surco':(0,-1.5,0),'papada':(0,-2.5,0)})),
('papada','Cara','Papada',cp({'papada':(0,-2.5,-6),'papada2':(1.5,-1.5,-6),'papada3':(0,-6,-5),'cu2':(0,-3,0),'gon':(0,0,-1)})),
('pomulos','Cara','Pómulos',cp({'pom':(3.5,-2.5,0),'pom2':(0,-1.5,0)})),
('mejillas','Cara','Mejillas llenas',cp({'mej':(3,-4,0),'nlab':(0,-2.2,0),'gon2':(1.5,0,0),'pom2':(0,-1,0)})),
('frente','Cara','Frente redonda',cp({'frente':(0,-5,0),'frente2':(0,-4,0),'glabela':(0,-.8,0)})),
('cara_largo','Cara','Largo de la cara',cp({**_alza(-3,'punta','base','ala','ala2','filtro','nlab'),**_alza(-5,*BOCA),**_alza(-6.5,'surco'),**_alza(-7.5,'menton','mentl','papada'),'mand':(0,0,-6),'mej':(0,0,-3.5),'gon':(0,0,-4),'puente':(0,0,-1.5),'pom':(0,0,-1),'pom2':(0,0,-1.5)})),
('ojo_tamano','Ojos','Tamaño',lambda X:_ojos(X,lambda d:d*1.22)),
('ojo_largo','Ojos','Largo',lambda X:_ojos(X,_largo(.20))),
('ojo_apertura','Ojos','Apertura',lambda X:_ojos(X,_abre(.36,.22))),
('ojo_inclinacion','Ojos','Inclinación',lambda X:_ojos(X,lambda d:_giro(d,9))),
('ojo_separacion','Ojos','Separación',lambda X:_ojos(X,lambda d:d+[.0035,0,0])),
('ojo_altura','Ojos','Altura',lambda X:_ojos(X,lambda d:d+[0,0,.0045])),
('parpado','Ojos','Párpado lleno',lambda X:sum(gau(X,(s*.034,-.130,1.5540),(.020,.02,.0080))[:,None]*np.array([0,-.0040,-.0004])+gau(X,(s*.0165,-.128,1.549),(.010,.02,.014))[:,None]*np.array([0,-.0055,0]) for s in(1,-1))),
('ojera','Ojos','Bolsita bajo el ojo',lambda X:sum(gau(X,(s*.033,-.130,1.5215),(.013,.02,.0034))[:,None]*np.array([0,-.0022,0]) for s in(1,-1))),
('ceja_hueso','Cejas','Hueso de la ceja',cp({'ceja1':(0,-3,0),'ceja2':(0,-4,0),'ceja3':(0,-3,0),'glabela':(0,-2.5,0)})),
('ceja_altura','Cejas','Altura',lambda X:_ceja(X,'z')),
('ceja_inclinacion','Cejas','Inclinación',lambda X:_ceja(X,'g')),
('ceja_arco','Cejas','Arco',lambda X:_ceja(X,'a')),
('ceja_grosor','Cejas','Grosor',lambda X:_ceja(X,'h')),
('nariz_ancho','Nariz','Ancho de las alas',cp({'ala':(4.2,0,0),'ala2':(1.6,0,0)})),
('nariz_puente_ancho','Nariz','Ancho del puente',cp({'pla':(3,0,0),'ala2':(1.6,0,0)})),
('nariz_puente','Nariz','Altura del puente',cp({'nasion':(0,-4,0),'puente':(0,-3,0),'pla':(0,-1.5,0)})),
('nariz_punta','Nariz','Punta hacia arriba',cp({'punta':(0,0,4),'base':(0,0,2)})),
('nariz_largo','Nariz','Largo',cp({'punta':(0,0,-4.5),'base':(0,0,-4.5),'ala':(0,0,-4.5),'ala2':(0,0,-3.5),'filtro':(0,0,-1.5),'puente':(0,0,-1.5)})),
('nariz_saliente','Nariz','Cuánto sobresale',cp({'punta':(0,-5,0),'base':(0,-3,0),'ala':(0,-1.5,0),'ala2':(0,-2.5,0),'puente':(0,-2.2,0)})),
('boca_ancho','Boca','Ancho',cp({'com':(4.5,.6,0),'lsl':(2.2,0,0),'lil':(2.2,0,0),'nlab':(1.2,0,0)})),
('labio_sup','Boca','Labio superior',cp({'ls':(0,-1.8,1.9),'lsl':(0,-1.6,1.9),'filtro':(0,0,.6)})),
('labio_inf','Boca','Labio inferior',cp({'li':(0,-2.2,-1.9),'lil':(0,-2,-1.7),'surco':(0,0,-.8)})),
('boca_altura','Boca','Altura',cp({**_alza(4,*BOCA),'filtro':(0,0,2),'surco':(0,0,2.5),'nlab':(0,0,1.5)})),
('comisuras','Boca','Comisuras hacia arriba',cp({'com':(.8,.6,2.6)})),
('boca_adelante','Boca','Labios hacia adelante',cp({'com':(0,-1.2,0),'ls':(0,-3,0),'li':(0,-3,0),'lsl':(0,-2.6,0),'lil':(0,-2.6,0),'boca':(0,-2.8,0),'filtro':(0,-1.5,0)})),
('oreja_punta','Orejas','Punta de elfa',lambda X:_oreja(X,'punta')),
('oreja_tamano','Orejas','Tamaño',lambda X:_oreja(X,'t')),
('cabeza','Cuerpo','Tamaño de la cabeza',lambda X:_cabeza(X,.07)),
('cuello_grueso','Cuerpo','Grosor del cuello',lambda X:_cuello(X,'grueso')),
('cuello_largo','Cuerpo','Largo del cuello',lambda X:_cuello(X,'largo')),
('hombros','Cuerpo','Hombros',lambda X:_cuerpo(X,'hombros')),
('torso','Cuerpo','Ancho del torso',lambda X:_cuerpo(X,'torso')),
('busto','Cuerpo','Busto',lambda X:_cuerpo(X,'busto')),
('cintura','Cuerpo','Cintura',lambda X:_cuerpo(X,'cintura')),
('cadera','Cuerpo','Cadera',lambda X:_cuerpo(X,'cadera')),
('gluteos','Cuerpo','Glúteos',lambda X:_cuerpo(X,'gluteos')),
('gluteos_alto','Cuerpo','Altura de los glúteos',lambda X:_cuerpo(X,'gluteos_alto')),
('brazos','Brazos y piernas','Grosor de los brazos',lambda X:_hueso(X,('brazo','ante'),0,.18)),
('manos','Brazos y piernas','Tamaño de las manos',lambda X:_escala(X,'mano',_dedos('mano'),.14)),
('piernas_largo','Brazos y piernas','Largo de las piernas',lambda X:_hueso(X,('muslo','pierna'),.08,0)),
('muslos','Brazos y piernas','Muslos',lambda X:_hueso(X,('muslo',),0,.14)),
('pantorrillas','Brazos y piernas','Pantorrillas',lambda X:_hueso(X,('pierna',),0,.14)),
('pies','Brazos y piernas','Tamaño de los pies',lambda X:_escala(X,'pie',_dedos('pie'),.12)),
]
GESTOS=[
('orgullo','Orgullo',lambda X:campo({'com':(.9,.3,1.5),'ls':(0,.2,.2),'ceja1':(-.2,-.2,-1.0),'ceja2':(0,0,.5),'ceja3':(.2,0,1.5),'pom':(.3,-.5,.5),'nlab':(.4,-.3,.5)},X)+_ojos(X,_abre(-.20,-.05))),
('sonrisa','Sonrisa',lambda X:campo({'com':(3.6,1.2,4.6),'ls':(0,.6,.5),'lsl':(1.2,.3,1.2),'li':(0,.8,.2),'lil':(1.0,.6,.6),'mej':(2.0,-2.4,2.0),'nlab':(1.6,-1.6,2.0),'pom2':(0,-1.6,1.6),'pom':(.6,-1,1.2),'ala':(.8,0,.3)},X)+_ojos(X,_abre(-.10,-.28))),
('enojo','Enojo',lambda X:campo({'ceja1':(-1.6,-1.2,-4.2),'ceja2':(-.8,-1,-2.6),'ceja3':(0,0,-.6),'glabela':(0,-1.2,-2),'nasion':(0,-.4,-.5),'com':(-.4,0,-1.6),'ls':(0,0,-.4),'li':(0,.3,.5),'ala':(.8,0,.5)},X)+_ojos(X,_abre(-.16,-.16))+(_ceja(X,'g')*.35+np.array([0,-.0012,0]) if CEJA is not None and len(X)==len(CEJA['t']) else 0)),
('sorpresa','Sorpresa',lambda X:campo({'ceja1':(0,0,4),'ceja2':(0,0,5),'ceja3':(0,0,4),'glabela':(0,0,2),'frente':(0,0,1),'com':(-1.4,-.4,-.4),'menton':(0,0,-1.5)},X)+_ojos(X,_abre(.34,.20))),
('cierra','Ojos cerrados',lambda X:_ojos(X,_cierra)),
]
def aplica(v,X=None):
    X=C if X is None else X; r=X.copy()
    for n,_,_,f in BARRAS:
        if v.get(n): r=r+f(X)*v[n]
    return r
def ojo(v,s):
    """Centro y escala del globo del ojo."""
    o=OJO*[s,1,1]; return o+np.array([s*.0035*v.get('ojo_separacion',0),0,.0045*v.get('ojo_altura',0)]), 1+.22*v.get('ojo_tamano',0)
