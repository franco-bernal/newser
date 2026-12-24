# Reconocedor propio: regresion en etapas (SDM) sobre 43 puntos. Entrada: retratos publicos; la marca de referencia sale del detector de medida.
import functools,builtins; print=functools.partial(builtins.print,flush=True)
import numpy as np,json,time
D='/srv/taller3d/trabajo/cara/'; W,H=256,320; t0=time.time()
FR=["pelo","c1L","c2L","c3L","c1R","c2R","c3R","oiL","oeL","osL","obL","oiR","oeR","osR","obR","pupilaL","pupilaR","puenteL","puenteR","punta","alaL","alaR","base","ls","cupL","cupR","boca","comL","comR","li","menton","b1L","b2L","b3L","b4L","b5L","b6L","b1R","b2R","b3R","b4R","b5R","b6R"]
ES=[FR.index(n[:-1]+('R' if n[-1]=='L' else 'L')) if n[-1] in 'LR' and n not in('boca',) and n[:-1]+('R' if n[-1]=='L' else 'L') in FR else i for i,n in enumerate(FR)]
IX={'pelo':[10],'c1R':[107,55],'c2R':[105,52],'c3R':[70,46],'c1L':[336,285],'c2L':[334,282],'c3L':[300,276],'oiR':[133],'oeR':[33],'osR':[159],'obR':[145],'oiL':[362],'oeL':[263],'osL':[386],'obL':[374],'pupilaR':[468],'pupilaL':[473],'puenteR':[122,196],'puenteL':[351,419],'punta':[1],'alaR':[129,64],'alaL':[358,294],'base':[2],'ls':[0],'cupR':[37],'cupL':[267],'boca':[13,14],'comR':[61],'comL':[291],'li':[17],'menton':[152]}
CR=[54,21,162,127,234,93,132,58,172,136,150,149,176,148,152]; CL=[284,251,389,356,454,323,361,288,397,365,379,378,400,377,152]; AL=[-.095,.173,.43,.647,.826,.951]
def puntos(p):
    r={n:p[i].mean(0) for n,i in IX.items()}; e=(p[468]+p[473])/2; v=p[152]-e; L=np.hypot(*v); v=v/L; u=np.array([-v[1],v[0]])
    for C,s in ((CR,'R'),(CL,'L')):
        q=p[C]; h=(q-e)@v/L
        for i,a in enumerate(AL):
            k=np.flatnonzero((h[:-1]<=a)&(h[1:]>a)); 
            if len(k)==0: j=int(abs(h-a).argmin()); r[f'b{i+1}{s}']=q[j]
            else: k=k[0]; t=(a-h[k])/(h[k+1]-h[k]); r[f'b{i+1}{s}']=q[k]+(q[k+1]-q[k])*t
    return np.array([r[n] for n in FR])
LAB=[61,146,91,181,84,17,314,405,321,375,291,409,270,269,267,0,37,39,40,185]; LAI=[78,95,88,178,87,14,317,402,318,324,308,415,310,311,312,13,82,81,80,191]
OJR=[33,7,163,144,145,153,154,155,133,173,157,158,159,160,161,246]; OJL=[263,249,390,373,374,380,381,382,362,398,384,385,386,387,388,466]
CEJ=[70,63,105,66,107,46,53,52,65,55,300,293,334,296,336,276,283,282,295,285]; NAR=[168,6,197,195,5,4,2,98,97,326,327,129,358,64,294,48,278,115,344,220,440,45,275,122,351,188,412,174,399]
OVA=[127,234,93,132,58,172,136,150,149,176,148,152,377,400,378,379,365,397,288,361,323,454,356]
EXTRA=LAB+LAI+OJR+OJL+CEJ+NAR+OVA
I=[];P=[];NO=[]
for k in '01':
    a=np.memmap(D+f'm{k}.bin','u1','r').reshape(-1,H,W,2); m=[json.loads(l) for l in open(D+f'm{k}.jsonl')]
    for i,x in enumerate(m):
        p=np.array(x['p']); gi=abs(p[234,2]-p[454,2])/56; dx=abs((p[1,0]-128)/56)
        if gi>1.1 or dx>.33: continue
        NO.append(x['f']); I.append(a[i]); P.append(np.concatenate([puntos(p[:,:2]),p[EXTRA,:2]]))
I=np.array(I); P=np.array(P); print('caras',len(I))
# sacar repetidas y separar por parecido
f=I[:,60:230:10,60:196:8,0].reshape(len(I),-1).astype('f'); f-=f.mean(1)[:,None]; f/=np.linalg.norm(f,axis=1)[:,None]+1e-6; S=f@f.T; keep=[]
for i in range(len(I)):
    if not keep or S[i,keep].max()<.985: keep.append(i)
I=I[keep]; P=P[keep]; S=S[np.ix_(keep,keep)]; print('distintas',len(I)); r=np.random.default_rng(0); o=r.permutation(len(I)); te=o[:110]; tr=np.array([i for i in o[110:] if S[i,te].max()<.93]); print('entrena',len(tr),'prueba',len(te))
# pareja de cada punto al otro lado de la cara
NP_=[(98,327),(97,326),(129,358),(64,294),(48,278),(115,344),(220,440),(45,275),(122,351),(188,412),(174,399)]
def par(k):
    if k<40: b=k//20*20; q=k-b; return b+(10-q if q<=10 else 30-q)
    if k<72: return k+16 if k<56 else k-16
    if k<92: return k+10 if k<82 else k-10
    if k<121:
        a=NAR[k-92]; o=next((y if x==a else x for x,y in NP_ if a in(x,y)),a); return 92+NAR.index(o)
    return 121+22-(k-121)
ESX=[43+par(k) for k in range(len(EXTRA))]; assert all(ESX[a-43]-43==i for i,a in enumerate(ESX)),'pareja'
ES2=np.array(ES+ESX); I2=np.concatenate([I,I[:,:,::-1]]); Pm=P.copy(); Pm[:,:,0]=W-1-Pm[:,:,0]; Pm=Pm[:,ES2]; P2=np.concatenate([P,Pm]); n0=len(I); tr2=np.r_[tr,tr+n0]
gr=dict(labio=[0,20],dentro=[20,40],ojoR=[40,56],ojoL=[56,72],cejaR=[72,82],cejaL=[82,92],nariz=[92,121],contorno=[121,144]); json.dump(dict(extra=EXTRA,pareja=ES2.tolist(),grupos=gr,nombres=FR),open(D+'malla.json','w'))
np.concatenate([[len(I2),len(tr2),len(te)]]).astype('<u4').tofile(D+'d_n.bin'); np.concatenate([tr2,te]).astype('<u4').tofile(D+'d_i.bin'); P2.astype('<f4').tofile(D+'d_p.bin'); I2.tofile(D+'d_im.bin'); json.dump([[NO[keep[i]]] for i in te],open(D+'te.json','w')); print('listo')
