from rounds import *
import itertools
reg=np.unique([p['reg_royin'] or '-' for p in P],return_inverse=True);RN,reg=reg
nat=np.zeros(N,int)
C=np.stack([np.broadcast_to([oni(y-1) for y in range(1982,2028)],(N,46)),wz,lz],2) # index y-1982
def factor(y,groups,cols,lam,nb_=5,src=M,s0=2001,first=2003,shrink=1.0):
    """ตัวคูณปี y เทียบค่าเฉลี่ยฐาน เรียนจากข้อมูลถึงปี y-2 เท่านั้น"""
    G=groups.max()+1;out=np.zeros(G);A=[];B=[];gi=[]
    ww=src[:,2:y-1-s0].mean(1)+1e-6
    cg=np.stack([np.average(C[groups==g][:,:,cols],axis=0,weights=ww[groups==g]) for g in range(G)]) # G,46,k
    T=np.stack([src[groups==g].sum(0) for g in range(G)])
    def X(g,t,): 
        ys=[u for u in range(t-1-nb_,t-1) if u>=first]
        return cg[g,t-1982]-cg[g,[u-1982 for u in ys]].mean(0),ys
    for g in range(G):
        a=[];b=[]
        for t in range(first+4,y-1):
            x,ys=X(g,t);a.append(x);b.append(np.log((T[g,t-s0]+1)/(T[g,[u-s0 for u in ys]].mean()+1)))
        A.append(np.array(a));B.append(np.array(b))
    # ค่าร่วมทุกภาค แล้วให้แต่ละภาคเบี่ยงออกได้บ้าง
    AA=np.vstack(A);BB=np.concatenate(B);k=AA.shape[1]
    b0=np.linalg.solve(AA.T@AA/G+lam*np.eye(k),AA.T@BB/G)
    for g in range(G):
        bg=b0 if G==1 else b0+np.linalg.solve(A[g].T@A[g]+3*lam*np.eye(k),A[g].T@(B[g]-A[g]@b0))
        out[g]=np.clip(X(g,y)[0]@bg*shrink,-1.2,1.2)
    return out
if __name__=='__main__':
    print(RN,np.bincount(reg))
    res=np.load('res2.npy',allow_pickle=True).item();D=range(2017,2023)
    # เลือกสเปกตัวคูณด้วยยอดรวม MODIS ปี 2555-2565
    T=M.sum(0);rows=[]
    for gn,g in(('nat',nat),('reg',reg)):
        for cols in([],[0],[1],[2],[0,1],[0,2],[1,2],[0,1,2]):
            for lam in(1,4,12):
                if not cols and lam>1: continue
                e=[];ev=[]
                for y in range(2012,2023):
                    f=factor(y,g,cols,lam) if cols else np.zeros(g.max()+1)
                    for q in range(g.max()+1):
                        ts=M[g==q];e.append((abs(ts[:,range(y-6-2001,y-1-2001)].mean(1).sum()*np.exp(f[q])-ts[:,y-2001].sum())))
                    if y in D: ev.append(met(res[y]['med']*np.exp(f[g]),V[:,y-2012])['mae'])
                rows.append((np.sum(e)/T[2012-2001:2023-2001].sum(),np.mean(ev),gn,cols,lam))
    for r in sorted(rows,key=lambda r:r[1]): print(f'{r[0]:.3f} {r[1]:.3f}',*r[2:])
