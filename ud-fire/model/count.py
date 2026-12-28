import json,csv,numpy as np
from shapely.geometry import shape
from shapely import STRtree,points
F=json.load(open('bnd/sub_master.json'))['features'];G=[shape(f['geometry']).buffer(0) for f in F];T=STRtree(G)
print(len(F),len({f['properties']['tam_code'] for f in F}))
def run(path,years,low,tol):  # tol = ระยะนอกเขตที่ยอมรับ เท่าความละเอียดดาวเทียม
    C=np.zeros((len(F),len(years)),int);out=0;tot=0
    for k,y in enumerate(years):
        P=[]
        for r in csv.DictReader(open(path%y)):
            if (r.get('type') or '0')!='0' or low(r['confidence']): continue
            if int(r['acq_date'][5:7])>5: continue
            P.append((float(r['longitude']),float(r['latitude'])))
        P=points(np.array(P));i,j=T.query_nearest(P,max_distance=tol,all_matches=False)
        np.add.at(C[:,k],j,1);tot+=len(P);out+=len(P)-len(i)
    print(path,tot,'unmatched',out,dict(zip(years,C.sum(0).tolist())));return C
V=run('firms/viirs-snpp_%d.csv',list(range(2012,2026)),lambda c:c=='l',.0035)
M=run('modis/%d.csv',list(range(2001,2026)),lambda c:float(c)<30,.009)
np.savez('counts.npz',V=V,M=M)
i=[k for k,f in enumerate(F) if f['properties']['tam_code'] in('540606','580201','550707')]
for k in i: print(F[k]['properties']['tam_th'],V[k].tolist(),M[k].tolist())
