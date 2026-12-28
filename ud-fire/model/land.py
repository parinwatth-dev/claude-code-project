"""แบ่งพื้นที่และจุดความร้อนรายตำบล: 1 ป่าอนุรักษ์ 2 ป่าสงวนส่วนที่มีต้นไม้ 3 ป่าสงวนส่วนที่เหลือ
4 เกษตรนอกเขตป่า 5 เมืองนอกเขตป่า 6 ต้นไม้ น้ำ และอื่นๆ นอกเขตป่า"""
import json,csv,time,numpy as np,shapefile,rasterio
from concurrent.futures import ProcessPoolExecutor
from rasterio.features import rasterize
from rasterio.transform import from_origin
from shapely.geometry import shape
from shapely import STRtree,points
t0=time.time();R=1500;X0,Y1=96,21
wc=np.load('land/wc.npy',mmap_mode='r');tam=np.load('land/tam.npy',mmap_mode='r')
lut=np.zeros(256,'uint8');lut[[10,95]]=2;lut[40]=3;lut[50]=4;lut[[20,30,60,70,80,90,100]]=5
cov=lut[wc]
s=shapefile.Reader('land/pa/L10_ProtectedArea_MNRE_50k.shp',encoding='utf-8')
import pyproj;from shapely import transform as tr,make_valid
g=make_valid([shape(x) for x in s.shapes()]);p=pyproj.Transformer.from_crs(3857,4326,always_xy=True)
g=[tr(x,lambda c:np.column_stack(p.transform(c[:,0],c[:,1]))) for x in g]
ras=lambda it,dt:rasterize(it,out_shape=cov.shape,transform=from_origin(X0,Y1,1/R,1/R),dtype=dt)
pa=ras(((x,1) for x in g),'uint8').astype(bool)
s=shapefile.Reader('land/nrf/nrf.shp',encoding='utf-8');names=[x.as_dict()['FR_NAME'].strip() for x in s.records()]
p=pyproj.Transformer.from_crs(32647,4326,always_xy=True)
nrf=ras(((tr(make_valid(shape(x)),lambda c:np.column_stack(p.transform(c[:,0],c[:,1]))),i+1) for i,x in enumerate(s.shapes())),'uint16')
# สิ่งปกคลุมดินนอกเขตป่า: 3 เกษตร->4, 4 เมือง->5, ที่เหลือ->6
out=np.array([0,0,6,4,5,6],'uint8')
def group(c,inpa,innrf): return np.where(inpa,1,np.where(innrf,np.where(c==2,2,3),out[c])).astype('uint8')
cat=np.empty_like(cov)
for r0 in range(0,cov.shape[0],2000):
    k=slice(r0,r0+2000);cat[k]=group(cov[k],pa[k],nrf[k]>0)
cat[(cov==0)&~pa&(nrf==0)]=0
N=7367;rows=np.cos(np.radians(Y1-(np.arange(cov.shape[0])+.5)/R))*(111.13/R)**2
K=7;A=np.zeros((N+1,K));NR=np.zeros((N+1)*(len(names)+1))
for r0 in range(0,cov.shape[0],2000):
    t=tam[r0:r0+2000];c=cat[r0:r0+2000];w=np.repeat(rows[r0:r0+2000],t.shape[1]);A+=np.bincount(t.ravel().astype(int)*K+c.ravel(),w,(N+1)*K).reshape(N+1,K);NR+=np.bincount(t.ravel().astype(int)*(len(names)+1)+nrf[r0:r0+2000].ravel(),w,NR.size)
A=A[1:];print('area km2',A.sum(0).round(),time.time()-t0)
F=json.load(open('bnd/sub_master.json'))['features'];G=[shape(f['geometry']).buffer(0) for f in F];T=STRtree(G)
def yr(y):
    P=[(float(r['longitude']),float(r['latitude'])) for r in csv.DictReader(open(f'firms/viirs-snpp_{y}.csv')) if (r.get('type') or '0')=='0' and r['confidence']!='l' and int(r['acq_date'][5:7])<=5]
    P=np.array(P);i,j=T.query_nearest(points(P),max_distance=.0035,all_matches=False);P=P[i]
    r=((Y1-P[:,1])*R).astype(int);c=((P[:,0]-X0)*R).astype(int)
    # สิ่งปกคลุมที่พบมากที่สุดในกรอบ 5x5 ช่อง (ราว 370 ม. เท่าพิกเซล VIIRS)
    H=np.zeros((len(P),6),int)
    for a in range(-2,3):
        for b in range(-2,3): H[np.arange(len(P)),cov[r+a,c+b]]+=1
    H[:,0]=0;k=group(np.where(H.sum(1)>0,H.argmax(1),5),pa[r,c],nrf[r,c]>0)
    o=np.zeros((N,7),int);np.add.at(o,(j,k),1);return o
with ProcessPoolExecutor(4) as e:C=np.stack(list(e.map(yr,range(2012,2026))),2)
V=np.load('counts.npz')['V'];print('match V',(C.sum(1)==V).all(),time.time()-t0)
for k in range(1,7):print(k,C[:,k].sum(0))
NR=NR.reshape(N+1,-1)[1:,1:]
np.savez('land.npz',A=A[:,1:],C=C[:,1:],NR=NR.astype('float32'),names=np.array(names))
print('NRF รวม',NR.sum().round(),'ซ้อนป่าอนุรักษ์',(NR.sum()-A[:,2:4].sum()).round())
for f,c in enumerate(x['properties']['tam_code'] for x in F):
    if c in('540606','580201','550707'):print(F[f]['properties']['tam_th'],A[f,1:].round(1),C[f,1:].sum(1).tolist(),[(names[q],round(float(NR[f,q]),1)) for q in np.argsort(-NR[f])[:4]])
