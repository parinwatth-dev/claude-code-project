from r5 import *
import shapely, shapely.geometry as sg
def wts(y):
    s=np.array([np.mean([E1[k][t] for t in range(2010,y-1)]) for k in E1]);w=np.exp(-5*(s-s.min()));return w/w.sum()
def ff(y): return np.exp(sum(a*FA[y][k] for a,k in zip(wts(y),E1)))
TY=range(2017,2026)
B={y:mix(y)*ff(y) for y in TY}
r27=(med(2027)+gb(2027,loss='abs'))/2;f27=ff(2027);p27=r27*f27
ob=lambda y:V[:,y-2012]
tab=[('ใช้ค่าปีล่าสุดที่มีข้อมูล',lambda y:R[y]['last']),('ค่าเฉลี่ย 5 ปี',lambda y:R[y]['mean5']),('ค่ามัธยฐานทุกปี',lambda y:R[y]['med']),('เพิ่มการเรียนรู้ของเครื่อง',mix),('ปรับตามภูมิอากาศเต็มที่',lambda y:mix(y)*np.exp(FA[y]['r02',1])),('ให้น้ำหนักภูมิอากาศตามผลงานในอดีต',lambda y:B[y])]
rounds=[]
for n,fn in tab:
    e=[met(fn(y),ob(y)) for y in TY];rounds.append(dict(name=n,mae=[round(a['mae'],2) for a in e],**{k:round(float(np.mean([a[k] for a in e])),3) for k in('rho','top10','share')},tot=[round(a['tot'],2) for a in e]))
    print(n,np.mean(rounds[-1]['mae']).round(2),rounds[-1])
# เพดาน: ถ้ารู้ยอดรวมรายภาคของปีนั้นล่วงหน้า และถ้ามีข้อมูลปีก่อนหน้า 1 ปี
orc=[];lag=[]
for y in TY:
    p=mix(y).copy()
    for q in range(6):p[reg==q]*=ob(y)[reg==q].sum()/p[reg==q].sum()
    orc.append(met(p,ob(y))['mae']);lag.append(met((R[y]['LAG1gbabs']+np.median(V[:,:y-2012],1))/2,ob(y))['mae'])
print('oracle',np.mean(orc),'lag1',np.mean(lag),'mean count',V[:,5:].mean())
# ช่วง P10-P90 จากอัตราส่วนความคลาดเคลื่อน แบ่งตามขนาดค่าทำนาย ทดสอบแบบเว้นทีละปี
cut=[1,3,8,20,60]
def q(train,p):
    lo=np.zeros(N);hi=np.zeros(N);b=np.digitize(p,cut)
    for i in range(6):
        rr=np.concatenate([(ob(y)[np.digitize(B[y],cut)==i]+.5)/(B[y][np.digitize(B[y],cut)==i]+.5) for y in train]);a,c=np.quantile(rr,[.1,.9])
        s=b==i;lo[s]=np.clip((p[s]+.5)*a-.5,0,None);hi[s]=(p[s]+.5)*c-.5
    return lo,hi
cov=[]
for y in TY:
    lo,hi=q([t for t in TY if t!=y],B[y]);cov.append(((ob(y)>=np.floor(lo))&(ob(y)<=np.ceil(hi))).mean())
print('coverage',np.round(cov,2),np.mean(cov));lo,hi=q(TY,p27)
print('2027',p27.sum(),lo.sum(),hi.sum(),dict(zip(RN,[f27[reg==i][0].round(2) for i in range(6)])))
trat=[ob(y).sum()/B[y].sum() for y in TY];print('nat ratios',np.round(trat,2))
o=np.argsort(-p27)[:8];print([(P[i]['tam_th'],P[i]['pro_th'],round(p27[i])) for i in o])
ids={p['tam_code']:i for i,p in enumerate(P)}
for c in('540606','540604','580201','550707'):
    i=ids.get(c,ids.get(int(c)) if c.isdigit() else None);print(P[i]['tam_th'],P[i]['amp_th'],p27[i].round(),lo[i].round(),hi[i].round(),(p27>p27[i]).sum()+1,V[i].astype(int),[int(B[y][i]) for y in TY])
np.savez('final.npz',p=p27,lo=lo,hi=hi,B=np.stack([B[y] for y in TY]),f=f27)
json.dump(dict(rounds=rounds,oracle=float(np.mean(orc)),lag1=float(np.mean(lag)),cover=float(np.mean(cov)),nat=[int(ob(y).sum()) for y in TY],natp=[int(B[y].sum()) for y in TY]),open('val.json','w'),ensure_ascii=False)
