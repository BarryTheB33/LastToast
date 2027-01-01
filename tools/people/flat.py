# Švarus, matinis stilius: žmonės be veidų ir be atskirų pirštų, drabužiai – sukirptos formos.
# python flat.py <nr,nr|all> <aplankas>
import sys, os, json, time
import bake as b, paint
from bake import *
from looks import LOOK
from scipy.interpolate import PchipInterpolator as Pc
def spl(y,Y,V): return Pc(Y,V)(np.clip(y,Y[0],Y[-1]))
ip=np.interp
class Calm: # audinio raštai be triukšmo
    def normal(s,size=None,**k): return np.zeros(size)
    def random(s,n): return np.full(n,.5)
CALM=Calm()
class Flat(Tailor):
    def __init__(s,L):
        L=s.L0=dict(L); L.pop('stubble',0); q=dict(LOOK.get(L['n'],{})); f=L['f']; q.update(age=32,weight=.40,muscle=.52 if not f else .45,prop=1.,height=.58); q['mods']={k:v*.5 for k,v in q.get('mods',{}).items() if k.split('/')[0]=='head' and 'fat' not in k and 'age' not in k}; LOOK[L['n']]=q
        super().__init__(L); s.flat=1; b0=L['b']; s.bulk=1 if L['n']=='Boksininkas' else 0; s.fat=0 if s.bulk else max(0,b0-1); s.slim=max(0,1-b0); s.SX=s.J['sh'][0]; s.kx=s.SX/.208; s.grid(.0042); dy=.028 if f else .018; s.v=s.v.copy(); s.v[:,1]-=dy*sst(.3,.9,s.w[:,2]); [s.J[k].__isub__([0,dy,0]) for k in('head','eye')]
        ba=base()
        for sd,g in(('l','helper-l-eye'),('r','helper-r-eye')): i=np.unique(ba[2][ba[4]==ba[5][g]]); c=(s.v[i].min(0)+s.v[i].max(0))/2; s.__dict__['eye'+sd]=(c,np.percentile(np.linalg.norm(s.v[i]-c,axis=1),60))
        hv=s.v[:NB][s.w[:NB,2]>.6]; e=s.J['eye']; s.eY=e[1]; s.hk=(hv[:,1].max()-s.eY)/.122
    def fields(s): s.L1=np.linalg.norm(s.J['el']-s.J['sh']); s.L2=np.linalg.norm(s.J['wr']-s.J['el']); s.E=s.L1+s.L2; s.yh=s.J['th'][1]+.005; s.crotch=s.J['th'][1]-.085; s.neckY=s.J['neck'][1]; s.yw=1.055 if s.f else 1.06
    def grid(s,h,lo=(0,.0,-.24),hi=(.56,1.56,.30)): s.h=h; s.lo=lo; s.hi=hi; s.X=s.p=np.meshgrid(*[np.arange(lo[i],hi[i],h,dtype=np.float32) for i in range(3)],indexing='ij'); x,y,z=s.X; a=s.J['sh']; s.t=(x-a[0])*s.D[0]+(y-a[1])*s.D[1]; s.inn=(x-a[0])*s.D[1]-(y-a[1])*s.D[0]; return s.X
    def mesh(s,F,tris,*a,**k): return super().mesh(F,int(tris*(.62 if b.LODK>=1 else 1.1)),*a,**k)
    def coatw(s,P): # švarkas: liemuo standus, rankovės seka ranką, skvernai – klubus
        a=s.J['sh']; x=np.abs(P[:,0]); y=P[:,1]; z=P[:,2]; t=(x-a[0])*s.D[0]+(y-a[1])*s.D[1]; inn=(x-a[0])*s.D[1]-(y-a[1])*s.D[0]; W=np.zeros((len(P),len(BN))); X0=s.X; tt=(s.t,s.inn) if hasattr(s,'t') else None
        s.X=(x,y,z); s.t,s.inn=t,inn; dT=s.torso(); dA=s.sleeve(0); s.X=X0; s.t,s.inn=tt
        arm=sst(-.040,.032,dT-dA)*sst(-.055,.050,t); arm=np.where((t>.16)&(dT-dA>.0),1,arm); arm=s.lap(P,arm[:,None],2)[:,0] if len(P)>12 else arm; s.armb(W,P,t,arm)
        ch=sst(.93,1.10,y); up=(1. if s.L.get('tails') else .80)*sst(s.yh+.035,s.crotch-.045,y); sx=sst(-.035,.035,P[:,0]); q=s.chw; W[:,1]=q*ch; h=q*(1-ch); W[:,0]=h*(1-up); W[:,9]=h*up*sx; W[:,12]=h*up*(1-sx)
        if s.L.get('tails'): k=((z<.0)&(np.abs(P[:,0])<.3))*q*sst(1.0,.74,y); W*=(1-k)[:,None]; W[:,B['cp']]+=k # frako skvernai einant lieka už kojų
        return W
    def vestw(s,P): # liemenė laikosi ant liemens, rankos jos netempia
        W=s.coatw(P); a=[B[k+S] for k in('n','u','e','f') for S in 'LR']; W[:,1]+=W[:,a].sum(1); W[:,a]=0; return W
    def armb(s,W,P,t,arm): # petys -> žastas -> alkūnė -> dilbis: tarpiniai sąnariai (pusė posūkio) lenkia ranką lanku
        inn=(np.abs(P[:,0])-s.J['sh'][0])*s.D[1]-(P[:,1]-s.J['sh'][1])*s.D[0]; fr=sst(-.01,.035,(P[:,2]-s.J['sh'][2])*.85+inn*.5); q=np.clip((t-s.L1)/(.082-.062*fr),-1,1); e=.5*(1+np.cos(q*PI)); f=np.where(q>0,1-e,0); u=np.where(q<0,1-e,0); hs=1-np.abs(2*arm-1); a2=np.clip(2*arm-1,0,1); L=P[:,0]>0
        for m,S in((L,'L'),(~L,'R')): W[m,B['n'+S]]=hs[m]; W[m,B['u'+S]]=(a2*u)[m]; W[m,B['e'+S]]=(a2*e)[m]; W[m,B['f'+S]]=(a2*f)[m]
        s.chw=1-hs-a2
    # ---- klostės: kiek audinys pakyla (+) ar įdumba (-), metrais ----
    def armfold(s,x,y,z,t,inn,k=1.,cuff=.030):
        ph=np.arctan2(z-s.J['sh'][2],inn); fr=.5+.5*np.sin(ph); S=(t-s.L1)/(.017+.026*(1-fr)); d=.0034*np.exp(-(S/2.3)**2)*np.cos(S*2.5+.9*np.cos(ph))*(.30+.70*fr)
        S=t-(s.E-cuff); d=d+.0022*np.exp(-((S+.030)/.030)**2)*np.sin(S*300+1.4*np.sin(ph+.6))*sst(.004,-.016,S)
        d=d+.0020*np.sin(2*ph+t*26+.6)*sst(.02,.09,t)*sst(s.L1-.01,s.L1-.09,t)+.0016*np.sin(2*ph-t*34)*sst(s.L1+.05,s.L1+.09,t)*sst(s.E-.05,s.E-.09,t); return d*k
    def bodyfold(s,x,y,z,yb,k=1.): # nuo sagos ir pažastų sklindančios klostės, nugaros linkis
        r=np.hypot(x-.0,y-yb); a=np.arctan2(y-yb,x+.004); f=.0026*np.sin(a*7+.8)*sst(.03,.07,r)*sst(.20,.08,r)*(z>0)*sst(1.25,.9,np.abs(a))
        py,px=1.335,s.SX-.018; r=np.hypot(x-px,y-py); a=np.arctan2(py-y,px-x); f=f+.0030*np.sin(a*6.5)*sst(.015,.05,r)*sst(.17,.05,r)*sst(1.5,1.1,np.abs(a-.8))*(np.abs(z)>.0)
        b=z<-.02; f=f+b*(.0024*np.cos((y-1.075-.10*x*x*8)*2*PI/.047)*np.exp(-((y-1.075)/.050)**2)*sst(.17,.05,x)-.0040*np.exp(-(x/.020)**2)*sst(1.00,1.10,y)*sst(1.42,1.34,y)+.0050*np.exp(-((x-.085)/.045)**2-((y-1.325)/.060)**2)); return f*k
    def legfold(s,x,y,z,k=1.):
        J=s.J; kn,an=J['kn'],J['an']; cx=ip(y,[an[1],kn[1],J['th'][1]],[an[0],kn[0]*.98,.086 if not s.f else .080]); ph=np.arctan2(z,x-cx); fr=.5+.5*np.sin(ph); bk=1-fr; S=(y-kn[1])/(.020+.026*fr); d=.0030*np.exp(-(S/2.2)**2)*np.cos(S*2.4+.8*np.cos(ph))*(.30+.70*bk)
        S=y-an[1]; d=d+.0040*np.sin(S*105+1.3*np.sin(ph))*sst(-.055,-.015,S)*sst(.115,.03,S)*(.45+.55*fr)
        r=np.hypot(x-.012,y-(s.crotch+.035)); a=np.arctan2(y-(s.crotch+.035),x-.012); d=d+.0032*np.sin(a*8+.5)*sst(.015,.045,r)*sst(.15,.05,r)*(a>-.5)*(z>-.0); d=d+.0016*np.sin(2*ph+y*22)*sst(kn[1]+.06,kn[1]+.12,y)*sst(.80,.70,y)+.0016*np.sin(2*ph-y*24)*sst(kn[1]-.06,kn[1]-.11,y)*sst(an[1]+.10,an[1]+.15,y); return d*k
    def cloth(s,X,t,inn,kind,y0=None): # visa vieno drabužio klosčių suma; ta pati funkcija naudojama formai ir šešėliams tekstūroje
        x,y,z=X; k=s.fk.get(kind,1.)
        if kind=='pants': return s.legfold(x,y,z,k)
        o=s.X; tt=s.t,s.inn; s.X=X; s.t,s.inn=t,inn; g=s.torso()-s.sleeve(0); s.X=o; s.t,s.inn=tt; am=sst(-.004,.018,g)*sst(-.02,.05,t); return am*s.armfold(x,y,z,t,inn,k,.040 if kind=='shirt' else .026)+(1-am)*s.bodyfold(x,y,z,s.yb,k)-(.0018*np.exp(-(g/.0045)**2)*sst(1.30,1.36,y)*sst(1.45,1.41,y) if kind=='coat' else 0)
    fk={'coat':1.,'shirt':1.45,'dress':.75,'pants':1.}; yb=1.075
    # ---- formos ----
    def dims(s,y):
        Y=[.70,.80,.92,1.05,1.20,1.32,1.40,1.47]; g=np.exp(-((y-1.03)/.17)**2); fa,sl=s.fat,s.slim
        if s.f: W=spl(y,Y,[.172,.172,.165,.128,.143,.150,.156,.158]); D=spl(y,Y,[.112,.114,.106,.088,.104,.094,.074,.050]); z=spl(y,Y,[-.010,-.012,-.008,.0,.008,.0,-.008,-.014])
        else: W=spl(y,Y,[.194,.193,.180,.158,.176,.188,.197,.200]); D=spl(y,Y,[.112,.113,.110,.100,.112,.106,.082,.052]); z=spl(y,Y,[-.004,-.006,-.004,.0,.006,-.002,-.012,-.018])
        if s.f: hp,bs=np.exp(-((y-.88)/.13)**2),np.exp(-((y-1.22)/.10)**2); W=W*(1-.2*sl)+fa*(.13*hp+.07*bs+.05*(y<1.36)); D=D*(1-.2*sl)+fa*(.13*hp+.12*bs+.05); z=z+fa*.05*bs
        else: W=W*(1-.25*sl)+fa*(.17*g+.05*(y<1.36)); D=D*(1-.25*sl)+fa*(.20*g+.05); z=z+fa*.09*g
        if s.bulk: c=np.exp(-((y-1.27)/.13)**2); W=W+.014*c+.006; D=D+.018*c+.006
        return W,D,z
    def torso(s,o=0,bust=1):
        x,y,z=s.X; W,D,zc=s.dims(y); W=W+o; D=D+o; p=2.55; F=((np.abs(x/W)**p+np.abs((z-zc)/D)**p)**(1/p)-1)*np.minimum(W,D)*.92
        if s.f and bust: F=smin(F,ell(s.X,(.058,1.262,.062+s.fat*.10),(.054+o,.054+o,.050+s.fat*.05+o)),.045)
        top=1.476-.27*np.maximum(0,x-.045)-(.55 if s.f else .30)*np.maximum(0,x-(s.SX-(.045 if s.f else .030)))+o; return smax(F,(y-top)*.95,.026)
    def sleeve(s,o=0,cut=None,k=1.):
        J=s.J; e=s.E; m=(.86 if s.f else 1.)*(ip(s.t,[s.L1,e],[1,.64]) if k<.8 else 1)*(1-.3*s.slim+.45*s.fat+.16*s.bulk)*k; T=[-.05,.05,s.L1*.6,s.L1,e*.8,e]; r=spl(s.t,T,[.043,.053,.053,.047,.0415,.0385])*m+o; w=.0385 if not s.f else .034; r=np.maximum(r,w*k+o) if k>.8 else r; bend=.010*np.sin(np.clip(s.t/e,0,1)*PI); z=s.X[2]-J['sh'][2]+bend; F=np.sqrt((s.inn/.94)**2+z**2+np.minimum(0,s.t)**2)-r
        return F if cut is None else smax(F,s.t-(e-cut),.003)
    def onx(s,P): return np.abs(P[:,0])
    def pt(s,F,x,y): return s.at(F,x,y)
    def fbutton(s,F,x,y,r,col):
        for sx in((1,) if abs(x)<.02 else (1,-1)):
            p,n=s.at(F,x*sx,y); m=trimesh.creation.revolve([[0,-.002],[r,-.002],[r,.002],[r*.85,.0032],[0,.0032]],sections=16); m.apply_transform(trimesh.geometry.align_vectors([0,0,1],n)); m.apply_translation(p); s.solid(m,col,'chest' if y>1.0 else s.coatw,'cloth')
    def necko(s,o=0): # liemuo su perėjimu į kaklą – apykaklėms
        x,y,z=s.X; r=.0665+.20*np.maximum(0,1.478-y)-.05*np.maximum(0,y-1.478); m=.93 if s.f else 1; N=np.hypot(x/.96,z+.010)-r*m; return smin(s.torso()+0,np.where(y>1.40,N,.2),.02)
    # ---- vyriškas ir moteriškas kostiumas ----
    def outfit(s):
        L,q=s.L,s.q; J=s.J; kx=s.kx; vest=L.get('vest'); wc=q.get('waistcoat'); c1,c2,c3=L['c1'],L['c2'],L['c3']; lum=hexc(c1).mean(); c1=s.c1=mul(c1,1.12) if lum<.6 else c1; pat=q.get('pat') if q.get('pat') in('pin','check','check2','cord') else 'plain'; pT=q.get('patT') if pat!='plain' and q.get('patT') in('pin','check','check2') else 'plain'
        x,y,z=s.grid(.0042); front=z>0; C=s.torso(); db=L.get('gold') or q.get('db'); straight=q.get('straight'); hemY=.80 if straight or s.f else .765; vb=1.15 if db or straight else 1.095; vt=1.452
        vx=lambda Y: .004+.054*kx*np.clip((Y-vb)/(vt-vb),0,1)**.88
        if not vest:
            s.yb=vb-.02; FD=s.cloth(s.X,s.t,s.inn,'coat'); fl2=.0065*sst(s.E-.085,s.E-.022,s.t); lpz=np.where(front,1-sst(vb-.035,vb+.01,y)*sst(vx(y)+.10*kx,vx(y)+.07*kx,x)*sst(-.02,.0,s.sleeve(0)-C),1); coat=smin(C-.004*sst(hemY+.10,hemY,y),s.sleeve(0,.026)-fl2,.036)-FD*lpz; s.JF=coat; cut=np.where(front,np.maximum(x-vx(y),vb-y),.2); fl=0 if straight else .050; ct2=np.where(front,np.maximum(x-.0015-fl*np.clip((.93-y)/.165,0,1)**1.7,y-(.93 if not straight else 1.0)),.2)
            body=np.maximum(coat,-(coat+mix(.0125+.06*sst(s.SX-.115,s.SX-.045,x)*sst(1.04,1.14,y),.0085,sst(s.E-.105,s.E-.075,s.t)*(s.sleeve(0)<.02)))); hem=hemY-y
            if L.get('tails'): hem=np.where(z<-.015,.46+np.abs(x-.05)*.35-y,.93-.02-y); ct2=np.where(front,ct2,np.where(z<-.02,np.maximum(x-.0035,y-.90),.2))
            K=smax(smax(body,hem,.004),-cut,.0025); K0=np.maximum(smax(K,-ct2,.0025),np.where(x<.12,y-1.468,-1))
            if straight or db or L.get('tails'): s.mesh(K0,9600,'cloth',c1,s.coatw,part='coat',pat=pat)
            else: # kairė pusė užeina ant dešinės: pakelta briauna, po ja – antras sluoksnis
                xe=.017; yo=.935; X_,Y_,Z_,F=s.sgn(K); _,_,_,k0=s.sgn(ct2); _,_,_,K0=s.sgn(K0); ov=(Z_>0)*sst(vb+.012,vb-.010,Y_)*sst(yo-.012,yo+.012,Y_); lay=.0034*ov*sst(-xe-.0022,-xe+.0002,X_)*sst(.075,.02,X_); F2=np.maximum(F-lay,np.where(np.abs(X_)<.12,Y_-1.468,-1)); s.fullmesh(np.where((Z_>0)&(np.abs(X_)<.10)&(Y_<vb+.03)&(Y_>yo-.004),F2,K0),9600,'cloth',c1,s.coatw,part='coat',pat=pat)
            sat=q.get('satin'); lc=sat or mul(c1,1.10 if lum<.8 else .95); ln=sat or mul(c1,1.04 if lum<.8 else .96)
            # atlapai
            x,y,z=s.grid(.0025,(0,vb-.02,-.14),(.15,1.54,.24)); front=z>0; C=s.torso(); N=s.necko(); o=.0045+.0020*sst(vb,1.3,y); slab=np.maximum(N-o,-(N-.0005)); X=lambda *a:[(p*kx,Y) for p,Y in a]; dy=lambda Y: vb+(Y-1.095)*(1.31-vb)/(1.31-1.095) if Y<1.31 else Y; pk=q.get('peak') or db
            P=[(vx(vb)-.001,vb)]+X((.052,dy(1.175)),(.090,dy(1.262)))+(X((.120,1.352),(.086,1.336)) if pk else X((.106,1.312),(.074,1.333)))+[(vx(Y)-.0035,Y) for Y in np.linspace(1.361,vb+.012,12)]
            lap=np.where(front,poly(x,y,P),.2); s.mesh(smax(slab,lap,.002),3200,'cloth',lc,'chest',part='lapel',pat='plain' if sat else pat)
            P2=[(vx(1.357)-.0035,1.357)]+X((.0765,1.341),(.099,1.349),(.098,1.39),(.092,1.43),(.092,1.52))+[(vx(1.452)-.0035,1.52)]+[(vx(Y)-.0035,Y) for Y in np.linspace(1.452,1.366,8)]
            cf=np.where(z>-.004,poly(x,y,P2),9); bk=np.maximum(1.434-y,np.where(z<.012,-9,9)); cc=np.minimum(cf,np.maximum(bk,x-.105*kx)); s.mesh(smax(smax(slab-.0010,cc,.002),y-(1.488-.012*sst(-.03,.03,z)),.003),3200,'cloth',ln,'chest',part='lapel',pat='plain' if sat else pat)
        # marškiniai
        x,y,z=s.grid(.0042); C=s.torso(); sh=C+.0165
        if vest:
            ahr=np.hypot(x-(s.SX+.020),(y-1.362)/1.10); sh=C+mix(.0032,.0165,sst(.135,.185,ahr)); blo=.0055*np.exp(-((s.t-(s.E-.062))/.030)**2); S=smin(sh,s.sleeve(0,.030,.98)-blo,.055)-s.cloth(s.X,s.t,s.inn,'shirt')*sst(-.01,.01,s.torso()-s.sleeve(0)); s.mesh(np.maximum(np.maximum(S,.935-y),np.where(x<.12,y-1.468,-1)),7200,'shirt',c2,s.coatw,part='sleeve'); s.mesh(s.band(-.0010,.036,-.003,1.02),560,'shirt',mul(c2,1.03),s.armw)
            x,y,z=s.grid(.0030); C=s.torso(); V=C-.001; w=lambda Y: .004+.066*np.clip((Y-1.19)/(1.45-1.19),0,1)**.85; bot=.925-.028*np.clip(1-np.abs(x-.05)/.05,0,1)*sst(.0,.06,z); K=np.maximum(V,-(V+.008)); K=smax(smax(K,bot-y,.004),-np.where(z>0,np.maximum(x-w(y),1.19-y),.2),.0025); K=smax(K,-np.maximum(np.hypot((x-(s.SX+.030))/.105,(y-1.355)/.112)-1,-9)*-.105*-1 if 0 else .097-np.hypot((x-(s.SX+.020)),(y-1.362)/1.10),.003); K=np.maximum(K,np.where(x<.12,y-1.462,-1)); K=np.maximum(K,np.where(z>0,.0008-x,-1)); s.mesh(K,6400,'cloth',vest,s.vestw,part='vest'); s.JF=V
            for i in range(4): s.fbutton(V,.0,.985+i*.058,.0065,'#d8cfbb')
        else:
            s.mesh(smax(np.maximum(sh,.98-y),np.maximum(x-.105,-z),.004),1500,'shirt',c2,'chest')
            if wc: V=C+.0068; w=lambda Y: .003+.050*kx*np.clip((Y-1.21)/.24,0,1)**.8; K=smax(np.maximum(V,-(V+.013)),np.maximum(.97-y,np.maximum(x-.11,-z)),.003); s.mesh(smax(K,-np.maximum(x-w(y),1.21-y),.0025),3000,'cloth',mul(wc,1.05),'chest',part='vest'); [s.fbutton(V,0,Y,.006,q.get('btc','#d9b25f')) for Y in(1.13,1.18) if Y>vb+.01]
            s.mesh(s.band(-.0040,.060,-.0020),600,'shirt',c2 if not L.get('scarf') or not s.f else c2,s.armw)
            for yb in((1.075,.985) if not straight else ()): db or s.fbutton(coat-.0032,0,yb,.0085,mul(c1,.45) if lum>.12 else '#0b0b10')
            if db: [s.fbutton(coat,.058,Y,.0095,'#e0b850') for Y in(1.105,1.035,.965)]
            if straight: [s.fbutton(coat,0,Y,.0065,'#d9b25f') for Y in(1.10,1.02,.94,.87)]
            if not L.get('tails'): F=np.where(z>0,np.maximum(np.abs(x-.118*kx-s.fat*.05)-.034*kx,np.abs(y-.905-(x-.118*kx)*.10)-.0105),.2)
            if not L.get('tails'): s.mesh(smax(np.maximum(coat-.0042,-(coat-.0002)),F,.003),500,'cloth',mul(c1,.92),s.coatw,part='lapel')
            if not(L.get('medals') or L.get('sash') or L.get('scarf') or L.get('gold') or straight or L.get('cape')): # viršutinė kišenė ir nosinaitė
                X_,Y_,Z_,F=s.sgn(coat); u=X_-.100*kx; v=Y_-1.268-u*.14; wl=np.maximum(np.abs(u)-.024*kx,np.abs(v)-.0058); s.fullmesh(smax(np.maximum(F-.0040,-(F-.0002)),np.where(Z_>0,wl,.2),.002),260,'cloth',mul(c1,1.08 if lum<.8 else .94),s.coatw,part='lapel')
                hk=poly(u,v,[(-.017,-.004),(.017,-.004),(.018,.010),(.010,.019),(.004,.011),(-.005,.024),(-.016,.010)]); hc=q.get('hank') or (L['tie'] if L.get('tie') and hexc(L['tie']).mean()>.30 else '#f3efe6'); s.fullmesh(smax(np.maximum(F-.0028,-(F+.0006)),np.where(Z_>0,hk,.2),.0016),260,'shirt',hc,s.coatw)
            if not L.get('scarf') and not wc and not L.get('tie'): [s.fbutton(sh-.0014,0,Y,.0048,mul(c2,.62)) for Y in(1.18,1.25,1.32,1.385) if Y>vb+.02]
            for i in range(3): # sagutės prie rankogalio, išorinėje užpakalinėje pusėje
                e=s.E-.026-.012-i*.0165; P0=J['sh']+s.D*e; no=np.array([.42,.33,-.84]); no-=s.D*(no@s.D); no/=np.linalg.norm(no); r=.0; 
                for r in np.arange(.02,.075,.0005):
                    if map_coordinates(coat,((P0+no*r-np.array(s.lo))/s.h)[:,None],order=1)[0]>0: break
                for sx in(1,-1): m=trimesh.creation.revolve([[0,-.002],[.0056,-.002],[.0056,.0012],[.0045,.0024],[0,.0024]],sections=10); m.apply_transform(trimesh.geometry.align_vectors([0,0,1],no*[sx,1,1])); m.apply_translation((P0+no*r)*[sx,1,1]); s.solid(m,'#d9b25f' if db else mul(c1,.45) if lum>.12 else '#0b0b10',s.armw,'cloth')
        s.neckpiece(sh,wc or vest); s.pants(c3,pT); s.footwear()
        x,y,z=s.grid(.0042); s.JF=smin(s.torso(),s.sleeve(0,.022),.024); s.accessories()
    def band(s,o,a,bb,k=1.): return smax(s.sleeve(o,None,k),np.maximum(s.E-a-s.t,s.t-s.E-bb),.002)
    def neckpiece(s,sh,wc):
        L=s.L; ny=1.495; m=.93 if s.f else 1
        if not L.get('scarf'):
            x,y,z=s.grid(.0025,(0,1.38,-.12),(.12,1.54,.12)); cz=-.006; ph=np.arctan2(x,z-cz); rr=np.hypot(x,z-cz); top=ny+.014-.020*np.cos(ph); cr=(.0615+(top-y)*.12)*m-.020*sst(1.452,1.420,y)*sst(-.2,.5,np.cos(ph)); s.mesh(smax(np.abs(rr-cr)-.0032,np.maximum(1.418-y,y-top),.002),800,'shirt',L['c2'],'chest',part='stand')
            u=ph*.064*m; lf=poly(u,y-top,[(.0015,.002),(.013,-.030),(.041,-.056),(.072,-.024),(.215,-.026),(.215,.002)]); s.mesh(smax(np.abs(rr-cr-.0065-np.clip(top-y,0,.06)*.24)-.0036,lf,.0025),1300,'shirt',mul(L['c2'],1.03),'chest',part='leaf')
        kt=ny-.008; x,y,z=s.grid(.0025,(0,1.0,0.),(.07,1.54,.24)); SH=s.torso()+.0165; Y=[1.0,1.1,1.2,1.3,1.36,kt-.02,kt]; zf=ip(y,Y,[max(s.at(SH,0,Y0)[0][2],0) for Y0 in Y[:5]]+[.063*m,.0635*m])
        if L.get('tie') and not L.get('scarf'): w=ip(y,[1.0,1.36,kt-.036,kt-.034,kt],[.040,.019,.0125,.0135,.0205]); T=np.maximum(x-w,np.maximum((1.185 if wc else 1.0)-y,y-kt)); s.mesh(smax(np.abs(z-zf-.002)-np.where(y>kt-.036,.0125,.0062)+x*x*3,T,.0035),1000,'cloth',mul(L['tie'],.62 if L['tie']==L['c2'] else 1),'chest',part='tie')
        if L.get('bow'): c=kt-.010; F=smax(np.maximum(np.abs(y-c)-(.008+x*.40),x-.052),np.abs(z-.070*m+x*x*6)-.0085,.005); s.mesh(F,700,'cloth',L['bow'],'chest',part='bow'); s.mesh(ell(s.X,(0,c,.074*m),(.0105,.0125,.0105)),220,'cloth',mul(L['bow'],.82),'chest')
        if L.get('scarf'):
            x,y,z=s.grid(.0033,(0,1.0,-.14),(.14,1.56,.24)); C=s.torso(); ph=np.arctan2(x,z+.006); rr=np.hypot(x,z+.006); c=1.478-.014*np.cos(ph); f=lambda r0,dy,a: np.hypot(rr-r0,(y-c-dy)*.72)-a; s.mesh(smin(f(.070*m,.012,.0155),f(.076*m,-.012,.0165),.006),1800,'cloth',L['scarf'],'chest',part='scarf')
            w=ip(y,[1.17,1.40,1.47],[.036,.024,.028])*s.kx**.5; T=np.maximum(C+.004,-(C+.020)); s.mesh(smax(np.maximum(T,-z),np.maximum(x-w,np.maximum((1.20 if s.q.get('tail',1) else 1.31)+x*.25-y,y-1.475)),.005),900,'cloth',mul(L['scarf'],.95),'chest',part='scarf'); s.mesh(ell(s.X,(0,1.452,.090*m),(.021,.020,.016)),300,'cloth',mul(L['scarf'],1.04),'chest')
    def pants(s,col,pat='plain'):
        x,y,z=s.grid(.0042); J=s.J; C=s.torso(0,0); F=np.maximum(C+.016,y-1.02); an,th,kn=J['an'],J['th'],J['kn']; k=(.90 if s.f else 1)*(1-.25*s.slim+.06*s.bulk); cx=ip(y,[an[1],kn[1],th[1]],[an[0],kn[0]*.98,.086 if not s.f else .080]); cz=ip(y,[an[1],kn[1],th[1]],[an[2]-.004,kn[2]*.6,-.006]); Y=[.0,.10,.50,.80,.95]; fa=s.fat*sst(.2,.85,y); a=spl(y,Y,[.054,.053,.064,.082,.080])*k+fa*.05; d=spl(y,Y,[.066,.064,.071,.092,.092])*k+fa*.09; lg=((np.abs((x-cx)/a)**2.3+np.abs((z-cz)/d)**2.3)**(1/2.3)-1)*np.minimum(a,d); boots=s.q.get('boots')
        if boots: lg=lg+.016*sst(.56,.40,y)
        if not boots: lg=lg-.0035*np.exp(-((x-cx)/.006)**2)*(z>cz)*sst(.90,.80,y)
        G=smin(np.maximum(lg,y-.93),smax(F,.80-y,.05),.035)-(s.cloth(s.X,s.t,s.inn,'pants') if not boots else s.cloth(s.X,s.t,s.inn,'pants')*sst(.42,.50,y)); top=.886 if s.L.get('vest') else .90 if s.L.get('tails') else .79 if s.q.get('straight') or s.f else .752; G=np.where(y>top-.10,smax(G,C+mix(-.012,-.009 if s.L.get('vest') else .0165,sst(top+.002,top+.022,y))+.0045*sst(top-.09,top,y)+.012*sst(top-.09,top-.01,y),.004),G); G=np.maximum(G,(.030 if not boots else .32)-y); G=np.maximum(G,np.where(y<s.crotch-.02,.0025-x,-9)); s.mesh(G,5000,'cloth',mul(col,1.10) if hexc(col).mean()<.6 else col,s.legw2,part='pants',pat=pat,up=1)
    def legw2(s,P):
        W=np.zeros((len(P),len(BN))); y=P[:,1]; kn=s.J['kn'][1]; up=sst(s.yh+.035,s.crotch-.045,y); g=np.clip((kn-y)/.085,-1,1); ke=.5*(1+np.cos(g*PI)); lo=np.where(g>0,1-ke,0); sx=sst(-.035,.035,P[:,0]); ch=sst(.93,1.10,y); W[:,0]=(1-up)*(1-ch); W[:,1]=(1-up)*ch
        for m,A,C in((sx,9,10),(1-sx,12,13)): W[:,A]=up*(1-lo-ke)*m; W[:,C]=up*lo*m; W[:,B['kL' if A==9 else 'kR']]=up*ke*m
        return W
    # ---- avalynė ----
    def footgrid(s,ymax=.13): x,y,z=s.grid(.0036,(0,-.004,-.14),(.22,ymax,.25)); a=s.J['an']; u=.10; dx,dz=x-a[0],z-a[2]; return x,y,z,dx*np.cos(u)-dz*np.sin(u),dx*np.sin(u)+dz*np.cos(u)
    def shw(s,P): L=(P[:,0]>0)[:,None]; return np.where(L,s.shoew(P,1),s.shoew(P,-1))
    def footwear(s):
        boots=s.q.get('boots'); x,y,z,X1,Z1=s.footgrid(.42 if boots else .13); k=.90 if s.f else 1.; Z=Z1/k; w=spl(Z,[-.075,-.04,.03,.10,.155,.195],[.024,.033,.037,.046,.036,.012])*k; e=np.maximum(Z-.190,-Z-.061); foot=smax(np.abs(X1)-w,e,.03); topY=spl(Z,[-.07,-.02,.03,.08,.14,.19],[.050,.085,.090,.062,.046,.030]); up=smax(foot+.066*np.maximum(0,y-.02),y-topY,.035)
        if boots: a,kn=s.J['an'],s.J['kn']; up=smax(smin(up,rc(s.X,[a[0],.07,a[2]],[ip(.40,[a[1],kn[1]],[a[0],kn[0]*.98]),.42,ip(.40,[a[1],kn[1]],[a[2]-.004,kn[2]*.6])],.050,.064),.04),y-.385,.004)
        col='#5a3420' if boots else '#6a5a46' if s.L['n']=='Jūreivis' else '#2a211d'; wt=lambda P:s.shw(P); s.mesh(np.maximum(up,.012-y),2200 if not boots else 2800,'cloth',col,wt,part='shoe'); s.mesh(smax(foot-.0028,np.maximum(-y,y-.0135),.002),600,'cloth','#17120f',wt)
        if boots: s.mesh(smax(np.abs(up+.0)-.004,np.abs(y-.375)-.010,.002),500,'cloth','#3f2415',wt)
    def heels(s,col):
        x,y,z,X1,Z=s.footgrid(.16); ay=s.J['an'][1]; ys=spl(Z,[-.06,-.02,.03,.09,.15],[.052,.050,.028,.0045,.003]); top=spl(Z,[-.062,-.03,.02,.06,.10,.15],[.112,.092,.060,.043,.034,.020]); w=spl(Z,[-.062,-.03,.03,.09,.13,.155],[.018,.026,.027,.036,.028,.008]); F=smax(smax(np.abs(X1)-w,np.maximum(Z-.152,-Z-.058),.02),np.maximum(ys-y,y-top),.006); hl=rc([X1,y,Z],(0,.058,-.044),(0,-.01,-.049),.0165,.0070); s.mesh(np.maximum(smin(F,np.maximum(hl,y-.07),.012),-y),1700,'cloth',col,lambda P:s.shw(P),part='shoe')
    def legs(s,ymax):
        x,y,z=s.grid(.0042,(0,-.004,-.16),(.24,ymax+.02,.20)); J=s.J; a,k,t=J['an'],J['kn'],J['th']; Y=[.0,.11,.20,.33,.50,.70,.92]; r=spl(y,Y,[.026,.0265,.033,.047,.046,.060,.076])*(1-.2*s.slim+.35*s.fat); cx=ip(y,[a[1],k[1],t[1]],[a[0],k[0],t[0]]); cz=ip(y,[a[1],.33,k[1],t[1]],[a[2]-.004,k[2]*.45-.014,k[2]*.7,-.004]); F=np.hypot(x-cx,(z-cz)/1.06)-r; F=np.maximum(F,.075-y); q=.10; bx=a[0]+.085*np.sin(q); F=smin(F,rc(s.X,[a[0],.092,a[2]-.006],[bx,.026,a[2]+.090],.0265,.0165),.03); s.mesh(np.maximum(F,y-ymax),2600,'skin',mixh(s.L['s'],'#4a2d2a',.16),lambda P:np.where((P[:,1]<.17)[:,None],s.shw(P),s.legw2(P)),part='leg')
    # ---- suknelės ----
    def gown(s):
        L,q=s.L,s.q; kind=L['dress']; J=s.J; c1=L['c1']; lum=hexc(c1).mean(); c1=mul(c1,1.10) if lum<.45 else c1; pat=q.get('pat') if q.get('pat') in('floral','brocade') else 'plain'; x,y,z=s.grid(.0042); C=s.torso(); skin=C+.0055; ks=.76; hem={'gown':.02,'mid':.43,'short':.52}[kind]; E=s.E
        if kind=='mid':
            s.yb=s.yw+.02; SL=smax(s.sleeve(0,None,.88)-.007*sst(.10,.0,s.t),s.t-(s.E-.026),.004); F=smin(C,SL,.048)-s.cloth(s.X,s.t,s.inn,'dress')*(1-sst(1.36,1.42,y)*(x<.13)); nk=q.get('neck','boat'); cx=x/{'boat':.098,'v':.066,'crew':.074}[nk]; t=np.where(z>0,1.470-{'boat':.036,'v':.15,'crew':.022}[nk]*np.clip(1-cx**({'v':1}.get(nk,2.4)),0,1),1.462); s.JF=F; K=np.where(x<.13,smax(F,y-t,.004),F); s.mesh(np.maximum(K,s.yw-.03-y),6500,'cloth',c1,s.coatw,part='dress',pat=pat)
            s.mesh(np.maximum(smax(skin,1.26-y,.004),x-np.where(y<1.42,.085,.12)),1500,'skin',L['s'],'chest',part='chest')
            tr=q.get('trim') or mul(c1,.88); s.mesh(smax(s.sleeve(.0025,None,.88),np.maximum(E-.060-s.t,s.t-E+.010),.003),600,'cloth',tr,s.armw)
        else:
            arm=s.sleeve(0,None,ks); gl=(kind=='gown' and not q.get('noglove')) or L.get('fan'); A=smin(np.maximum(skin,1.14-y),np.maximum(arm-.010*sst(.12,.0,s.t),s.t-(s.L1-.075 if gl else E-.040)),.048); s.mesh(A,6000,'skin',L['s'],s.coatw,part='arms')
            t=mix(1.238,1.292+.024*np.cos(np.clip((x-.062)*24,-PI,PI)),sst(-.125,.050,z)); body=C+.0050*sst(t-.04,t,y)*sst(.0,-.03,z); s.JF=C; s.mesh(smax(np.maximum(body,s.yw-.03-y),y-t,.003),3000,'cloth',c1,'chest',part='dress',pat=pat)
            s.glove=L['c2'] if gl else None; s.bare=(ks,.0032 if gl else 0.)
            if gl: s.mesh(smax(s.sleeve(.0046,None,ks),np.maximum(s.L1-.092-s.t,s.t-E+.040),.004),2000,'cloth',L['c2'],s.coatw,part='glove')
        CC=s.torso(0,0); yS=s.yw-.012; wide={'gown':q.get('wide',.30)*.92,'mid':.215,'short':.20}[kind]+s.fat*.10; nf={'gown':8,'mid':9,'short':12}[kind]; amp={'gown':.030,'mid':.040,'short':.040}[kind]
        def fn(u,v):
            Y=mix(yS,hem,v**.9); w=u*2*PI; R=s.hipr(s.ring(CC,Y,w),u)+.0012+.003*sst(1.04,.98,Y); k=sst(s.yh+.02,hem,Y); wob=np.sin(w*nf); r=np.maximum(R,mix(R,wide,k**(1.5 if kind=='gown' else 1.)))*(1+amp*k*wob); tr=.10*k*k*(kind=='gown')*np.maximum(0,-np.cos(w))**2; zk=mix(1,.86 if kind!='gown' else .92,k); return np.sin(w)*r,Y,np.cos(w)*(r*zk+tr)
        s.surf(0,c1,96,22,fn,s.skirtw,two=1,part='skirt',hem=hem,deco=L['n']=='Šokėja',pat=pat,hc=L['c3'])
        bc=q.get('belt') or (L.get('belt') and L['c2']) or (mul(c1,.80) if kind!='gown' else None)
        if bc: bz=s.at(CC-.0036,0,s.yw-.006)[0][2]; s.mesh(smax(np.maximum(np.where(x<.30,CC-.0036,9),-(CC+.006)),np.abs(y-s.yw+.006)-.017,.0015),1400,'cloth',bc,'chest' if 0 else s.coatw); (q.get('belt') or L.get('belt')) and s.boxy((.036,.040,.006),[0,s.yw-.006,bz+.0015],'#e2b750')
        s.legs(.62 if kind!='gown' else .30); s.heels(L['c3'] if kind!='gown' else mul(c1,.7)); x,y,z=s.grid(.0042); s.JF=s.torso()
        if L.get('neck'): s.pearls2()
        if kind=='mid' and L['n']=='Daktarė': pass
    def hipr(s,R,u): # klubų linija išlyginama, kad siluete neliktų kampo
        n=np.unique(u).size; G=gaussian_filter(R.reshape(-1,n),(1.6,0),mode='nearest'); G[0]=R[:n]; return G.ravel()
    def boxy(s,e,p,col): m=trimesh.creation.box(e); m.apply_translation(p); s.solid(m,col,'hips','cloth')
    def pearls2(s):
        x,y,z=s.grid(.0033,(0,1.34,-.12),(.14,1.56,.16)); F=s.necko(.0)+.0055; col='#ffd873' if s.L['n']=='Operos diva' else '#fbf4e6'
        for i in range(44): a=(i/44-.5)*2*PI; Y=1.482-.052*np.cos(min(abs(a)*.86,PI/2))**2+.008*float(sst(1.8,2.6,abs(a))); R=s.ring(F,np.array([Y]),np.array([a]))[0]+.0035; m=trimesh.creation.icosphere(1,.0066); m.apply_translation([np.sin(a)*R,Y,np.cos(a)*R]); s.solid(m,col,'chest','cloth')
    def accessories(s):
        L=s.L; x,y,z=s.X; J=s.J; JF=s.JF; ny=1.495
        if L.get('sash'): X,Y,Z,F=s.sgn(smin(JF,s.necko()-.0065,.012)); s.fullmesh(smax(np.maximum(F-.0065,-(F+.004)),np.where(np.abs(X)<s.SX+.02,poly(X,Y,[(-.158,1.50),(-.082,1.50),(.215,1.03),(.19,.955)]),1),.003),2400,'cloth',L['sash'],s.coatw)
        if L.get('medals'):
            for i in range(3): p,n=s.at(JF,.110+i*.021,ny-.165); m=trimesh.creation.box((.017,.026,.005)); m.apply_translation(p+[0,.016,.006]); s.solid(m,['#c8202e','#2e6fae','#e8d28a'][i],'chest','cloth'); d=trimesh.creation.cylinder(.010,.006,sections=16); d.apply_translation(p+[0,-.004,.0085]); s.solid(d,'#e2b750','chest','cloth')
        if L.get('epaul'): T=s.torso(); top=1.476-.27*np.maximum(0,x-.045); F=smax(np.maximum(JF-.009,-(JF+.003)),np.maximum(np.maximum(np.abs(z+.012)-.032,.105-x),x-(s.SX+.040)),.004); s.mesh(np.maximum(F,1.385-y),900,'cloth','#d9b25f',s.coatw)
        if L.get('cape'):
            for o,c in((0,'#23232c'),(1,L['cape'])):
                def fn(u,v,o=o): Y=mix(.36,1.478,v); w=PI+(u-.5)*2.75*(1 if o else -1); R=s.ring(np.where(x<s.SX+.028,smin(s.torso(),s.sleeve(0),.03),9),np.maximum(Y,1.06),w)+.026-o*.013; k=1-v; R=R+k*.10*(1+.18*np.sin(w*8))+sst(0,.3,k)*.012; R=np.where(Y>1.40,np.minimum(R,mix(.150,.080,sst(1.40,1.478,Y))-o*.004),R); R=gaussian_filter(R.reshape(19,41),(.9,2.2),mode='nearest').ravel(); return np.sin(w)*R*mix(1.12,1.0,v),Y,np.cos(w)*R-k*.05
                s.surf(0,c,40,18,fn,s.capew,two=1,part='cape')
    # ---- plaštaka be pirštų ----
    def mitten(s,col):
        old=(s.X,s.h,s.lo); J=s.J; h=s.h=.0030; w=J['wr']; s.lo=(w[0]-.06,w[1]-.23,-.10); s.X=np.meshgrid(np.arange(s.lo[0],s.lo[0]+.25,h),np.arange(s.lo[1],w[1]+.07,h),np.arange(-.10,.12,h),indexing='ij'); x,y,z=s.X; D=s.D; I=np.array([-np.cos(ARM),-np.sin(ARM),0.]); g=.90 if s.f else 1.; P=np.stack([x-w[0],y-w[1],z-w[2]],-1)/g; t=P@D; i=P@I; q=P[...,2]
        c=spl(t,[-.06,0,.05,.10,.14,.185],[0,0,.001,.006,.018,.040]); wd=spl(t,[-.06,-.005,.03,.075,.12,.160,.19],[.0165,.0225,.033,.0385,.036,.030,.016]); tk=spl(t,[-.06,-.005,.03,.08,.12,.165,.19],[.0160,.0195,.0165,.0155,.0130,.0110,.008]); zc=spl(t,[-.06,0,.08,.19],[0,0,.002,-.002])
        F=((np.abs((i-c)/tk)**2.4+np.abs((q-zc)/wd)**2.4)**(1/2.4)-1)*tk*.85; F=smax(F,t-.180+5.5*(q-.002)**2,.014)
        thm=lambda Q: smin(rc(Q,(.018,.004,.020),(.062,.014,.052),.0165,.0135),rc(Q,(.062,.014,.052),(.100,.020,.058),.0135,.0108),.008); F=smin(F,thm([t,i,q]),.012); F=np.maximum(F,-.045-t)*g
        if s.bare: # plika ranka ar ilga pirštinė: plaštaka be laiptelio pereina į dilbį
            old2=s.t,s.inn; a=J['sh']; s.t=(x-a[0])*D[0]+(y-a[1])*D[1]; s.inn=(x-a[0])*D[1]-(y-a[1])*D[0]; A=s.sleeve(s.bare[1]+.0005,None,s.bare[0]); e=s.t-s.E; s.t,s.inn=old2
            k=sst(-.030,.012,e); F=np.maximum(np.where(e<-.030,A,A*(1-k)+F*k),-.050-e)
        def wt(V):
            sd=V[:,0]>0; A=V.copy(); A[:,0]=np.abs(A[:,0]); A=(A-w)/g; tt=A@D; qz=A[:,2]; W=np.zeros((len(V),len(BN))); g0,g1=sst(.068,.100,tt),sst(.110,.145,tt); dt=rc([tt,A@I,qz],(.055,.012,.047),(.102,.020,.058),.0125,.0092); dp=np.abs(qz)-ip(tt,[.03,.075,.12],[.034,.038,.035]); thb=sst(.006,-.006,dt-np.maximum(dp,-.012))*sst(.030,.058,tt); f=sst(-.02,.012,tt)
            for m,S in((sd,'L'),(~sd,'R')): W[m,B['f'+S]]=(1-f)[m]; k=f*(1-thb); W[m,B['h'+S]]=(k*(1-g0))[m]; W[m,B['g1'+S]]=(k*g0*(1-g1))[m]; W[m,B['g2'+S]]=(k*g0*g1)[m]; W[m,B['th'+S]]=(f*thb)[m]
            return W
        p=s.mesh(F,1900,'cloth',col,wt,full=True,part='hand'); s.parts.append(Part(p.v*[-1,1,1],p.f[:,::-1],p.n*[-1,1,1],wt(p.v*[-1,1,1]),p.kind,p.col,**p.o)); s.X,s.h,s.lo=old
        if s.bare: # sandūroje abiejų dalių normalės vienodos (statmenos dilbio ašiai), todėl siūlės nesimato
            for p in s.parts:
                if p.o.get('part') not in('hand','arms','glove'): continue
                A=p.v-J['sh']*np.array([0,1,1]); A[:,0]=np.abs(p.v[:,0])-J['sh'][0]; e=A@D-s.E; r=A-(A@D)[:,None]*D; r[:,2]+=.010*np.sin(np.clip((e+s.E)/s.E,0,1)*PI); r[:,0]*=np.where(p.v[:,0]<0,-1,1); r/=np.maximum(np.linalg.norm(r,axis=1,keepdims=True),1e-6); f=(sst(-.012,-.036,e) if p.o['part']=='hand' else sst(-.12,-.06,e)*(s.L1<e+s.E))[:,None]; n=p.n*(1-f)+r*f; p.n=n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-6)
    def necks(s):
        for p in s.parts: # kaklo ir apykaklės apačia: normalės į šonus ir truputį aukštyn, kad sandūroje nebūtų tamsaus krašto
            if p.o.get('part') not in('face','stand'): continue
            y=p.v[:,1]; r=np.stack([p.v[:,0],np.zeros(len(y)),p.v[:,2]+.010],1); r/=np.maximum(np.linalg.norm(r,axis=1,keepdims=True),1e-6); r=r*.86+np.array([0,.5,0]); f=(sst(1.505,1.470,y) if p.o['part']=='face' else np.where((p.n*r).sum(1)>-.2,sst(1.485,1.455,y),0))[:,None]; n=p.n*(1-f)+r*f; p.n=n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-6)
    # ---- galva ----
    def faceless(s):
        k=(s.w[:,2]+s.w[:,1]>.5)&(np.arange(len(s.v))<NB)&(s.v[:,1]>s.neckY-.06)&(np.abs(s.v[:,0])<.14); h=.0042; lo=(0,s.eY-.30,-.27); hi=(.2142,s.eY+.27,.21); F,X=s.sdf(k,lo,hi,h); x,y,z=X; e=s.J['eye']; F=smin(F,ell(X,(e[0],e[1],e[2]-.010),(.024,.016,.021)),.012); F=smin(F,ell(X,(0,e[1]-.070,e[2]-.034),(.028,.030,.036)),.014)
        full=np.concatenate([F[:0:-1],F],0); ff=lambda q: gaussian_filter(full,q,mode='nearest')[F.shape[0]-1:]; m=sst(.0,.05,z-(e[2]-.075))*sst(e[1]-.125,e[1]-.09,y); G=mix(ff(2.1),ff(6.)-.0065,m)
        # veido plokštuma be nosies: gylis aplink nosį aproksimuojamas glotniu paviršiumi, viskas, kas kyšo, nupjaunama; lieka 2,5 mm iškilimas akių–nosies lygyje
        zz=z[0,0]; sg=G<0; D=np.where(sg.any(2),zz[-1]-np.argmax(sg[:,:,::-1],2)*h,-1); x2,y2=x[:,:,0],y[:,:,0]-e[1]; w=(D>e[2]-.05)&(x2<.050)&(y2>-.095)&(y2<.055)&~((x2<.026)&(y2>-.078)&(y2<.016)); B=lambda a,b: np.stack([(a/.05)**(2*i)*(b/.08)**j for i in range(2) for j in range(4)],-1); q=np.linalg.lstsq(B(x2[w],y2[w]),D[w],rcond=None)[0]; Z=B(np.minimum(x2,.055),np.clip(y2,-.10,.06))@q+.0025*np.exp(-(x2/.011)**2-((y2+.018)/.020)**2)
        k=sst(.058,.040,x2)*sst(-.098,-.080,y2)*sst(.058,.040,y2); G=mix(G,smax(G,(z-Z[:,:,None])*.95,.004),k[:,:,None]*(z>e[2]-.05))
        nr=.0555 if not s.f else .0475; ny=1.495; nk=np.maximum(rc(X,(0,ny-.07,-.012),(0,ny+.115,.002),nr+.002+s.fat*.02,nr+s.fat*.012),ny-.062-y); jw=e[1]-.097; G,F=[smin(smax(q,jw-y,.012),nk,.018) for q in(G,F)]; ear=sst(.066,.074,x); s.HF=mix(G-.0008,F,ear*.55); s.HX=X; s.Hlo=lo; s.Hh=h
        s.mesh(s.HF,3600,'cloth',s.L['s'],s.hw,lo=lo,h=h,part='face')
    def hw(s,P): W=np.zeros((len(P),len(BN))); k=sst(1.488,1.555,P[:,1]); W[:,2]=k; W[:,1]=1-k; return W
    def hfull(s,x,y,z): c=[np.abs(x)/s.Hh,(y-s.Hlo[1])/s.Hh,(z-s.Hlo[2])/s.Hh]; return map_coordinates(s.HF,c,order=1,mode='nearest')
    def hair2(s,col,hat,slick):
        x,y,z=s.HX; H=s.HF; e=s.J['eye']; k=(y-e[1]); f=z-(e[2]-.085); an=np.degrees(np.arctan2(x,f)); line=ip(an,[0,22,38,48,56,66,78,92,104,116,140,180],[.066,.068,.060,.040,-.004,-.014,.010,.030,.016,-.030,-.062,-.070] if not slick else [.068,.078,.088,.062,.012,-.016,.008,.030,.014,-.034,-.066,-.074])
        t=.0055+(.0125*sst(.02,.095,k)+.010*sst(.03,.10,k)*sst(60,10,an) if not slick else .008*sst(.02,.09,k))+.004*sst(100,170,an)*sst(-.06,.02,k); m=lambda a:np.concatenate([a[:0:-1],a]); X=np.concatenate([-x[:0:-1],x]); K,T,LN=m(k),m(t),m(line)
        if not slick: T=T+.006*sst(-.09,.03,-X)*sst(.05,.1,K)-.0050*np.exp(-((X-.036)/.0035)**2)*sst(.045,.07,K)*sst(-.06,.02,m(f))
        if hat: T=np.where(K>.045,.0025,T)
        sx=m(H); G=gaussian_filter(sx,2.2); s.mesh(smax(np.minimum(G,sx+.004)-T,(LN-K)*.75,.0045),3000,'hair',col,'head',full=True,lo=(-(H.shape[0]-1)*s.Hh,s.Hlo[1],s.Hlo[2]),h=s.Hh)
    def fedora(s,col,band='#23201f'):
        e=s.J['eye']; hv=s.v[:NB][(s.w[:NB,2]>.6)]; rg=hv[abs(hv[:,1]-e[1]-.055)<.012]; rx=np.abs(rg[:,0]).max()+.009; z0,z1=rg[:,2].min(),rg[:,2].max(); rz=(z1-z0)/2+.010; zc=(z0+z1)/2; h=.0036; lo=(0,e[1]+.02,-.24); X=np.meshgrid(np.arange(0,.2,h),np.arange(lo[1],e[1]+.23,h),np.arange(-.24,.26,h),indexing='ij'); x,y,z=X; Y=y-(e[1]+.054); Z=z-zc; Y=Y+Z*.10; r=spl(Y,[0,.05,.10,.14],[1,.97,.90,.80])
        a=((np.abs(x/(rx*r))**2.2+np.abs(Z/(rz*r))**2.2)**(1/2.2)-1)*rx; top=.112-.018*np.exp(-(x/.020)**2)-.012*sst(.03,.10,Z)*np.exp(-((x-.040)/.022)**2); k=dict(lo=lo,h=h,part='hat'); s.mesh(np.maximum(smax(a,Y-top,.022),-Y),2200,'cloth',col,'head',**k); s.mesh(smax(a-.0030,np.maximum(.002-Y,Y-.028),.002),900,'cloth',band,'head',**k)
        rr=np.hypot(x/rx,Z/rz); ed=np.hypot(x/(rx+.050),Z/(rz+.050)); u=np.clip((rr-1)/.55,0,1)**2; cv=.014*u*(x/np.maximum(np.hypot(x,Z),1e-6))**2-.010*u*sst(0,.1,Z); s.mesh(smax(np.maximum(np.abs(Y-cv)-.0036,.93-rr),(ed-1)*.13,.0025),2400,'cloth',col,'head',**k)
    def hang(s): # plaštakų vieta nuleidus rankas – kad neliestų drabužio
        W,_,_=s.dims(np.array([.80,.86,.92])); w=W.max(); 
        if s.L.get('dress'): w=max(w,{'gown':.205,'mid':.19,'short':.185}[s.L['dress']]+s.fat*.06)
        return float(max(s.SX+.030,w+.048))
def shade(s,q,p,n,A,rng):
    c=hexc(q.col); P=q.o.get('part'); y=p[:,1]; r=np.repeat(c[None],len(p),0); pat=q.o.get('pat','plain'); g=lambda a,bb,y0,y1: mix(a,bb,sst(y0,y1,y))[:,None]
    if pat not in('plain',None) and q.kind=='cloth': (u,v),_,_=paint.fuv(s,q,p,n); r=np.clip(paint.fabric(pat,p,(u,v),c,CALM),0,1)
    if P in('coat','lapel','vest','dress'): r=r*g(.82,1.07,.75,1.42)
    elif P=='pants': r=r*g(.82,1.06,.05,.95)
    elif P=='skirt':
        h=q.o['hem']; r=r*g(.80,1.0,h,1.0); hc=hexc(q.o['hc'])
        if h>.1: r=np.where((y<h+.022)[:,None],hc,r)
        if q.o.get('deco'): Y=(y-h)/.052; a=np.arctan2(p[:,0],p[:,2]); gg=(np.floor(Y)%2==0)&(y<h+.32)&(y>h+.03); r=np.where((gg&(np.abs(np.sin(a*20)+(Y%1)*2-1)<.55))[:,None],hc,r)
    elif P in('tie','scarf'): r=r*g(.84,1.05,1.05,1.42)
    elif P=='face': e=s.J['eye']; r=r*g(.86,1.03,e[1]-.13,e[1]+.02); r=r*mix(.90,1,sst(1.535,1.565,y+np.maximum(0,-p[:,2])*.6))[:,None]; r=r*mix(1.27,1,sst(1.478,1.540,y))[:,None] # kaklas prie pagrindo tokios pat spalvos kaip krūtinė
    elif P=='shoe': r=r*g(.8,1.15,0,.12)
    elif q.kind=='hair': r=r*g(.86,1.16,s.J['eye'][1]-.04,s.J['eye'][1]+.12)
    if P in('coat','dress','sleeve','pants') and not(P=='dress' and s.L.get('dress')!='mid'):
        X=(np.abs(p[:,0]),y,p[:,2]); a=s.J['sh']; t=(X[0]-a[0])*s.D[0]+(y-a[1])*s.D[1]; inn=(X[0]-a[0])*s.D[1]-(y-a[1])*s.D[0]; kd='shirt' if P=='sleeve' else P; d=s.cloth(X,t,inn,kd)/s.fk[kd]; r=r*(1+np.clip(d/.0034,-1,1)*(.13 if P!='sleeve' else .07))[:,None]
        if P=='coat': r=np.where(((np.abs(p[:,2]+.012)<.0016)&(X[0]>.12)&(t<.05)&(y<1.28))[:,None],r*.80,r)
    if P=='coat': m=(p[:,2]<0)&(y<1.40)&(np.abs(p[:,0])<.0019); r=np.where(m[:,None],r*.80,r)
    return np.clip(r,0,1)
def make(L):
    s=Flat(L); L=s.L; s.glove=None; s.bare=None; s.gown() if L.get('dress') else s.outfit(); s.mitten(s.glove or ('#f4f4f2' if L['n']=='Padavėjas' else L['s'])); s.faceless(); s.head(); s.necks(); s.J['w']=np.array([s.hang()]*1); return s
if __name__=='__main__':
    paint.shade=shade; LS=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/looks.json')); w=sys.argv[1]; o=sys.argv[2]
    for i,L in enumerate(LS):
        if w!='all' and str(i) not in w.split(','): continue
        t=time.time(); s=make(L); paint.finish(s,i,o); print(i,L['n'],round(time.time()-t,1),'s',sum(len(p.f) for p in s.parts),flush=True)
