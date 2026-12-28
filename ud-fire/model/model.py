import json,csv,numpy as np,collections,warnings,sys
warnings.filterwarnings('ignore')
from scipy.spatial import cKDTree
from scipy.stats import spearmanr
from sklearn.ensemble import HistGradientBoostingRegressor as H
from concurrent.futures import ProcessPoolExecutor
d=np.load('counts.npz');V=d['V'].astype(float);M=d['M'].astype(float);N=len(V)
F=json.load(open('bnd/sub_master.json'))['features'];P=[f['properties'] for f in F]
lat=np.array([p['lat'] for p in P]);lon=np.array([p['lon'] for p in P]);area=np.array([p['area_sqkm'] for p in P])
# ฝนรายเดือน 2524-2569
g={}
for b in(5,13):
    for l in open(f'clim/m_PRECTOTCORR_{b}.csv'):
        r=l.strip().split(',')
        if r[0]=='PRECTOTCORR': g[(float(r[2]),float(r[3]),int(r[1]))]=[float(x) for x in r[4:16]]
acc=collections.defaultdict(lambda:[[] for _ in range(12)])
import datetime
mon=[(datetime.date(2026,1,1)+datetime.timedelta(i)).month-1 for i in range(366)]
for b in(5,13):
    for l in open(f'clim/d26_{b}.csv'):
        r=l.strip().split(',')
        if len(r)==5 and r[2]=='2026' and float(r[4])>-900: acc[(float(r[0]),float(r[1]))][mon[int(r[3])-1]].append(float(r[4]))
for k,v in acc.items(): g[(*k,2026)]=[np.mean(x) if x else np.nan for x in v]
pts=sorted({k[:2] for k in g});D=np.array([31,28,31,30,31,30,31,31,30,31,30,31]);Y=list(range(1981,2027))
R=np.array([[g[(*p,y)] for y in Y] for p in pts])*D
near=cKDTree(pts).query(np.c_[lat,lon])[1];R=R[near]
wet=R[:,:,4:10].sum(2);late=R[:,:,10:12].sum(2)
z=lambda a:(a-a[:,10:40].mean(1,keepdims=True))/a[:,10:40].std(1,keepdims=True)  # ค่าปกติ 2534-2563
wz,lz=z(wet),z(late)
nino={}
for l in open('clim/n34.txt'):
    r=l.split()
    if len(r)==13 and r[0].isdigit(): nino[int(r[0])]=[float(x) for x in r[1:]]
oni=lambda y:np.mean([v for v in nino[y][8:12] if v>-90])
nb=cKDTree(np.c_[lat,lon*np.cos(np.radians(lat))]).query(np.c_[lat,lon*np.cos(np.radians(lat))],k=7)[1][:,1:]
def feat(y,clim):
    v=V[:,:y-2-2012+1];m=M[:,:y-2-2001+1];L=np.log1p
    r5=v[:,-5:].mean(1);X=[L(r5),L(v.mean(1)),L(v[:,-1]),L(v[:,-2:].mean(1)),L(m[:,-10:].mean(1)),L(m[:,2:].mean(1)),L(m[:,-3:].mean(1)),L(r5[nb].mean(1)),L(area),lat,lon]
    # ปีล่าสุดที่รู้ข้อมูลผิดปกติแค่ไหนเทียบค่าปกติของประเทศ
    if clim: k=y-1-1981;X+=[wz[:,k],lz[:,k],np.full(N,oni(y-1)),wz[:,k-1],np.full(N,oni(y-2))]
    return np.column_stack(X)
def base(y,n=5): return V[:,:y-2-2012+1][:,-n:].mean(1)
def fit(y,clim,seed=0,first=2014):
    ys=range(first,y-1);X=np.vstack([feat(t,clim) for t in ys]);Z=np.concatenate([V[:,t-2012] for t in ys])
    return np.mean([np.clip(H(loss='poisson',learning_rate=.05,max_iter=200,max_leaf_nodes=15,min_samples_leaf=200,l2_regularization=5,random_state=s).fit(X,Z).predict(feat(y,clim)),0,None) for s in range(seed,seed+2)],0)
def job(y): return y,dict(mean5=base(y),meanall=base(y,99),last=base(y,1),gb=fit(y,False),gb_clim=fit(y,True))
def met(p,o):
    k=int(.1*N);t=set(np.argsort(-p)[:k]);u=set(np.argsort(-o)[:k])
    return dict(mae=np.abs(p-o).mean(),rho=spearmanr(p,o)[0],top10=len(t&u)/k,share=o[list(t)].sum()/o.sum(),tot=p.sum()/o.sum())
if __name__=='__main__':
    TY=list(range(2017,2026))
    with ProcessPoolExecutor(4) as e: res=dict(e.map(job,TY))
    for n in next(iter(res.values())):
        m=[met(res[y][n],V[:,y-2012]) for y in TY];print(n,{k:round(float(np.mean([a[k] for a in m])),3) for k in m[0]},'tot',[round(a['tot'],2) for a in m])
    b=[res[y]['mean5']*.5+res[y]['gb']*.5 for y in TY];m=[met(a,V[:,y-2012]) for a,y in zip(b,TY)];print('blend',{k:round(float(np.mean([a[k] for a in m])),3) for k in m[0]})
    # ผลของภูมิอากาศระดับประเทศ จาก MODIS ที่ยาวกว่า
    t=M[:,2:].sum(0);ys=np.arange(2003,2026);x=np.array([[oni(y-1),np.average(wz[:,y-1-1981],weights=V.mean(1)),np.average(lz[:,y-1-1981],weights=V.mean(1))] for y in ys])
    for i,n in enumerate(('oni','wet','late')): print(n,spearmanr(x[:,i],t))
    print('2026 oni',oni(2026),'wet z',np.average(wz[:,-1],weights=V.mean(1)),'late z',np.average(lz[:,-1],weights=V.mean(1)),'oni range',[round(oni(y),2) for y in range(1981,2027)])
    np.save('res.npy',res,allow_pickle=True)
