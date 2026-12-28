from r4 import *
SP={'none':None,'n0':(nat,[0],1),'n0b':(nat,[0],12),'n02':(nat,[0,2],4),'n01':(nat,[0,1],4),'n012':(nat,[0,1,2],4),'r0':(reg,[0],4),'r02':(reg,[0,2],1),'r012':(reg,[0,1,2],4)}
SH=(.25,.5,.75,1)
def fac(y):
    o={('none',0):np.zeros(N)}
    for k,s in SP.items():
        if s:
            f=factor(y,s[0],s[1],s[2])[s[0]]
            for h in SH:o[k,h]=f*h
    return o
YY=range(2010,2026)
FA={y:fac(y) for y in list(YY)+[2027]}
def mbase(y): return np.median(M[:,max(2003,y-11)-2001:y-1-2001],1)
# ความคลาดเคลื่อน MODIS รายตำบล หารด้วยค่าเฉลี่ยของปี เพื่อให้ปีต่างๆ เทียบกันได้
E1={k:{y:np.abs(mbase(y)*np.exp(FA[y][k])-M[:,y-2001]).sum()/M[:,3:y-1-2001].sum(0).mean() for y in YY} for k in FA[2010]}
def mix(y): return (R[y]['med']+R[y]['gbabs'])/2
E2={k:{y:met(mix(y)*np.exp(FA[y][k]),V[:,y-2012])['mae'] for y in range(2017,2026)} for k in E1}
if __name__=='__main__':
    print('k  MODIS2010-16  17-25 | VIIRS17-22 23-25 all')
    for k in sorted(E1,key=lambda k:np.mean(list(E1[k].values()))):
        a=E1[k];b=E2[k];print(k,f"{np.mean([a[y] for y in range(2010,2017)]):.3f} {np.mean([a[y] for y in range(2017,2026)]):.3f} | {np.mean([b[y] for y in range(2017,2023)]):.2f} {np.mean([b[y] for y in range(2023,2026)]):.2f} {np.mean(list(b.values())):.2f}")
    print('เลือกล่วงหน้าจากอดีตเท่านั้น')
    for nm,score in(('best',lambda k,y:np.mean([E1[k][t] for t in range(2010,y-1)])),):
        o=[]
        for y in range(2017,2026):
            k=min(E1,key=lambda k:score(k,y));o.append((y,k,round(E2[k][y],2),round(E2['none',0][y],2)))
            w=np.array([np.exp(-8*score(k,y)) for k in E1]);
        print(o,np.mean([a[2] for a in o]),np.mean([a[3] for a in o]))
    for eta in(5,10,20,40):
        z=[]
        for y in range(2017,2026):
            s=np.array([np.mean([E1[k][t] for t in range(2010,y-1)]) for k in E1]);w=np.exp(-eta*(s-s.min()));w/=w.sum()
            f=sum(a*FA[y][k] for a,k in zip(w,E1));z.append(met(mix(y)*np.exp(f),V[:,y-2012])['mae'])
        print('avg eta',eta,np.round(z,2),np.mean(z).round(3),'23-25',np.mean(z[6:]).round(2))
