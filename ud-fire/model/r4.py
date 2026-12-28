from r3 import *
import sys
R=np.load('res2.npy',allow_pickle=True).item()
D=list(range(2017,2023));HO=[2023,2024,2025]
def parts(y,r):
    s=(r['med']+r['gbabs'])/2
    f={k:np.exp(factor(y,g,c,l)[g]) for k,(g,c,l) in dict(r02=(reg,[0,2],1),r0=(reg,[0],4),r012=(reg,[0,1,2],4),n0=(nat,[0],1),n01=(nat,[0,1],4)).items()}
    e=np.exp(np.mean([np.log(v) for v in f.values()],0))
    o={'med*r02':r['med']*f['r02'],'s*r02':s*f['r02'],'all*r02':r['meanall']*f['r02'],'med*ens':r['med']*e,'s*ens':s*e,'gblog*ens':r['gblog']*e}
    o['s*r02+gc']=(o['s*r02']+r['gbabsclim'])/2
    o['s*ens+gc']=(o['s*ens']+r['gbabsclim'])/2
    o['med*r02+gc']=(o['med*r02']+r['gbabsclim'])/2
    o['geo']=np.expm1((L(o['s*r02'])+L(r['gbabsclim'])+L(r['gbclim']))/3)
    for a in(.1,.2): o[f'sm{a}']=smooth(o['s*r02+gc'],a)
    for a in(.8,.9,1.1): o[f'x{a}']=o['s*r02+gc']*a
    return o
if __name__=='__main__':
    O={y:parts(y,R[y]) for y in D}
    for n in O[2017]:
        m=[met(O[y][n],V[:,y-2012]) for y in D];print(f'{n:12}',*[f"{np.mean([a[k] for a in m]):.3f}" for k in('mae','rho','top10')],'mae/yr',*[f"{a['mae']:.1f}" for a in m],'tot',*[f"{a['tot']:.2f}" for a in m])
