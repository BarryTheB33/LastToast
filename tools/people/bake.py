# Veikėjų „siuvykla“: kūnas -> poza -> drabužiai atskirais sluoksniais -> plaukai -> nudažyta tekstūra -> js/people/*.js
import sys, json, base64, io, os, numpy as np, trimesh, xatlas, fast_simplification as fs
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter, map_coordinates
from skimage.measure import marching_cubes
from PIL import Image, ImageFilter
from human import *
from looks import LOOK
PI = np.pi; BN = ['hips','chest','head','uL','fL','hL','uR','fR','hR','tL','sL','ftL','tR','sR','ftR','g1L','g2L','thL','g1R','g2R','thR','eL','eR','nL','nR','kL','kR','cp']; B = {n:i for i,n in enumerate(BN)}
sst = lambda a,b,x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); mix = lambda a,b,k: a+(b-a)*k
def smin(a,b,k): h=np.maximum(k-np.abs(a-b),0)/k; return np.minimum(a,b)-h*h*k*.25
def smax(a,b,k): return -smin(-a,-b,k)
def hexc(h): return np.array([int(h[i:i+2],16) for i in (1,3,5)])/255.
def rot(ax,an): ax=np.asarray(ax,float); ax=ax/np.linalg.norm(ax); K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]); return np.eye(3)+np.sin(an)*K+(1-np.cos(an))*K@K
def rotto(a,b): a=a/np.linalg.norm(a); b=b/np.linalg.norm(b); c=np.cross(a,b); s=np.linalg.norm(c); return np.eye(3) if s<1e-8 else rot(c,np.arctan2(s,a@b))
def rc(p,a,b,r1,r2): a=np.asarray(a,float); d=np.asarray(b,float)-a; x=[p[i]-a[i] for i in range(3)]; t=np.clip((x[0]*d[0]+x[1]*d[1]+x[2]*d[2])/(d@d),0,1); return np.sqrt(sum((x[i]-d[i]*t)**2 for i in range(3)))-r1-(r2-r1)*t
def ell(p,c,r): q=[(p[i]-c[i])/r[i] for i in range(3)]; k=np.sqrt(sum(a*a for a in q)); m=np.sqrt(sum((a/r[i])**2 for i,a in enumerate(q))); return k*(k-1)/np.maximum(m,1e-6)
def poly(x,y,P):  # ženklintas atstumas iki daugiakampio
    P=np.asarray(P,float); d=np.full(x.shape,1e9); s=np.ones(x.shape)
    for i in range(len(P)):
        a,b=P[i],P[i-1]; ex,ey=b[0]-a[0],b[1]-a[1]; wx,wy=x-a[0],y-a[1]; t=np.clip((wx*ex+wy*ey)/(ex*ex+ey*ey+1e-12),0,1); d=np.minimum(d,(wx-ex*t)**2+(wy-ey*t)**2)
        c1=y>=a[1]; c2=y<b[1]; c3=ex*wy>ey*wx; s=np.where((c1&c2&c3)|(~c1&~c2&~c3),-s,s)
    return s*np.sqrt(d)

# ---------- kūno paruošimas ----------
def groups():
    _,w=rig(); W=np.zeros((19158,len(BN))); full={}
    for b,l in w.items():
        a=np.array(l); i=a[:,0].astype(int); k=a[:,1]; full[b]=(i,k); s=b[-1]; n=b[:-2] if b[-2:] in ('.L','.R') else b
        def put(t,f=1): W[i,B[t]]+=k*f
        if n in('root','spine05','pelvis'): put('hips')
        elif n=='spine04': put('hips',.5); put('chest',.5)
        elif n.startswith('spine') or n in('clavicle','shoulder01','breast'): put('chest')
        elif n=='neck01': put('chest',.8); put('head',.2)
        elif n=='neck02': put('chest',.35); put('head',.65)
        elif n.startswith('upperarm'): put('u'+s)
        elif n.startswith('lowerarm'): put('f'+s)
        elif n.startswith('metacarpal') or n=='wrist': put('h'+s)
        elif n=='finger1-1': put('h'+s,.4); put('th'+s,.6)
        elif n.startswith('finger1'): put('th'+s)
        elif n.startswith('finger'): put(('g1' if n.endswith('-1') else 'g2')+s)
        elif n.startswith('upperleg'): put('t'+s)
        elif n.startswith('lowerleg'): put('s'+s)
        elif n.startswith('foot') or n.startswith('toe'): put('ft'+s)
        else: put('head')
    W[W.sum(1)<1e-6,B['head']]=1; return W/W.sum(1,keepdims=True), full
W0,FULL=groups(); ARM=np.radians(38)
class Rig:
    def __init__(s,v): s.v=v; s.j={}; sk=rig()[0]; s.sk=sk; s.kids={}; [s.kids.setdefault(b['parent'],[]).append(n) for n,b in sk['bones'].items()]
    def sub(s,b): r=[b]; [r.extend(s.sub(k)) for k in s.kids.get(b,[])]; return r
    def H(s,b): return s.v[s.sk['joints'][s.sk['bones'][b]['head']]].mean(0)
    def T(s,b): return s.v[s.sk['joints'][s.sk['bones'][b]['tail']]].mean(0)
    def turn(s,b,R,p=None):
        p=s.H(b) if p is None else p; w=np.zeros(len(s.v)); S=s.sub(b)
        for k in S:
            if k in FULL: np.add.at(w,FULL[k][0],FULL[k][1])
            for e in('head','tail'):
                j=s.sk['joints'][s.sk['bones'][k][e]]
                if not(k==b and e=='head') and max(j)>13379: w[j]=1
        w=np.clip(w,0,1)[:,None]; s.v=s.v+w*((s.v-p)@R.T+p-s.v)

def pose_body(v,heel):
    r=Rig(v)
    for sd,s in(('L',1),('R',-1)):
        h,a=r.H('upperleg01.'+sd),r.H('foot.'+sd); t=np.array([h[0]*1.02,a[1],a[2]*.3+h[2]*.7-.012]); R=rotto(a-h,t-h); r.turn('upperleg01.'+sd,R); r.turn('foot.'+sd,R.T)
        toe=r.T('foot.'+sd)-r.H('foot.'+sd); yaw=np.arctan2(toe[0]*s,toe[2])-.13; r.turn('foot.'+sd,rot([0,1,0],-yaw*s))
        if heel:
            r.turn('foot.'+sd,rot([1,0,0],heel)); 
            for k in range(1,6): r.turn(f'toe{k}-1.'+sd,rot([1,0,0],-heel*.9))
        r.turn('shoulder01.'+sd,rot([0,0,1],-s*.10))
        D=np.array([s*np.sin(ARM),-np.cos(ARM),0.]); r.turn('upperarm01.'+sd,rotto(r.H('lowerarm01.'+sd)-r.H('upperarm01.'+sd),D)); r.turn('lowerarm01.'+sd,rotto(r.H('wrist.'+sd)-r.H('lowerarm01.'+sd),D))
        r.turn('wrist.'+sd,rotto(r.H('finger3-1.'+sd)-r.H('wrist.'+sd),D)); k=r.H('finger2-1.'+sd)-r.H('finger5-1.'+sd); k-=D*(k@D); f=np.array([0,0,1.]); an=np.arctan2(np.cross(k,f)@D,k@f)
        for b,q in(('upperarm02.',.15),('lowerarm01.',.3),('lowerarm02.',.4),('wrist.',.15)): r.turn(b+sd,rot(D,an*q))
        inn=np.array([-s*np.cos(ARM),-np.sin(ARM),0.])
        for i,(q1,q2,q3) in zip((2,3,4,5),((.10,.28,.2),(.16,.34,.22),(.22,.38,.24),(.28,.40,.24))):
            for j,q in zip((1,2,3),(q1,q2,q3)):
                b=f'finger{i}-{j}.'+sd; d=r.T(b)-r.H(b); cur=np.arcsin(np.clip(d@inn/np.linalg.norm(d),-1,1)); want=[q1,q1+q2,q1+q2+q3][j-1]; r.turn(b,rot(np.cross(D,inn),want-cur))
        tb=r.T('finger1-3.'+sd)-r.H('finger1-2.'+sd); want=D*.86+f*.42+inn*.30; R=rotto(tb,want); r.turn('finger1-1.'+sd,rot([0,1,0],0)); r.turn('finger1-2.'+sd,rotto(tb,want*.6+tb/np.linalg.norm(tb)*.4))
    return r

NB=13380; LODK=.24 if os.environ.get('LOD')=='m' else 1
def verts_normals(v,T): n=np.zeros_like(v); f=np.cross(v[T[:,1]]-v[T[:,0]],v[T[:,2]]-v[T[:,0]]); [np.add.at(n,T[:,i],f) for i in range(3)]; return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)

class Part:
    def __init__(s,v,f,n,w,kind,col,**o): s.v,s.f,s.n,s.w,s.kind,s.col,s.o=np.asarray(v,float),np.asarray(f,int),np.asarray(n,float),w,kind,col,o

class Tailor:
    def __init__(s,L):
        s.L=L; q=dict(LOOK.get(L['n'],{})); s.q=q; f=L['f']; s.f=f; mods=q.get('mods',{}); heel=.30 if f and not L.get('trousers') else 0
        v=human('female' if f else 'male',q.get('age',35),q.get('muscle',.5),q.get('weight',.5),q.get('height',.5),q.get('prop',.85),q.get('race'),mods); r=pose_body(v,heel); v=r.v
        lo=v[:NB,1].min(); v[:,1]-=lo; k=1.385/(r.H('upperarm01.L')[1]+0) if 0 else 1.385/v[r.sk['joints'][r.sk['bones']['upperarm01.L']['head']]].mean(0)[1]; v*=k; v[:,2]-=.02
        s.v=v; r.v=v; s.r=r; b=base(); s.bf=b[2][b[4]==b[5]['body']]; s.T=np.concatenate([s.bf[:,[0,1,2]],s.bf[:,[0,2,3]]]); s.n=verts_normals(v,s.T); s.w=W0
        s.J={n:r.H(b).copy() for n,b in dict(sh='upperarm01.L',el='lowerarm01.L',wr='wrist.L',th='upperleg01.L',kn='lowerleg01.L',an='foot.L',neck='neck01',head='head',eye='eye.L',g1='finger3-1.L',g2='finger3-2.L',tb='finger1-2.L').items()}
        s.D=np.array([np.sin(ARM),-np.cos(ARM),0]); s.parts=[]; s.fields()
    # atstumų laukas
    def sdf(s,mask,lo,hi,h,up=0,mir=True):
        t=s.T[mask[s.T].all(1)]; m=trimesh.Trimesh(s.v,t,process=False); P,fi=trimesh.sample.sample_surface(m,160000,seed=1); w=trimesh.triangles.points_to_barycentric(m.triangles[fi],P); N=(s.n[t[fi]]*w[:,:,None]).sum(1)
        if mir: k=P[:,0]>-.04; P,N=P[k],N[k]
        G=[np.arange(lo[i],hi[i],h,dtype=np.float32) for i in range(3)]; X=np.meshgrid(*G,indexing='ij'); sh=X[0].shape
        import hashlib; key=(os.environ.get('SDF') or __import__('tempfile').gettempdir())+'/sdf_'+hashlib.md5(P.astype(np.float32).tobytes()+repr((lo,hi,h)).encode()).hexdigest()+'.npy'
        if os.path.exists(key): return np.load(key),X
        # stambus tinklelis -> tikslus skaičiavimas tik prie paviršiaus
        c=3; gc=[np.arange(lo[i],hi[i]+h*c,h*c) for i in range(3)]; XC=np.meshgrid(*gc,indexing='ij'); QC=np.stack([x.ravel() for x in XC],1); m=slice(None,None,24); PC,NC=P[m],N[m]; d,i=cKDTree(PC).query(QC); sg=np.where(((QC-PC[i])*NC[i]).sum(1)<0,-1,1); DC=(d*sg).reshape(XC[0].shape)
        ix=np.meshgrid(*[np.arange(n)/c for n in sh],indexing='ij'); D=map_coordinates(DC,[a.ravel() for a in ix],order=1,mode='nearest').reshape(sh); nr=np.abs(D)<.030; Q=np.stack([x[nr] for x in X],1); m=slice(None,None,2); d,i=cKDTree(P[m]).query(Q); sg=np.where(((Q-P[m][i])*N[m][i]).sum(1)<0,-1,1); D[nr]=d*sg; np.save(key,D)
        # toli viduje – neigiama
        return D,X
    def fields(s):
        J=s.J; s.h=h=.0055; s.lo=(0,.02,-.27); s.hi=(.52,1.52,.30); w=s.w; hand=(w[:,B['hL']]+w[:,B['hR']]+w[:,15:].sum(1))>.6; foot=(w[:,B['ftL']]+w[:,B['ftR']])>.7; body=np.arange(len(s.v))<NB
        s.dB,s.X=s.sdf(body&~hand&~foot&(s.v[:,1]<1.56),s.lo,s.hi,h); s.p=s.X; x,y,z=s.X
        a=s.J['sh']; s.t=(x-a[0])*s.D[0]+(y-a[1])*s.D[1]; s.lat=np.hypot((x-a[0])*s.D[1]-(y-a[1])*s.D[0],z-a[2]); s.L1=np.linalg.norm(J['el']-J['sh']); s.L2=np.linalg.norm(J['wr']-J['el'])
        def rad(p,q,t0,t1,pc=80): d=q-p; l=np.linalg.norm(d); d=d/l; X=s.v[:NB]-p; t=X@d; r=np.linalg.norm(X-t[:,None]*d,axis=1); k=(t>l*t0)&(t<l*t1)&(r<.14); return np.percentile(r[k],pc)
        s.ra=[rad(J['sh'],J['el'],.45,.7),rad(J['el'],J['wr'],.1,.3),rad(J['el'],J['wr'],.88,1.)]; s.rl=[rad(J['th'],J['kn'],.35,.5),rad(J['th'],J['kn'],.9,1.),rad(J['kn'],J['an'],.2,.4),rad(J['kn'],J['an'],.85,.95)]
        S=gaussian_filter(s.dB,3.2,mode='nearest'); s.S=smin(S-.001,s.dB,.02); s.S2=smin(gaussian_filter(s.dB,1.3,mode='nearest'),s.dB,.008)
        s.yh=J['th'][1]+.005; s.crotch=J['th'][1]-.085; s.yw=s.waist(); s.neckY=J['neck'][1]
    def waist(s):
        ys=np.arange(1.0,1.2,.01); B2=[np.ptp(s.v[:NB][(abs(s.v[:NB,1]-y)<.008)&(abs(s.v[:NB,0])<.24)&(s.w[:NB,[B['hips'],B['chest']]].sum(1)>.9)][:,0]) for y in ys]; return ys[int(np.argmin(B2))] if s.f else 1.06
    def yi(s,y): return int(np.clip(round((y-s.lo[1])/s.h),0,s.dB.shape[1]-1))
    def column(s,F,y0,xm=.33): # audinys krenta tiesiai žemyn nuo y0
        i=s.yi(y0); F=F.copy(); c=F[:,i:i+1,:]; m=s.X[0][:,:i,:]<xm; F[:,:i,:]=np.where(m,np.minimum(F[:,:i,:]*0+c,np.where(m,9,9)),F[:,:i,:]); return F
    def bodyw(s,P,it=1): # svoriai iš artimiausio kūno paviršiaus, suglotninti
        if not hasattr(s,'wt'):
            hand=s.w[:,[5,8]+list(range(15,21))].sum(1)>.5; k=np.arange(len(s.v)); k=k[(k<NB)]; s.wt=cKDTree(s.v[k]); s.wi=k
        d,i=s.wt.query(P,k=12); g=1/(d+.012)**2; W=(s.w[s.wi[i]]*g[:,:,None]).sum(1); return W/W.sum(1,keepdims=True)
    def mesh(s,F,tris,kind,col,w=None,full=False,smooth=0,lo=None,h=None,edge=None,**o):
        lo=lo or s.lo; h=h or s.h
        if not full: F=np.concatenate([F[:0:-1],F],0); lo=(lo[0]-(F.shape[0]//2)*h,lo[1],lo[2])
        F=np.pad(F.astype(np.float32),1,constant_values=.05); v,f,_,_=marching_cubes(F,0,spacing=(h,)*3); v=v+np.array(lo)-h; f=f[:,::-1]
        m=trimesh.Trimesh(v,f,process=False); cc=trimesh.graph.connected_component_labels(m.face_adjacency,len(f)); sz=np.bincount(cc); f=f[(sz>max(40,sz.max()*.02))[cc]]
        G=np.gradient(gaussian_filter(F,.6)); 
        tris=int(tris*LODK)
        if len(f)>tris: v,f=fs.simplify(v.astype(np.float32),f.astype(np.int32),target_count=tris,agg=3)
        ix=((v-np.array(lo)+h)/h).T; n=np.stack([map_coordinates(g,ix,order=1,mode='nearest') for g in G],1); n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
        fn=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); flip=(fn*n[f].sum(1)).sum(1)<0
        if flip.mean()>.5: f=f[:,::-1]
        W=w(v) if callable(w) else np.eye(len(BN))[np.full(len(v),B[w])] if isinstance(w,str) else s.bodyw(v); p=Part(v,f,n,W,kind,col,**o); s.parts.append(p); return p
    def surf(s,F,col,nu,nv,fn,w,kind='cloth',**o):
        u,q=np.meshgrid(np.linspace(0,1,nu+1),np.linspace(0,1,nv+1)); v=np.stack(fn(u.ravel(),q.ravel()),1); a=(np.arange(nv)[:,None]*(nu+1)+np.arange(nu)[None]).ravel(); f=np.concatenate([np.stack([a,a+1,a+nu+1],1),np.stack([a+1,a+nu+2,a+nu+1],1)]); n=verts_normals(v,f)
        if o.get('two') and (n*(v-v.mean(0))*[1,0,1]).sum()<0 and w!='head' : f=f[:,::-1]; n=-n
        t=cKDTree(v); d,j=t.query(v,k=2); same=d[:,1]<1e-6; n2=n.copy(); n2[same]+=n[j[same,1]]; n2[same]+=0; n=n2/np.maximum(np.linalg.norm(n2,axis=1,keepdims=True),1e-9); W=w(v) if callable(w) else np.eye(len(BN))[np.full(len(v),B[w])]; p=Part(v,f,n,W,kind,col,**o); s.parts.append(p); return p
    def solid(s,m,col,w,kind='metal',**o):
        W=np.eye(len(BN))[np.full(len(m.vertices),B[w])] if isinstance(w,str) else w(m.vertices) if callable(w) else s.bodyw(np.repeat(m.vertices.mean(0)[None],len(m.vertices),0)); s.parts.append(Part(m.vertices,m.faces,m.vertex_normals,W,kind,col,**o))
    def at(s,F,x,y,zs=1): # paviršiaus taškas priekyje
        iz=np.arange(F.shape[2]); a=map_coordinates(F,[np.full(len(iz),abs(x)/s.h),np.full(len(iz),(y-s.lo[1])/s.h),iz],order=1); z=s.lo[2]+iz*s.h; k=np.where(a<0)[0]; 
        if not len(k): return np.array([x,y,.1]),np.array([0,0,1.])
        k=k[-1] if zs>0 else k[0]; z0=z[k]+zs*s.h*a[k]/(a[k]-a[min(len(a)-1,max(0,k+zs))]+1e-9); g=lambda dx,dy,dz: map_coordinates(F,[[abs(x)/s.h+dx],[(y-s.lo[1])/s.h+dy],[(z0-s.lo[2])/s.h+dz]],order=1)[0]; n=np.array([(g(1,0,0)-g(-1,0,0))*(1 if x>=0 else -1),g(0,1,0)-g(0,-1,0),g(0,0,1)-g(0,0,-1)]); return np.array([x,y,z0]),n/np.linalg.norm(n)
    def button(s,F,x,y,r,col,kind='metal',th=.004):
        p,n=s.at(F,x,y); m=trimesh.creation.revolve([[0,-.002],[r,-.002],[r,th*.6],[r*.82,th],[r*.6,th*.7],[0,th*.7]],sections=12); m.apply_transform(trimesh.geometry.align_vectors([0,0,1],n)); m.apply_translation(p); s.solid(m,col,None,kind)

    # ---------- drabužiai ----------
    def armfold(s,k=1): # raukšlės ties alkūne ir žastu
        x,y,z=s.X; t=s.t; an=np.arctan2(z,(x-s.J['sh'][0])*s.D[1]-(y-s.J['sh'][1])*s.D[0]); return k*(np.sin(t*150+np.sin(an*2)*1.6)*.0021*np.exp(-((t-s.L1)/.055)**2)*(.6-.4*np.cos(an))+np.sin(t*95+an*1.5)*.0013*sst(s.L1+.05,s.L1+s.L2,t)+np.sin(t*70-an*2)*.0012*np.exp(-((t-.09)/.06)**2))
    def suit(s):
        L,q=s.L,s.q; x,y,z=s.X; J=s.J; f=s.f; vest=L.get('vest'); wc=q.get('waistcoat'); front=z>-.0; yb=q.get('btn',1.075 if not f else s.yw+.02); ny=s.neckY; c1=L['c1']; W=max(0,q.get('weight',.5)-.5)
        # kelnės
        a=J['th']*[1,1,1]; kn=J['kn']; an=J['an']; hw=q.get('hem',.070 if not f else .066); T=s.S2-.007; leg=smin(rc(s.X,a*[1,1,1]+[0,-.05,0],kn,s.rl[0]*.80,max(s.rl[1]+.015,.073)),rc(s.X,kn,[an[0],.04,an[2]+.008],max(s.rl[1]+.017,.075),hw),.03); T=smin(np.where((y<1.06)&(x<.27+.0*y),T,1),leg,.02)
        cr=np.interp(y,[an[1],kn[1],a[1]],[an[0],kn[0],a[0]]); T=np.where(y<s.crotch-.01,smax(T,.007-x,.004),T); T=T-.0055*np.exp(-((x-cr)/.011)**2)*sst(.98,.8,y)*np.where(z>0,1,.7); ang=np.arctan2(x-cr,z); T=T+np.sin(y*105+ang*1.3)*.0024*sst(.30,.07,y)+np.sin(y*75+ang*2)*.002*np.exp(-((y-kn[1])/.07)**2)+np.sin((y*.8+x*.9)*85)*.0022*np.exp(-((y-s.crotch-.01)/.05)**2)*(z>0)
        if q.get('boots'): T=np.maximum(T,.36-y)
        T=np.where(y<s.crotch-.01,np.maximum(T,.006-x),T); s.trF0=T; s.trF=T=smax(np.maximum(T,x*0+y-1.045),.052-y,.006); s.mesh(T,2400,'cloth',L['c3'],lambda P:s.legw(P),pat=q.get('patT','weave'),up=1)
        # marškiniai
        SH=s.S2-.0075; Vw=q.get('vw',.078)
        if vest: s.shirtsleeves(SH)
        inner=smax(np.maximum(SH,np.abs(x)-.15),np.maximum(.97-y,y-(ny+.012)-(-z)*.25),.004); inner=np.maximum(inner,-z-.02); s.mesh(inner,1500,'shirt',L['c2'],pat=q.get('patS','pleat' if L.get('bow') else 'plain'))
        L.get('scarf') or s.collar(L['c2'])
        vF=None
        if vest or wc:
            col=vest or wc; VF=s.S-.013; yt=ny-.055; yv=1.23 if vest else 1.215; w=lambda Y: Vw*.98*np.clip((Y-yv)/(yt-yv),0,1.35)**.8; bot=.955-.05*np.clip(1-np.abs(x-.045)/.045,0,1)*(z>0); VF=smax(VF,np.where(front,(w(y)-x)*.85,-1),.003); arm=.012+(x-(J['sh'][0]-.025))*.9; VF=smax(VF,np.maximum(bot-y,arm),.004); VF=np.maximum(VF,np.where(z<0,y-(ny+.0),-1)) if vest else smax(VF,np.maximum(.03-z,x-.125),.004); s.mesh(VF,2600 if vest else 1300,'cloth',col,pat=q.get('patV','satin')); vF=s.S-.013
            for i in range(4): s.button(vF,0,1.0+i*.062,.0072,q.get('btc','#d9b25f' if not vest else '#cfc6b4'))
        if vest: s.neckwear(SH,vF); return
        # švarkas
        off=.0165; sl=smin(rc(s.X,J['sh'],J['el'],s.ra[0]+.0125,s.ra[1]+.0125),rc(s.X,J['el'],J['wr'],s.ra[1]+.0125,max(s.ra[2]+.012,.040 if not f else .034)),.03)
        pad=rc(s.X,[.05,ny-.028,-.012],[J['sh'][0]-.010,J['sh'][1]+(.022 if not f else .012),-.004],.034,.038 if not f else .032); JF=smin(smin(s.S-off,sl,.035),pad,.055)
        JF=np.where(x>J['sh'][0]+.02,np.maximum(JF,sl-.004-.06*(1-sst(.07,.26,s.t))),JF); JF=JF-.004*np.exp(-((y-1.0)/.08)**2)*(1 if not f else 2.); JF=s.column(JF,s.yh,.3); bot=q.get('len',s.crotch-.03); JF=JF-sst(s.yh,bot,y)*(x<.33)*(.006+.004*np.sin(np.arctan2(x,z)*6+1)); JF=JF+s.armfold()
        JF=JF+np.sin((y-yb)*105/(1+np.abs(x)*4)+np.sign(y-yb)*x*25)*.0016*np.exp(-((y-yb)/.09)**2)*np.exp(-(x/.12)**2)*front
        JF=np.where((y<1.02)&(x<.33),smin(JF,s.trF0-.0055,.012),JF); s.JF=JF; yt=ny-.02; wV=lambda Y: Vw*np.clip((Y-yb)/(yt-.05-yb),0,1.0)**.78+.0*Y; openV=np.where(front,(wV(y)-x)*.9,-1.); cut=np.where(front,((yb-.085-y)*(.30 if not q.get('straight') else .05)-x)*.9,-1.); openV=np.where(y>yb,openV,-1); cut=np.where(y<yb-.085,cut,-1); D=np.maximum(np.maximum(openV,cut),np.where(front,.0012-x,-1) if 1 else -1)
        endS=s.t-(s.L1+s.L2-.012); arm=x>J['sh'][0]+.02; nk=np.where(z<0,y-(ny+.004),np.where(x<.16,y-(ny+.02),-1)); K=smax(JF,np.maximum(np.maximum(D,bot-y),nk),.0035); K=np.where(arm,smax(K,endS,.004),K)
        if L.get('tails'): 
            tb=np.where(z<-.02,.47+np.abs(x-.05)*.4-y,bot+.05-y); K2=smax(JF,np.maximum(np.maximum(D,tb),nk),.0035); K=np.where(arm,smax(K2,endS,.004),K2)
        s.mesh(K,3600,'cloth',c1,lambda P:s.coatw(P),pat=q.get('pat','weave'),seam='coat')
        s.cuff(SH)
        # atlapai
        lc=q.get('lap',None); satin=q.get('satin'); py=ny-.155; wd=q.get('lw',1.); nn=lambda Y: float(wV(np.array(Y)))
        inn=[(nn(Y)-.0015,Y) for Y in np.linspace(yb+.004,ny-.02,9)]
        if q.get('peak') or satin: out=[(.012,yb+.004),(.060*wd,yb+.09),(.103*wd,py+.02),(.122*wd,py+.062),(.090*wd,py+.053),(.103*wd,py+.082),(.098,ny-.035),(.085,ny+.03),(.05,ny+.04)]
        else: out=[(.012,yb+.004),(.055*wd,yb+.09),(.096*wd,py+.03),(.101*wd,py+.05),(.077*wd,py+.055),(.103*wd,py+.068),(.099,ny-.035),(.085,ny+.03),(.05,ny+.04)]
        P=poly(x,y,out+inn[::-1]); back=np.maximum(np.maximum(np.maximum(ny-.040+x*.12-y,y-ny-.03),z-.045),x-.082); P=np.where(z>.03,P,np.where(z<-.0,back,np.minimum(P,back))); LF=smax(JF-.0075,P,.004); LF=np.maximum(LF,-(JF+.012)); LF=np.where(z<.05,np.maximum(LF,y-(ny+.018)-(-z)*.12),LF); s.mesh(LF,1700,'cloth',lc or satin or c1,pat='satin' if satin else q.get('pat','weave'),lap=1)
        # kišenės, sagos
        for (cx,cy,w,hh,tl) in ((.115+W*.03,s.yh+.005,.058,.02,.1),): R=poly(x,y,[(cx-w,cy-hh-w*tl),(cx+w,cy-hh+w*tl),(cx+w,cy+hh+w*tl),(cx-w,cy+hh-w*tl)]); s.mesh(smax(np.maximum(JF-.0048,-z),R,.003),260,'cloth',c1,lambda P:s.coatw(P),pat=q.get('pat','weave'))
        for i in range(q.get('nb',2)): s.button(JF,0.006,yb-.012-i*.07,.0095,'#d9b25f' if L.get('gold') or L.get('medals') and L['n']=='Generolas' else q.get('btc',mul(c1,.55)))
        if L.get('gold') or q.get('db'):
            for i in range(3):
                for sx in(-1,1): s.button(JF,sx*.062,yb-.045+i*.065,.0095,'#d9b25f')
        if not L.get('medals'): X=np.concatenate([-x[:0:-1],x]); Y=np.concatenate([y[:0:-1],y]); FF=np.concatenate([JF[:0:-1],JF]); s.fullmesh(smax(np.maximum(FF-.005,-np.concatenate([z[:0:-1],z])),np.maximum(poly(X,Y,[(.082,ny-.195),(.126,ny-.188),(.126,ny-.178),(.119,ny-.162),(.108,ny-.177),(.098,ny-.165),(.082,ny-.184)]),-1),.002),200,'cloth',q.get('hank',L['c2'] if L['c2']!=c1 else '#ffffff'))
        s.neckwear(SH,vF); s.decor(JF)
    def fullmesh(s,F,tris,kind,col,w=None,**o): n=s.X[0].shape[0]-1; s.mesh(F,tris,kind,col,w,full=True,lo=(-n*s.h,s.lo[1],s.lo[2]),**o)
    def sgn(s,F): x,y,z=s.X; m=lambda a:np.concatenate([a[:0:-1],a]); return np.concatenate([-x[:0:-1],x]),m(y),m(z),m(F)
    def legw(s,P): W=s.bodyw(P); W[:,B['ftL']]=0; W[:,B['ftR']]=0; W[:,3:9]=0; W[:,1]*=.3; W[W.sum(1)<1e-6,0]=1; W/=W.sum(1,keepdims=True); return s.lap(P,W)
    def lap(s,P,W): d,i=cKDTree(P).query(P,k=9); 
    def lap(s,P,W,it=4):
        d,i=cKDTree(P).query(P,k=10)
        for _ in range(it): W=W[i].mean(1)
        return W
    def coatw(s,P):
        W=s.bodyw(P); W[:,5]=W[:,8]=0; W[:,15:]=0; W/=np.maximum(W.sum(1,keepdims=True),1e-9); y=P[:,1]; k=sst(s.yh+.03,s.crotch-.03,y)[:,None]*(np.abs(P[:,0:1])<.3); H=np.zeros_like(W); sx=sst(-.05,.05,P[:,0]); H[:,0]=.62; H[:,9]=.38*sx; H[:,12]=.38*(1-sx); W=W*(1-k)+H*k; return s.lap(P,W)
    def shirtsleeves(s,SH):
        x,y,z=s.X; J=s.J; sl=smin(rc(s.X,J['sh'],J['el'],s.ra[0]+.012,s.ra[1]+.013),rc(s.X,J['el'],J['wr'],s.ra[1]+.013,s.ra[2]+.012),.03); F=smin(s.S-.0085,sl,.03); F=np.where(x>J['sh'][0]+.02,np.maximum(F,sl-.004-.06*(1-sst(.07,.26,s.t))),F)+s.armfold(1.3); F=smax(F,np.maximum(1.0-y,np.where(x<.15,y-s.neckY-.01,-1)),.004); F=np.where(x>J['sh'][0]+.02,smax(F,s.t-(s.L1+s.L2-.03),.004),F); s.mesh(F,2800,'shirt',s.L['c2'],lambda P:s.coatw(P),pat='plain'); s.cuff(SH,.0)
    def cuff(s,SH,o=0):
        F=rc(s.X,s.J['el'],s.J['wr'],s.ra[1]+.01,s.ra[2]+.0085); e=s.L1+s.L2; s.mesh(smax(F,np.maximum(e-.055-s.t,s.t-e-.006),.003),420,'shirt',s.L['c2'],lambda P:s.armw(P),pat='plain')
    def armw(s,P): W=np.zeros((len(P),len(BN))); L=P[:,0]>0; W[L,B['fL']]=1; W[~L,B['fR']]=1; return W
    def collar(s,col):
        if s.L.get('scarf') and not s.f and s.L['n']=='Jūreivis': pass
        x,y,z=s.X; ny=s.neckY; N=s.S2; cz=s.J['neck'][2]; ph=np.arctan2(x,z-cz); top=ny+.030-.012*np.cos(ph)*1.0-.006; st=smax(N-.0085,np.maximum(ny-.03-y,y-top),.003); st=np.maximum(st,x-.12); s.mesh(st,500,'shirt',col,'chest',pat='plain')
        u=ph*.062; lf=poly(u,y-(top-.0),[(0.004,.003),(.012,-.026),(.040,-.052),(.075,-.024),(.12,-.022),(.21,-.022),(.21,.004)]); s.mesh(smax(np.maximum(N-.0135-sst(0,-.05,y-top)*.007,-(N-.002)),np.maximum(lf,x-.12),.0025),900,'shirt',col,'chest',pat='plain')
    def neckwear(s,SH,vF=None):
        L=s.L; x,y,z=s.X; ny=s.neckY; kt=ny+.002; p,n=s.at(s.S2-.012,0,kt-.012)
        if L.get('tie') and not L.get('scarf'):
            s.mesh(smax(np.maximum(SH-.0085,-z),poly(x,y,[(0,1.0),(.027,1.03),(.012,kt-.028),(0,kt-.028)][::-1]+[(-.001,kt-.028),(-.001,1.0)]),.003) if not vF is None else smax(np.maximum(SH-.0085,-z),poly(x,y,[(-.01,1.0),(.031,1.03),(.0115,kt-.03),(-.01,kt-.03)]),.003),420,'cloth',L['tie'],pat=s.q.get('patN','satin'))
            e=lambda P:0; K=np.maximum(ell(s.X,(0,kt-.012,p[2]+.004),(.0195-.0,.024,.013)),0-9); K=smax(K,np.abs(x)-(.017+(y-kt+.012)*.32),.004); s.mesh(K,260,'cloth',L['tie'],'chest',pat=s.q.get('patN','satin'))
        if L.get('bow'):
            c=(kt-.010); zz=p[2]+.010; w=.050; F=np.maximum(np.abs(y-c)-(.009+np.abs(x)*.36),x-w); F=smax(F,np.abs(z-zz+x*.22)-.0085,.006)+np.sin((y-c)*300)*.0009*sst(.05,.0,x); s.mesh(smin(F,9,.01),500,'cloth',L['bow'],'chest',pat='satin'); s.mesh(ell(s.X,(0,c,zz+.003),(.0105,.0125,.0125)),160,'cloth',mul(L['bow'],.85),'chest',pat='satin')
        if L.get('scarf'):
            cz=s.J['neck'][2]; ph=np.arctan2(x,z-cz); N=s.S2; c=ny+.008-.022*np.cos(ph); F=smin(np.hypot(N-.016,(y-c-.012)*.75)-.0165,np.hypot(N-.017,(y-c+.012)*.75)-.0165,.004)+np.sin(ph*9+y*130)*.0013; F=smax(F,np.hypot(x,z-cz)-.098,.012); s.mesh(F,1000,'cloth',L['scarf'],'chest',pat='silk')
            if s.q.get('tail',1): X,Y,Z,FF=s.sgn(SH-.0); s.fullmesh(smax(np.maximum(FF-.013-np.sin(X*230+Y*8)*.0016,-Z),poly(X,Y,[(.0,ny-.015),(.05,ny-.015),(.066,1.12),(.012,1.115)]),.005),700,'cloth',L['scarf'],pat='silk')
            else: s.mesh(smax(np.maximum(SH-.0125-np.cos(x*260)*.0014,-z),poly(x,y,[(-.01,ny-.01),(.028,ny-.01),(.052,ny-.11),(-.01,ny-.16)]),.006),500,'cloth',L['scarf'],pat='silk')
    def decor(s,JF):
        L=s.L; ny=s.neckY; x,y,z=s.X
        if L.get('sash'): X,Y,Z,F=s.sgn(JF); s.fullmesh(smax(F-.0105,np.where(Z>-.4,poly(X,Y,[(-.125,ny-.005),(-.06,ny+.02),(.22,1.03),(.19,.955)]),1),.003),1100,'cloth',L['sash'],pat='satin')
        if L.get('medals'):
            for i in range(3): p,n=s.at(JF,.088+i*.024,ny-.165); m=trimesh.creation.box((.017,.026,.005)); m.apply_translation(p+[0,.016,.005]); s.solid(m,['#c8202e','#2e6fae','#e8d28a'][i],None,'cloth'); s.button(JF,.088+i*.024,ny-.178,.0105,'#e2b750',th=.007)
        if L.get('epaul'): J=s.J; F=smax(JF-.011,np.maximum(np.maximum(np.abs(z+.004)-.029,.105-x),x-(J['sh'][0]+.032)),.004); F=np.maximum(F,1.36-y); s.mesh(F,520,'metal','#d9b25f',lambda P:s.coatw(P)); m=smax(ell(s.X,(J['sh'][0]+.026,J['sh'][1]+.052,-.004),(.03,.012,.04)),-9+x*0,.01); s.mesh(m,300,'metal','#c79b3c',lambda P:s.coatw(P))
        if L.get('cape'):
            C=s.J; hem=.33
            for o,c in((0,'#17171d'),(1,L['cape'])):
                def fn(u,v,o=o):
                    Y=mix(hem,ny+.012,v); w=PI+(u-.5)*3.5*(1 if o else -1); R=s.ring(JF,np.maximum(Y,1.0),w)+.026-o*.011; k=(1-v); R=R+k*.12*(1+.35*np.sin(w*7.5))+sst(0,.4,k)*.012; return np.sin(w)*R*mix(1.12,1.0,v),Y,np.cos(w)*R-.0-k*.05
                s.surf(0,c,40,14,fn,lambda P:s.capew(P),pat='satin' if o else 'weave',two=1)
    def capew(s,P): W=np.zeros((len(P),len(BN))); k=sst(.66,1.28,P[:,1]); W[:,1]=k; W[:,B['cp']]=1-k; return W
    def ring(s,F,Y,w): # atstumas nuo ašies iki paviršiaus kryptimi w
        R=np.zeros_like(Y); rs=np.arange(.0,.36,.004)
        for a in range(0,len(Y),4000):
            y,ww=Y[a:a+4000],w[a:a+4000]; X=np.abs(np.sin(ww))[:,None]*rs; Z=np.cos(ww)[:,None]*rs; V=map_coordinates(F,[X/s.h,np.repeat((y-s.lo[1])/s.h,len(rs)).reshape(len(y),-1),(Z-s.lo[2])/s.h],order=1,mode='nearest'); X2=X>s.J['sh'][0]+.03; V=np.where(X2,1,V); ins=V<0; last=len(rs)-1-np.argmax(ins[:,::-1],1); r0=np.arange(len(y)); nx=np.minimum(last+1,len(rs)-1); v0,v1=V[r0,last],V[r0,nx]; R[a:a+4000]=rs[last]+.004*np.clip(-v0/np.maximum(v1-v0,1e-6),0,1)
        return R
    def dress(s):
        L,q=s.L,s.q; x,y,z=s.X; J=s.J; ny=s.neckY; kind=L['dress']; c1=L['c1']; slv=kind=='mid'; off=.0065; F=smin(s.S-off,9,.01); hem={'gown':.02,'mid':.43,'short':.52}[kind]
        if slv:
            ln=q.get('sl',.97); sl=smin(rc(s.X,J['sh'],J['el'],s.ra[0]+.011,s.ra[1]+.012),rc(s.X,J['el'],J['wr'],s.ra[1]+.012,s.ra[2]+.011),.03); F=smin(F,sl,.03); F=np.where(x>J['sh'][0]+.02,np.maximum(F,sl-.003-.06*(1-sst(.07,.26,s.t))),F)+s.armfold(); nk=q.get('neck','boat'); cx=x/{'boat':.098,'v':.075,'crew':.074}[nk]; front=z>0
            t=np.where(front,ny-{'boat':.045,'v':.14,'crew':.03}[nk]*np.clip(1-cx**({'v':1}.get(nk,2.4)),-1,1),ny-.012); lim=np.where(x<.15,y-t,-1); F=np.where(x>J['sh'][0]+.02,smax(F,s.t-(s.L1+s.L2)*ln+.012,.004),smax(F,lim,.004)); w=lambda P:s.coatw(P)
        else:
            bust=J['sh'][1]-.093; swe=.028*np.cos(np.clip((x-.075)*22,-PI,PI)); t=np.where(z>0,bust+swe,bust-.055-.03*np.cos(np.clip(x*14,0,PI))); F=smax(F,np.maximum(y-t,s.t+ .02+ (y>1.1)*0-.03 if 0 else x*0-1),.004); F=np.where((s.lat<s.ra[0]+.03)&(s.t>.06),1,F); w=lambda P:s.lap(P,s.bodyw(P),2)
        F0=F.copy(); F=np.maximum(F,s.yw-.030-y); s.dF=F0; s.mesh(F,4200 if slv else 2200,'cloth',c1,w,pat=q.get('pat','silk'),trim=q.get('trim'))
        if kind=='short' or q.get('straps'):
            pass
        # sijonas
        G=s.S-off; yS=s.yw-.012; wide={'gown':q.get('wide',.30),'mid':.225,'short':.205}[kind]+max(0,q.get('weight',.5)-.5)*.10; nf=q.get('folds',{'gown':9,'mid':10,'short':15}[kind]); amp=q.get('amp',{'gown':.055,'mid':.075,'short':.05}[kind]); col=s.column(G,s.yh-.03,.34)
        def fn(u,v):
            Y=mix(yS,hem,v**.9); w=u*2*PI; R=s.ring(col,Y,w)+.0060; k=sst(s.yh+.02,hem,Y); wob=np.sin(w*nf+np.sin(w*2+1)*1.4)+.45*np.sin(w*(nf*.6)+2); r=np.maximum(R,mix(R,wide,k**(1.5 if kind=='gown' else 1.)))*(1+amp*k*wob); tr=.10*k*k*(kind=='gown')*np.maximum(0,-np.cos(w))**2; zk=mix(1,.86 if kind!='gown' else .92,k); return np.sin(w)*r,Y,np.cos(w)*(r*zk+tr)
        s.surf(0,c1,112,20,fn,lambda P:s.skirtw(P),pat=q.get('pat','silk'),hem=(hem,L['c3']),deco=L['n']=='Šokėja',two=1)
        if L.get('belt') or q.get('belt'): bc=q.get('belt',L['c2']); s.mesh(smax(G-.007,np.maximum(np.abs(y-s.yw+.01)-.018,x-.3),.003),700,'leather',bc,pat='plain'); p,n=s.at(G-.008,0,s.yw-.01); m=trimesh.creation.box((.036,.044,.006)); m.apply_translation(p); s.solid(m,'#e2b750',None)
        if q.get('jacket'): pass
    def skirtw(s,P):
        x,y=P[:,0],P[:,1]; W=np.zeros((len(P),len(BN))); a=sst(-.12,.12,x); k=sst(s.yh+.03,.5,y)*(.80 if s.L.get('dress')=='short' else .66); q=sst(.5,.05,y)*.45; W[:,0]=1-k; W[:,9]=a*k*(1-q); W[:,12]=(1-a)*k*(1-q); W[:,10]=a*k*q; W[:,13]=(1-a)*k*q; return W
    def shoes(s):
        L,q=s.L,s.q; w=s.w; foot=(w[:,B['ftL']]+w[:,B['sL']])>.5; m=foot&(np.arange(len(s.v))<NB)&(s.v[:,1]<.36); a=s.J['an']; lo=(max(0,a[0]-.10),-.03,-.16); hi=(a[0]+.10,.46 if q.get('boots') else .16,.22); h=.0045; D,X=s.sdf(m,lo,hi,h); x,y,z=X; heel=s.f and not L.get('trousers'); S=smin(gaussian_filter(D,4.2 if heel else 2.8),D+.002,.012); heel=s.f and not L.get('trousers')
        if heel:
            tz=s.v[m][:,2].max(); F=smin(smax(S-.0030,z-(tz-.058),.02),ell(X,(a[0]+.008,.020,tz-.056),(.0385,.026,.068)),.022); top=.052+.034*sst(a[2]+.02,a[2]-.05,z); F=smax(F,y-top,.004); hl=rc(X,[a[0],.07,a[2]-.038],[a[0]+.001,-.01,a[2]-.046],.021,.0105); F=smin(F,hl,.02); F=smax(F,-y+.0005,.002)
        else:
            F=S-.0055; tz=s.v[m][:,2].max(); F=smin(F,ell(X,(a[0]+.012,.026,tz-.045),(.043,.034,.062)),.03); sole=np.maximum(gaussian_filter(D,3)-.0085-.0*x,y-.017); F=smin(np.maximum(F,-9),sole,.004); top=.40 if q.get('boots') else .098
            if q.get('boots'): F=smin(F,rc(X,[a[0],.09,a[2]],[mix(s.J['an'][0],s.J['kn'][0],.8),.42,a[2]+.0],.05,.066)+np.sin(y*110)*.0016*sst(.2,.1,y),.03)
            F=smax(F,np.maximum(y-top,.0005-y),.003)
        col=L['c3'] if heel else ('#4a2c18' if q.get('boots') else q.get('shoe','#17130f'))
        for sd in(1,-1):
            n=len(s.parts); s.mesh(F,900 if not q.get('boots') else 1300,'leather',col,lambda P:s.shoew(P,sd),full=True,lo=lo,h=h,shoe=not heel); p=s.parts[-1]
            if sd<0: p.v=p.v*[-1,1,1]; p.n=p.n*[-1,1,1]; p.f=p.f[:,::-1]
    def shoew(s,P,sd): W=np.zeros((len(P),len(BN))); k=sst(.075,.15,P[:,1]); W[:,B['ftL' if sd>0 else 'ftR']]=1-k; W[:,B['sL' if sd>0 else 'sR']]=k; return W

    # ---------- oda, akys, blakstienos ----------
    def skin(s):
        L=s.L; v,n,w,T=s.v,s.n,s.w,s.T; ax=np.abs(v[:,0]); y=v[:,1]; t=(ax-s.J['sh'][0])*s.D[0]+(y-s.J['sh'][1])*s.D[1]; e=s.L1+s.L2; bare=L.get('dress') in('gown','short'); armw=w[:,3:9].sum(1)+w[:,15:].sum(1); hd=w[:,2]>.05
        keep=hd|((armw>.6)&(t>e-.05)); nk=(y>s.neckY-(.075 if not s.f else .17))&(ax<.13)&(w[:,2]+w[:,1]>.5)&(v[:,2]>-.12); 
        if L.get('dress'): keep|=nk
        else: keep|=(y>s.neckY-.03)&(ax<.10)
        if bare: keep|=(y>s.J['sh'][1]-.20)&(armw+w[:,1]>.4)|(armw>.5)
        if L.get('dress')=='mid': keep|=(armw>.6)&(t>e*s.q.get('sl',.97)-.05)
        legs=w[:,9:15].sum(1)>.6; 
        if s.f and not L.get('trousers'): keep|=legs&(y<(.60 if L['dress']!='gown' else .24))&~((w[:,B['ftL']]+w[:,B['ftR']]>.5)&(v[:,2]>s.J['an'][2]+.062))
        T=T[keep[T].all(1)]; T=T[(T<NB).all(1)]; glove=L.get('dress')=='gown' and not s.q.get('noglove') or L.get('fan'); T=s.outer(T); isH=(w[T][:,:,2]>.4).all(1)
        def put(T,tri,kind,col,**o):
            if not len(T): return
            u,i=np.unique(T,return_inverse=True); f=i.reshape(-1,3); vv,nn,ww=v[u],n[u],w[u]
            tri=int(tri*LODK) if tri else (1900 if LODK<1 else 0)
            if tri and len(f)>tri: vv2,f2=fs.simplify(vv.astype(np.float32),f.astype(np.int32),target_count=tri,agg=3); d,j=cKDTree(vv).query(vv2,k=3); g=1/(d+1e-5); g/=g.sum(1,keepdims=True); nn=(nn[j]*g[:,:,None]).sum(1); nn/=np.linalg.norm(nn,axis=1,keepdims=True); ww=(ww[j]*g[:,:,None]).sum(1); vv,f=vv2,f2
            s.parts.append(Part(vv,f,nn,ww/ww.sum(1,keepdims=True),kind,col,**o)); return u
        s.headu=put(T[isH],0,'head',L['s']); R=T[~isH]; gl=(t[R]>s.L1+.03).all(1)&(armw[R]>.5).all(1)
        hand=(w[R][:,:,[5,8]+list(range(15,21))].sum(2)>.5).all(1); st=(w[R][:,:,9:15].sum(2)>.5).all(1); hc=L['c2'] if glove else '#f4f4f2' if L.get('vest') else L['s']
        if glove:
            g=gl|hand; v0=v; v=v+n*.0022*(sst(s.L1+.02,s.L1+.05,t)*(armw>.5))[:,None]; put(R[g&~hand],700,'cloth',hc,pat='plain'); put(R[hand],2000,'cloth',hc,pat='plain',hand=1); v=v0; put(R[~g&~st],2600,'skin',L['s'])
        else: put(R[hand],2000,'skin' if hc==L['s'] else 'cloth',hc,hand=1,pat='plain'); put(R[~hand&~st],2600 if bare else 900,'skin',L['s'])
        put(R[st],1500,'skin',L['s'],stock=1)
        b=base()
        for sd,g in(('l','helper-l-eye'),('r','helper-r-eye')):
            i=np.unique(b[2][b[4]==b[5][g]]); c=v[i].mean(0); r=np.linalg.norm(v[i]-c,axis=1); c=(v[i].min(0)+v[i].max(0))/2; R0=np.percentile(np.linalg.norm(v[i]-c,axis=1),60); m=trimesh.creation.uv_sphere(R0,count=[12,16]); m.apply_transform(trimesh.transformations.rotation_matrix(0,[1,0,0])); vv=m.vertices; keepf=(vv[m.faces][:,:,2]>-R0*.1).all(1); s.parts.append(Part(vv+c,m.faces[keepf],vv/R0,np.eye(len(BN))[np.full(len(vv),2)],'eye',L['s'],c=c,r=R0,side=1 if sd=='l' else -1)); s.__dict__['eye'+sd]=(c,R0)
            for q in('1','2'):
                Fq=b[2][b[4]==b[5][f'helper-{sd}-eyelashes-{q}']]; low=v[np.unique(Fq)][:,1].mean()<c[1]
                if os.environ.get('DBG'): print('lash',sd,q,v[np.unique(Fq)][:,1].mean()-c[1])
                if q=='1': continue
                T2=np.concatenate([Fq[:,[0,1,2]],Fq[:,[0,2,3]]]); u,i=np.unique(T2,return_inverse=True); f=i.reshape(-1,3); vv=v[u]; s.parts.append(Part(np.concatenate([vv,vv]),np.concatenate([f,f[:,::-1]+len(vv)]),np.tile([0,0.2,.98],(2*len(vv),1)),np.eye(len(BN))[np.full(2*len(vv),2)],'lash','#17100c'))
        s.landmarks()
    def landmarks(s):
        v=s.v; up,lw=target('mouth/mouth-upperlip-volume-incr'),target('mouth/mouth-lowerlip-volume-incr'); M=np.zeros(NB)
        for i,x in(up,lw): k=i<NB; m=np.linalg.norm(x[k],axis=1); M[i[k]]=np.maximum(M[i[k]],m/m.max())
        i=np.arange(NB)[(s.w[:NB,2]>.5)&(v[:NB,2]>s.J['head'][2]+.03)]; s.lipm=(i,M[i]); a=up[0][up[0]<NB]; c=lw[0][lw[0]<NB]
        U=a[np.isin(a,c)]; U=U if len(U)>6 else a; P=v[U]; P=P[P[:,2]>np.percentile(P[:,2],40)]; my=np.median(P[:,1]); s.lipy0=my
        # tarpas tarp lūpų: žemiausi viršutinės lūpos priekio taškai
        X=np.linspace(0,.03,7); Y=[]
        for xx in X:
            k=a[np.abs(np.abs(v[a,0])-xx)<.004]; kk=c[np.abs(np.abs(v[c,0])-xx)<.004]; lo=v[k][v[k][:,2]>v[k][:,2].max()-.010][:,1].min() if len(k) else np.nan; hi=v[kk][v[kk][:,2]>v[kk][:,2].max()-.010][:,1].max() if len(kk) else np.nan; Y.append(np.nanmean([lo,hi]) if len(k) or len(kk) else np.nan)
        Y=np.array(Y); ok=np.isfinite(Y); s.lipy=lambda x: np.interp(np.abs(x),X[ok],Y[ok]); s.browup=0; tips,nn=[],[]
        for sd,sg in(('L',1),('R',-1)):
            inn=np.array([-sg*np.cos(ARM),-np.sin(ARM),0.])
            for q in range(1,6):
                a0,b0=s.r.H(f'finger{q}-3.{sd}'),s.r.T(f'finger{q}-3.{sd}'); d=(b0-a0)/np.linalg.norm(b0-a0); o=-inn if q>1 else np.array([sg*.1,.25,.95]); o=o-d*(o@d); o/=np.linalg.norm(o); tips.append(mix(a0,b0,.80)+o*.007); nn.append(o)
        s.nails=(np.array(tips),np.array(nn))
    def outer(s,T): # vidiniai paviršiai (burna, akiduobės) nereikalingi
        m=trimesh.Trimesh(s.v,s.T,process=False); P=s.v[T].mean(1); N=s.n[T].sum(1); N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9); h=np.zeros(len(T),int); 
        rng=np.random.default_rng(2); I=trimesh.ray.ray_pyembree.RayMeshIntersector(m) if hasattr(trimesh.ray,'ray_pyembree') else m.ray
        for _ in range(24): d=N+rng.normal(size=N.shape)*.8; d/=np.linalg.norm(d,axis=1,keepdims=True); h+=~I.intersects_any(P+N*.0006,d)
        c=s.v[np.unique(base()[2][base()[4]==base()[5]['helper-l-eye']])].mean(0); r=.016; e=np.linalg.norm(P*[1,1,1]-np.where(P[:,:1]>0,1,[-1,1,1])*c,axis=1)<2.2*r; return T[(h>0)|(e&(P[:,2]>c[2]-.002))]

    # ---------- plaukai, skrybėlės ----------
    def head(s):
        from hair import hair; hair(s)
mul=lambda c,k: '#'+''.join('%02x'%int(min(255,x*255*k)) for x in hexc(c))
mixh=lambda a,b,k: '#'+''.join('%02x'%int(255*x) for x in mix(hexc(a),hexc(b),k))
def build(L):
    s=Tailor(L); s.skin()
    if L.get('dress'): s.dress(); L.get('neck') and pearls(s)
    else: s.suit()
    s.shoes(); s.head(); return s
def pearls(s):
    F=s.S2; ny=s.neckY; 
    for i in range(23):
        a=(i/22-.5)*3.0; y=ny+.020-.066*np.cos(a*.9)**2; w=a; R=s.ring(F,np.array([y]),np.array([w]))[0]+.0035; m=trimesh.creation.uv_sphere(.0062,count=[6,8]); m.apply_translation([np.sin(w)*R,y,np.cos(w)*R]); s.solid(m,'#ffd873' if s.L['n']=='Operos diva' else '#fbf4e6','chest','pearl')
if __name__=='__main__':
    from paint import finish
    LS=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/looks.json')); w=sys.argv[1]; out=sys.argv[2]
    for i,L in enumerate(LS):
        if w!='all' and str(i) not in w.split(','): continue
        import time; t=time.time(); s=build(L); finish(s,i,out); print(i,L['n'],round(time.time()-t,1),'s',sum(len(p.f) for p in s.parts),flush=True)
