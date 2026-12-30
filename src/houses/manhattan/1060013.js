import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

// Abyssinian Baptist Church, facing West 138th Street. All heights above walk.
const rubble = 0x84746b, cool = 0x766960, stone = 0xc7b8aa, cap = 0xe0d2c0
const shade = 0x514542, slate = 0x595354, glass = 0x454354, iron = 0x332c30, door = 0x7c2628
const pane = 9.375

function head(x, spring, radius, rise) {
  if (!rise) return [[x-radius, spring], [x+radius, spring]]
  if (rise < radius) return Array.from({ length: 11 }, (_, i) => {
    const u=(i-5)/5
    return [x+radius*u,spring+rise*(1-u*u)]
  })
  // Two circular segments with a point between them.
  const r = (radius*radius + rise*rise) / (2*radius)
  const angle = Math.acos(1 - radius/r)
  return Array.from({ length: 11 }, (_, i) => {
    const t = (5 - Math.abs(5-i)) * angle / 5
    return [x + Math.sign(i-5)*(radius-r+r*Math.cos(t)), spring+r*Math.sin(t)]
  })
}

function trim({ face }, path, other, z, depth, tint) {
  for (let i=1; i<path.length; i++) {
    const a=path[i-1], b=path[i], c=other[i], d=other[i-1]
    if (depth !== z) face([[...a,z], [...b,z], [...b,depth], [...a,depth]], shade)
    if (other !== path) face([[...a,depth], [...b,depth], [...c,depth], [...d,depth]], tint)
  }
}

function panel({ face }, poly, z, tint, kind=0, holes=[]) {
  const p=poly.slice(), stops=[]
  for (const cut of holes) { stops.push(p.length); p.push(...cut) }
  const ix=earcut(p.flat(),stops)
  for (let j=0; j<ix.length; j+=3) {
    face([ix[j],ix[j+1],ix[j+2]].map(k=>[...p[k],z]),tint,kind)
  }
}

function opening(f,z,x,w,b,h,rise,recess,tint=glass,edge=0.12) {
  const path = (e) => [[x-w-e,b], ...head(x,h+(rise ? 0 : e),w+e,rise ? rise+e : 0), [x+w+e,b]]
  const outline=path(0), stop=path(edge)
  panel(f,outline,z-recess,tint,tint===glass ? pane : 0)
  trim(f,outline,stop,z-recess,z+0.07,stone)
  trim(f,stop,stop,z+0.07,z,stone)
  f.box(x-w-edge,b-0.105,z-recess,x+w+edge,b,z+0.105,cap)
  return outline
}

function pinnacle(f,x,y,z) {
  const {box,face}=f
  box(x-.28,y,z-.28,x+.28,y+1.02,z+.28,stone)
  box(x-.33,y+.84,z-.33,x+.33,y+1.05,z+.33,cap)
  const pts=[[-1,-1],[1,-1],[1,1],[-1,1]]
  for (const [u,v] of pts) face([[x+.26*u,y+1.05,z+.26*v], [x+.26*v,y+1.05,z-.26*u], [x,y+2.33,z]],stone,0,1+.12*u)
  box(x-.115,y+2.12,z-.115,x+.115,y+2.3,z+.115,cap)
}

function lancets(f,z,x,w,b,s,rise) {
  const cut=opening(f,z,x,w,b,s,rise,.24,glass,.13)
  const {box}=f
  box(x-.061,b,z-.23,x+.061,s+rise-.18,z-.015,stone)
  box(x-w,b+.46*(s-b),z-.236,x+w,b+.46*(s-b)+.055,z-.17,iron)
  for (const sign of [-1,1]) {
    const a=x+sign*w/2
    const p=head(a,s-.22,w*.455,rise*.56)
    trim(f,p,head(a,s-.22,w*.52,rise*.67),z-.17,z-.17,cap)
  }
  return cut
}

function entry(f,z,x,w,h,rise) {
  const {box}=f
  const cut=opening(f,z,x,w,.15,h,rise,.45,door,.22)
  trim(f,head(x,h,w+.22,rise+.22),head(x,h,w+.37,rise+.37),.07,.19,cap)
  for (const s of [-1,1]) {
    const at=x+s*(w+.31), mid=x+s*w/2
    box(at-.12,0,z,at+.12,h+rise+.31,z+.22,stone)
    for (const y of [.42,1.61]) box(mid-.36*w,y,z-.44,mid+.36*w,y+1,z-.37,0x5f2024)
    for (const k of [-1,0,1]) box(mid+.21*k-.055,2.13,z-.36,mid+.21*k+.055,3.15,z-.35,iron)
    box(x+.15*s-.024,1.17,z-.38,x+.15*s+.024,1.61,z-.27,0xccae76)
  }
  box(x-w,h-.12,z-.43,x+w,h,z-.37,0x5f2024)
  box(x-.045,.14,z-.43,x+.045,h,z-.36,0x582329)
  box(x-w-.52,h+rise+.24,z,x+w+.52,h+rise+.42,z+.31,cap)
  box(x-.065,h+rise+.43,z,x+.065,h+rise+.61,z+.24,iron)
  box(x-.105,h+rise+.61,z+.08,x+.105,h+rise+.91,z+.32,iron)
  return cut
}

function tower(f,l,r,h,d) {
  const {box,face}=f, x=(l+r)/2
  const holes=[entry(f,0,x,1.14,3.65,.96),lancets(f,0,x,.94,6.3,8.57,1.08),
    lancets(f,0,x,1.03,15.37,18.1,1.24)]
  panel(f,[[l,-1.2],[r,-1.2],[r,h],[l,h]],0,rubble,0,holes)
  for (const y of [12.13,14.98,19.65]) {
    box(l-.09,y,-d-.09,r+.09,y+.18,.12,stone)
  }
  for (const s of [l,r]) {
    // Left return of both belfries is visible from the east.
    const side={face:(pts,...args)=>face(pts.map(([a,b,c])=>[s+(s===l?-c:c),b,-a]),...args),
      box:(a,b,c,e,g,i,t)=>box(s+(s===l?-i:c),b,-e,s+(s===l?-c:i),g,-a,t)}
    const cuts=s===l ? [lancets(side,0,d/2,1.12,15.37,18.1,1.24)] : []
    panel(side,[[0,12],[d,12],[d,h],[0,h]],0,cool,0,cuts)
    for (const z of [-d,0]) {
      box(s-.16,12,z-.17,s+.16,h+1.3,z+.17,cool)
      pinnacle(f,s,h+1.98,z)
      box(s-.21,h+1.25,z-.21,s+.21,h+2,z+.21,stone)
    }
    box(s-.12,h,-d,s+.12,21.52,0,cool)
    for (let i=0;i<3;i++) box(s-.12,21.52,-d*(i+.78)/3,s+.12,21.93,-d*i/3,cool)
  }
  face([[l,12,-d],[r,12,-d],[r,h,-d],[l,h,-d]],cool)
  face([[l,h,0],[r,h,0],[r,h,-d],[l,h,-d]],slate,5)
  for (const z of [0,-d]) {
    box(l,h,z-.14,r,21.53,z+.12,rubble)
    for (let i=0;i<3;i++) box(l+(r-l)*i/3,21.53,z-.14,l+(r-l)*(i+.8)/3,21.93,z+.12,rubble)
  }
  for (const a of [l+.28,r-.28]) {
    box(a-.34,-.5,0,a+.34,14.57,.33,cool)
    for (const y of [2.57,5.02,12.24,14.36]) box(a-.39,y,0,a+.39,y+.15,.42,stone)
  }
}

function screen(f,l,r,x) {
  const {box,face}=f
  const cuts=[opening(f,0,x,5.48,3.77,11.27,5.14,.42,shade,.34)]
  for (let i=-3;i<=3;i++) cuts.push(opening(f,0,x+i*1.85,.57,.26,2.12,0,.17))
  panel(f,[[l,-1.2],[r,-1.2],[r,15.4],[x,20.57],[l,15.4]],0,rubble,0,cuts)
  for (const i of [-1,0,1]) {
    const mid=x+3.55*i
    for (const bottom of [4.04,8.1]) {
      const y=bottom===4.04 ? 7.19 : 11.04
      for (const s of [-1,1]) {
        const cx=mid+s*.71
        const path=[[cx-.61,bottom],...head(cx,y,.61,.77),[cx+.61,bottom]]
        panel(f,path,-.396,glass,pane)
        trim(f,path,[[cx-.69,bottom],...head(cx,y,.69,.88),[cx+.69,bottom]],-.39,-.2,stone)
        for (const h of [bottom+1,bottom+2]) box(cx-.61,h,-.39,cx+.61,h+.055,-.31,iron)
      }
      box(mid-.106,bottom,-.38,mid+.106,y+.33,-.11,stone)
    }
    box(mid-1.61,7.92,-.42,mid+1.61,8.08,-.09,cap)
    const s=i===0 ? 14.51 : 12.62
    const fan=[[mid-1.12,11.96],...head(mid,s,1.12,1.23),[mid+1.12,11.96]]
    panel(f,fan,-.4,glass,pane)
    trim(f,fan,[[mid-1.22,11.96],...head(mid,s,1.22,1.35),[mid+1.22,11.96]],-.395,-.16,stone)
    box(mid-.075,11.94,-.35,mid+.075,s+.79,-.15,stone)
  }
  for (const mid of [x-1.775,x+1.775]) {
    box(mid-.33,3.55,-.41,mid+.33,11.94,.55,cool)
    for (const y of [3.66,7.86,11.79]) box(mid-.42,y,-.41,mid+.42,y+.18,.64,stone)
  }
  box(l,2.56,0,r,2.8,.14,cap)
  box(x-5.93,3.49,0,x+5.93,3.74,.23,stone)
  for (const side of [l,r]) {
    face([[side,15.2,.05],[side,15.54,.05],[x,20.71,.05],[x,20.37,.05]],stone)
    face([[side,15.54,.05],[side,15.54,-.33],[x,20.71,-.33],[x,20.71,.05]],cap)
    face([[side,15.54,-.33],[side,14.2,-.33],[x,19.14,-.33],[x,20.71,-.33]],cool)
  }
  box(x-.155,20.3,-.27,x+.155,21.8,.13,stone)
  box(x-.47,21.2,-.22,x+.47,21.4,.1,stone)
}

function annex(f,span) {
  const {box}=f
  const cuts=[entry(f,0,2.28,1.05,3.42,.48)]
  for (const y of [5.18,8.03]) {
    cuts.push(opening(f,0,2.28,.76,y,y+1.66,0,.21))
    box(2.23,y,-.19,2.33,y+1.66,-.03,stone)
    box(1.54,y+.74,-.18,3.02,y+.79,-.08,iron)
  }
  for (const mid of [1.68,3.13]) cuts.push(opening(f,0,mid,.25,11.69,13.05,0,.21))
  box(2.09,11.42,0,2.68,14.56,.32,stone)
  box(2,11.34,0,2.77,11.57,.38,cap)
  panel(f,[[0,-1.2],[span,-1.2],[span,15.35],[0,15.35]],0,rubble,0,cuts)
  for (const y of [14.26,15.23]) box(0,y,0,span,y+.14,.11,stone)
  for (const [y,l,r] of [[2.53,.83,3.73],[11.93,1.23,3.57]]) {
    box(0,y,0,l,y+.14,.11,stone)
    box(r,y,0,span,y+.14,.11,stone)
  }
}

function wing(f,width) {
  const {box}=f
  const cuts=[opening(f,0,2.04,.59,.13,2.4,0,.23,door)]
  for (const x of [4.97,7.87]) cuts.push(opening(f,0,x,.64,.27,2.24,0,.21))
  for (const y of [3.7,6.79]) {
    for (const x of [2.04,4.97,7.87]) {
      cuts.push(opening(f,0,x,.91,y,y+2.02,0,.19))
      box(x-.06,y,-.18,x+.06,y+2.02,-.01,stone)
      box(x-.91,y+.64,-.18,x+.91,y+.71,-.08,iron)
    }
    box(.95,y-.11,0,8.94,y+.02,.14,stone)
    box(.95,y+2.04,0,8.94,y+2.17,.15,cap)
    for (const x of [3.5,6.42]) box(x-.35,y,0,x+.35,y+2.04,.04,stone)
  }
  for (const [x,w] of [[2.04,.71],[3.49,.31],[4.97,.71],[6.42,.31],[7.87,.71]]) {
    cuts.push(opening(f,0,x,w,9.75,11.68,.12,.18))
    box(x-w,10.44,-.17,x+w,10.52,-.06,iron)
  }
  for (const y of [2.52,3.03,12.06,13.05]) box(0,y,0,width,y+.16,.13,stone)
  panel(f,[[0,-1.2],[width,-1.2],[width,13.15],[0,13.15]],0,rubble,0,cuts)
}

export function draw(batch,{ring,fit}) {
  const [a,b]=ring, unit=TILE/4096
  const f=rowFrame(batch,a,b,-.68), {face,box,length:w}=f
  const u=(b[0]-a[0])*unit/w, v=(b[1]-a[1])*unit/w
  const points=ring.map(([x,z])=>[unit*((x-a[0])*u+(z-a[1])*v),unit*((z-a[1])*u-(x-a[0])*v)])
  const [left,dl,right,dr]=fit.roof
  const l=16.91, r=31.43, mid=(right-left)/(dl-dr), y=left+dl*mid
  const [first,second,back,end]=points
  const rear=x=>back[1]+(end[1]-back[1])*(x-back[0])/(end[0]-back[0])
  for (const [x,h] of [[l,left+dl*l],[r,right+dr*r]]) {
    face([[x,h,0],[x,h,rear(x)],[mid,y,rear(mid)],[mid,y,0]],slate,5,x===l?1:.84)
    face([[x,12,0],[x,12,rear(x)],[x,h,rear(x)],[x,h,0]],cool)
    face([[x,12,rear(x)],[x,h,rear(x)],[mid,y,rear(mid)],[mid,12,rear(mid)]],cool)
  }
  const [a1,a2,a3,a4]=points.slice(8)
  const west=rowFrame(batch,ring[10],ring[11],-.68)
  annex(west,west.length)
  const pt=([x,z],h)=>[x,h,z]
  for (let j=1;j<points.length;j++) {
    if (j===10) continue
    const p=points[j],q=points[(j+1)%points.length],h=j>=8?14.69:12.15
    face([pt(p,-1.2),pt(q,-1.2),pt(q,h),pt(p,h)],cool)
  }
  const corner=[-.14,-6.49]
  face([pt(corner,14.69),pt(a2,14.69),pt(a3,14.69),pt(a4,14.69)],slate,5)
  face([pt(a1,12.15),pt(corner,12.15),pt(corner,14.69),pt(a1,14.69)],cool)
  face([pt(corner,12.15),pt(a4,12.15),pt(a4,14.69),pt(corner,14.69)],cool)
  const roof=[first,[l,0],[l,-.65],[r,-.65],[r,0],second,back,end,...points.slice(4,9),corner,a4]
  const ix=earcut(roof.flat())
  for (let i=0;i<ix.length;i+=3) face(ix.slice(i,i+3).map(j=>pt(roof[j],12.15)),slate,5)
  box(0,12.13,-.19,10.35,13.14,-.01,cool)
  wing(f,10.35)
  tower(f,10.35,l,20.93,6.62)
  tower(f,r,w,20.89,6.75)
  screen(f,l,r,mid)
}
