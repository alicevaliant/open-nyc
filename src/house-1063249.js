import earcut from 'earcut'
import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

// West 156th Street. Local +z comes out of the wall toward the viewer.
const stone = 0xd4c6ad, cream = 0xfff1d6, shade = 0xa29178, reveal = 0x746452
const shadow = 0x423432, oak = 0x482a21, iron = 0x29282a, roof = 0x777574
const axis = 7.55

function skin(f, outline, holes, map, color, light = 1, kind = 0) {
  const all = [...outline], starts = []
  for (const cut of holes) {
    starts.push(all.length)
    all.push(...cut)
  }
  const idx = earcut(all.flat(), starts), pts = all.map(map)
  for (let i = 0; i < idx.length; i += 3) {
    f.face([pts[idx[i]], pts[idx[i+1]], pts[idx[i+2]]], color, kind, light)
  }
}

function volume(f, ring, fit) {
  const [a,b] = ring, unit = TILE / 4096
  const u = (b[0]-a[0])*unit/f.length, v = (b[1]-a[1])*unit/f.length
  const plan = ring.map(([x,z]) => {
    const dx = (x-a[0])*unit, dz = (z-a[1])*unit
    return [u*dx+v*dz, v*dx-u*dz]
  })
  const pt = ([x,d],h) => [x,h,-d]
  const wall = (p,q,b,h,k = h) => f.face([pt(p,b),pt(q,b),pt(q,k),pt(p,h)], stone, 0, 0.87)
  const low = 13.84
  for (let i = 1; i < plan.length-1; i++) wall(plan[i],plan[i+1],-1.5,low)
  skin(f,plan,[],p => pt(p,low),roof,1,5)
  const apse = plan.slice(5,10)
  skin(f,apse,[],p => pt(p,14.22),roof,1,5)
  for (let i = 0; i < apse.length; i++) wall(apse[i],apse[(i+1)%apse.length],low,14.22)

  // Two measured ridges drift towards street left with depth.
  function gable([top,c,b,s], p,q, r,t, front) {
    const h = ([x,d]) => top - s*Math.abs(x-c-b*d)
    const ridge = d => [c+b*d,d], i = ridge(p[1]), j = ridge(r[1])
    for (const [l,m,k,n,tint] of [[p,i,j,t,0.98],[i,q,r,j,0.82]]) {
      f.face([l,m,k,n].map(a => pt(a,h(a))),roof,5,tint)
    }
    for (const [l,m] of [[q,r],[r,j],[j,t],...(front ? [] : [[t,p],[p,i],[i,q]])]) {
      wall(l,m,low,h(l),h(m))
    }
    return [h(p),top,h(q)]
  }
  const [P,Q,R] = plan, T = plan.at(-1)
  const end = [Q[0]+(R[0]-Q[0])*T[1]/R[1],T[1]]
  gable(fit.nave,[3.05,11.6],[11.65,11.6],[11.29,24.5],[2.69,24.5],false)
  for (const x of [0.51,10.97]) f.box(x,low,-11.52,x+3.04,19.17,-9.22,shade)
  return gable(fit.front,P,Q,end,T,true)
}

function curve(x,y,r,n=14,full=false) {
  return Array.from({length:n+1},(_,i) => {
    const a = i*Math.PI*(full ? 2 : 1)/n
    return [x+r*Math.cos(a),y+r*Math.sin(a)]
  })
}
function band({face},inner,outer,z,t,color) {
  for (let i=1; i<inner.length; i++) {
    face([[...inner[i-1],z],[...inner[i],z],[...outer[i],t],[...outer[i-1],t]],color)
  }
}
function panel({face},x,y,r,h,z,color,kind=0) {
  face([[x,y,z],[r,y,z],[r,h,z],[x,h,z]],color,kind)
}
function recess(f,cut,z,color,kind=0) {
  const loop = cut.concat([cut[0]])
  band(f,loop,loop,0,z,reveal)
  skin(f,cut,[],p => [...p,z],color,0.88,kind)
  return cut
}
function roundLight(f,x,y,r,b,front) {
  const head = curve(x,y,r), left=x-r, right=x+r
  const cut = recess(f,[[right,b], ...head, [left,b]],-0.23,0x46535b,9.375)
  for (let i=-2;i<=2;i++) {
    const a = x+i*r/3
    panel(f,a-0.015,b,a+0.015,y+Math.sqrt(r*r-(a-x)**2),-0.17,iron)
  }
  for (let i=1;i<=4;i++) {
    const t = b+i*(y-b)/4
    panel(f,left,t-0.027,right,t+0.027,-0.16,iron)
  }
  if (!front) return cut
  band(f,head,head,0,0.13,shade)
  band(f,head,curve(x,y,r+0.14),0.13,0.07,cream)
  band(f,curve(x,y,r+0.15),curve(x,y,r+0.25),0.065,0.12,stone)
  f.box(x-0.075,y+r+0.01,0,x+0.075,y+r+0.33,0.195,cream)
  for (const t of [b,b+0.58]) f.box(left,t,0,right,t+0.08,0.15,cream)
  for (let i=0;i<5;i++) {
    const a = left+(i+0.5)*2*r/5
    panel(f,a-0.04,b,a+0.04,b+0.62,0.072,stone)
    f.box(a-0.07,b+0.21,0.015,a+0.07,b+0.38,0.128,cream)
  }
  return cut
}

function rose(f,x,y) {
  const arc = r => curve(x,y,r,32,true)
  const hole = recess(f,arc(0.72).slice(0,-1),-0.18,shadow,9.375)
  for (const [r,a,z,t,c] of [[0.71,0.79,0,0.09,cream],[0.79,0.87,0.09,0.045,stone],
    [0.87,0.92,0.045,0.12,shade],[0.92,0.99,0.12,0,cream],[0.14,0.2,-0.08,0.01,cream],
    [0.57,0.63,-0.04,0.015,stone]]) band(f,arc(r),arc(a),z,t,c)
  for (let i=0;i<10;i++) {
    const a = i*Math.PI/5, l=x+0.39*Math.cos(a), h=y+0.39*Math.sin(a)
    band(f,curve(l,h,0.098,8,true),curve(l,h,0.17,8,true),-0.09,-0.024,cream)
    const p = (r,b) => [x+r*Math.cos(a+b),y+r*Math.sin(a+b),-0.029]
    f.face([p(0.16,-0.1),p(0.16,0.1),p(0.71,0.035),p(0.71,-0.035)],stone)
  }
  return hole
}

function doors(f) {
  const cuts=[]
  for (const [x,r,y,b] of [[2.67,0.62,3.13,0.14],[axis,1.12,4.19,0.44],[12.27,0.62,3.19,0.14]]) {
    const main=x===axis, l=x-r, t=x+r
    const hole=[[l,b],[t,b],[t,y-0.17],[t-(main ? 0.06 : 0.14),y],[l+(main ? 0.06 : 0.14),y],[l,y-0.17]]
    cuts.push(recess(f,hole,-0.32,oak))
    panel(f,l,b,t,b+0.16,-0.25,shadow)
    f.box(l,b-0.18,-0.33,t,b,0.14,stone)
    const cols = main ? 2 : 1, w=2*r/cols
    for (let i=0;i<cols;i++) {
      const a=l+i*w
      for (let j=0;j<5;j++) {
        const h=(y-b-0.32)/5, u=b+0.16+j*h
        panel(f,a+0.08,u+0.025,a+w-0.08,u+h-0.025,-0.28,main ? shadow : 0x34423f,main ? 0 : 9.375)
        if (main) {
          f.box(a+0.135,u+0.09,-0.27,a+w-0.135,u+h-0.09,-0.218,oak)
          f.box(a+w/2-0.06,u+h/2-0.06,-0.218,a+w/2+0.06,u+h/2+0.06,-0.183,0xb28b58)
        }
      }
    }
    f.box(x-0.035,b,-0.32,x+0.035,y-0.05,-0.23,oak)
    for (const s of [-1,1]) f.box(x+s*0.13-0.02,b+0.98,-0.23,x+s*0.13+0.02,b+1.31,-0.135,0x967a51)
  }
  for (let i=0;i<3;i++) f.box(6.12,-0.12,0.135+i*0.3,8.98,(3-i)*0.14,0.435+i*0.3,stone)
  return cuts
}

// Simplify the pair of robed figures into faceted stone reliefs.
function figures(f,x,s) {
  const ring = (y,w,z) => Array.from({length:9},(_,i) => {
    const a=i*Math.PI/8
    return [x+w*Math.cos(a)+s*(y-6.5)*0.04,y,0.21+z*Math.sin(a)]
  })
  let prev = ring(6.96,0.32,0.28)
  for (const p of [[7.23,0.25,0.24],[8.19,0.32,0.28],[8.44,0.23,0.25],[8.49,0.12,0.13],
    [8.74,0.17,0.28],[8.92,0.09,0.14],[8.945,0.015,0.02]]) {
    const next = ring(...p)
    for (let j=0;j<8;j++) f.face([prev[j],prev[j+1],next[j+1],next[j]],j%2 ? cream : stone)
    prev=next
  }
  band(f,curve(x+s*0.08,8.78,0.24,12,true),curve(x+s*0.08,8.78,0.295,12,true),0.24,0.26,shade)
}
function portico(f) {
  const {box} = f
  const l=6.58, r=8.19
  const hole=recess(f,[[l,6.17],[r,6.17],[r,9.34],[l,9.34]],-0.28,0x594e48,9.375)
  box(7.34,6.18,-0.28,7.43,8.57,-0.17,oak)
  for (const y of [7.59,8.47]) box(l,y,-0.28,r,y+0.1,-0.16,oak)
  for (const s of [-1,1]) {
    const x=axis+2.05*s, j=axis+1.23*s
    box(x-0.31,-0.06,0,x+0.31,5.89,0.21,stone)
    for (const [b,h,w,z,c] of [[0,0.41,0.52,0.68,shade],[0.41,0.53,0.54,0.69,cream],
      [0.53,0.69,0.44,0.62,stone],[4.99,5.12,0.39,0.52,cream],[5.12,5.42,0.46,0.59,stone],
      [5.42,5.52,0.55,0.71,cream],[5.52,5.96,0.48,0.61,stone],[6.13,6.85,0.37,0.49,stone],
      [6.85,6.96,0.45,0.51,cream]]) box(x-w,b,0,x+w,h,z,c)
    const shaft = (y,w) => curve(x,0.21,w,10).map(([a,z]) => [a,y,z])
    const base=shaft(0.69,0.36), cap=shaft(4.99,0.295)
    for (let i=0;i<10;i++) f.face([base[i],base[i+1],cap[i+1],cap[i]],stone,0,0.82+0.18*Math.sin(i*0.32))
    figures(f,x,-s)
    box(j-0.19,6.14,0,j+0.19,9.74,0.24,stone)
    box(j-0.24,9.59,0,j+0.24,9.75,0.31,cream)
    box(j-0.3,9.75,0,j+0.3,9.91,0.37,shade)
    for (let y=0.73;y<5;y+=0.61) box(axis+s*1.28-0.19,y,0,axis+s*1.28+0.19,y+0.565,0.066,stone)
  }
  box(axis-1.04,4.21,0,axis+1.04,4.33,0.15,cream)
  for (const [b,h,w,z,c] of [[5.96,6.15,2.72,0.82,cream],[9.91,10,1.49,0.32,cream],
    [10,10.36,1.47,0.251,shade],[10.36,10.5,1.59,0.38,cream],[10.5,10.63,1.72,0.46,stone]]) {
    box(axis-w,b,0,axis+w,h,z,c)
  }
  for (let i=-10;i<=10;i++) box(axis+i*0.095-0.015,6.15,0.69,axis+i*0.095+0.015,7.13,0.735,iron)
  for (const h of [6.21,6.93,7.08]) box(6.55,h,0.67,8.55,h+0.059,0.76,iron)
  for (const [r,z,c] of [[1.14,0.155,shade],[1.01,0.225,cream],[0.91,0.265,reveal],[0.8,0.32,stone]]) {
    skin(f,curve(axis,10.63,r),[],p=>[...p,z],c)
    band(f,curve(axis,10.63,r),curve(axis,10.63,r),0,z,c)
  }
  for (const [h,r,z] of [[5,0.38,0.085],[11.01,0.31,0.34],[20.11,0.52,0.09]]) {
    band(f,curve(axis,h,r*0.67,14,true),curve(axis,h,r,14,true),z,z+0.092,cream)
    box(axis-0.058,h-r*0.79,0,axis+0.058,h+r*0.78,z+0.1,shade)
    box(axis-r*0.6,h+0.05,0,axis+r*0.6,h+0.14,z+0.13,cream)
  }
  box(axis-0.12,11.68,0,axis+0.12,12.24,0.27,shade)
  return hole
}

function returnWall(batch,ring,height) {
  const f = rowFrame(batch,ring.at(-1),ring[0],-0.68)
  const holes = []
  for (const x of [2.28,3.69,6.13,7.62]) holes.push(roundLight(f,x,16.29,0.41,14.64,false))
  for (const [y,h] of [[6.4,8.97],[10.47,11.72]]) {
    holes.push(recess(f,[[6.49,y],[7.98,y],[7.98,h],[6.49,h]],-0.14,shade))
  }
  skin(f,[[0,-1.5],[f.length,-1.5],[f.length,height],[0,height+0.01]],holes,p => [...p,0],stone,0.86)
}

export function draw(batch,{ring,fit}) {
  const f = rowFrame(batch,ring[0],ring[1],-0.68)
  const {box,length:w} = f
  const [l,h,r] = volume(f,ring,fit), ridge=fit.front[1]
  returnWall(batch,ring,l)
  const holes = [...doors(f),portico(f),rose(f,2.66,11.21),rose(f,12.31,11.21)]
  for (const x of [2.99,5.23,7.34,9.47,11.62]) holes.push(roundLight(f,x,16.29,0.645,14.08,true))
  skin(f,[[0,-1.5],[w,-1.5],[w,r],[ridge,h],[0,l]],holes,p=>[...p,0],stone)
  for (const [y,t,z,c] of [[5.77,5.9,0.134,shade],[5.9,6.1,0.23,cream],
    [13.37,13.48,0.11,shade],[13.48,13.7,0.21,stone],[13.7,13.93,0.29,cream],
    [17.51,17.61,0.13,cream],[17.74,17.99,0.17,stone],[18.31,18.48,0.23,shade],
    [18.48,18.67,0.32,stone],[18.67,18.81,0.42,cream]]) box(-0.04,y,0,w+0.04,t,z,c)
  for (let i=0;i<49;i++) box(i*0.31,13.55,0.205,i*0.31+0.14,13.72,0.254,cream)
  for (const [x,k] of [[0,l],[w,r]]) {
    for (const [a,b,z,c] of [[-0.26,0,0.32,cream],[-0.49,-0.26,0.2,shade],[-0.65,-0.49,0.14,cream]]) {
      band(f,[[x,k+a],[ridge,h+a]],[[x,k+b],[ridge,h+b]],z,z,c)
      band(f,[[x,k+b],[ridge,h+b]],[[x,k+b],[ridge,h+b]],0,z,stone)
    }
  }
  box(ridge-0.052,h,-0.62,ridge+0.052,h+0.97,-0.51,iron)
  box(ridge-0.27,h+0.59,-0.63,ridge+0.27,h+0.67,-0.5,iron)
}
