import os;os.environ['OMP_NUM_THREADS']='1'
from model import *
import time
L=np.log1p
prov=np.unique([p['pro_th'] for p in P],return_inverse=True)[1]
w=V[:,:5].mean(1)
def gb(y,clim=False,loss='poisson',lag=2,first=2014,ratio=False):
    ys=range(first,y-lag+1)
    def f(t):
        X=feat(t+2-lag,False) if lag!=2 else feat(t,clim)
        return X
    Xs=[f(t) for t in ys];X=np.vstack(Xs);Z=np.concatenate([V[:,t-2012] for t in ys]);Q=f(y)
    kw=dict(learning_rate=.05,max_iter=150,max_leaf_nodes=15,min_samples_leaf=200,l2_regularization=5,random_state=0)
    if loss=='log':   # เรียนส่วนต่างจากค่าเฉลี่ย 5 ปี ในสเกล log
        return np.clip(np.expm1(Q[:,0]+H(loss='absolute_error',**kw).fit(X,L(Z)-X[:,0]).predict(Q)),0,None)
    if loss=='abs': return np.clip(H(loss='absolute_error',**kw).fit(X,Z).predict(Q),0,None)
    return H(loss='poisson',**kw).fit(X,Z).predict(Q)
def wmean(y,h): 
    v=V[:,:y-1-2012];a=.5**(np.arange(v.shape[1])[::-1]/h);return v@a/a.sum()
def med(y): return np.median(V[:,:y-1-2012],1)
def smooth(p,a): return (1-a)*p+a*p[nb].mean(1)
def job2(y):
    r=dict(last=base(y,1),mean5=base(y),meanall=base(y,99),w4=wmean(y,4),med=med(y))
    r['sm']=smooth(r['meanall'],.2);r['gb']=gb(y);r['gbclim']=gb(y,True);r['gblog']=gb(y,loss='log');r['gbabs']=gb(y,loss='abs');r['gbabsclim']=gb(y,True,'abs')
    r['LAG1gbabs']=gb(y,loss='abs',lag=1);r['LAG1mean5']=base(y+1)
    return y,r
if __name__=='__main__':
    t0=time.time();TY=list(range(2017,2026))
    with ProcessPoolExecutor(4) as e: res=dict(e.map(job2,TY[::-1]))
    np.save('res2.npy',res,allow_pickle=True);print('sec',time.time()-t0)
    for y in TY:
        r=res[y];r['mix_med_abs']=(r['med']+r['gbabs'])/2;r['mix_all_abs']=(r['meanall']+r['gbabs'])/2;r['mix3']=(r['med']+r['gbabs']+r['gblog'])/3
    for n in res[2025]:
        m={y:met(res[y][n],V[:,y-2012]) for y in TY};a=lambda ys,k:np.mean([m[y][k] for y in ys])
        D=range(2017,2023);print(f"{n:12}",'DEV',*[f"{a(D,k):.3f}" for k in('mae','rho','top10','share')],'tot',*[f"{m[y]['tot']:.2f}" for y in D])
    x=np.array([[oni(y-1),np.average(wz[:,y-1982],weights=w),np.average(lz[:,y-1982],weights=w)] for y in range(2003,2028)])
    t=M[:,2:].sum(0)
    for i,n in enumerate(('oni','wet','late')): print(n,spearmanr(x[:-2,i],t),'2027:',x[-1,i],'range',x[:-2,i].min(),x[:-2,i].max())
