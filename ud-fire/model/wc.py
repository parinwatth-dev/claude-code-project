import os;os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif')
import rasterio,numpy as np,json,time
from concurrent.futures import ThreadPoolExecutor
from rasterio.features import rasterize
from rasterio.transform import from_origin
R=1500;X0,Y1=96,21;W,HH=10*R,16*R   # 96–106E, 5–21N
A=np.zeros((HH,W),'uint8')
def g(t):
    la,lo=t;u=f'/vsicurl/https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N{la:02d}E{lo:03d}_Map.tif'
    for k in range(3):
        try:
            with rasterio.open(u) as s:a=s.read(1,out_shape=(3*R,3*R));break
        except rasterio.errors.RasterioIOError as e: a=None;err=str(e)
    if a is None: return t,err[:80]
    r0=(Y1-la-3)*R;c0=(lo-X0)*R;r1=max(r0,0);b=a[r1-r0:min(3*R,HH-r0),:min(3*R,W-c0)];A[r1:r1+b.shape[0],c0:c0+b.shape[1]]=b
    return t,'ok'
T=[(la,lo) for la in(3,6,9,12,15,18) for lo in(96,99,102,105)]
t0=time.time()
with ThreadPoolExecutor(8) as e: print([r for r in e.map(g,T) if r[1]!='ok'],time.time()-t0)
F=json.load(open('../bnd/sub_master.json'))['features']
L=rasterize(((f['geometry'],i+1) for i,f in enumerate(F)),out_shape=(HH,W),transform=from_origin(X0,Y1,1/R,1/R),dtype='uint16')
np.save('wc.npy',A);np.save('tam.npy',L);print(time.time()-t0,(L>0).sum(),len(np.unique(L))-1);print(np.unique(A[L>0],return_counts=True))
