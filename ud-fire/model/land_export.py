import os;APP=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
import json,csv,numpy as np,shapefile,shapely,pyproj
from shapely.geometry import shape
from shapely import STRtree
from split import C,B,sh,z
Q=APP+'/public/national.json';d=json.load(open(Q));L=np.load('land.npz');A=L['A']
f=z['p'][:,None]*sh(2027,5)
e=np.mean([np.abs(B[i][:,None]*sh(y,5)-C[:,:,y-2012]).mean(0) for i,y in enumerate(range(2017,2026))],0)
d['land']=dict(a=A.round(1).tolist(),p=f.round(1).tolist(),c=C[:,:5].astype(int).reshape(len(A),-1).tolist(),mae=e.round(2).tolist(),mean=C[:,:,5:].mean((0,2)).round(1).tolist())
to=lambda g,crs:shapely.transform(shapely.make_valid(g),lambda c,t=pyproj.Transformer.from_crs(crs,4326,always_xy=True):np.column_stack(t.transform(c[:,0],c[:,1])))
def enc(g):
    out=[]
    for p in shapely.get_parts(g):
        if p.geom_type!='Polygon':continue
        c=np.round(np.array(p.exterior.coords)*1000).astype(int)-[97000,5000];o=[c[0]]
        for q in c[1:]:
            if (q!=o[-1]).any():o.append(q)
        if len(o)>3:o=np.array(o[:-1]);out.append(np.vstack([o[0],np.diff(o,axis=0)]).ravel().tolist())
    return out
s=shapefile.Reader('land/pa/L10_ProtectedArea_MNRE_50k.shp',encoding='utf-8')
NR,names=L['NR'],L['names'].tolist();d['nrfNames']=names
d['nrfIn']=[[int(q) for q in np.argsort(-x) if x[q]>=max(.5,.01*a)][:6] for x,a in zip(NR,d['area'])]
n=shapefile.Reader('land/nrf/nrf.shp',encoding='utf-8')
d['nrf']=[r for x in n.shapes() for r in enc(shapely.simplify(to(shape(x),32647),.006)) if len(r)>8]
d['pa']=[r for x in s.shapes() for r in enc(shapely.simplify(to(shape(x),3857),.004))]
# ป่าชุมชนจากชั้นข้อมูลของโครงการ
F=json.load(open('bnd/sub_master.json'))['features'];G=[shape(x['geometry']).buffer(0) for x in F];T=STRtree(G)
s=shapefile.Reader('land/cf.shp',encoding='utf-8');by={}
for r in s.shapeRecords():
    a=r.record.as_dict();m=shape(r.shape).buffer(0);by.setdefault((a['CMF_NAME'].strip(),a['Tambon'].strip()),[]).append((m,m.area/1600))
P={y:np.array([(float(r['longitude']),float(r['latitude'])) for r in csv.DictReader(open(f'firms/viirs-snpp_{y}.csv')) if (r.get('type') or '0')=='0' and r['confidence']!='l' and int(r['acq_date'][5:7])<=5 and 99<float(r['longitude'])<102 and 17<float(r['latitude'])<20]) for y in range(2021,2026)}
cf={}
for (n,t),v in by.items():
    u=shapely.union_all([m for m,_ in v]);w=to(u,32647);near=to(u.buffer(375),32647);j=max(range(len(G)),key=lambda k:G[k].intersection(w).area if G[k].intersects(w) else 0)
    cnt=[int(shapely.contains_xy(near,p[:,0],p[:,1]).sum()) for p in P.values()]
    cf.setdefault(str(j),[]).append(dict(n=n,rai=round(sum(x for _,x in v)),c=cnt,g=enc(w)));print(n,t,F[j]['properties']['tam_th'],round(sum(x for _,x in v)),cnt)
d['cf']=cf
t=json.dumps(d,ensure_ascii=False,allow_nan=False,separators=(',',':'));open(Q,'w').write(t);print(len(t)/1e6,len(json.dumps(d['nrf']))/1e6,e,d['land']['mean'])
