import os;APP=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
import json,csv,numpy as np,shapely
from shapely.geometry import shape
d=np.load('counts.npz');V,M=d['V'].astype(int),d['M'].astype(int);z=np.load('final.npz')
F=json.load(open('bnd/sub_master.json'))['features'];P=[f['properties'] for f in F]
G=np.array([shape(f['geometry']) for f in F]);bad=~shapely.is_valid(G);G[bad]=shapely.make_valid(G[bad])
g=shapely.coverage_simplify(shapely.set_precision(G,1e-5),0.006)
print('empty',shapely.is_empty(g).sum(),'bounds',shapely.total_bounds(g),'coords',shapely.get_num_coordinates(g).sum())
Q=1000;X0,Y0=97000,5000
def enc(geom,src):
    rings=[]
    ps=[p for p in shapely.get_parts(geom) if p.geom_type=='Polygon' and not p.is_empty]
    big=max((p.area for p in ps),default=0)
    for p in ps:
        if p.area<big*.02 and p.area<2e-4: continue
        for r in [p.exterior,*p.interiors]:
            c=np.round(np.array(r.coords)*Q).astype(int)-[X0,Y0];o=[c[0]]
            for q in c[1:]:
                if (q!=o[-1]).any():o.append(q)
            if len(o)<4: continue
            o=np.array(o[:-1]);dd=np.vstack([o[0],np.diff(o,axis=0)]);rings.append(dd.ravel().tolist())
    if not rings:
        x,y=src.centroid.coords[0];x=round(x*Q)-X0;y=round(y*Q)-Y0;rings=[[x-3,y-3,6,0,0,6,-6,0]]
    return rings
geo=[enc(a,b) for a,b in zip(g,G)]
pro=sorted({p['pro_th'] for p in P});amp=sorted({(pro.index(p['pro_th']),p['amp_th']) for p in P});ai={a:i for i,a in enumerate(amp)}
LA=np.array([g0.centroid.y for g0 in G]);KM=shapely.area(G)*111.13**2*np.cos(np.radians(LA));A0=np.array([p['area_sqkm'] or 0 for p in P],float);print('area missing',(~(A0>0)).sum(),'ratio',np.nanmedian(A0/KM));ex=np.abs(A0/KM-1)>.25;print('area off',ex.sum())
val=json.load(open('val.json'))
out=dict(pro=pro,amp=[list(a) for a in amp],name=[p['tam_th'] for p in P],code=[str(p['tam_code']) for p in P],a=[ai[pro.index(p['pro_th']),p['amp_th']] for p in P],area=[round(float(x),2) for x in KM],
 p=z['p'].round(1).tolist(),lo=np.floor(z['lo']).astype(int).tolist(),hi=np.ceil(z['hi']).astype(int).tolist(),v=V.tolist(),m=M.tolist(),b=z['B'].round().astype(int).T.tolist(),geo=geo,val=val)
s=json.dumps(out,allow_nan=False,ensure_ascii=False,separators=(',',':'));open(APP+'/public/national.json','w').write(s);print(len(s)/1e6,len(json.dumps(geo,separators=(',',':')))/1e6)
i=[p['tam_code'] for p in P].index(type(P[0]['tam_code'])('540606'));S=G[i];print('sa-iap',S.bounds)
pts=[]
for y in range(2012,2026):
    for r in csv.DictReader(open(f'firms/viirs-snpp_{y}.csv')):
        if r['type']!='0' or r['confidence'][0]=='l' or int(r['acq_date'][5:7])>5: continue
        a,o=float(r['latitude']),float(r['longitude'])
        if S.buffer(.0).contains(shapely.Point(o,a)): pts.append([round(a,4),round(o,4),r['acq_date']])
T=json.load(open(APP+'/src/terrain.json'))['bounds']
print(len(pts),'in map',sum(T['s']<a<T['n'] and T['w']<o<T['e'] for a,o,_ in pts))
json.dump(dict(pts=pts,ring=[[round(x,4),round(y,4)] for x,y in max(shapely.get_parts(shapely.simplify(S,.0005)),key=lambda q:q.area).exterior.coords]),open('sa.json','w'))

import datetime
E0=datetime.date(2012,1,1);i=out['code'].index('540606');sa=json.load(open('sa.json'))
json.dump(dict(p=[[round((a-18.5)*1e4),round((o-100)*1e4),(datetime.date.fromisoformat(t)-E0).days] for a,o,t in sa['pts']],ring=[[b,a] for a,b in sa['ring']],f=round(out['p'][i]),lo=out['lo'][i],hi=out['hi'][i],last=out['v'][i][-1]),open(APP+'/src/saiap.json','w'),separators=(',',':'))
