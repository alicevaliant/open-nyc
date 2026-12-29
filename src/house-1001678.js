import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const concrete = 0x9a8c81, flank = 0x877e76, returnWall = 0x776f68
const sill = 0xb1a89c, seam = 0x80736d, roof = 0x6b6b69
const glass = 0x404b56, shadow = 0x292929, sash = 0x363636

// x follows the first ribbon face; depth positive into the building.
function mass(f, path, bottom, top, color) {
  const cap = path.map(([x,d]) => [x,top,-d])
  const ids = earcut(path.flat())
  for (let i = 0; i < ids.length; i += 3) {
    f.face(ids.slice(i,i+3).map(j => cap[j]), roof)
  }
  for (let i = 0; i < path.length; i++) {
    const a = cap[i], b = cap[(i+1)%path.length]
    const light = 0.91 + 0.09*(b[0]-a[0])/Math.hypot(b[0]-a[0],b[2]-a[2])
    f.face([a,b,[b[0],bottom,b[2]],[a[0],bottom,a[2]]],color,0,light)
  }
}

function panel(f,l,y,r,h,z,color,kind = 0) {
  f.face([[l,y,z],[r,y,z],[r,h,z],[l,h,z]],color,kind)
}

function joints(f,h,color) {
  const w = f.length
  for (let i = 1; i < w; i++) panel(f,i-0.012,0,i+0.012,h,0.016,color)
  for (let y = 1; y < h; y++) panel(f,0,y-0.012,w,y+0.012,0.019,color)
}

// Four chamfered cheeks around each punched window, including the
// ones in the two oblique facets alongside the projecting spine.
function cut(f,x,y,w,h,split) {
  const a = x-w/2, b = x+w/2, l = y-h/2, t = y+h/2
  const edge = Math.min(w/8,0.18), z = 0.21
  panel(f,a,l,b,t,0.038,shadow)
  panel(f,a+0.075,l+0.065,b-0.075,t-0.065,0.052,glass,9.375)
  if (split) panel(f,x-0.061,l,x+0.061,t,0.075,sash)
  f.face([[a,l,0.04],[a,t,0.04],[a-edge,t+edge,z],[a-edge,l-edge,z]],returnWall)
  f.face([[b,l,0.04],[b,t,0.04],[b+edge,t+edge,z],[b+edge,l-edge,z]],seam)
  f.face([[a,t,0.04],[b,t,0.04],[b+edge,t+edge,z],[a-edge,t+edge,z]],shadow)
  f.face([[a,l,0.04],[b,l,0.04],[b+edge,l-edge,z],[a-edge,l-edge,z]],sill)
  f.box(a-edge,l-edge-0.055,0,b+edge,l-edge,z,sill)
}

function strip(f,x,y,w,h,n,color) {
  const a = x-w/2, b = x+w/2, l = y-h/2, t = y+h/2
  panel(f,a,l,b,t,0.034,shadow)
  for (let i = 0; i < n; i++) {
    const m = a+i*w/n
    panel(f,m+0.04,l+0.09,m+w/n-0.04,t-0.085,0.059,color,9.375)
  }
  f.box(a-0.05,t,0,b+0.05,t+0.08,0.135,seam)
  f.box(a-0.05,l-0.08,0,b+0.05,l,0.16,sill)
}

function louver(f,x,y,w,h) {
  const n = Math.ceil(w/0.19)
  panel(f,x-w/2,y-h/2,x+w/2,y+h/2,0.043,shadow)
  for (let i = 0; i < n; i++) {
    const a = x-w/2 + i*w/n
    panel(f,a,y-h/2,a+0.05,y+h/2,0.081,0x575653)
  }
  f.box(x-w/2,y-h/2-0.12,0,x+w/2,y-h/2,0.22,sill)
}

function ribbons(f) {
  joints(f,45.2,seam)
  for (const y of [38.25,32.85,27.27,21.69,11.4,7.58,3.88]) {
    strip(f,4.59,y,7.22,1.18,5,glass)
  }
  louver(f,4.59,14.69,7.22,2.31)
  f.box(0.94,-1,0,8.32,3.21,0.08,flank)
  panel(f,2.75,0,7.3,2.79,0.102,shadow)
  for (let i = 0; i < 4; i++) {
    const x = 2.93 + i*1.06
    panel(f,x,0.15,x+0.95,2.56,0.13,glass,9.375)
  }
  for (const x of [4.97,7.52]) f.box(x-0.07,0,1.11,x+0.07,2.45,1.25,sash)
  for (const x of [4.72,7.77]) {
    f.face([[x,2.52,0.1],[6.25,3.09,0.1],[6.25,3.09,1.54],[x,2.52,1.54]],roof)
    f.face([[x,2.52,1.54],[6.25,3.09,1.54],[6.25,2.52,1.54]],flank)
  }
  f.box(4.68,2.39,0,7.83,2.52,1.57,sash)
}

export function draw(batch, { ring }) {
  const [a,b] = ring, scale = TILE/4096/Math.hypot(b[0]-a[0],b[1]-a[1])
  const u = scale*(b[0]-a[0]), v = scale*(b[1]-a[1])
  const p = ring.map(([x,z]) => [(x-a[0])*u+(z-a[1])*v, (x-a[0])*v-(z-a[1])*u])
  const edge = i => rowFrame(batch,ring[i],ring[(i+1)%ring.length],-0.68)
  const f = edge(0)
  // The shallow faceted bay starts above the base; the court and the
  // small north return do not rise with the main wings.
  mass(f,[...p.slice(0,4),...p.slice(6)],-1.35,5.3,flank)
  mass(f,p,5.3,13.67,concrete)
  f.face([3,4,5,6].map(i => [p[i][0],5.3,-p[i][1]]),seam)
  mass(f,[...p.slice(0,18),...p.slice(23,30),[12.75,14.25],[-0.9,27.42],
    ...p.slice(30,46),[-15.6,33.4],[-24.3,33.4],[-24.3,23.75],
    [-22.85,21.75],[-15.02,21.75],...p.slice(62)],
    13.67,38.2,concrete)
  mass(f,[...p.slice(62),p[0],p[1],[22.4,0.72],[22.4,13.4],[12.5,13.4],
    [-2,27.1],[-2,36.7],[-14.6,36.7],[-14.6,20.9]],38.2,39.68,flank)
  mass(f,[...p.slice(62),p[0],p[1],[9.55,0.88],[1,0.88],[-13.8,15.12]],
    39.68,45.2,concrete)
  f.box(-5,39.68,-13.6,5.3,45.2,-7.2,returnWall)

  ribbons(f)
  for (const i of [2,4,6,10]) joints(edge(i),38.2,seam)
  for (const i of [3,5]) {
    const wall = edge(i)
    for (const y of [34.92,32.08,29.49,26.88,24.28,21.65,18.87,16.16,10.45,7.02]) {
      cut(wall,wall.length/2,y,0.96,1.86,false)
    }
  }
  f.box(14.37,-0.8,8.56,17.23,3.49,8.78,seam)
  panel(f,14.54,0.32,17.05,3.29,8.8,shadow)
  for (let i = 0; i < 3; i++) {
    const x = 14.61 + 0.815*i
    panel(f,x,0.43,x+0.72,3.21,8.82,glass,9.375)
  }
  const right = edge(10)
  for (const x of [2.87,7.53]) {
    for (const y of [34.55,31.86,29.27,26.52,23.8,21.1,18.49,15.84,10.63,7.13,2.96]) {
      cut(right,x,y,1.45,1.48,true)
    }
  }
  // The single stack is set back from the stepped lower wing, not
  // carried straight up from the edge of the mapped podium.
  const point = x => [a[0]+(x*u+21.75*v)/(u*u+v*v),
    a[1]+(x*v-21.75*u)/(u*u+v*v)]
  const west = rowFrame(batch,point(-22.85),point(-15.02),-0.68)
  for (const y of [34.55,31.86,29.27,26.52,23.8,21.1,18.49,15.84]) {
    cut(west,2.86,y,1.48,1.49,true)
  }
  // Two sawtooth ribbons return down the long, oblique side.
  for (const i of [66,71]) {
    const wall = edge(i), w = wall.length, turn = edge(i+1)
    joints(wall,45.2,seam)
    for (const y of [38.25,35.61,32.85,30.08,27.27,24.43,21.69,18.95]) {
      strip(wall,w/2,y,w-0.12,1.13,5,0x64707b)
      strip(turn,turn.length/2,y,turn.length-0.08,1.13,1,glass)
    }
    louver(wall,w/2,14.69,w-0.12,2.31)
    for (const y of [11.4,7.58]) strip(wall,w/2,y,w-0.16,1.05,5,glass)
  }
  for (const i of [51,56,61]) {
    const wall = edge(i)
    for (const y of [7.58,11.4]) strip(wall,wall.length/2,y,wall.length-0.16,1.04,3,glass)
  }
}
