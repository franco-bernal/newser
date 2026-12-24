# A que vertice de nuestra malla corresponde cada punto. Uso: corresponde.py carpeta salida.json  (base.json, base-mp.json; salida: web/malla.json)
import json,sys,re
S,SAL=sys.argv[1:3]; src=open(__file__.replace('corresponde.py','datos.py')).read(); g={}
for l in re.findall(r"^(?:LAB|OJR|OVA|CEJ|EXTRA|ES|FR|IX|CR)=.*$",src,re.M): exec(l,g)
p=json.load(open(S+'/base-mp.json')); q=json.load(open(S+'/base.json')); V=[(q[i],q[i+1],q[i+2],q[i+3]) for i in range(0,len(q),4)]
r={n:[sum(p[k][e] for k in i)/len(i) for e in (0,1)] for n,i in g['IX'].items()}; e=[(p[468][k]+p[473][k])/2 for k in (0,1)]; v=[p[152][k]-e[k] for k in (0,1)]; L=(v[0]**2+v[1]**2)**.5; v=[a/L for a in v]
for C,s in ((g['CR'],'R'),(g['CL'],'L')):
    Q=[p[c] for c in C]; h=[((a[0]-e[0])*v[0]+(a[1]-e[1])*v[1])/L for a in Q]
    for i,a in enumerate(g['AL']):
        k=next((k for k in range(len(h)-1) if h[k]<=a<h[k+1]),None)
        if k is None: r[f'b{i+1}{s}']=min(zip([abs(x-a) for x in h],Q))[1]
        else: t=(a-h[k])/(h[k+1]-h[k]); r[f'b{i+1}{s}']=[Q[k][z]+(Q[k+1][z]-Q[k][z])*t for z in (0,1)]
P=[r[n] for n in g['FR']]+[p[i] for i in g['EXTRA']]; m=json.load(open(sys.argv[3]))['pareja']; idx=[-1]*len(P); di=[]
# posicion 3D de cada vertice en la base, para no engancharse al cuello y para que los dos lados sean iguales
import gzip,struct
b=gzip.open(__file__.replace('reconocedor/corresponde.py','web/datos/ella.nws')).read(); pos=lambda i:[x/14000 for x in struct.unpack_from('<3h',b,20+i*28)]; X={a[0]:pos(a[0]) for a in V}
ojo=X[min(V,key=lambda a:(a[1]-P[15][0])**2+(a[2]-P[15][1])**2)[0]]; chin=X[min((a for a in V if X[a[0]][1]<-.10),key=lambda a:(a[1]-P[30][0])**2+(a[2]-P[30][1])**2)[0]][2]
PIEL=[a for a in V if a[0]<15316]
cara=[a for a in PIEL if X[a[0]][2]>chin-.002 and X[a[0]][1]<-.030]
for j,(x,y) in enumerate(P):
    borde=31<=j<43 or j>=len(P)-23; C=V if j in(15,16) else cara if borde else PIEL; d=sorted(((a[1]-x)**2+(a[2]-y)**2,a[3],a[0]) for a in C)[:80]; d0=d[0][0]**.5; c=[a for a in d if a[0]**.5<d0+1.6]; mi=min(a[1] for a in c); b_=min(a for a in c if a[1]<mi+.012); idx[j]=b_[2]; di.append(b_[0]**.5)
for j in range(len(P)):
    k=m[j]; pj=X[idx[j]]
    if k==j: idx[j]=min((a for a in X.items() if a[0]<15316 and abs(a[1][0])<.0012 and a[1][1]<-.10),key=lambda a:sum((u-v)**2 for u,v in zip(a[1],[0,pj[1],pj[2]])))[0]
    elif pj[0]<0 or (k>j and X[idx[k]][0]<0 and pj[0]<0):
        if P[j][0]<P[k][0]: idx[k]=min((a for a in X.items() if (a[0]<15316)!=(j in(15,16))),key=lambda a:sum((u-v)**2 for u,v in zip(a[1],[-pj[0],pj[1],pj[2]])))[0]
print('distancia media px',sum(di)/len(di),'max',max(di)); n=43; gr={}
for k,c in (('labio',20),('dentro',20),('ojoR',16),('ojoL',16),('cejaR',10),('cejaL',10),('nariz',29),('contorno',23)): gr[k]=[n,n+c]; n+=c
json.dump({"vertices":idx,"base":[[round(a,2) for a in b] for b in P],"pareja":m,"grupos":gr},open(SAL,'w'),separators=(',',':'))
