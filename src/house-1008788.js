import { lettering } from './lettering.js'
import earcut from 'earcut'
import { rowFrame } from './row-frame.js'

const sandstone = 0xbd947c, trim = 0xd4ac94, shadow = 0x865f50, lip = 0xe4bca6
const glass = 0x6b7c80, dark = 0x39302b, roof = 0x81716d, cream = 0xfff1d1

function roofscape(f) {
  // x along East 7th, d measured into the block. Keep both jogs of the north end.
  const { length, face, box } = f
  const east = d => length + 0.7885*d/58.549
  const west = d => -14.83*d/46.515
  const ring = [[0,0],[length,0],[east(58.549),58.549],[15.261,55.563],
    [14.552,58.78],[-8.339,52.592],[-7.2,48.577],[-14.83,46.515]]
  function slab(plan, floor, height, color = sandstone) {
    const low = plan.map(([x,d])=>[x,floor,-d])
    const high = plan.map(([x,d])=>[x,typeof height === 'number' ? height : height(x,d),-d])
    for(let i=0;i<plan.length;i++) {
      const j=(i+1)%plan.length
      face([low[i],low[j],high[j],high[i]],color)
    }
    const ids=earcut(plan.flat())
    for(let i=0;i<ids.length;i+=3) face(ids.slice(i,i+3).map(j=>high[j]),roof,5)
  }
  slab(ring,-0.54,25.82)
  slab([[0,0],[length,0],[east(10),10],[west(10),10]],25.82,33.65)
  slab([[16,10],[east(10),10],[east(47),47],[10,47]],25.82,33.19)
  slab([[10,40],[east(40)-10,40],[east(47)-10,47],[east(47),47],ring[2],ring[3],[1,51.7],[2,47]],25.82,33.55)
  slab([[west(10),10],[16,10],[10,47],[2,47],[-2,49],ring[7]],25.82,28.16,shadow)
  // Two pitches and a shorter third rise run diagonally behind the clock.
  slab([[-3.18,10],[0.183,10],[15.243,14.669],[13.90,22.948],[-5.402,16.964]],
    28.15,(x,d)=>22.96+0.529*d-0.164*x,shadow)
  slab([[12.554,31.253],[11.29,39.047],[-10.422,32.70],[-8.04,25.233]],
    28.15,(x,d)=>12.746+0.561*d-0.164*x,shadow)
  slab([[10.702,42.67],[10,47],[2,47],[1.214,47.393],[-13.737,43.089],[-11.558,36.261]],
    28.15,(x,d)=>12.82+0.389*d-0.112*x,shadow)
  box(1.5,33.6,-7.46,5.79,41.91,-3.44,roof)
  box(7.21,28.11,-13.9,18.54,37.94,0.09,sandstone)
  box(10.4,37.91,-13.43,15.68,40.31,-6.83,roof)
  box(16.64,33.1,-39.26,21.59,38.21,-27.62,roof)
  box(18.24,33.13,-23.73,23.14,36.51,-17.95,roof)
  box(18.12,33.5,-11.02,21.07,37.21,-6.87,roof)
  box(13,37.89,-2.77,13.12,47.3,-2.65,dark)
}

function panel({ face },l,b,r,t,z,color,kind=0) {
  face([[l,b,z],[r,b,z],[r,t,z],[l,t,z]],color,kind)
}

// Cut-stone arch and recess. Thin lights use fewer facets than the great windows.
function arch(f,x,b,s,r,z,c,n=8,kind=9.25) {
  const w = r>1 ? 0.19 : 0.112
  const p = (i,R,d) => [x+R*Math.cos(i*Math.PI/n),s+R*Math.sin(i*Math.PI/n),d]
  panel(f,x-r,b,x+r,s,z,c,kind)
  const front = z+(r>0.8 ? 0.21 : 0.126)
  for(const dir of [-1,1]) {
    const a=x+dir*r
    f.face([[a,b,z],[a,b,front],[a,s,front],[a,s,z]],shadow)
    panel(f,a,b,a+dir*w,s,front,trim)
  }
  for(let i=0;i<n;i++) {
    f.face([[x,s,z],p(i,r,z),p(i+1,r,z)],c,kind)
    f.face([p(i,r,z),p(i+1,r,z),p(i+1,r,front),p(i,r,front)],shadow)
    f.face([p(i,r,front),p(i+1,r,front),p(i+1,r+w,front),p(i,r+w,front)],i%2?trim:lip)
  }
}

function sash(f,x,w,b,t,z) {
  panel(f,x-w,b,x+w,t,z,glass,9.25)
  panel(f,x-0.05,b,x+0.05,t,z+0.036,dark)
  panel(f,x-w,(b+t)/2-0.052,x+w,(b+t)/2+0.052,z+0.034,dark)
  for(const a of [x-w-0.076,x+w]) panel(f,a,b,a+0.076,t,z+0.083,trim)
  f.box(x-w-0.14,b-0.11,z-0.014,x+w+0.14,b,z+0.16,lip)
}

function greatBay(f,x,z) {
  const {box}=f
  sash(f,x,1.34,10.81,14.14,z)
  arch(f,x,14.14,16.65,1.34,z,0x809192,10)
  panel(f,x-0.083,14.14,x+0.083,17.93,z+0.047,trim)
  panel(f,x-1.34,15.98,x+1.34,16.07,z+0.045,dark)
  for (const dir of [-1,1]) {
    const a=x+dir*1.56
    box(a-0.145,10.38,z-0.036,a+0.145,16.69,z+0.26,trim)
    for (const y of [11.81,16.52]) box(a-0.26,y,z-0.03,a+0.26,y+0.22,z+0.36,lip)
    const p=x+dir*0.66
    panel(f,p-0.03,10.81,p+0.03,16.75,z+0.028,dark)
  }
  box(x-0.14,17.93,z-0.029,x+0.14,18.56,z+0.34,trim)
  for(const h of [18.86,22.96]) {
    box(x-2.07,h,z-0.053,x+2.07,h+0.2,z+0.29,lip)
    box(x-2.19,h+0.2,z-0.04,x+2.19,h+0.33,z+0.47,trim)
  }
  for (const a of [x-1.12,x,x+1.12]) {
    arch(f,a,19.26,22.03,0.455,z,glass,6)
    panel(f,a-0.029,19.27,a+0.029,22.46,z+0.025,dark)
    panel(f,a-0.45,20.38,a+0.45,20.46,z+0.027,dark)
  }
}

function pair(f,x,z) {
  for (const a of [x-1.21,x+1.21]) {
    arch(f,a,0.38,3.35,1,z,0x556363)
    panel(f,a-0.041,0.38,a+0.041,3.37,z+0.035,dark)
    panel(f,a-1,3.26,a+1,3.37,z+0.034,dark)
    panel(f,a-1.1,0.12,a+1.1,0.41,z+0.19,trim)
  }
  sash(f,x,1.23,5.87,8.67,z)
  f.box(x-1.39,8.67,z-0.04,x+1.39,8.88,z+0.2,trim)
}

function bands(f,z) {
  for(const [y,h,p,c] of [[4.94,5.18,0.21,shadow],[5.18,5.38,0.32,lip],
    [5.38,5.5,0.45,trim],[10.14,10.3,0.21,lip],[23.58,24.42,0.07,shadow],
    [24.42,24.68,0.35,trim],[24.68,24.99,0.45,shadow],[24.99,25.23,0.68,lip],
    [25.23,25.41,0.8,trim],[27.25,27.39,0.12,lip],[32.41,32.61,0.23,shadow],[32.61,32.8,0.34,lip]]) {
    f.box(0,y,-0.01,f.length,h,z+p,c)
  }
}

function portico(f) {
  const { box, face }=f
  for (let j=0;j<4;j++) {
    const x=6.91+3.94*j
    box(x-0.59,-0.32,0.58,x+0.59,4.98,3.58,shadow)
    box(x-0.45,5.31,2.58,x+0.45,9.59,3.49,trim)
    for(const y of [0.06,5.37,9.21]) box(x-0.56,y,2.47,x+0.56,y+0.32,3.62,sandstone)
    if (j===3) continue
    const a=x+1.97
    for (let i=0;i<4;i++) box(a-1.38,-0.32,0.65,a+1.38,0.115*(i+1),3.84-0.37*i,shadow)
    arch(f,a,0.46,3.11,1.24,0.78,0x52372b,10,0)
    arch(f,a,5.39,8.04,1.24,0.78,0x554743,10,9.375)
    for(let i=0;i<10;i++) {
      const p=k=>[a+1.38*Math.cos(k*Math.PI/10),3.2+1.38*Math.sin(k*Math.PI/10)]
      const u=p(i), v=p(i+1)
      face([[...u,3.58],[...v,3.58],[v[0],4.98,3.58],[u[0],4.98,3.58]],sandstone)
      face([[...u,3.58],[...v,3.58],[...v,1.14],[...u,1.14]],shadow)
    }
  }
  for(const [y,h,c,z] of [[4.98,5.41,sandstone,3.74],[5.41,5.55,trim,3.87],
    [9.43,9.84,shadow,3.74],[9.84,10.14,trim,3.9]]) box(6.2,y,0.61,19.46,h,z,c)
}

function clock(f) {
  const { box, face }=f, x=12.86, y=35.24
  box(7.21,33.57,-0.06,18.54,37.93,0.92,sandstone)
  for(const dx of [-3.97,-3.33,-2.69,2.69,3.33,3.97]) arch(f,x+dx,34.01,35.06,0.201,0.96,dark,6,0)
  for (const dir of [-1,1]) {
    const e=x+dir*3.02, r=x+dir*5.64
    face([[x,36.99,1.03],[e,36.99,1.03],[x,38.54,1.03]],sandstone)
    face([[x,38.54,1.03],[e,36.99,1.03],[e,37.19,1.23],[x,38.74,1.23]],lip)
    box(Math.min(e,r),36.99,0.91,Math.max(e,r),37.19,1.23,lip)
  }
  const point = (i,r,z) => [x+r*Math.sin(i*Math.PI/24),y+r*Math.cos(i*Math.PI/24),z]
  for(let i=0;i<48;i++) {
    face([[x,y,1.24],point(i,1.79,1.24),point(i+1,1.79,1.24)],cream)
    face([point(i,1.79,1.29),point(i+1,1.79,1.29),point(i+1,1.98,1.29),point(i,1.98,1.29)],shadow)
    face([point(i,1.98,1.29),point(i+1,1.98,1.29),point(i+1,2.12,1.24),point(i,2.12,1.24)],lip)
    if(!(i%4)) face([point(i-0.3,1.19,1.32),point(i+0.3,1.19,1.32),point(i+0.3,1.64,1.32),point(i-0.3,1.64,1.32)],dark)
  }
  for(const [i,r] of [[24,1.47],[32,1.07]]) face([point(i-12,0.086,1.36),point(i,r,1.36),point(i+12,0.086,1.36)],dark)
}

// Low blind arcades under the two groups of three lights at the corners.
function blindArcade(f,x,z) {
  for(let i=-3;i<=3;i++) {
    const a=x+i*0.756
    panel(f,a-0.14,25.53,a+0.14,26.26,z,shadow)
    for(let j=0;j<5;j++) {
      const p=k=>[a+0.14*Math.cos(k*Math.PI/5),26.26+0.14*Math.sin(k*Math.PI/5),z]
      f.face([[a,26.26,z],p(j),p(j+1)],shadow)
    }
  }
}

function attic(f,x,z,blind=false) {
  arch(f,x,28.38,30.48,0.62,z,blind?sandstone:0x92a0a2,8,blind?0:9.25)
  if (!blind) panel(f,x-0.62,29.61,x+0.62,29.71,z+0.044,dark)
  f.box(x-0.8,28.24,z-0.03,x+0.8,28.38,z+0.21,trim)
}

export function draw(batch,spec) {
  const f=rowFrame(batch,spec.ring[0],spec.ring[1],-0.68)
  const east=rowFrame(batch,spec.ring[1],spec.ring[2],-0.68)
  roofscape(f)
  f.box(0,-0.44,-0.12,f.length,33.64,0.6,sandstone)
  f.box(6.71,9.82,0.58,19.02,33.74,0.78,sandstone)
  bands(f,0.78)
  bands(east,0)
  for (const x of [3.35,9.52,15.88,22.47]) {
    const outside=x<6||x>19
    greatBay(f,x,outside?0.64:0.82)
    if (outside) pair(f,x,0.64)
  }
  for(let i=0;i<5;i++) {
    const x=12.86+(i-2)*2.12
    attic(f,x,0.82,i===2)
    panel(f,x-0.71,25.66,x+0.71,26.74,0.839,shadow)
    panel(f,x-0.47,25.66,x+0.47,26.32,0.853,glass,9.25)
  }
  for(const side of [-1,1]) for (let i=0;i<3;i++) attic(f,12.86+side*(7.27+i*1.97),0.64)
  lettering(f,'COOPER UNION',12.86,23.76,0.89,10.64,0.49,cream,0.85,0)
  for (const x of [3.35,22.47]) blindArcade(f,x,0.64)
  portico(f)
  clock(f)
  // To the north, two floors of rectangular pairs replace the attic arches.
  for(let i=0;i<10;i++) {
    const x=(i+0.5)*east.length/10-0.16
    greatBay(east,x,0.04)
    pair(east,x,0.04)
    if(i<3) {
      blindArcade(east,x,0.04)
      for(const dx of [-1.88,0,1.88]) attic(east,x+dx,0.04)
    } else {
      for(const y of [26.08,29.37]) sash(east,x,1.34,y,y+2.12,0.04)
    }
  }
}
