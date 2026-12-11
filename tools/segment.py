# MakeHuman CC0 base mesh -> body.bin (positions, indices, face region) + regions json
import sys, json, math, struct
# 사용법: segment.py base.obj outdir [target.target:weight ...]
src, outdir = sys.argv[1], sys.argv[2]
V=[];groups={};cur=None
for line in open(src):
    if line.startswith('v '): V.append(list(map(float,line.split()[1:4])))
    elif line.startswith('g '): cur=line.split()[1]; groups.setdefault(cur,[])
    elif line.startswith('f '): groups[cur].append([int(t.split('/')[0])-1 for t in line.split()[1:]])
# MakeHuman 체형 타깃 적용 (예: 남성). 부위 구분은 기본 메시 기준으로 하고, 출력 좌표만 바꿔요.
V0=[tuple(v) for v in V]
for arg in sys.argv[3:]:
    path, w = arg.rsplit(':', 1); w = float(w)
    for line in open(path):
        if not line.strip() or line.startswith('#'): continue
        i, dx, dy, dz = line.split(); i = int(i)
        V[i][0] += w*float(dx); V[i][1] += w*float(dy); V[i][2] += w*float(dz)
OUT=[tuple(v) for v in V]
V=V0
def cen(g):
    vs={i for f in groups[g] for i in f}; n=len(vs)
    return tuple(sum(V[i][k] for i in vs)/n for k in range(3))
J={g[6:]:cen(g) for g in groups if g.startswith('joint-')}
def sub(a,b): return (a[0]-b[0],a[1]-b[1],a[2]-b[2])
def dot(a,b): return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
def dist(a,b): return math.sqrt(dot(sub(a,b),sub(a,b)))
def seg_proj(p,a,b):
    ab=sub(b,a); t=max(0,min(1,dot(sub(p,a),ab)/dot(ab,ab)))
    q=(a[0]+ab[0]*t,a[1]+ab[1]*t,a[2]+ab[2]*t); return dist(p,q),q,t

keep=['body','helper-l-eye','helper-r-eye']
faces=[];fgroup=[]
for g in keep:
    for f in groups[g]: faces.append(f); fgroup.append(g)
used=sorted({i for f in faces for i in f}); remap={v:i for i,v in enumerate(used)}
P=[V[i] for i in used]
# vertex normals
N=[[0,0,0] for _ in P]
for f in faces:
    a,b,c=[P[remap[i]] for i in f[:3]]
    u,v=sub(b,a),sub(c,a); n=(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])
    for i in f:
        for k in range(3): N[remap[i]][k]+=n[k]
def side(x): return 'l' if x>0 else 'r'
def fingertip(s): return J[f'{s}-finger-3-4'] if f'{s}-finger-3-4' in J else J[f'{s}-hand-3']

segs=[]  # (name, a, b, radius)
for s in 'lr':
    segs+= [(f'upperarm_{s}',J[f'{s}-shoulder'],J[f'{s}-elbow'],.55),(f'forearm_{s}',J[f'{s}-elbow'],J[f'{s}-hand'],.45),
            (f'hand_{s}',J[f'{s}-hand'],fingertip(s),.45),(f'thigh_{s}',J[f'{s}-upper-leg'],J[f'{s}-knee'],.95),
            (f'shin_{s}',J[f'{s}-knee'],J[f'{s}-ankle'],.62),(f'foot_{s}',J[f'{s}-ankle'],J[f'{s}-foot-2'],.55)]
segs+=[('torso',(0,-0.2,0.2),(0,5.0,0.2),1.75),('neck',(0,5.3,0.1),(0,6.3,0.3),.62),('head',(0,6.5,0.4),(0,8.0,0.2),1.15)]

def torso_region(p):
    x,y,z=p; zc=0.25; ax=abs(x); s=side(x)
    ang=math.degrees(math.atan2(ax, z-zc))  # 0=정면, 180=뒤
    front = ang<90
    if y<5.6 and 0.9<y<3.3 and 62<ang<118: return f'front_flank_{s}'
    if front:
        if y>3.3: return f'front_chest_{s}'
        if y>2.35: return 'front_epigastric' if ax<1.0 else f'front_chest_{s}'
        if y>1.3: return 'front_belly'
        if y>0.35: return 'front_lowerbelly'
        return f'front_groin_{s}'
    else:
        if y>3.4: return f'back_scapula_{s}' if ax>0.42 else 'back_upperspine'
        if y>2.3: return 'back_midback'
        if y>1.0: return f'back_lowback_{s}'
        if ax<0.38 and y>0.25: return 'back_tailbone'
        return f'back_buttock_{s}'

def neck_region(p):
    x,y,z=p; ang=math.degrees(math.atan2(abs(x), z-0.15))
    if ang<50: return 'front_neck'
    if ang>125: return 'back_neck'
    return f'face_neck_side_{side(x)}'

def head_region(p):
    x,y,z=p; ax=abs(x); s=side(x)
    eye=J['l-eye']
    if dist((ax,y,z),eye)<0.36: return f'face_eye_{s}'
    if ax>0.62 and 6.85<y<7.75 and -0.45<z<0.75: return f'face_ear_{s}'
    if z<0.05 and y>6.4: return 'back_head'
    if y>7.95: return 'face_scalp'
    if ax<0.21 and 6.82<y<7.3 and z>1.36: return 'face_nose'
    if ax<0.36 and 6.56<y<6.83 and z>1.2: return 'face_lips'
    if y<6.56 and z>0.95 and y>6.18: return 'face_chin'
    if y<6.5: return neck_region(p)
    if ax>0.55 and 6.5<y<7.05 and z<1.0: return f'face_jaw_joint_{s}'
    if ax>0.6 and 7.2<y<7.95 and z<1.25: return f'face_temple_{s}'
    if y>7.5: return 'face_forehead' if z>0.6 else 'face_scalp'
    if ax>0.25 and y<7.15: return f'face_cheek_{s}'
    if y>=7.15: return 'face_forehead' if ax<0.3 and y>7.35 else f'face_temple_{s}' if ax>0.75 else f'face_cheek_{s}'
    return f'face_cheek_{s}'

def limb_region(name,p,q,n):
    x,y,z=p; kind,s=name.split('_'); fb='front' if z>=q[2] else 'back'
    if kind in('upperarm','forearm'):
        if dist(p,J[f'{s}-elbow'])<0.42: return f'front_elbow_{s}' if z>=J[f'{s}-elbow'][2] else f'back_elbow_{s}'
        if kind=='forearm' and dist(p,J[f'{s}-hand'])<0.36: return f'{fb}_wrist_{s}'
        if kind=='upperarm' and dist(p,J[f'{s}-shoulder'])<0.7: return f'{fb}_shoulder_{s}'
        return f'{fb}_{kind}_{s}'
    if kind=='hand':
        if dist(p,J[f'{s}-hand'])<0.3: return f'{fb}_wrist_{s}'
        medial=(-1 if s=='l' else 1)
        nl=math.sqrt(dot(n,n)) or 1
        # 손바닥은 몸쪽/앞쪽을 향해요
        palm = (n[0]*medial*0.8 + n[2]*0.2 - n[1]*0.3)/nl > 0
        return f'front_hand_{s}' if palm else f'back_hand_{s}'
    if kind in('thigh','shin'):
        k=J[f'{s}-knee']
        if dist(p,k)<0.6: return f'front_knee_{s}' if z>=k[2] else f'back_knee_{s}'
        if kind=='shin' and dist(p,J[f'{s}-ankle'])<0.42: return f'front_ankle_{s}' if z>=J[f'{s}-ankle'][2]+0.05 else f'back_ankle_{s}'
        return f'{fb}_{kind}_{s}'
    if kind=='foot':
        a=J[f'{s}-ankle']
        if dist(p,a)<0.4 and y>a[1]-0.25: return f'front_ankle_{s}' if z>=a[2]+0.05 else f'back_ankle_{s}'
        return f'back_foot_{s}' if z<a[2]+0.35 else f'front_foot_{s}'

vreg=[]
for i,p in enumerate(P):
    best=None
    for name,a,b,r in segs:
        d,q,t=seg_proj(p,a,b); sc=d/r
        if best is None or sc<best[0]: best=(sc,name,q)
    _,name,q=best
    x,y,z=p
    if name in ('head','torso','neck'):
        if y>=6.3: name='head'
        elif y>5.45 and abs(x)<0.8: name='neck'
        elif y>5.45 and name=='neck': name='torso'
        elif name=='neck': name='torso'
    if name=='torso':
        # 어깨 위쪽은 어깨로
        sj=J[f'{side(p[0])}-shoulder']
        r = (f'front_shoulder_{side(p[0])}' if p[2]>=sj[2] else f'back_shoulder_{side(p[0])}') if dist(p,sj)<0.75 else torso_region(p)
    elif name=='neck': r=neck_region(p)
    elif name=='head': r=head_region(p)
    else: r=limb_region(name,p,q,N[i])
    vreg.append(r)

regions=sorted(set(vreg))
ridx={r:i for i,r in enumerate(regions)}
tris=[];treg=[]
from collections import Counter
for f,g in zip(faces,fgroup):
    ids=[remap[i] for i in f]
    if g.startswith('helper-'): reg=f"face_eye_{g[7]}"
    else: reg=Counter(vreg[i] for i in ids).most_common(1)[0][0]
    if reg not in ridx: ridx[reg]=len(regions); regions.append(reg)
    for t in ([ids[0],ids[1],ids[2]],[ids[0],ids[2],ids[3]]) if len(ids)==4 else [ids]:
        tris.append(t); treg.append(ridx[reg])
with open(f'{outdir}/body.bin','wb') as fo:
    fo.write(struct.pack('<III',len(P),len(tris),len(regions)))
    fo.write(struct.pack(f'<{len(P)*3}f',*[c for i in used for c in OUT[i]]))
    fo.write(struct.pack(f'<{len(tris)*3}H',*[i for t in tris for i in t]))
    fo.write(struct.pack(f'<{len(treg)}B',*treg))
json.dump(regions,open(f'{outdir}/body-regions.json','w'),ensure_ascii=False)
print(len(P),len(tris),len(regions)); print(regions)
