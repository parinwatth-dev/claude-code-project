import numpy as np
C=np.load('land.npz')['C'].astype(float);z=np.load('final.npz');B=z['B']  # B: 9 ปี x ตำบล
def sh(y,n): # สัดส่วนจากข้อมูลถึงปี y-2, ตำบลที่ข้อมูลน้อยดึงเข้าหาสัดส่วนพื้นที่ไฟของประเทศ
    x=C[:,:,max(0,y-2-2012+1-n):y-2-2012+1].sum(2);p=x.sum(0)/x.sum();return (x+2*p)/(x.sum(1,keepdims=True)+2)
for n in(3,5,8,14):
    e=[];b=[]
    for i,y in enumerate(range(2017,2026)):
        f=B[i][:,None]*sh(y,n);o=C[:,:,y-2012];e.append(np.abs(f-o).mean(0));b.append(np.abs(C[:,:,max(0,y-2-2012-4):y-1-2012].mean(2)-o).mean(0))
    print(n,'model',np.mean(e,0).round(2),'mean5',np.mean(b,0).round(2),np.mean(e,0).sum().round(2))
f=z['p'][:,None]*sh(2027,14);print(f.sum(0),C[:,:,-1].sum(0));print('actual mean',C[:,:,5:].mean((0,2)).round(1))
