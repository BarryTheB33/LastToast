# Tekstūros dažymas ir failo įrašymas
import numpy as np, xatlas, io, base64, json, os, trimesh
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter
from scipy.spatial import cKDTree
from human import *
import bake as b
from bake import sst,mix,hexc,PI,B,BN,NB
S0=512 if b.LODK<1 else 1024; EW=.0
ROUGH=dict(head=.52,skin=.55,eye=.12,lash=.8,hair=.42,cloth=.86,shirt=.8,leather=.35,metal=.28,glass=.12,felt=.95,silk=.4,feather=.8,petal=.7,pearl=.2)
def fabric(pat,p,uv,col,rng):
    """audinio raštas: u – aplink, v – žemyn (metrais)"""
    u,v=uv; n=len(u); c=np.repeat(col[None],n,0); lum=col.mean(); st=lambda x,w: np.clip(1-np.abs(np.sin(PI*x))/w,0,1)
    c=c*(1+rng.normal(size=(n,1))*.022)
    if pat in('tweed','wool','herring','twill','cord','check','check2','pin'): c=c*(1+rng.normal(size=(n,1))*(.09 if pat=='tweed' else .035))
    if pat=='tweed': k=rng.random(n)<.05; c[k]=c[k]*1.5
    if pat=='herring': k=np.sign(np.sin(u*PI/.030)); c=c*(1+.10*np.sin((v+k*u)*560))[:,None]
    if pat=='twill': c=c*(1+.05*np.sin((u+v)*620))[:,None]
    if pat=='cord': c=c*(1+.13*np.sin(u*760))[:,None]
    if pat=='pin': k=st(u/.026,.22)[:,None]*.36; c=c*(1-k)+np.array([.62,.62,.68])*k
    if pat in('check','check2'):
        P=.052 if pat=='check' else .036; a=st(u/P,.16); q=st(v/P,.16); a2=(np.sin(u*2*PI/P)>.45); q2=(np.sin(v*2*PI/P)>.45); c=c*(1-.13*a2-.13*q2)[:,None]; k=np.maximum(a,q)[:,None]*.40; c=c*(1-k)+np.array([.97,.86,.58] if pat=='check' else [.75,.9,.9])*k
    if pat=='pleat': c=c*(1-.13*st(u/.0125,.25))[:,None]
    if pat=='pique': c=c*(1+.04*np.sin(u*800)*np.sin(v*800))[:,None]
    if pat=='brocade':
        U,V=u/.055,v/.07; V=V+.5*(np.floor(U)%2); a=(U%1-.5)*2; q=(V%1-.5)*2; r=np.hypot(a,q); t=np.arctan2(q,a); m=(np.abs(r-.62-.16*np.cos(t*4))<.09)|(r<.20+.10*np.cos(t*6))|(np.abs(r-.36)<.035); c=np.where(m[:,None],c*1.30+.04,c)
    if pat=='floral':
        for P,o,cc,sz in((.075,0,[1,.97,.93],.30),(.075,.5,[.80,.25,.40],.20)):
            U,V=u/P+o,v/P+o; V=V+.5*(np.floor(U)%2); a=(U%1-.5)*2; q=(V%1-.5)*2; r=np.hypot(a,q); t=np.arctan2(q,a); c=np.where((r<sz*(1+.35*np.cos(t*5)))[:,None],np.array(cc),c); c=np.where((r<sz*.35)[:,None],np.array([.95,.78,.3]),c)
    if pat=='sequin': a=np.sin(u*560)*np.sin(v*560+np.floor(u*560/PI)*1.57); c=c*(1+.20*a+rng.random(n)*.08)[:,None]
    if pat=='leather': c=c*(1+gaussish(p,60)*.10+rng.normal(size=n)*.02)[:,None]
    if pat=='felt': c=c*(1+rng.normal(size=(n,1))*.03)
    return c
def gaussish(p,f): return (np.sin(p[:,0]*f+np.sin(p[:,1]*f*1.3)*2)+np.sin(p[:,1]*f*.9+np.sin(p[:,2]*f*1.1)*2)+np.sin(p[:,2]*f*1.2+np.sin(p[:,0]*f*.8)*2))/3

def finish(s,idx,out):
    L=s.L; P=s.parts; off=np.cumsum([0]+[len(p.v) for p in P]); V=np.concatenate([p.v for p in P]); N=np.concatenate([p.n for p in P]); W=np.concatenate([p.w for p in P]); F=np.concatenate([p.f+o for p,o in zip(P,off)]); part=np.concatenate([np.full(len(p.f),i) for i,p in enumerate(P)]); vp=np.concatenate([np.full(len(p.v),i) for i,p in enumerate(P)])
    # aplinkos šešėlis kūno formose (spinduliais)
    m=trimesh.Trimesh(V,F,process=False); I=trimesh.ray.ray_pyembree.RayMeshIntersector(m); rng=np.random.default_rng(5); K=56; occ=np.zeros(len(V)); o=V+N*.0025; dirs=[]
    for i in range(K): d=rng.normal(size=V.shape); d/=np.linalg.norm(d,axis=1,keepdims=True); d+=N*1.02; d/=np.linalg.norm(d,axis=1,keepdims=True); dirs.append(d)
    lim=.22
    for d in dirs:
        h,ri,_=I.intersects_location(o,d,multiple_hits=False); r=np.linalg.norm(h-o[ri],axis=1); np.add.at(occ,ri,np.clip(1-r/lim,0,1)**.7)
    ao=1-occ/K; pf=np.array([p.kind in('petal','feather') for p in P])[vp]; ao[pf]=ao[pf]*.35+.65; pf=np.array([p.kind=='pearl' for p in P])[vp]; ao[pf]=ao[pf]*.25+.75; eyes=np.array([p.kind in('eye','lash') for p in P]); ao[eyes[vp]]=np.clip(ao[eyes[vp]]*.5+.5,0,1)
    if getattr(s,'flat',0): # švelnūs šešėliai be dryžių
        for i in range(len(P)):
            k=slice(off[i],off[i+1]); n0=off[i+1]-off[i]
            if n0>30: j=cKDTree(V[k]).query(V[k],k=min(24,n0))[1]; q=ao[k].copy(); same=(N[k][j]*N[k][:,None]).sum(2)>.2; [q:=(q[j]*same).sum(1)/same.sum(1) for _ in range(3)]; ao[k]=q
            if P[i].o.get('part') in('face','arms','chest','leg','hand'): ao[k]=.55+.45*ao[k]
            if P[i].o.get('part')=='stand': ao[k]=.90+.10*ao[k]
            if P[i].o.get('part') in('face','arms','chest'): f=np.clip((1.540-V[k][:,1])/.035,0,1)*np.clip((V[k][:,1]-1.40)/.05,0,1)*(np.abs(V[k][:,0])<.12); ao[k]=ao[k]*(1-f)+f*.98 # kaklo ir krūtinės sandūra
            if P[i].o.get('part') in('arms','hand','glove') and getattr(s,'bare',None): w=s.J['wr']; d=np.linalg.norm(np.abs(V[k])*[1,1,1]-np.array([w[0],w[1],abs(w[2])]),axis=1); f=np.clip((.17-d)/.07,0,1); ao[k]=ao[k]*(1-f)+f # riešo sandūra be šešėlio
            elif P[i].o.get('part') in('coat','vest','dress','sleeve'): ao[k]=.38+.62*ao[k] # kad apatinės briaunos nebūtų dėmėtos
    # išklotinė: veidui daugiau vietos
    sc=np.ones(len(V)); 
    for i,p in enumerate(P):
        k={'head':2.1,'eye':3.,'hair':1.15,'lash':.35,'metal':.8,'pearl':.55,'leather':.8,'feather':.6,'petal':.7,'glass':.6}.get(p.kind,1.)
        if p.kind=='head': q=p.v; fr=(q[:,2]>s.J['head'][2]-.01)&(q[:,1]>s.J['neck'][1]+.03); k=2.1
        if p.o.get('stock'): k=.45
        sc[off[i]:off[i+1]]=k
    at=xatlas.Atlas(); C=xatlas.ChartOptions(); C.max_iterations=1; C.max_cost=3.; 
    at.add_mesh((V*sc[:,None]).astype(np.float32),F.astype(np.uint32),N.astype(np.float32)); Q=xatlas.PackOptions(); Q.resolution=S0; Q.padding=3; Q.bilinear=True; Q.create_image=False; at.generate(C,Q); vm,fi,uv=at[0]; 
    if at.atlas_count>1 or at.width>S0*1.02: Q.resolution=S0; Q.texels_per_unit=at.texels_per_unit*.93*min(1,S0/at.width); at.generate(C,Q); vm,fi,uv=at[0]
    fi=fi.astype(int); Sx=max(at.width,at.height)
    uv=uv*[at.width,at.height]/Sx; V2,N2,W2,A2,p2=V[vm],N[vm],W[vm],ao[vm],vp[vm]
    # rasterizacija
    T=S0; px=uv*T-.5; own=np.full((T,T),-1,int); bc=np.zeros((T,T,3),np.float32)
    a,bb,c=px[fi[:,0]],px[fi[:,1]],px[fi[:,2]]; lo=np.floor(np.minimum(np.minimum(a,bb),c)-.6).astype(int).clip(0,T-1); hi=np.ceil(np.maximum(np.maximum(a,bb),c)+.6).astype(int).clip(0,T-1); sz=hi-lo+1; det=(bb[:,0]-a[:,0])*(c[:,1]-a[:,1])-(c[:,0]-a[:,0])*(bb[:,1]-a[:,1])
    key=np.maximum(sz[:,0],sz[:,1])
    for g in np.unique(key):
        t=np.where((key==g)&(np.abs(det)>1e-9))[0]
        for t in np.array_split(t,max(1,len(t)*g*g//2000000+1)):
            if not len(t): continue
            gy,gx=np.mgrid[0:g,0:g]; X=(lo[t,0][:,None]+gx.ravel()[None]); Y=(lo[t,1][:,None]+gy.ravel()[None]); d=det[t][:,None]; ax,ay=a[t,0][:,None],a[t,1][:,None]; u=((X-ax)*(c[t,1][:,None]-ay)-(c[t,0][:,None]-ax)*(Y-ay))/d; v=((bb[t,0][:,None]-ax)*(Y-ay)-(X-ax)*(bb[t,1][:,None]-ay))/d; e=.02+.5/np.sqrt(np.abs(d)); ok=(u>-e)&(v>-e)&(u+v<1+e)&(X<T)&(Y<T); ins=(u>=0)&(v>=0)&(u+v<=1); tt=np.repeat(t[:,None],X.shape[1],1)
            for M in(ok&~ins,ins):
                yy,xx=Y[M],X[M]
                if M is not ins: e2=own[yy,xx]<0; yy,xx,uu,vv,t3=yy[e2],xx[e2],u[M][e2],v[M][e2],tt[M][e2]
                else: uu,vv,t3=u[M],v[M],tt[M]
                own[yy,xx]=t3; bc[yy,xx]=np.stack([1-uu-vv,uu,vv],1)
    yy,xx=np.where(own>=0); f=fi[own[yy,xx]]; w=bc[yy,xx].astype(float); I3=lambda A:(A[f]*w.reshape(w.shape+(1,)*(A.ndim-1))).sum(1); p=I3(V2); n=I3(N2); n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9); A=np.clip(I3(A2),0,1); pt=p2[f[:,0]]; col=np.zeros((len(p),3)); ro=np.zeros(len(p))
    for i,q in enumerate(P):
        k=pt==i
        if not k.any(): continue
        col[k]=shade(s,q,p[k],n[k],A[k],rng); ro[k]=ROUGH.get(q.kind,.8) if q.o.get('pat') not in('satin','silk','leather','sequin') else {'satin':.42,'silk':.5,'leather':.5,'sequin':.34}[q.o['pat']]
    kind=np.array([q.kind for q in P]); sk=np.isin(kind[pt],['head','skin']); a=np.clip(A,0,1)[:,None]; 
    a=np.where(sk[:,None],.22+.78*a,a); occl=np.where(sk[:,None],np.stack([mix(.40,1,a[:,0]**.8),mix(.24,1,a[:,0]**.95),mix(.20,1,a[:,0]**1.0)],1),mix(np.array([[.30,.23,.32]]),1,a**.95)); lt=np.isin(kind[pt],['hair','shirt'])[:,None]; occl=np.where(lt,.45+.55*occl,occl)
    if getattr(s,'flat',0): occl=mix(np.array([[.50,.46,.56]]),1,np.clip(a*1.25,0,1)**.8)
    if getattr(s,'flat',0): occl=np.where((kind[pt]=='shirt')[:,None],.62+.38*occl,occl)
    col=col*occl
    col=np.clip(col,0,1)*mix(.90,1.03,sst(.2,1.5,p[:,1]))[:,None]
    im=np.zeros((T,T,4),np.float32); im[yy,xx,:3]=np.clip(col,0,1); im[yy,xx,3]=ro; hole=own<0; _,ix=distance_transform_edt(hole,return_indices=True); im=im[ix[0],ix[1]]; 
    rgb=Image.fromarray((im[...,:3]*255+.5).astype(np.uint8)); os.makedirs(out,exist_ok=True)
    def jpg(im,q): f=io.BytesIO(); im.save(f,'JPEG',quality=q,subsampling=0,optimize=True,progressive=True); return base64.b64encode(f.getvalue()).decode()
    # šiurkštumas – viršūnėse
    rv=np.array([ROUGH.get(q.kind,.8) if q.o.get('pat') not in('satin','silk','leather','sequin') else {'satin':.42,'silk':.5,'leather':.5,'sequin':.34}[q.o['pat']] for q in P])[p2]; two=np.array([q.kind in('metal',) for q in P])[p2]; skv=np.isin(kind[p2],['head','skin']); 
    order=np.argsort(-W2,1)[:,:4]; ww=np.take_along_axis(W2,order,1); ww/=ww.sum(1,keepdims=True); wi=np.floor(ww*255+.5).astype(int); wi[:,0]+=255-wi.sum(1)
    lo3,hi3=V2.min(0),V2.max(0); po=((V2-lo3)/(hi3-lo3)*65535+.5).astype('<u2'); no=np.round(N2*127).astype('i1'); uvq=(np.clip(uv,0,1)*65535+.5).astype('<u2'); ls=np.array([q.kind=='lash' for q in P])[p2]; mt=np.stack([np.where(ls,1,rv)*255,two*255,skv*255,np.where(ls,0,A2)*255],1).astype('u1')
    # trikampiai rūšiuojami talpyklai
    if getattr(s,'flat',0): op=np.array([bool(q.o.get('two')) for q in P])[p2]; fi=np.concatenate([fi,fi[op[fi[:,0]]][:,::-1]])
    ib=fi.astype('<u2') if len(V2)<65536 else None; 
    raw=po.tobytes()+uvq.tobytes()+no.tobytes(); pad=(-len(raw))%4; raw+=b'\0'*pad; raw+=order.astype('u1').tobytes()+wi.astype('u1').tobytes()+mt.tobytes()+ib.tobytes()
    J={k:[round(float(x),4) for x in v] for k,v in s.J.items() if k!='w'}; J.update({'w':round(float(s.J['w'][0]),4)} if 'w' in s.J else {}); J['eY']=round(float(s.eY),4); J['my']=round(float((s.my-.008)*s.hk+s.eY),4); J['top']=round(float(V[:,1].max()),4)
    meta=dict(n=len(V2),t=len(fi),lo=[round(float(x),5) for x in lo3],hi=[round(float(x),5) for x in hi3],J=J)
    tag=os.environ.get('LOD','h'); open(f'{out}/{"m" if b.LODK<1 else ""}{idx}.js','w').write(f'G.PEOPLE_IN({idx},{json.dumps(meta,separators=(",",":"))},"{base64.b64encode(raw).decode()}","{jpg(rgb,90)}");\n')
    if os.environ.get('DBG'): rgb.save(f'{out}/{idx}.png')
    print('  v',len(V2),'atlas',Sx,at.utilization if hasattr(at,'utilization') else '',flush=True)

def fuv(s,q,p,n):
    # raštas eina palei audinį: liemuo aplink, rankovės išilgai rankos
    x=np.abs(p[:,0]); sg=np.sign(p[:,0]); J=s.J; t=(x-J['sh'][0])*s.D[0]+(p[:,1]-J['sh'][1])*s.D[1]; arm=(x>J['sh'][0]+.012+np.clip((J['sh'][1]-p[:,1])*.35,0,.2))&(p[:,1]<J['sh'][1]+.05)&(q.kind in('cloth','shirt'))&(p[:,1]>.7)&(x>.17); 
    leg=(q.o.get('up')==1)&(p[:,1]<.95); u=np.arctan2(p[:,0],p[:,2]+.02)*.155; u=np.where(np.abs(n[:,2])>.45,p[:,0],np.sign(p[:,0])*(.12)-p[:,2]*np.sign(p[:,0])*np.sign(n[:,2]*0+1)); v=p[:,1]
    ua=np.where(True,np.arctan2(p[:,2]-J['sh'][2],(x-J['sh'][0])*s.D[1]-(p[:,1]-J['sh'][1])*s.D[0])*.055,0); u=np.where(arm,ua,u); v=np.where(arm,-t,v)
    if q.o.get('up')==1: cx=np.interp(p[:,1],[J['an'][1],J['kn'][1],J['th'][1]],[J['an'][0],J['kn'][0],J['th'][0]]); u=np.where(leg,np.arctan2(x-cx,p[:,2])*.075,u)
    return (u,v),arm,t
def shade(s,q,p,n,A,rng):
    L=s.L; c=hexc(q.col) if isinstance(q.col,str) else q.col; K=q.kind; N=len(p); pat=q.o.get('pat','plain')
    if K in('head','skin'): return skin(s,q,p,n,A,rng)
    if K=='eye': return eye(s,q,p,n)
    if K=='hair': return hairc(s,q,p,n,A,rng)
    if K in('metal','pearl','glass','lash','feather','petal'):
        r=np.repeat(c[None],N,0)
        if K=='feather': r=r*(1+.10*np.sin((p[:,1]-np.abs(p[:,0]-.07)*1.2)*900))[:,None]
        if K=='petal': r=r*mix(.72,1.12,A)[:,None]
        return r
    (u,v),arm,t=fuv(s,q,p,n); r=fabric(pat,p,(u,v),c,rng); x=np.abs(p[:,0]); J=s.J
    line=lambda d,w,k=.45: 1-k*np.exp(-(d/w)**2)
    if q.o.get('seam')=='coat':
        dk=.40 if c.mean()>.12 else .55
        sh=J['sh']; hole=(x-sh[0]+.004)*.94+(p[:,1]-sh[1])*.34*0; r=r*line(np.where((p[:,1]>sh[1]-.10),x-(sh[0]-.004+.35*np.maximum(0,sh[1]-.03-p[:,1])**1.0*.3),1),.0022,dk)[:,None]  # rankovės siūlė
        r=r*line(np.where(np.abs(n[:,2])<.42,p[:,2]+.012,1)*np.where(arm|(x>.3),9,1),.0018,dk*.8)[:,None]; r=r*line(np.where((p[:,2]<0)&~arm,p[:,0],1),.0018,dk)[:,None]
        r=r*line(np.where((p[:,2]>0)&~arm&(p[:,1]<J['sh'][1]-.12)&(p[:,1]>s.yh),x-.088-.03*(p[:,1]-s.yw)**2*10,1),.0016,dk*.7)[:,None]
        e=s.L1+s.L2-.012; b2=arm&(n[:,2]<0)
        for i in range(3): d=np.hypot(t-(e-.022-i*.017),(p[:,2]-J['sh'][2]+.040)*1.); r=np.where((arm&(d<.0062))[:,None],r*.45+.05,r)
    if q.o.get('lap'): pass
    if q.o.get('hem'):
        h,hc=q.o['hem']; r=np.where((p[:,1]<h+.030)[:,None],hexc(hc)*(1+.02*np.sin(p[:,0]*2000))[:,None],r); r=r*line(p[:,1]-h-.030,.0015,.4)[:,None]
        if q.o.get('deco'): Y=p[:,1]; g=(np.floor((Y-h)/.052)%2==0)&(Y<h+.32)&(Y>h+.03); r=np.where((g&(np.abs(np.sin(np.arctan2(p[:,0],p[:,2])*20)+((Y-h)/.052%1)*2-1)<.55))[:,None],hexc(L['c3']),r)
    if q.o.get('trim'): tr=hexc(q.o['trim']); e=s.L1+s.L2; r=np.where((arm&(t>e*s.q.get('sl',.97)-.045))[:,None],tr,r)
    if q.o.get('up')==1: r=r*line(np.where((p[:,2]>0)&(p[:,1]>s.crotch),p[:,0],1),.0016,.5)[:,None]*line(np.where(np.abs(n[:,2])<.35,p[:,2],1)*np.where(x>.1,1,9),.0016,.35)[:,None]
    if q.o.get('shoe'): r=np.where((p[:,1]<.015)[:,None],np.array([.10,.07,.05]),r)
    if pat in('satin','silk','velvet'): r=r*(1+.10*gaussish(p,26))[:,None]
    if K=='shirt' and pat in('pleat','plain') and not s.f or K=='shirt': 
        d=np.hypot(p[:,0],((p[:,1]-1.0)%.062)-.031); ok=(p[:,2]>0)&(np.abs(p[:,0])<.02); r=np.where((ok&(d<.0045))[:,None],np.array([.78,.74,.66]) if c.mean()>.6 else r*.6,r)
    return r
def hairc(s,q,p,n,A,rng):
    c=hexc(q.col); k=s.hk; x,y,z=p[:,0],p[:,1]-s.eY,p[:,2]-s.zc; h=y/k
    if q.o.get('beard'): u=x*1.0+np.sin(y*60)*.004; f=u*900
    elif q.o.get('comb')==1: f=x*1150+np.sin(z*30)*2
    elif q.o.get('comb')==3: f=np.arctan2(x,(y/k+.008-.03)*.8+z/k*.45+.012)*68
    elif q.o.get('comb')==2: f=np.where(np.abs(x)<.062*k,z*900+np.abs(x-.02)*260+np.sin(x*50)*1.5,z*700-y*420)
    else: f=np.arctan2(x-.02,z+.03)*75+(np.sin(y*62)*3 if q.o.get('wave') else y*50)
    s1=np.sin(f)*.5+np.sin(f*2.37+1)*.3+np.sin(f*5.1+2)*.2; g=1+.13*s1
    if q.o.get('curl'): g=1+.22*gaussish(p,260)
    r=np.repeat(c[None],len(p),0)*g[:,None]; r=r*(1+rng.normal(size=(len(p),1))*.04); hi=np.exp(-((h-.075)/.022)**2)*(q.o.get('beard') is None); return r*(1+.35*hi)[:,None]+(.030*hi*(1+s1))[:,None]*mix(c,1,.5)
def eye(s,q,p,n):
    d=(p-q.o['c'])/q.o['r']; sd=q.o['side']; g=np.array([0.02*sd*-1,-.02,1.]); g/=np.linalg.norm(g); an=np.arccos(np.clip(d@g/np.linalg.norm(d,axis=1),-1,1)); sk=hexc(s.L['s']); seed=sum(map(ord,s.L['n'])); I=['#6b4423','#4d86b8','#5f8f56','#7a5230','#7f98a6','#4a2c18']; ic=hexc(I[seed%5] if sk[0]>.78 else I[5]); r=np.repeat(np.array([[.86,.84,.81]]),len(p),0); r=r*(1-.25*sst(.55,1.2,an))[:,None]; u=d[:,0]; t=np.arctan2(d[:,1],d[:,0])
    I0=.53; k=an<I0; fib=1+.18*np.sin(t*31)*np.sin(an*30); lit=mix(.75,1.35,sst(.5,-.5,d[:,1]/.4)); r[k]=(ic*(fib*lit)[:,None])[k]; rim=sst(.055,0,np.abs(an-I0)); r=r*(1-.72*rim)[:,None]; r[an<.205]=.015; h=np.hypot(d[:,0]-.13,d[:,1]-.17); r[h<.085]=1.; h=np.hypot(d[:,0]+.12,d[:,1]+.15); r=np.where((h<.045)[:,None],r*.4+.5,r); return r*(1-.45*sst(.12,.42,d[:,1]))[:,None]
def skin(s,q,p,n,A,rng):
    L=s.L; c=hexc(L['s']); c=c*np.array([.965,.915,.885]) if c[0]>.9 else c; N=len(p); r=np.repeat(c[None],N,0); red=lambda k,cc=(.80,.26,.18): None; dkskin=c[0]<.62
    x,y,z=p[:,0],p[:,1],p[:,2]; r=r*(1+gaussish(p,95)*.022+rng.normal(size=N)*.008)[:,None]
    blush=mix(c,np.array([.78,.22,.18]),.55)
    def tint(m,cc): nonlocal r; m=np.clip(m,0,1)[:,None]; r=r*(1-m)+cc*m
    if q.o.get('stock'): tint(np.full(N,.35),np.array([.25,.16,.15])); return r
    if K_hand(q): 
        J=s.J; kn=cKDTree(knuck(s)).query(p)[0]; tint(.34*np.exp(-(kn/.009)**2),blush)
        nd,ni=cKDTree(s.nails[0]).query(p); m=(nd<.0062)&((n*s.nails[1][ni]).sum(1)>.55); r=np.where(m[:,None],mix(c,np.array([.62,.10,.14]) if s.f else np.array([1,.86,.80]),.75 if s.f else .4),r); return r
    if q.kind!='head': return r
    k=s.hk; eY=s.eY; ax=np.abs(x); h=(y-eY)/k; fr=sst(-.0,.05,z-s.zc); ex=s.eyel[0][0]; ey=s.eyel[0][1]; my=s.my-.008; age=s.q.get('age',35); old=sst(45,75,age)
    g=lambda X,Y,a,b2: np.exp(-(((ax-X*k)/(a*k))**2)-(((h-Y)/b2)**2))*fr
    tint(g(.050,-.036,.022,.018)*(.30 if s.f else .20),blush); tint(g(0,-.036,.015,.014)*.30,blush); tint(np.where(ax>.082*k,.35,0)*1.,blush); tint(g(0,my-.055,.03,.018)*.10,blush)
    # akių vokai, šešėliai
    e=np.hypot((ax-ex)*1.,(y-ey)*1.35); up=sst(-.004,.006,y-ey); sh=mix(c,np.array([.30,.12,.16]) if s.f else np.array([.45,.18,.14]),.8); tint(np.exp(-((e-.016)/.0115)**2)*fr*(up*(.62 if s.f else .36)+(1-up)*(.22+.25*old)),sh)
    # lūpos pagal tikrą lūpų formą
    lm=s.lipm; d,i=cKDTree(s.v[lm[0]]).query(p,k=4); w=1/(d+1e-4); w/=w.sum(1,keepdims=True); m=(lm[1][i]*w).sum(1)*(d[:,0]<.012); lip=np.array([.66,.06,.12]) if s.f and not L['n'] in('Aviatorė','Daktarė','Gėlininkė') else mix(c,np.array([.66,.20,.18]),.62 if s.f else .42); tint(sst(.28,.60,m)*(.88 if s.f else .7),lip*(1.0 if not dkskin else .85))
    ml=np.abs(y-s.lipy(x))/.0011; tint(np.exp(-ml**2)*sst(.027*k,.020*k,ax)*fr*.65,c*.22)
    # antakiai
    bx=(ax/k-.012)/.050; by=(.0240+.0100*np.sin(np.clip(bx,0,1)*2.3)-.0025*sst(.25,-.02,bx) if s.f else .0185+.0098*np.sin(np.clip(bx,0,1)*2.05))+s.browup+s.q.get('brow',0)*(.5-np.clip(bx,0,1)); th=(np.array(.0034) if s.f else np.array(.0056))*(1-.72*np.clip(bx,0,1)**1.6)*(1+.4*old*(not s.f)); d=(h-by)/th; m=sst(1.35,.55,np.abs(d))*sst(-.03,.05,bx)*sst(1.06,.86,bx)*fr; hs=.86+.22*np.sin((ax*1.0+h*k*(1.1-bx*1.7))*1500); hc=hexc(L['h']); hc=np.array([.55,.53,.50]) if hc.mean()>.75 else hc*.62; tint(m*hs*(.9 if s.f else 1.),hc)
    # barzdos šešėlis, skustas pakaušis, raukšlės
    if not s.f and not L.get('beard'):
        jaw=sst(-.022,-.050,h-.0*ax)*fr*sst(-.150,-.12,h); ms=g(0,my+.017,.028,.012); m=np.maximum(jaw*sst(.02,.04,np.hypot(ax/k*.8,h-my-.0)),ms); tint(m*(.34 if L.get('stubble') else .15)*(1+.25*rng.normal(size=N)),mix(c,hexc(L['h']) if hexc(L['h']).mean()<.5 else np.array([.4,.38,.38]),.75)*.9)
    if L['hair']=='bald' or L['hair']=='fringe': tint(sst(.02,.05,h)*sst(.03,-.03,z-s.zc)*.0,hexc(L['h']))
    if old>0:
        for Y in(.052,.062,.073): tint(np.exp(-((h-Y-.004*np.cos(ax/k*60))/.0019)**2)*sst(.048*k,.02*k,ax)*fr*.13*old,c*.45)
        for a0 in(-.3,.1,.5): u,v=(ax-ex-.021*k),(y-ey); tint(np.exp(-((v-u*a0)/.0010)**2)*(u>0)*(u<.016)*.18*old,c*.45)
    return r
K_hand=lambda q:q.o.get('hand')
def knuck(s): return np.array([s.r.H(f'finger{i}-{j}.{sd}') for i in(1,2,3,4,5) for j in(1,2,3) for sd in 'LR'])
