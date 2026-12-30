import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const brick = 0xc7ae8c, cream = 0xe5d5b9, cap = 0xeedfc9, limestone = 0xd5c3a7
const shadow = 0x755d49, rail = 0x554738, metal = 0x756958, graphite = 0x2b2d2e
const bays = [2.96,5.62,7.97,11.21,13.84,16.65,19.38,22.83,25.08,27.84]
const rows = Array.from({ length: 12 }, (_, i) => 10.48 + 3.01*i)

// Map one pierced wall to either the street or the west return. X on the
// return measures depth from 86th Street; the reveals turn with the plane.
function elevation(f, side, z, color, outer, lights) {
  const toWorld = ([x, y, d]) => side ? [f.length + z + d, y, -x] : [x, y, z + d]
  const face = (p, c, kind = 0) => f.face(p.map(toWorld), c, kind)
  function pane(l, y, r, h, depth, c, kind = 0) {
    face([[l,y,depth],[r,y,depth],[r,h,depth],[l,h,depth]], c, kind)
  }
  const pts = outer.slice(), cuts = []
  for (const [x, y, width, height, divisions, style] of lights) {
    const l = x-width/2, r = x+width/2, b = y-height/2, t = y+height/2
    const depth = style === 'entry' ? -0.82 : style === 'base' ? -0.32 : -0.235
    const contour = [[l,b],[l,t],[r,t],[r,b]]
    cuts.push(pts.length)
    pts.push(...contour)
    for (let i=0; i<4; i++) {
      const p = contour[i], q = contour[(i+1)%4]
      face([[...p,0],[...q,0],[...q,depth],[...p,depth]], [shadow,graphite,metal,cream][i])
    }
    const glass = style ? 0x253135 : side ? 0x809aa9 : width > 2 ? 0x638296 : 0x455962
    pane(l,b,r,t,depth,glass,style ? 9.25 : 9.375)
    for (let j=1;j<divisions;j++) {
      const m = l+j*width/divisions
      pane(m-0.029,b,m+0.029,t,depth+0.038,style ? rail : metal)
    }
    if (divisions === 1 || style) {
      const split = style ? t-height*0.24 : y-0.14
      pane(l,split-0.036,r,split+0.036,depth+0.043,style ? rail : graphite)
    }
    pane(l,b,r,b+0.058,depth+0.05,metal)
    pane(l,t-0.067,r,t,depth+0.05,graphite)
  }
  const tri = earcut(pts.flat(), cuts)
  for (let i=0;i<tri.length;i+=3) face(tri.slice(i,i+3).map(j => [...pts[j],0]),color)
}

function street(f) {
  const {length: w, box, face} = f
  const base = [], main = []
  for (const [i,x] of bays.entries()) {
    base.push([x,6.98,1.21,1.98,1,'base'])
    if (i !== 4 && i !== 5) base.push([x,2.64,1.32,3.83,2,'base'])
    const outside = i === 0 || i === 9
    for (const [j,y] of rows.entries()) {
      const wide = outside && j >= 3
      main.push([x,y,wide ? 2.22 : 1.31,1.81,wide ? 2 : 1])
    }
    if (i >= 3 && i <= 6) {
      const n = i === 3 || i === 6 ? 2 : 4
      for (let j=0;j<n;j++) main.push([x,46.61+3.02*j,1.29,1.72,1])
    }
  }
  base.push([15.24,2.26,3.75,4.28,4,'entry'])
  elevation(f,false,0,limestone,[[0,-1],[w,-1],[w,8.58],[0,8.58]],base)
  elevation(f,false,0,brick,[[0,8.58],[w,8.58],[w,45.92],[21.48,45.92],[21.48,51.96],
    [18.73,51.96],[18.73,58.16],[11.76,58.16],[11.76,51.96],[9,51.96],[9,45.92],[0,45.92]],main)
  // Fine joints stop at the actual reveals and trim. The base has a strong
  // continuous drip line with a narrow row of brackets beneath.
  for (let y=0.18;y<8.28;y+=0.49) {
    let start = 0
    const cut = base.filter(([,h,,depth]) => Math.abs(y-h) < depth/2+0.02).sort(([a],[b]) => a-b)
    for (const [x,,width] of [...cut,[w,0,0]]) {
      const end = x-width/2
      face([[start,y,0.012],[end,y,0.012],[end,y+0.022,0.012],[start,y+0.022,0.012]],0x998670)
      start = x+width/2
    }
  }
  for (const [y,h,d,c] of [[8.12,8.22,0.12,cream],[8.36,8.45,0.22,shadow],[8.45,8.61,0.32,cream],[8.61,8.68,0.36,cap]]) {
    box(0,y,-0.08,w,h,d,c)
  }
  for (let x=0.12;x<w-0.12;x+=0.375) box(x-0.087,8.21,0,x+0.087,8.36,0.18,cream)
  for (const x of [13.16,17.32]) box(x-0.199,0,0,x+0.199,4.65,0.24,cream)
  box(12.91,4.42,-0.02,17.57,4.75,0.31,cream)
  box(12.68,4.75,-0.03,17.8,4.93,0.53,cap)
  box(13.3,3.94,-0.68,17.18,4.16,1.48,graphite)
  for (const [x,dir] of [[12.76,-1],[17.72,1]]) {
    box(x+dir*0.26,2.45,0,x+dir*0.26+0.25,3.37,0.22,rail)
  }
  face([[12.76,4.93,0.25],[17.72,4.93,0.25],[15.24,5.86,0.25]],cream)
  face([[13.46,5.07,0.26],[17.02,5.07,0.26],[15.24,5.65,0.26]],limestone)
  // The paired corbelled ledges are not continuous balconies.
  for (const [l,r,y] of [[2.08,8.6,27.51],[21.85,28.65,27.51],[12.21,18.16,30.51],[12.21,18.16,33.44],[4.47,8.81,39.51],[21.54,25.93,39.51]]) {
    box(l,y-0.16,0,r,y,0.59,cream)
    box(l-0.06,y,0,r+0.06,y+0.085,0.64,cap)
    for (let x=l+0.33;x<r-0.1;x+=1.1) {
      box(x-0.14,y-0.41,0,x+0.14,y-0.16,0.44,limestone)
      box(x-0.085,y-0.59,0,x+0.085,y-0.41,0.28,cream)
    }
    if (y !== 27.51) continue
    box(l,28.26,0.52,r,28.32,0.58,rail)
    for (let x=l;x<=r;x+=0.215) face([[x,27.59,0.56],[x+0.028,27.59,0.56],[x+0.028,28.26,0.56],[x,28.26,0.56]],rail)
  }
}

function tower(f, ring) {
  const {length: w, box, face} = f
  const west = []
  for (const [x,width,n] of [[2.36,3.18,4],[6.12,2.34,3],[8.96,0.93,1],[11.62,2.12,3]]) {
    for (const y of rows.slice(5)) west.push([x,y,width,1.83,n])
  }
  for (const [x,width,n] of [[4.69,1.58,2],[8.02,2.87,3],[11.82,1.18,1]]) {
    for (let j=0;j<4;j++) west.push([x,46.65+j*3.04,width,1.79,n])
  }
  for (let j=0;j<3;j++) west.push([9.6,60.33+j*2.91,3.54,1.82,3])
  elevation(f,true,0,0xd1bb9b,[[0,-1],[13.24,-1],[13.24,67.34],[6.2,67.34],
    [6.2,58.91],[3.1,58.91],[3.1,45.92],[0,45.92]],west)

  // Front steps extend back to the next shoulder, not to the rear lot line.
  function slab(l,r,front,back,b,h,sideWall = true) {
    face([[l,h,-front],[r,h,-front],[r,h,-back],[l,h,-back]],0x81786d)
    face([[l,b,-back],[l,b,-front],[l,h,-front],[l,h,-back]],brick,0,0.78)
    if (sideWall) face([[r,b,-front],[r,b,-back],[r,h,-back],[r,h,-front]],brick)
    face([[r,b,-back],[l,b,-back],[l,h,-back],[r,h,-back]],brick,0,0.83)
  }
  slab(0,w,0,3.1,-1,45.92,false)
  slab(9,21.48,0,3.1,45.92,51.96)
  slab(11.76,18.73,0,3.1,51.96,58.16)
  slab(0,w,3.1,6.2,-1,58.91,false)
  slab(9.95,20.42,3.1,6.2,58.91,67.34)
  slab(0,w,6.2,13.24,-1,67.34,false)
  for (const [d,l,r,b,h,axes] of [[3.1,0,9,45.92,58.91,bays.slice(0,3)],
    [3.1,21.48,w,45.92,58.91,bays.slice(-3)], [3.1,9,11.76,51.96,58.91,[10.54]],
    [3.1,18.73,21.48,51.96,58.91,[19.97]], [3.1,11.76,18.73,58.16,58.91,[]],
    [3.1,9.95,20.42,58.91,67.34,[11.43,13.92,16.53,18.94]],
    [6.2,0,9.95,58.91,67.34,bays.slice(0,3)], [6.2,20.42,w,58.91,67.34,bays.slice(-3)]]) {
    const lights = []
    for (const x of axes) {
      const outer = x === bays[0] || x === bays[9]
      const levels = b < 58 ? [47.62,50.56,53.5,56.44] : [60.35,63.08,65.81]
      for (const y of levels) if (y-0.85>b) lights.push([x,y,outer ? 2.15 : 1.29,1.7,outer ? 2 : 1])
    }
    elevation(f,false,-d,brick,[[l,b],[r,b],[r,h],[l,h]],lights)
    if (axes.length) box(l,h,-d-0.18,r,h+0.12,-d+0.07,cream)
  }
  for (const [l,r,h] of [[0,9,45.92],[21.48,w,45.92],[9,11.76,51.96],[18.73,21.48,51.96],[11.76,18.73,58.16]]) {
    box(l,h,-0.34,r,h+0.13,0.05,cream)
    box(l,h+0.49,-0.16,r,h+0.55,-0.11,rail)
    for (let x=l+0.15;x<r;x+=0.32) face([[x,h,-0.135],[x+0.032,h,-0.135],[x+0.032,h+0.49,-0.135],[x,h+0.49,-0.135]],rail)
  }
  // The rear is stepped in the scan. A low notched plinth follows the full
  // map outline; a narrower bar and two wings rise from it, leaving the slot.
  const [[x,z],[u,v]] = ring, dx=u-x, dz=v-z
  const scale = TILE/(4096*Math.hypot(dx,dz))
  const rear = [[0,-13.24],[w,-13.24], ...ring.slice(2).map(([i,j]) =>
    [scale*((i-x)*dx+(j-z)*dz),scale*((j-z)*dx-(i-x)*dz)])]
  const tri = earcut(rear.flat())
  for (let i=0;i<tri.length;i+=3) face(tri.slice(i,i+3).map(j => [rear[j][0],3.17,rear[j][1]]),0x81786d)
  for (let i=1;i<rear.length;i++) {
    const [a,b] = rear[i], [c,d] = rear[(i+1)%rear.length]
    face([[a,-1,b],[c,-1,d],[c,3.17,d],[a,3.17,b]],limestone)
  }
  for (const [l,r,h] of [[3.34,13.88,19.06],[16.86,27.77,20.94]]) {
    box(l,3.16,-24.18,r,36.8,-13.24,brick)
    box(l === 16.86 ? 17.23 : l,3.16,-27.21,r === 13.88 ? 12.3 : r,h,-24.18,brick)
  }
  box(13.88,3.16,-24.18,16.86,6.06,-21.24,limestone)
  box(4.83,3.16,-21.24,25.72,55.36,-13.24,brick)
  box(6.05,55.36,-21.03,24.91,58.8,-13.24,brick)
  box(6.05,58.8,-19.53,24.91,67.34,-13.24,brick)
  box(10.22,67.34,-14.26,20.41,74.53,-8.15,limestone)
  box(12.68,67.34,-17.89,18.52,74.34,-14.26,brick)
  box(12.45,74.53,-13.92,18.71,79.72,-8.42,cream)
  for (const x of [13.38,15.58,17.78]) {
    face([[x-0.47,76.5,-8.39],[x+0.47,76.5,-8.39],[x+0.47,78.41,-8.39],[x-0.47,78.41,-8.39]],shadow)
  }
}

export function draw(batch, {ring}) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  street(f)
  tower(f,ring)
}
