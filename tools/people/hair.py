# Plaukai, barzdos, skrybėlės, akiniai – pagal kiekvieno veikėjo galvos matmenis
import numpy as np, trimesh
from scipy.ndimage import gaussian_filter
from human import *
import __main__ as _m
def hair(s):
    import bake as b
    globals().update({k:getattr(b,k) for k in ('verts_normals','sst','mix','smin','smax','ell','poly','rc','mul','mixh','Part','PI','NB','B','cKDTree')})
    L,q,v,w=s.L,s.q,s.v,s.w; hd=w[:NB,2]>.5; hv=v[:NB][hd]; eye=(s.eyel[0]+s.eyer[0])/2; eY=eye[1]; top=hv[:,1].max(); k=(top-eY)/.122
    ears=np.unique(np.concatenate([target(t)[0] for t in face('ears/scale-incr')])); emask=np.ones(len(v),bool); emask[ears]=False; hm=(np.arange(len(v))<NB)&(w[:,2]>.12)&emask
    h=.0042; lo=(-.21,eY-.30,-.27); hi=(.21,top+.14,.21); hm=(np.arange(len(v))<NB)&(w[:,2]>.12); v0=v; v=v.copy(); T=s.T; tm=hm[T].all(1); eT=T[tm]; mix2=emask[eT].any(1)&(~emask[eT]).any(1); bd=np.unique(eT[mix2]); bd=bd[emask[bd]]
    for sg in(1,-1):
        q0=bd[v[bd,0]*sg>0]; M=np.c_[np.ones(len(q0)),v[q0,1],v[q0,2]]; cf=np.linalg.lstsq(M,v[q0,0],rcond=None)[0]; e=ears[v0[ears,0]*sg>0]; v[e,0]=cf[0]+cf[1]*v0[e,1]+cf[2]*v0[e,2]
    n0=s.n; s.v=v; s.n=verts_normals(v,s.T); D,X=s.sdf(hm,lo,hi,h,mir=False); s.v=v0; s.n=n0; v=v0; x,y,z=X; sl=hv[(abs(hv[:,1]-eY-.03*k)<.012)&(abs(hv[:,0])<.03)]; zf,zb=sl[:,2].max(),sl[:,2].min(); zc=(zf+zb)/2+.011*k; s.hk=k; s.zc=zc; s.eY=eY
    fl=getattr(s,'flat',0); nz0=0 if fl else 1
    if fl: D=s.hfull(x,y,z)
    qx,qy,qz=x/k,(y-eY)/k+.008,(z-zc)/k; ax=np.abs(qx); Q=(qx,qy,qz); SK=gaussian_filter(D,1.6)/k; HF=D/k; ear=s.v[ears][s.v[ears][:,0]>0]; eay=(ear[:,1].mean()-eY)/k+.008; eaz=(ear[:,2].mean()-zc)/k
    MO=np.unique(target('mouth/mouth-upperlip-volume-incr')[0]); mv=v[MO[MO<NB]]; mv=mv[(mv[:,2]>mv[:,2].max()-.02)]; my=(np.percentile(mv[:,1],50)-eY)/k+.008; s.my=my
    def put(F,tris,col,kind='hair',**o): p=s.mesh(F*k,tris,kind,col,'head',full=True,lo=lo,h=h,**o); return p
    hr=L['hair']; hat=bool(L.get('hat')); H=L['h']; tl=.044 if L.get('hat')=='cloche' else .068 if hat else 9
    def line(fr,sd,bk): c=np.cos(np.arctan2(ax,qz+.005)); return np.where(c>.25,mix(sd,fr,sst(.25,.78,c)),mix(sd,bk,sst(-.10,-.7,c)))
    th=np.arctan2(qx,qz+.02)
    def strand(n,am,sw=14,part=0):
        am=am*nz0; u=np.arctan2(qx-part,qz+.03); return np.sin(u*n+qy*sw)*am+np.sin(u*n*2.3+qy*sw*1.7+1)*am*.5
    def cap(t,ln,up=.5,n=15,am=.0016,sw=14,part=0,add=None,st=None):
        st=None if fl else st
        F=SK-t*(1+sst(0,.1,qy)*up)*(lambda m: m+(1-m)*sst(-.002,.034,qy-ln))(mix(.85,.22,sst(.02,.06,qz)))+(strand(n,am,sw,part) if st is None else st); 
        if add is not None: F=smin(F,add,.03)
        F=smax(F,ln-qy,.012); earcut=ell(Q,(.0,eay,eaz+.004),(.2,.028,.016)); F=smax(F,np.where(ax>.05,-earcut,-1),.008); return smax(F,qy-tl,.006)
    N=2600
    side=lambda a,bb,r1,r2: rc((ax,qy,qz),a,bb,r1,r2)
    if fl and hr in('short','slick'): s.hair2(H,hat,hr=='slick'); hr=''
    if hr=='short': put(cap(.0095,line(.080,.002,-.062)+.010*np.exp(-((ax-.050)/.014)**2)*(qz>0)-.03*np.exp(-((ax-.082)/.018)**2)*(qz>-.02),up=.9,st=(np.sin(qz*150+np.abs(qx-.03)*45+np.sin(qx*40))*.0016+np.sin(qz*330+qx*60)*.0007)*sst(.03,.08,qy)-.006*np.exp(-((qx+.01)/.05)**2-((qz-.055)/.03)**2)*(0 if hat else 1)+(.0045*np.exp(-((qx-.036)/.0035)**2)*sst(.06,.09,qy) if not hat else 0)),N,H,comb=2)
    if hr=='slick': put(cap(.0085,line(.086-.010*np.exp(-(qx/.02)**2),.0,-.064)+.012*np.exp(-((ax-.048)/.014)**2)*(qz>0)-.028*np.exp(-((ax-.082)/.016)**2)*(qz>-.02),st=np.sin(qx*190+np.sin(qz*30)*1.2)*.0014,up=.8),N,H,comb=1)
    if hr=='pixie': put(cap(.012,line(.066,-.026,-.078),n=12,sw=26,add=None if L.get('band') else smin(rc(Q,(.052,.092,.066),(-.070,.050,.076),.021,.010),side((.090,.02,.03),(.085,-.045,.046),.012,.003),.02)),N,H)
    if fl and hr=='fringe': put(smax(smax(SK+.003-.0165*sst(.054,.020,qy)*sst(-.066,-.034,qy),np.maximum(-.062-qy,qy-.052),.008),qz-mix(eaz-.016,.026,sst(-.002,.034,qy)),.012),1900,H)
    elif hr=='fringe': put(smax(smax(SK-.011+strand(17,.0018,30),np.maximum(-.06-qy,qy-.045+.02*(qz>0)),.012),qz-.006-sst(.03,-.02,qy)*.012,.012)*1.,N,H) if 0 else put(np.maximum(smax(smax(SK-.011+strand(17,.0018,30),np.maximum(-.06-qy,qy-.045),.012),qz-.024,.012),-ell(Q,(0,eay,eaz+.004),(.2,.028,.016))),1700,H)
    if fl and hr=='bald' and L.get('beard'): put(smax(smax(SK+.003-.0125*sst(.044,.012,qy)*sst(-.066,-.034,qy),np.maximum(-.062-qy,qy-.042),.008),qz-mix(eaz-.016,.012,sst(-.002,.026,qy)),.012),1700,H)
    elif hr=='bald' and L.get('beard'): put(np.maximum(smax(SK-.007+strand(17,.0012,30),np.maximum(np.maximum(-.06-qy,qy-.035),qz-.0),.008),-ell(Q,(0,eay,eaz+.004),(.2,.028,.016))),1500,H)
    if hr=='afro': nz=(.55 if fl else 1)*np.sin(x*88+np.sin(y*61))*np.sin(y*92+1)*np.sin(z*90+2)*.005+nz0*np.sin(x*210)*np.sin(y*205)*np.sin(z*215)*.0022; F=ell(Q,(0,.064,-.022),(.128,.108,.124))+nz; put(smax(F,line(.074,-.028,-.075)-qy,.016),3600,H,curl=1)
    if hr=='wild':
        F=SK-.013; 
        for u,vv,ww,r in((.092,.045,.02,.03),(.104,.0,-.02,.034),(.096,.07,-.035,.038),(.085,-.03,-.06,.036),(.045,.03,-.115,.04),(.06,.1,-.07,.036),(.03,-.03,-.105,.034),(.05,.105,.03,.022)): F=smin(F,np.sqrt((ax-u)**2+(qy-vv)**2+(qz-ww)**2)-r-.004*(qx>0),.024)
        put(smax(F+strand(13,.003,70),line(.088,.012,-.066)-qy,.014),3600,H)
    if hr in('bob','long','wavy'):
        ln={'bob':.100,'long':.155,'wavy':.185}[hr]; man=not s.f; wv=.0075 if hr=='wavy' else .002; bang=hr=='bob' and not hat and not L.get('goggles'); axx=ax+np.sin(qy*62+(qx>0)*1.2)*wv*sst(.03,-.05,qy)
        l0=line(.036 if bang else .080,-.02,-.08); F=SK-(.012 if not fl else .0125)*(1+.6*sst(0,.1,qy))*(.25+.75*sst(-.002,.036,qy-l0)); C=smax(F,l0-qy,.010); lx=.080 if hr=='bob' else .090
        C=smin(C,rc((axx,qy,qz),(.080,.048,-.008),(lx,-ln+.024,.018 if hr=='bob' else .012),.023,.017 if man else .021),.03); C=smin(C,rc((axx,qy,qz),(.046,.03,-.085),(.050,-ln+.028,-.072),.042,.034),.045)
        if fl: C=smin(C,smin(rc((ax,qy,qz),(0,.03,-.090),(0,-ln+.030,-.078),.044,.036),rc((ax,qy,qz),(.080,.045,-.045),(.076,-ln+.027,-.032),.026,.024),.03),.03)
        s._hf=smax(C,l0-qy,.010)
        C=C+0; C=smax(C,-np.where(qz>.03,HF-.0035+.0*qx,9)*1.,.004) if 1 else C
        C=np.where((qz>.055)&(qy<.02),9,C) if 0 else C; put(smax(C+strand(21,.0010,8,.02),qy-tl-(np.maximum(0,-qz)*-.06 if L.get('hat')=='cloche' else np.maximum(0,-qz)*.16+.006 if fl and hat else 0),.006),4200,H,wave=hr=='wavy')
    if hr in('bun','updo'):
        C=cap(.0105,line(.080,.006,-.055)+.006*np.exp(-((ax-.05)/.016)**2)*(qz>0),st=np.sin(np.arctan2(qx,(qy-.03)*.8+qz*.45+.012)*30)*.0011)
        def knot(cx,cy,cz,r,kk,up): u,vv,ww=qx-cx,qy-cy,qz-cz; return np.sqrt(u*u+(vv*(1.12 if up else 1))**2+ww*ww)-r+np.sin(np.arctan2(ww if up else vv,u)*3+(vv if up else ww)*95)*kk
        if hr=='bun': C=smin(C,knot(0,.062,-.134,.043,.0032,0),.016)
        else: C=smin(C,knot(0,.108,-.052,.054,.0026,1),.014); C=C if L.get('feather') else smin(C,knot(.004,.156,-.060,.029,.0020,1),.008)
        put(C,3000,H,comb=3)
    # barzda ir ūsai
    fr=qz>.0; dy=qy-my
    if L.get('beard'):
        lg=L['beard']=='long'; F=HF-.0030-.0065*sst(.02,-.03,dy)-sst(-.03,-.08,dy)*.006*sst(.01,.05,qz)+nz0*(np.sin(qx*230+np.sin(qy*60)*2)*.0014+np.sin(qx*90+qy*50)*.0014)
        F=smin(F,rc(Q,(0,my-.045,.066),(0,my-.115,.070),.027,.008),.04) if lg else smin(F,ell(Q,(0,my-.046,.056),(.040,.026,.034)),.03)
        upl=.003+.074*sst(.060,.012,qz)*sst(.030,.055,ax); F=smax(F,dy-upl,.006); F=smax(F,eaz+.013-qz+.45*np.maximum(0,-.030-dy),.006); F=F if fl else smax(F,.0165-np.hypot(ax*.60,(dy+.002)*1.35),.004); F=smax(F,-.078-dy if not lg else -9+0*dy,.01); put(F,2600,H,beard=1)
    if L.get('stache') or L.get('beard'):
        t=q.get('stache','full'); P={'full':[(-.004,.012),(.004,.0235),(.018,.0185),(.034,.001),(.044,-.0055),(.030,-.0035),(.016,.0065),(-.004,.0075)],'pencil':[(-.004,.0125),(.006,.0165),(.022,.0115),(.036,.0015),(.023,.0065),(.006,.0105),(-.004,.009)],'walrus':[(-.004,.004),(.004,.025),(.022,.021),(.040,.0),(.046,-.022),(.034,-.018),(.022,-.002),(-.004,.003)],'curl':[(-.004,.011),(.005,.0225),(.02,.017),(.036,.006),(.050,.013),(.057,.022),(.053,.007),(.038,-.0035),(.018,.005),(-.004,.0075)]}[t]
        d=np.where(qz>0,poly(ax,dy,P),.05); th={'pencil':.0032,'full':.0075,'walrus':.0105,'curl':.0072}[t]; G2=HF+0; 
        if t=='curl': G2=np.minimum(HF,rc((ax,dy,qz),(.036,.003,.078),(.056,.018,.074),.0,.0))
        put(smax(G2-th+nz0*np.sin(qx*260+dy*80*np.sign(qx))*.0009,d,.0065 if t!='pencil' else .003),700,H,beard=1)
    # skrybėlės
    C0=(0,eY-.008*k,zc-.012*k); ring=hv[abs(hv[:,1]-eY-.062*k)<.01*k]; rx=(np.abs(ring[:,0]).max()+.0085)/.106; rz=((ring[:,2].max()-ring[:,2].min())/2+.0095)/.106; zm=(ring[:,2].max()+ring[:,2].min())/2
    def lat(pts,col,tilt=0,dx=0,kind='felt',pat='felt',n=40,**o):
        m=trimesh.creation.revolve(np.array(pts)[::-1],sections=n); V=m.vertices.copy(); V=np.stack([V[:,0]*rx,V[:,2]*k,-V[:,1]*rz],1); c,sn=np.cos(tilt),np.sin(tilt); V=np.stack([V[:,0]+dx,V[:,1]*c-V[:,2]*sn,V[:,1]*sn+V[:,2]*c],1)+[0,C0[1],zm]; m=trimesh.Trimesh(V,m.faces,process=False)
        if m.volume<0: m.invert()
        s.parts.append(Part(m.vertices,m.faces,m.vertex_normals,np.eye(len(s.w[0]))[np.full(len(V),2)],kind,col,pat=pat,two=1,**o)); return m
    hc=L.get('hatc',L['c1']); X2=(qx*k/rx/1.0,qy,(z-zm)/rz*1.0); hy=np.arctan2(X2[0],X2[2])
    if L.get('hat')=='top': lat([[.0,.262],[.086,.262],[.098,.258],[.101,.250],[.093,.17],[.109,.068],[.103,.064]],'#1b1b22',kind='silk'); lat([[.106,.062],[.150,.066],[.170,.082],[.174,.090],[.166,.092],[.146,.078],[.106,.074],[.106,.062]],'#1b1b22',kind='silk'); lat([[.1105,.074],[.1065,.108]],'#8a1f2d',pat='satin')
    if fl and L.get('hat')=='fedora': s.fedora(hc)
    elif L.get('hat')=='fedora':
        F=smin(ell(X2,(0,.07,0),(.112,.112,.112)),ell(X2,(0,.125,0),(.082,.058,.092)),.03); F=smin(F,ell(X2,(0,.140,-.004),(.076,.052,.088)),.02); F=-smin(-F,ell(X2,(0,.200,.0),(.016,.034,.085)),.026); F=-smin(-F,ell((np.abs(X2[0]),X2[1],X2[2]),(.080,.170,.074),(.030,.045,.046)),.024); put(smax(F,.058-qy,.006),1500,hc,'felt'); lat([[.104,.058],[.14,.052],[.163,.058],[.176,.070],[.174,.074],[.160,.065],[.138,.060],[.104,.068],[.104,.058]],hc,-.05); lat([[.1145,.062],[.1125,.096]],q.get('hband','#2a2320'),-.01,pat='satin')
    if L.get('hat')=='beret': F=ell(X2,(.024,.100+0,-.012),(.132,.040,.132)); F=ell((X2[0],X2[1]-X2[0]*.17,X2[2]),(.024,.106,-.014),(.130,.038,.130))+nz0*np.sin(hy*9)*.0016; F=smin(F,np.maximum(ell(X2,(0,.055,0),(.107,.05,.107)),.052-qy),.02); put(F,1500,hc,'felt'); m=trimesh.creation.capsule(.013,.004); m.apply_translation([.026*rx,C0[1]+.148*k,zm-.012]); s.solid(m,hc,'head','felt')
    if L.get('hat')=='cloche': lat([[.0,.150],[.05,.146],[.088,.124],[.112,.100],[.118,.062],[.127,.044],[.143,.030],[.144,.036],[.127,.054],[.112,.070]],hc,-.06); lat([[.1215,.060],[.1165,.090]],'#e6d9b8',-.06,pat='satin'); rose(s,k,(.108*rx,C0[1]+.080*k,zm+.052),'#e6d9b8',.024)
    if L.get('hat') in('cap','captain'):
        c=L['hat']=='captain'; lat([[.0,.138],[.06,.142],[.115,.141],[.137,.131],[.134,.118],[.111,.096],[.109,.056]],'#f7f4ec' if c else L['c1'],-.06,pat='weave'); lat([[.1125,.056],[.1135,.058],[.1135,.092],[.1115,.094]],'#1d2f55' if c else '#8a2a2a',-.06); a=np.linspace(-1.05,1.05,22); 
        def vis(u,vv): an=(u-.5)*2.1; d=.112+.052*np.cos(an*1.3)*vv; Yv=.070-vv**2*.022-d*np.cos(an)*.06; return np.sin(an)*d*rx,C0[1]+Yv*k,np.cos(an)*d*rz+zm
        s.surf(0,'#15151b',22,5,vis,'head','leather',two=1); m=trimesh.creation.icosphere(2,1); m.apply_scale([.014,.018,.006]); m.apply_translation([0,C0[1]+.100*k,zm+.1165*rz]); s.solid(m,'#e2b750','head'); 
        if c: lat([[.115,.056],[.1165,.060],[.115,.064]],'#d9b25f',-.06,kind='metal')
    if L.get('band'):
        put(np.maximum(np.minimum(SK-.007,s._hf)-.0035 if fl and hasattr(s,'_hf') else SK-.0215,np.abs(qy-.060+qz*.10)-.011),900,L['band'],'cloth',pat='satin')
        if L.get('dress')=='short' and L.get('neck'): feather(s,(.058*k,eY+.048*k,zc+.080*k),(.018,.17,-.03),.017,'#fff6da')
    if L.get('feather'): feather(s,(.05*k,eY+.10*k,zc-.02),(.06,.25,-.10),.034,L['feather'])
    if L.get('flower'): rose(s,k,(.096*k,eY+.055*k,zc+.040*k),L['flower'],.024)
    if L.get('goggles'):
        put(np.maximum(np.minimum(SK-.007,s._hf)-.0035 if hasattr(s,'_hf') else SK-.0172-.0055*sst(.02,-.05,qz),np.abs(qy-.080+qz*.18)-.0085),900,'#2c1a10','leather',pat='plain')
        for sd in(-1,1):
            i=hv[(np.abs(hv[:,0]-sd*.034*k)<.008)&(np.abs(hv[:,1]-eY-.064*k)<.008)]; p=np.array([sd*.036*k,eY+.066*k,i[:,2].max()+.014]); n=np.array([sd*.16,.42,.9]); n/=np.linalg.norm(n); T=trimesh.geometry.align_vectors([0,0,1],n)
            m=trimesh.creation.revolve([[.0215,-.012],[.030,-.012],[.0305,.004],[.027,.008],[.0235,.006],[.0225,-.002]],sections=22); m.apply_transform(T); m.apply_translation(p); s.solid(m,'#7d5a35','head'); g=trimesh.creation.icosphere(2,1); g.apply_scale([.0235,.0235,.005]); g.apply_transform(T); g.apply_translation(p); s.solid(g,'#7fb4c0','head','glass')
    if L.get('glasses') or L.get('monocle'):
        zz=max(s.eyel[0][2]+s.eyel[1],hv[(abs(hv[:,0])<.004)&(abs(hv[:,1]-eY)<.006)][:,2].max()-.004)+.0085; ex=s.eyel[0][0]
        if fl: Zf=np.linspace(.05,.16,111); zz=float(max(Zf[s.hfull(np.full(111,q0),np.full(111,eY),Zf)<0].max() for q0 in(ex,)))+.0035; zn=float(Zf[s.hfull(np.zeros(111),np.full(111,eY+.005),Zf)<0].max())+.0015; sf=lambda A:np.concatenate([A[:,:2],np.array([mix(zz,Zf[s.hfull(np.full(111,q[0]),np.full(111,q[1]),Zf)<0].max()+.003,.75) for q in A])[:,None]],1)
        def wire(P,r,col='#2a2320'): 
            P=np.array(P,float); n=len(P); cl=np.allclose(P[0],P[-1]); T=np.gradient(P,axis=0); T[0]=T[-1]=(P[1]-P[-2] if cl else T[0]) if cl else T[-1]; T[0]=T[0] if cl else P[1]-P[0]; T/=np.linalg.norm(T,axis=1,keepdims=True); up=np.array([.05,.1,1.]) if cl else np.array([.1,1.,.05]); U=np.cross(T,up); U/=np.linalg.norm(U,axis=1,keepdims=True); W=np.cross(T,U); a=np.arange(7)/7*2*PI; V=(P[:,None]+(U[:,None]*np.cos(a)[None,:,None]+W[:,None]*np.sin(a)[None,:,None])*r).reshape(-1,3); f=[]
            for i in range(n-1):
                for j in range(7): a0,b0=i*7+j,i*7+(j+1)%7; f+=[[a0,b0,a0+7],[b0,b0+7,a0+7]]
            m=trimesh.Trimesh(V,f,process=False); m.invert() if m.volume<0 else 0; s.solid(m,col,'head')
        for sd in ((1,-1) if L.get('glasses') else (-1,)):
            a=np.linspace(0,2*PI,27); R=.0245*k; gc='#2a2320' if L.get('glasses') else '#e2b750'; wire((sf if fl else (lambda A:A))(np.stack([sd*(ex+.001)+np.cos(a)*R*1.05,eY-.002+np.sin(a)*R,zz-.0*a-.004*np.abs(np.cos(a))*(np.cos(a)*sd>0)],1)),.0017,gc)
            if L.get('glasses'): wire([(sd*(ex+R*1.05),eY+.004,zz-.005),(sd*(.082*k),eY+.007,zz-.030),(sd*(.0865*k),eY+.006,zc+eaz*k+.0)],.0014)
        if L.get('glasses'): wire([(-ex+R*1.04,eY+.002,zz),(-.004,eY+.007,zn if fl else zz+.003),(.004,eY+.007,zn if fl else zz+.003),(ex-R*1.04,eY+.002,zz)],.0015)
        else: wire([(-ex-R,eY-.004,zz-.004),(-ex-R-.008,eY-.06*k,zz-.03),(-.055*k,eY-.13*k,zz-.05)],.0008,'#e2b750')
    if L.get('neck') and s.f:
        for sd in(-1,1):
            e=ear if sd>0 else s.v[ears][s.v[ears][:,0]<0]; i=e[e[:,1].argmin()]
            if fl: yy,zz2=i[1]+.030,i[2]; xs=np.linspace(.04,.12,161); ins=s.hfull(xs,np.full(161,yy),np.full(161,zz2))<0; i=np.array([sd*(xs[ins].max() if ins.any() else abs(i[0]))+sd*.001,yy,zz2])
            m=trimesh.creation.uv_sphere(.0062,count=[8,10]); m.apply_translation(i+[sd*.002,-.005,.002] if not fl else i); s.solid(m,'#ffe9b0','head','pearl')
def feather(s,p,d,wd,col):
    d=np.array(d)
    def fn(u,v): t=v; c=[p[i]+d[i]*t for i in range(3)]; w=np.sin(np.minimum(1,v*.92+.06)*np.pi)**.7*wd*(1+np.sin(v*52+u*3)*.07); return c[0]+(u-.5)*2*w+.02*t*t,c[1]+np.abs(u-.5)*w*.5,c[2]-t*t*.02+np.abs(u-.5)*w*.6
    s.surf(0,col,6,18,fn,'head','feather',two=1)
def rose(s,k,p,col,r):
    p=np.array(p); n=np.array([.75,.15,.6]); n/=np.linalg.norm(n); T=trimesh.geometry.align_vectors([0,0,1],n)[:3,:3]
    for ring,(cnt,rr,tl) in enumerate(((6,1.,.35),(5,.68,.8),(3,.36,1.15))):
        for i in range(cnt):
            a=i/cnt*2*np.pi+ring*.5
            def fn(u,v): an=(u-.5)*1.5; R=r*rr*(.25+.75*v)*(1-.12*(2*u-1)**2*v); z=r*(.12+ring*.10+np.sin(v*1.5)*tl*.42); q=np.stack([np.cos(a+an*.75)*R,np.sin(a+an*.75)*R,z+.0*u],1)@T.T+p; return q[:,0],q[:,1],q[:,2]
            s.surf(0,col,5,4,fn,'head','petal',two=1)
