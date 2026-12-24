"""Barras que faltaban al comparar con otros editores (ver parametros.py). Nacen en 0: no cambian nada hasta darles valor."""
import numpy as np
import motor as M
from motor import C,cerca,gau,ss,_ojos,_esf,_car,_giro,_k,_oreja
P=dict(M.P)
for n,x,z in (('gib1',0,1.533),('gib2',0,1.513),('fosa',.0085,1.4945),('puL',.0060,1.5035),('cup',.0055,1.4772),('fil',.0046,1.4835),('lib',.0065,1.4553),('mejA',.034,1.499),('hund',.048,1.4915),('mejB',.034,1.461),('nl2',.0225,1.4775),('lag',.0205,1.519),('fre3',.052,1.583),('ment2',.010,1.4345),('esq',.030,1.4665)): P[n]=cerca(x,z)
for n,q in (('mejL',(.060,-.078,1.492)),('mejC',(.052,-.082,1.462)),('temp',(.070,-.074,1.545)),('manA',(.050,-.075,1.446)),('cran1',(.060,.020,1.61)),('cran2',(0,.060,1.605)),('cran3',(.050,.060,1.55)),('cran4',(0,-.085,1.632))): P[n]=cerca(q[0],q[2],q[1])
NP=[];PX=[]
for n,p in P.items():
    NP.append((n,1)); PX.append(p)
    if p[0]>.003: NP.append((n,-1)); PX.append(p*[-1,1,1])
PX=np.array(PX); PI={k:i for i,k in enumerate(NP)}; _n=len(PX)
_M=np.block([[_k(PX,PX)+1e-7*np.eye(_n),np.c_[np.ones(_n),PX]],[np.c_[np.ones(_n),PX].T,np.zeros((4,4))]]); _Mi=np.linalg.inv(_M)
def campo(mov,X):
    D=np.zeros((_n+4,3))
    for n,d in mov.items():
        for s in (1,-1):
            if (n,s) in PI: D[PI[(n,s)]]=np.array(d)*[s,1,1]*1e-3
    co=_Mi@D; r=np.zeros_like(X); m=X[:,2]>1.36
    if m.any(): Y=X[m]; r[m]=(_k(Y,PX)@co[:_n]+np.c_[np.ones(len(Y)),Y]@co[_n:])*ss(1.375,1.425,Y[:,2]+.10*np.clip(-Y[:,1]-.05,0,.1))[:,None]
    return r
def cp(m): return lambda X:campo(m,X)
def pun(*l):
    """Suma de bultos o hundidos chicos: (x,y,z, rx,ry,rz, dx,dy,dz en mm)."""
    def f(X):
        r=np.zeros_like(X)
        for x,y,z,a,b,c,dx,dy,dz in l:
            for s in ((1,-1) if x>0 else (1,)): r+=gau(X,(s*x,y,z),(a,b,c))[:,None]*np.array([s*dx,dy,dz])*1e-3
        return r
    return f
def lat(f0):
    def f(d): q,lo,la=_esf(d); return _car(q,lo,f0(lo,la))
    return lambda X:_ojos(X,f)
def cab(ex,ey,ez):
    o=np.array([0,-.02,1.535])
    def f(X): w=ss(1.545,1.60,X[:,2])+ss(-.045,.0,X[:,1])*ss(1.47,1.52,X[:,2]); w=np.clip(w,0,1)*(1-ss(.98,1.0,0*w)); return (X-o)*[ex,ey,ez]*w[:,None]
    return f
def ore(m):
    def f(X):
        r=np.zeros_like(X); 
        if len(X)!=len(C): return r
        e=M._ors[:,None]; s=np.sign(X[:,0]); o=np.stack([s*.068,np.full(len(X),-.052),np.full(len(X),1.505)],1); d=X-o
        if m=='abre': a=.45; v=np.stack([s*(np.abs(d[:,0])*np.cos(a)+d[:,1]*np.sin(a)),-np.abs(d[:,0])*np.sin(a)+d[:,1]*np.cos(a),d[:,2]],1); r=v-d
        if m=='gira': a=.30; r=np.stack([0*s,d[:,1]*np.cos(a)+d[:,2]*np.sin(a),-d[:,1]*np.sin(a)+d[:,2]*np.cos(a)],1)-np.stack([0*s,d[:,1],d[:,2]],1)
        if m=='sube': r=np.tile([0,0,.006],(len(X),1))
        if m=='largo': r=np.stack([0*s,0*s,d[:,2]*.28],1)
        if m=='lobulo': r=np.stack([s*.0004,0*s,-.0055*np.ones(len(X))],1)*ss(1.496,1.484,X[:,2])[:,None]
        return r*e
    return f
A=lambda d,*n:{k:(0,0,d) for k in n}
N=[ # id, grupo, etiqueta, funcion, minimo
('madurez','General','Madurez',lambda X:campo({'mejA':(0,1.4,-1.4),'mej':(0,1.6,-1),'hund':(-1.4,1.6,0),'mejC':(.6,0,-1.6),'nl2':(0,.8,0),'com':(0,0,-1),'temp':(-1.4,0,0),'ls':(0,.8,-.3),'li':(0,.6,0)},X)+pun((.027,-.137,1.486,.005,.01,.012,0,1.1,0))(X),0),
('rasgos','General','Rasgos marcados',cp({'pom':(1.6,-1.6,0),'hund':(-1.8,1.6,0),'ceja2':(0,-1.4,0),'gon':(1.6,0,0),'mentl':(0,-1,0),'nasion':(0,-1,0),'manA':(1,0,0)}),-1),
('saliente','General','Cara hacia adelante',cp({k:(0,-4,0) for k in ('punta','base','ala','ala2','ls','li','lsl','lil','com','boca','filtro','surco','mej','mejA','nlab','puente')}),-1),
('inclina','General','Rasgos hacia arriba',cp({'oe':(0,0,2.4),'ceja3':(0,0,3),'ceja2':(0,0,1),'com':(0,0,1.2),'pom':(0,0,2),'mejL':(0,0,1.4),'oi':(0,0,-.4)}),-1),
('craneo_alto','Frente','Alto del cráneo',cab(0,0,.13),-1),('craneo_ancho','Frente','Ancho del cráneo',cab(.10,0,0),-1),('craneo_fondo','Frente','Fondo del cráneo',cab(0,.10,0),-1),
('frente_alto','Frente','Alto de la frente',cp({**A(5,'frente','frente2','fre3'),**A(6,'cran4'),'glabela':(0,0,.6)}),-1),
('frente_plana','Frente','Frente inclinada',cp({'frente':(0,5,0),'frente2':(0,5,0),'fre3':(0,3.5,0),'glabela':(0,-1,0)}),-1),
('sienes','Frente','Sienes llenas',cp({'sien':(4,-.6,0),'temp':(3.6,-.6,0),'fre3':(1.6,0,0)}),-1),
('entrecejo','Frente','Entrecejo',cp({'glabela':(0,-3.4,0),'nasion':(0,-1.2,0)}),-1),
('hueso_altura','Cejas','Altura del hueso',cp({**A(3.6,'ceja1','ceja2','ceja3'),'glabela':(0,0,1.8)}),-1),('hueso_dentro','Cejas','Hueso, parte interior',cp({'ceja1':(0,-3.6,0),'glabela':(0,-1.2,0)}),-1),('hueso_fuera','Cejas','Hueso, parte exterior',cp({'ceja3':(1.2,-3.4,0),'temp':(.8,0,0)}),-1),
('ceja_separacion','Cejas','Separación',lambda X:M._ceja(X,'x'),-1),('ceja_largo','Cejas','Largo',lambda X:M._ceja(X,'l'),-1),
('ojo_fondo','Ojos','Profundidad',lambda X:_ojos(X,lambda d:d+[0,.0036,0]),-1),
('ojo_esq_dentro','Ojos','Esquina interior',lat(lambda lo,la:la+.16*ss(.05,.75,-lo)),-1),('ojo_esq_fuera','Ojos','Esquina exterior',lat(lambda lo,la:la+.16*ss(.15,.9,lo)),-1),
('ojo_abre_dentro','Ojos','Apertura interior',lat(lambda lo,la:la*(1+.32*np.exp(-((lo+.42)/.30)**2))),-1),('ojo_abre_centro','Ojos','Apertura del centro',lat(lambda lo,la:la*(1+.30*np.exp(-((lo-.05)/.28)**2))),-1),('ojo_abre_fuera','Ojos','Apertura exterior',lat(lambda lo,la:la*(1+.34*np.exp(-((lo-.52)/.30)**2))),-1),
('epicanto','Ojos','Pliegue interior (epicanto)',pun((.0205,-.128,1.5385,.0050,.012,.0060,1.3,-1.7,-1.5),(.0190,-.128,1.5315,.0040,.012,.0045,.6,-.9,.3)),-1),
('doble_parpado','Ojos','Doble párpado',pun((.033,-.133,1.5478,.0150,.014,.00135,0,1.7,0),(.033,-.133,1.5506,.0150,.014,.0021,0,-1.0,0)),-1),('pliegue_altura','Ojos','Altura del pliegue',pun((.034,-.132,1.5490,.0155,.014,.0042,0,-.5,1.9)),-1),
('ojera_hundida','Ojos','Ojera hundida',pun((.026,-.132,1.5165,.0105,.014,.0042,0,1.9,0)),-1),
('nariz_tamano','Nariz','Tamaño general',cp({'punta':(0,-2.4,-1.4),'base':(0,-1.4,-1.4),'ala':(2,-.8,-1),'ala2':(1.2,-1,0),'pla':(.8,-.6,0),'puente':(0,-1.4,0),'gib1':(0,-1,0),'gib2':(0,-1.8,0)}),-1),
('nariz_altura','Nariz','Posición vertical',cp({**A(4,'punta','base','ala','ala2','fosa','puL','gib2'),**A(2.4,'puente','pla'),'filtro':(0,0,1.6),'fil':(0,0,1.6)}),-1),
('giba_alta','Nariz','Curva del puente, arriba',cp({'gib1':(0,-2.6,0),'puente':(0,-1.2,0)}),-1),('giba_baja','Nariz','Curva del puente, abajo',cp({'gib2':(0,-2.6,0),'puente':(0,-1.2,0)}),-1),
('punta_ancho','Nariz','Ancho de la punta',cp({'puL':(2.2,0,0)}),-1),('punta_filo','Nariz','Punta afilada',cp({'punta':(0,-2,0),'puL':(-.9,.9,0)}),-1),
('fosa_tamano','Nariz','Tamaño de las fosas',cp({'fosa':(1.1,0,1.5),'ala':(1.2,0,0)}),-1),('fosa_altura','Nariz','Altura de las alas',cp({'ala':(0,0,2.4),'fosa':(0,0,1.2)}),-1),('tabique','Nariz','Tabique hacia abajo',cp({'base':(0,-.6,-2.2)}),-1),
('cachetes','Mejillas','Cachetes',cp({'mej':(3.4,-4.2,-.3),'mejA':(1.4,-3.6,-.6),'mejB':(2.6,-3.2,-.8),'mejC':(4.2,-1.4,-1),'mejL':(3.2,-.4,0),'hund':(3.2,-2.8,0),'gon2':(1.6,0,0)}),-1),
('pomulo_altura','Mejillas','Altura del pómulo',cp({'pom':(0,0,4.5),'pom2':(0,0,2.4),'hund':(0,0,2.4)}),-1),('pomulo_ancho','Mejillas','Ancho del pómulo',cp({'pom':(4.4,0,0),'temp':(1.2,0,0),'mejL':(2.4,0,0)}),-1),('pomulo_saliente','Mejillas','Pómulo hacia adelante',cp({'pom':(0,-3.6,0),'pom2':(0,-2.4,0)}),-1),
('manzana','Mejillas','Manzana de la mejilla',cp({'mejA':(.5,-4.2,.8),'pom2':(0,-2,0),'nlab':(0,-.9,0)}),-1),('mejilla_hundida','Mejillas','Hueco bajo el pómulo',cp({'hund':(-3,3.4,0),'mej':(-1,1.6,0),'mejL':(-1.6,0,0)}),-1),('mejilla_baja','Mejillas','Mejilla baja',cp({'mejB':(1.4,-3.4,0),'mejC':(2.8,-1,-.6),'mej':(.8,-1.2,0)}),-1),('mejilla_lado','Mejillas','Mejilla de costado',cp({'mejL':(4,0,0),'mejC':(3.2,0,0),'gon2':(2,0,0)}),-1),('mejilla_dentro','Mejillas','Junto a la nariz',cp({'nlab':(0,-3,0),'lag':(0,-1.6,0)}),-1),
('hoyuelos','Mejillas','Hoyuelos',pun((.0355,-.126,1.4690,.0030,.012,.0052,-.6,2.4,0)),0),('surco_nasal','Mejillas','Surco de la sonrisa',pun((.0275,-.137,1.4830,.0034,.012,.0125,0,1.7,0),(.0325,-.135,1.4865,.0050,.012,.0110,0,-.9,0)),0),
('cupido','Boca','Arco de Cupido',cp({'cup':(0,-.4,1.6),'ls':(0,0,-1.1)}),-1),('cupido_ancho','Boca','Ancho del arco',cp({'cup':(1.8,0,0),'fil':(1,0,0)}),-1),('filtrum','Boca','Surco nariz-labio',cp({'filtro':(0,1.7,0),'fil':(0,-.9,0)}),-1),
('labio_sup_vol','Boca','Volumen del labio superior',cp({'ls':(0,-2.4,0),'cup':(0,-2.4,0),'lsl':(0,-2.2,0)}),-1),('labio_inf_vol','Boca','Volumen del labio inferior',cp({'li':(0,-2.6,0),'lib':(0,-2.6,0),'lil':(0,-2.2,0)}),-1),('labio_inf_ancho','Boca','Ancho del labio inferior',cp({'lil':(3,0,.3),'lib':(1.4,0,0)}),-1),('labio_sup_ancho','Boca','Ancho del labio superior',cp({'lsl':(3,0,-.3)}),-1),
('boca_menton','Boca','Distancia al mentón',cp({**A(2.4,*M.BOCA,'cup','lib'),'surco':(0,0,.6),'menton':(0,0,-2),'mentl':(0,0,-2)}),-1),('mordida','Boca','Mordida (labio inferior adelante)',cp({'li':(0,-2.2,0),'lil':(0,-2,0),'lib':(0,-2,0),'ls':(0,1.2,0),'lsl':(0,1,0),'cup':(0,1.2,0),'surco':(0,-1.2,0)}),-1),('comisura_fondo','Boca','Comisuras hundidas',pun((.0262,-.133,1.4668,.0034,.010,.0040,0,1.6,0)),-1),
('menton_punta','Mandíbula y mentón','Mentón en punta',cp({'mentl':(-3,.8,.6),'ment2':(-1.2,-.8,-.8),'menton':(0,-1.6,-1.4)}),-1),('menton_tamano','Mandíbula y mentón','Tamaño del mentón',cp({'mentl':(2.4,-1.8,-1.4),'menton':(0,-2.4,-2),'ment2':(1,-2.2,-2)}),-1),('menton_surco','Mandíbula y mentón','Surco bajo el labio',cp({'surco':(0,2.6,0)}),-1),('menton_partido','Mandíbula y mentón','Mentón partido',pun((0,-.146,1.4330,.0016,.014,.0062,0,1.8,0)),0),
('mand_altura','Mandíbula y mentón','Altura del ángulo',cp({'gon':(0,0,5),'manA':(0,0,3.6),'gon2':(0,0,2)}),-1),('mand_filo','Mandíbula y mentón','Mandíbula definida',cp({'manA':(1.4,0,-1),'mand':(1,-.6,-1),'mejC':(-1.8,.8,0),'papada2':(-1,1,2.6)}),-1),('mand_saliente','Mandíbula y mentón','Mandíbula hacia adelante',cp({k:(0,-3.6,0) for k in ('menton','mentl','ment2','surco','li','lil','lib','mand','papada')}),-1),
('oreja_abre','Orejas','Separadas de la cabeza',ore('abre'),-1),('oreja_gira','Orejas','Inclinación',ore('gira'),-1),('oreja_altura','Orejas','Altura',ore('sube'),-1),('oreja_largo','Orejas','Largo',ore('largo'),-1),('oreja_lobulo','Orejas','Lóbulo',ore('lobulo'),0),
]
GR={'cara_ancho':'General','cara_largo':'General','frente':'Frente','pomulos':'Mejillas','mejillas':'Mejillas','mandibula':'Mandíbula y mentón','menton_ancho':'Mandíbula y mentón','menton_largo':'Mandíbula y mentón','menton_adelante':'Mandíbula y mentón','papada':'Mandíbula y mentón'}
ORDEN=['General','Frente','Cejas','Ojos','Nariz','Mejillas','Boca','Mandíbula y mentón','Orejas','Piel y maquillaje','Cuerpo','Brazos y piernas']
MINIMO={n:m for n,_,_,_,m in N}
# Tope de cada barra (1 = lo que antes era 100). Donde no se dice nada, el rostro busca hasta 4.
# limites() baja el tope hasta donde la piel empieza a doblarse. Cabeza y piernas no llegan a proporciones de niña.
TOPE={'busto':(-1.7,1.9),'cintura':(-2.2,4),'cadera':(-3,2),'gluteos':(-2.8,2.2),'gluteos_alto':(-2,2),'torso':(-3,4),'hombros':(-2.4,4),'brazos':(-2.8,5),'cuello_grueso':(-3,4),'cuello_largo':(-2.2,4),'manos':(-2.4,3),'pies':(-2,3),'muslos':(-3.2,4),'pantorrillas':(-3.2,4),'piernas_largo':(-1,3),'cabeza':(-2.4,1),
'ojo_tamano':(-2.4,1.8),'ojo_apertura':(-2.2,2),'oreja_punta':(-.8,3),'oreja_tamano':(-2.4,4),'oreja_abre':(-1.5,2.5),'oreja_gira':(-3,3),'doble_parpado':(0,2.5),'ceja_grosor':(-2,4),'ceja_altura':(-2.5,3)}
def limites(CD,DC,DEF,F):
    a,b,c=CD[F[:,0]],CD[F[:,1]],CD[F[:,2]]; N0=np.cross(b-a,c-a); r={}
    ar=np.linalg.norm(N0,axis=1); ok=ar>1e-9
    for n,_,_,_ in M.BARRAS:
        m0=MINIMO.get(n,-1); lo,hi=TOPE.get(n,(-4. if m0 else 0.,4.)); lo=0. if m0==0 else lo; D=DC[n]; mv=np.abs(D[F]).max((1,2))>2e-5; mv&=ok; f=F[mv]; n0=N0[mv]; base=DEF.get(n,0); s=[]
        for t in (lo,hi):
            k=t
            while abs(k)>1.0 and len(f):
                X=CD[f]+D[f]*(k-base); q=np.cross(X[:,1]-X[:,0],X[:,2]-X[:,0]); mal=((q*n0).sum(1)<0).sum()
                if mal<=max(4,(.10 if 'oreja' in n else .02)*len(f)): break
                k*=.93
            s.append(round(k,1))
        r[n]=s
    return r
# las de color y piel las resuelve el sombreador: aqui solo el nombre y su valor de fabrica (0 a 1)
ASPECTO=[('a_poros','Poros',.5),('a_brillo','Brillo de la piel',.35),('a_pecas','Pecas',0),('a_ojeras','Ojeras',.15),('a_rubor','Rubor',.5),('a_sombra','Sombra de ojos',.5),('a_labial','Intensidad del labial',.85),('a_labbrillo','Brillo de los labios',.5),('a_iris','Tamaño del iris',.5),('a_pupila','Tamaño de la pupila',.5),('a_pelobrillo','Brillo del pelo',.5),('a_raiz','Raíz oscura del pelo',0)]
_vieja=M._ceja
def _ceja(X,m):
    if m in 'xl' and M.CEJA is not None and len(X)==len(M.CEJA['t']): r=np.zeros_like(X); t=M.CEJA['t']; r[:,0]=np.sign(X[:,0])*(.0030 if m=='x' else .0085*t); return r
    return _vieja(X,m)
M._ceja=_ceja
M.BARRAS=sorted([(n,GR.get(n,g),e,f) for n,g,e,f in M.BARRAS]+[(n,g,e,f) for n,g,e,f,_ in N],key=lambda b:ORDEN.index(b[1]))
