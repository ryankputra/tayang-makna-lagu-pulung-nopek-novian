import math
def smooth(x):
    u=max(0,min(1,x)); return u*u*(3-2*u)
def lerp(a,b,k): return a+(b-a)*k
segs=[
(0,199,([1.25,1.55,3.5],[0.15,1.0,-2.2],38,0.02),([0.55,1.4,2.15],[0.1,1.05,-2.2],34,-0.012)),
(199,444,([3.5,1.5,2.3],[0.4,1.0,-2.2],40,0.01),([1.7,1.25,1.25],[-0.7,0.75,-2.2],37,-0.03)),
(444,741,([1.0,0.72,2.8],[0.1,2.7,-3.2],41,-0.02),([0.45,0.66,1.7],[0.05,3.5,-4.2],36,0.025)),
(741,945,([1.65,1.5,2.75],[0,1.25,-2.2],40,0.01),([0.95,1.52,1.6],[0,1.35,-2.2],35,-0.015)),
(945,1042,([0.95,1.45,1.55],[0,1.35,-2.1],34,0.02),([0.55,1.42,0.95],[0,1.38,-2.05],32,-0.01)),
(1042,1113,([1.9,1.2,0.9],[0.35,1.05,-1.8],40,-0.02),([-0.2,1.18,1.15],[-2.0,1.0,-1.8],41,0.02)),
(1113,1242,([1.9,1.35,2.9],[0,1.5,-2.4],40,0),([0.1,4.4,6.4],[-1.4,8.2,-26],47,0)),
(1242,1430,([0.85,1.45,1.7],[-0.55,1.36,-1.9],34,0.015),([0.45,1.42,1.05],[-0.55,1.39,-1.9],31,-0.008)),
]
def camat(f):
    for a,b,c0,c1 in segs:
        if f<b:
            k=smooth((f-a)/(b-a))
            pos=[lerp(c0[0][i],c1[0][i],k) for i in range(3)]
            look=[lerp(c0[1][i],c1[1][i],k) for i in range(3)]
            return pos,look,lerp(c0[2],c1[2],k)
    return segs[-1][3][:3]
def sub(a,b): return [a[i]-b[i] for i in range(3)]
def norm(a):
    l=math.sqrt(sum(x*x for x in a)); return [x/l for x in a]
def cross(a,b): return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
def dot(a,b): return sum(a[i]*b[i] for i in range(3))
def project(p,f):
    pos,look,fov=camat(f)
    fw=norm(sub(look,pos)); rt=norm(cross(fw,[0,1,0])); up=cross(rt,fw)
    d=sub(p,pos); z=dot(d,fw)
    if z<=0: return None
    x=dot(d,rt); y=dot(d,up)
    ty=math.tan(math.radians(fov)/2); tx=ty*9/16
    nx=x/(z*tx); ny=y/(z*ty)
    return (round((nx*0.5+0.5)*1080), round((0.5-ny*0.5)*1920), round(nx,2), round(ny,2))
for f in [100,300,550,850,1000,1080,1180,1330]:
    if f<741: hx,hz=0,-1.75; head=[hx,1.0,hz]; feet=[hx,0.12,hz]
    elif f<1042: head=[0,1.45,-1.75]; feet=[0,0.12,-1.75]
    elif f<1113:
        k=max(0,min(1,(f-1042)/(1113-1042))); x=lerp(0.5,-2.3,k); head=[x,1.45,-1.75]; feet=[x,0.12,-1.75]
    elif f<1242: head=None; feet=None
    else: head=[-0.55,1.45,-1.9]; feet=[-0.55,0.12,-1.9]
    print('f',f,'cam',[round(v,2) for v in camat(f)[0]],'look',[round(v,2) for v in camat(f)[1]],'head',project(head,f) if head else None,'feet',project(feet,f) if feet else None,'lamp',project([1.4,4.24,-1.6],f))
