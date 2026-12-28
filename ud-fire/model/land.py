"""แบ่งพื้นที่และจุดความร้อนรายตำบล: 1 ป่าอนุรักษ์ 2 ป่า/ไม้ยืนต้นนอกเขตอนุรักษ์ 3 เกษตร 4 เมือง 5 อื่นๆ"""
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
pa=rasterize(((x,1) for x in g),out_shape=cov.shape,transform=from_origin(X0,Y1,1/R,1/R),dtype='uint8').astype(bool)
cat=np.where(pa,1,cov).astype('uint8')
N=7367;rows=np.cos(np.radians(Y1-(np.arange(cov.shape[0])+.5)/R))*(111.13/R)**2
A=np.zeros((N+1,6))
for r0 in range(0,cov.shape[0],2000):
    t=tam[r0:r0+2000];c=cat[r0:r0+2000];w=np.repeat(rows[r0:r0+2000],t.shape[1]);A+=np.bincount(t.ravel().astype(int)*6+c.ravel(),w,(N+1)*6).reshape(N+1,6)
A=A[1:];print('area km2',A.sum(0).round(),time.time()-t0)
F=json.load(open('bnd/sub_master.json'))['features'];G=[shape(f['geometry']).buffer(0) for f in F];T=STRtree(G)
def yr(y):
    P=[(float(r['longitude']),float(r['latitude'])) for r in csv.DictReader(open(f'firms/viirs-snpp_{y}.csv')) if (r.get('type') or '0')=='0' and r['confidence']!='l' and int(r['acq_date'][5:7])<=5]
    P=np.array(P);i,j=T.query_nearest(points(P),max_distance=.02,all_matches=False);P=P[i]
    r=((Y1-P[:,1])*R).astype(int);c=((P[:,0]-X0)*R).astype(int)
    # สิ่งปกคลุมที่พบมากที่สุดในกรอบ 5x5 ช่อง (ราว 370 ม. เท่าพิกเซล VIIRS)
    H=np.zeros((len(P),6),int)
    for a in range(-2,3):
        for b in range(-2,3): H[np.arange(len(P)),cov[r+a,c+b]]+=1
    H[:,0]=0;k=np.where(pa[r,c],1,np.where(H.sum(1)>0,H.argmax(1),5))
    o=np.zeros((N,6),int);np.add.at(o,(j,k),1);return o
with ProcessPoolExecutor(4) as e:C=np.stack(list(e.map(yr,range(2012,2026))),2)
V=np.load('counts.npz')['V'];print('match V',(C.sum(1)==V).all(),time.time()-t0)
for k in range(1,6):print(k,C[:,k].sum(0))
np.savez('land.npz',A=A[:,1:],C=C[:,1:])
for f,c in enumerate(x['properties']['tam_code'] for x in F):
    if c in('540606','580201','550707'):print(F[f]['properties']['tam_th'],A[f,1:].round(1),C[f,1:].tolist())
