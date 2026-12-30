import { rowFrame } from '../../row-frame.js'

const brick = 0xa74d36, slate = 0x484746, shadow = 0x3e332e, cap = 0x65554c
const stone = 0x9b8170, sandstone = 0xb1977d, iron = 0x292728, wood = 0x3b2220
const center = 10.83

// Extrude a sloping bar in the elevation plane; use for the raised gable
// copings, pointed mouldings and branching lead above the main lights.
function bar({ face }, [x,y], [u,v], width, rear, front, color) {
  const half = width / (2 * Math.hypot(v-y,u-x))
  const a = (v-y)*half, b = (x-u)*half
  const path = [[x-a,y-b],[x+a,y+b],[u+a,v+b],[u-a,v-b]]
  face(path.map(([p,q]) => [p,q,front]),color)
  for (let i=0; i<4; i++) {
    const p = path[i], q = path[(i+1)%4]
    face([[...p,front],[...q,front],[...q,rear],[...p,rear]],color,0,0.76)
  }
}

function roofs(f) {
  const { box, face } = f
  // Main ridge and lower rear gable share a pitch, not a height.
  for (const [ridge,half,near,far] of [[21.67,8.42,0.4,30.42],[20.29,5.33,30.42,39.35]]) {
    const eave = ridge - 1.013 * half
    box(center-half,-0.41,-far,center+half,eave,-near,brick)
    for (const d of [near,far]) {
      face([[center-half,eave,-d],[center+half,eave,-d],[center,ridge,-d]],brick)
    }
    for (const sign of [-1,1]) {
      const x = center+sign*half
      face([[x,eave,-near],[center,ridge,-near],[center,ridge,-far],[x,eave,-far]],slate,5)
      box(x-0.12,eave-0.26,-far,x+0.12,eave+0.04,-near,cap)
    }
  }
  box(2.15,-0.43,-40.92,19.93,4.93,-30.41,brick)
  box(2.15,4.89,-35.95,19.93,12.92,-30.41,brick)
  for (const [l,r,a,b] of [[0.04,2.41,0.38,9.34],[19.25,21.67,0.38,10.28],
    [-0.12,2.41,16.95,30.54],[19.25,21.57,17.07,30.42]]) {
    box(l,-0.41,-b,r,8.35,-a,brick)
    for (const x of [l,r-0.14]) box(x,8.34,-b,x+0.14,8.87,-a,cap)
  }
}

function frontGable(f) {
  const { box, face } = f
  box(0,-0.44,-0.42,21.67,8.92,-0.28,brick)
  box(2.19,8.92,-0.42,19.47,14.98,-0.28,brick)
  face([[2.19,14.98,-0.28],[19.47,14.98,-0.28],[center,23.43,-0.28]],brick)
  for (const sign of [-1,1]) {
    const x = center+8.64*sign
    bar(f,[x,14.98],[center,23.43],0.32,-0.52,0.085,cap)
    bar(f,[x,15.13],[center,23.58],0.094,-0.54,0.14,slate)
    const a = sign < 0 ? 2.18 : 14.52
    box(a,12.36,-0.33,a+4.97,12.52,0.065,cap)
    box(a,12.51,-0.29,a+4.97,12.59,0.12,slate)
    const side = sign < 0 ? 0 : 19.47
    bar(f,[side,8.9],[side+2.19,8.9],0.18,-0.43,0.07,stone)
  }
  face([[7.87,20.42,-0.21],[13.79,20.42,-0.21],[center,23.32,-0.21]],cap)
  for (let i=0; i<3; i++) {
    const w = 2.72-0.78*i
    box(center-w,20.58+0.77*i,-0.24,center+w,20.61+0.77*i,-0.18,shadow)
  }
  box(10.24,22.94,-0.81,11.42,23.84,0.04,cap)
  box(10.72,23.84,-0.58,10.94,25.66,-0.32,iron)
  box(10.13,24.86,-0.58,11.53,25.07,-0.32,iron)
  for (const x of [10.12,11.4]) box(x,24.8,-0.58,x+0.15,25.12,-0.32,iron)
}

function glassWindow(f) {
  const { box, face } = f
  const base = 6.91, spring = 11.94, half = 3.14, step = 2*half/5
  const point = (a,t) => [center+a*(1-t*t),spring+(a+0.91)*(1.52*t-0.52*t*t)]
  const pane = 0x588394
  for (let i=0; i<5; i++) {
    const x = center-half+i*step
    box(x,base,-0.27,x+step,spring,-0.215,[0x527284,pane,0x577c88,pane,0x527284][i],9.375)
    const m = x+step/2
    for (const sign of [-1,1]) {
      const p = t => [m+sign*step/2*Math.cos(t),11.93+0.63*Math.sin(t)]
      for (let j=0; j<5; j++) bar(f,p(j*Math.PI/10),p((j+1)*Math.PI/10),0.074,-0.21,0.028,shadow)
    }
  }
  for (let i=0; i<=5; i++) {
    const x = center-half+i*step
    box(x-0.042,base,-0.237,x+0.042,spring+0.07,0.044,cap)
  }
  for (const y of [7.55,8.75,9.7,10.93,11.45]) box(7.7,y,-0.216,13.96,y+0.057,-0.01,shadow)
  for (const sign of [-1,1]) {
    const x = center+sign*half
    const l = Math.min(x,x+sign*0.76)
    box(l,6.31,-0.31,l+0.76,spring,0.115,stone)
    for (let i=0; i<11; i++) {
      const h = 6.36+i*0.506
      box(l-(sign<0 && i%2 ? 0.29 : 0),h,0.113,l+0.76+(sign>0 && i%2 ? 0.29 : 0),h+0.479,0.14,i%3?stone:sandstone)
    }
    for (let j=0; j<14; j++) {
      const at = (a,k) => {
        const [u,v] = point(a,k/14)
        return [center+sign*(u-center),v]
      }
      const s = at(half,j), e = at(half,j+1)
      face([[center,spring,-0.21],[...s,-0.21],[...e,-0.21]],0x7498a0,9.375)
      face([[...s,-0.22],[...e,-0.22],[...e,0.15],[...s,0.15]],cap)
      face([[...s,0.15],[...e,0.15],[...at(3.92,j+1),0.15],[...at(3.92,j),0.15]],j%3?stone:sandstone)
      bar(f,at(3.95,j),at(3.95,j+1),0.17,-0.31,0.27,cap)
      bar(f,at(4.06,j),at(4.06,j+1),0.083,-0.24,0.32,shadow)
    }
    // Double the number of lights in the tracery above the five lower panes.
    for (const [u,y,h] of [[0.63,11.95,15.47],[1.26,12.5,15.06],[1.88,11.94,14.5],[2.51,12.5,13.75]]) {
      const m = center+sign*u
      bar(f,[m,y],[m,h],0.067,-0.22,-0.022,cap)
    }
    for (const [u,y,v,h] of [[0.61,12,0.92,13.18],[0.92,13.18,1.35,14.05],[1.35,14.05,1.85,14.6]]) {
      bar(f,[center+sign*u,y],[center+sign*v,h],0.085,-0.21,0.02,shadow)
    }
  }
  box(10.8,12.51,-0.21,10.86,15.9,-0.005,cap)
  for (const [y,n] of [[13.33,4],[14.41,2]]) {
    for (let i=-n; i<n; i++) {
      const x=center+i*0.628
      for (const sign of [-1,1]) bar(f,[x+0.314,y+0.19],[x+0.314+sign*0.314,y],0.053,-0.21,0,cap)
    }
  }
  face([[6.99,6.45,0.43],[14.67,6.45,0.43],[13.99,6.91,-0.21],[7.67,6.91,-0.21]],0xaba9a1)
}

function portal(f,x) {
  const { box, face } = f
  box(x-1.36,1.25,-0.25,x+1.36,3.93,-0.15,wood)
  face([[x-1.36,3.93,-0.15],[x+1.36,3.93,-0.15],[x,4.58,-0.15]],shadow)
  for (let i=0; i<8; i++) {
    const l=x-1.31+i*0.33
    box(l,1.34,-0.16,l+0.296,3.62,-0.105,i%2?wood:0x432622)
    box(l,3.76,-0.16,l+0.24,3.92,-0.092,0x435158,9.375)
  }
  box(x-1.35,3.65,-0.15,x+1.35,3.77,-0.01,iron)
  for (const sign of [-1,1]) {
    const u=x+sign*0.18
    box(u-0.053,2.39,-0.12,u+0.053,2.53,0.02,0xc49651)
    for (let i=0; i<5; i++) {
      const d=0.01+i*0.129, a=x+sign*(1.39+i*0.16), y=3.91+i*0.077
      const tint=[shadow,stone,cap,sandstone,stone][i]
      box(a-0.086,1.2,-0.28,a+0.086,y,d,tint)
      bar(f,[a,y],[x,y+0.68+0.047*i],0.171,-0.27,d,tint)
    }
    const p=x+sign*2.53
    box(p-0.45,-0.42,-0.31,p+0.45,6.45,0.61,cap)
    for (let i=0; i<9; i++) {
      const y=0.51*i
      box(p-0.42,y,0.55,p+0.42,y+0.493,0.72,i%2?stone:sandstone)
    }
    box(p-0.53,4.41,0.57,p+0.53,4.6,0.83,cap)
    box(p-0.47,5.12,0.56,p+0.47,6.14,0.67,shadow)
    bar(f,[x+sign*2.13,5.25],[x,7.52],0.176,0.12,0.66,cap)
    bar(f,[x+sign*2,5.25],[x,7.35],0.058,0.45,0.69,sandstone)
    bar(f,[x+sign*0.46,6.18],[x,6.54],0.063,0.46,0.65,shadow)
  }
  box(x-2.18,1.24,-0.28,x+2.18,5.31,-0.265,stone)
  face([[x-2.09,5.27,0.44],[x+2.09,5.27,0.44],[x,7.49,0.44]],stone)
  for (let i=-3; i<=3; i++) {
    const m=x+i*0.49
    box(m-0.026,5.3,0.432,m+0.026,7.24-0.52*Math.abs(i),0.514,sandstone)
  }
  box(x-0.083,7.47,0.28,x+0.083,8.17,0.52,iron)
  box(x-0.28,7.83,0.29,x+0.28,7.95,0.51,iron)
  for (let i=0; i<8; i++) box(x-1.85,-0.28,-0.28,x+1.85,1.28-i*0.16,0.75+0.29*i,stone)
  for (const side of [-1,1]) {
    const u=x+side*1.81
    for (let i=0; i<8; i++) box(u-0.025,1.24-i*0.16,0.67+0.29*i,u+0.025,2.21-i*0.16,0.735+0.29*i,iron)
    const rail = (x,h) => [[x,2.17+h,0.67],[x,1.05+h,2.75]]
    for (const x of [u-0.04,u+0.04]) face([...rail(x,0),...rail(x,0.07).reverse()],iron)
    face([...rail(u-0.04,0.07),...rail(u+0.04,0.07).reverse()],iron)
  }
}

function base(f) {
  const { box } = f
  box(0.07,-0.48,-0.28,21.58,1.28,0.025,stone)
  box(0,5.21,-0.31,21.67,6.4,0.24,cap)
  box(0,5.15,-0.32,21.67,5.29,0.76,stone)
  box(0,5.25,0.2,21.67,5.33,0.8,shadow)
  for (let i=0; i<11; i++) {
    const x=6.43+i*0.8
    box(x-0.031,5.33,0.21,x+0.031,6.29,0.36,stone)
    if (i===10) break
    for (const s of [0,1]) bar(f,[x+s*0.8,6.02],[x+0.4,6.21],0.063,0.22,0.36,stone)
  }
  box(6.32,6.28,-0.33,15.34,6.46,0.46,shadow)
  for (const x of [7.94,10.83,13.72]) {
    box(x-0.77,2.46,-0.28,x+0.77,4.61,-0.05,stone)
    box(x-0.43,2.63,-0.06,x+0.43,4.09,0,0x42414a,9.375)
    box(x-0.83,2.45,-0.12,x+0.83,2.64,0.17,cap)
    box(x-0.82,4.44,-0.12,x+0.82,4.66,0.18,cap)
    for (const s of [-1,1]) {
      const a=x+s*0.54
      box(a-0.105,2.62,-0.07,a+0.105,4.12,0.113,sandstone)
      bar(f,[a,4.03],[x,4.3],0.145,-0.05,0.14,cap)
    }
  }
  for (const x of [3.59,18.07]) portal(f,x)
  for (let i=0; i<=64; i++) {
    const x=5.52+0.166*i
    box(x,-0.26,2.84,x+0.033,i%8?2.01:2.16,2.88,iron)
  }
  for (const y of [0.16,1.77]) box(5.51,y,2.82,16.2,y+0.05,2.9,iron)
}

export function draw(batch,{ring}) {
  const f = rowFrame(batch,ring[0],ring[1],-0.68)
  roofs(f)
  frontGable(f)
  glassWindow(f)
  base(f)
}
