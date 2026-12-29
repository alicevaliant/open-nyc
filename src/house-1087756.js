import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const stone = 0xd0baa4, high = 0xeadaca, trim = 0xdac8b5, shadow = 0x937863
const slate = 0x466c65, copper = 0x478c83, iron = 0x212734, glass = 0x455b72
const deck = 74.13, eaves = 79

function panel(f,l,y,r,h,z,color,kind=0) {
  f.face([[l,y,z],[r,y,z],[r,h,z],[l,h,z]],color,kind)
}

// Shoulder terrace follows the re-entrant wall. A much taller hip sits over
// Nassau, its ridge almost parallel to the street. See the four plane fits.
function roof(batch, ring, f) {
  const ids = ring.map(([x,z]) => batch.vertex(x*TILE/4096,deck-0.68,z*TILE/4096,0x837b74,1,5))
  batch.indices.push(...earcut(ring.flat()).map(i => ids[i]))
  const cap = [[0,0],[f.length,0],[31.0374,10.6072],[21.4414,10.2976],[21.39,12.1],[1.013,12.1]]
  const points = cap.map(([x,d]) => [x,eaves,-d])
  const ix = earcut(cap.flat())
  for (let i = 0; i < ix.length; i+=3) f.face(ix.slice(i,i+3).map(j => points[j]),0x887d73,5)
  for (let i = 0; i < cap.length; i++) {
    const a = points[i], b = points[(i+1)%cap.length]
    f.face([[a[0],deck,a[2]],[b[0],deck,b[2]],b,a],stone)
  }
  f.box(14.5,deck,-19.5,21.1,78.33,-12.14,shadow)
  f.box(21.8,deck,-21.3,27.6,77.84,-16.65,shadow)
  const a = [2.279,eaves,-1.027], b = [28.788,eaves,-1.027]
  const c = [28.788,eaves,-9.681], d = [2.279,eaves,-9.681]
  const l = [6.449,88.56,-5.292], r = [24.953,88.56,-5.292]
  f.face([a,b,r,l],slate,5)
  f.face([d,c,r,l],slate,5,0.81)
  f.face([a,l,d],slate,5,1.1)
  f.face([c,b,r],slate,5,0.92)
  f.box(l[0],88.44,-5.38,r[0],88.65,-5.21,copper)
}

// Continuous masonry beside each deep group. Window returns are shared
// vertically, with lighter spandrels laid forward of the dark sashes.
function stack(f, x, rows, bottom, top) {
  const l = x-0.65, r = x+0.65
  for (const u of [l,r]) f.face([[u,bottom,0],[u,top,0],[u,top,0.22],[u,bottom,0.22]],shadow)
  let start = bottom
  for (const [y,h] of rows) {
    panel(f,l,start,r,y,0.22,stone)
    for (const t of [y,h]) f.face([[l,t,0],[r,t,0],[r,t,0.22],[l,t,0.22]],t === h ? shadow : high)
    panel(f,l,y,r,h,0.018,iron)
    panel(f,l+0.07,y+0.06,r-0.07,h-0.08,0.04,glass,9.375)
    panel(f,l,y+1.06,r,y+1.13,0.062,iron)
    start = h
  }
  panel(f,l,start,r,top,0.22,stone)
}

function bay(f, x, tiers) {
  const rows = [[10.28,12.91],[14.33,16.35],[17,19.45],[21.62,23.67],...tiers]
  for (const u of [x-0.99,x+0.99]) {
    stack(f,u,rows,9.88,72.3)
    const p = (i,r) => [u-r*Math.cos(i*Math.PI/8),19.42+r*Math.sin(i*Math.PI/8),0.25]
    for (let i = 0; i < 8; i++) {
      f.face([[u,19.42,0.25],p(i,0.65),p(i+1,0.65)],iron)
      f.face([p(i,0.65),p(i+1,0.65),p(i+1,0.79),p(i,0.79)],high)
    }
  }
  panel(f,x-0.34,9.88,x+0.34,72.3,0.22,stone)
  f.box(x-0.26,9.9,0.22,x+0.26,19.4,0.44,high)
  for (const [l,r] of [[0,2],[4,6],[8,10]]) {
    const y = tiers[l][0]-0.17, h = tiers[r][1]+0.23
    for (const t of [x-1.97,x+1.67]) f.box(t,y,0.22,t+0.3,h,0.53,trim)
    f.box(x-2,y-0.16,0.1,x+2,y,0.57,high)
    f.box(x-2,h,0.1,x+2,h+0.18,0.57,high)
    f.box(x-0.29,h-0.4,0.22,x+0.29,h,0.5,high)
    for (const i of [l+1,r]) {
      const t = tiers[i][0]
      panel(f,x-1.65,t-0.38,x+1.65,t-0.2,0.25,shadow)
      for (let j = -4; j <= 4; j++) panel(f,x+j*0.37-0.11,t-0.43,x+j*0.37+0.11,t-0.16,0.29,high)
    }
  }
}

function gallery(f,x) {
  const p = (i,r,z) => [x-r*Math.cos(Math.PI*i/14),74.31+r*Math.sin(Math.PI*i/14),z]
  panel(f,x-1.81,73.23,x+1.81,74.31,0.06,glass,9.375)
  for (let i = 0; i < 14; i++) {
    f.face([[x,74.31,0.06],p(i,1.81,0.06),p(i+1,1.81,0.06)],glass,9.375)
    f.face([p(i,1.81,0.06),p(i+1,1.81,0.06),p(i+1,1.81,0.64),p(i,1.81,0.64)],shadow)
    f.face([p(i,1.81,0.64),p(i+1,1.81,0.64),p(i+1,2.17,0.64),p(i,2.17,0.64)],high)
  }
  for (const u of [x-0.65,x+0.65]) panel(f,u-0.065,73.23,u+0.065,75.97,0.1,iron)
  panel(f,x-0.69,74.22,x+0.69,74.34,0.11,iron)
  f.box(x-1.87,72.45,0,x+1.87,73.18,0.36,high)
  for (const t of [x-2.13,x+2.13]) {
    f.box(t-0.27,66.61,0,t+0.27,74.31,0.61,trim)
    f.box(t-0.4,73.77,0,t+0.4,74.27,0.77,high)
  }
}

function terminal(f,x) {
  f.box(x-0.36,78.96,-0.64,x+0.36,79.4,0.09,copper)
  const p = (i,j) => {
    const y = Math.PI*j/4, a = Math.PI*i/4, r = 0.6*Math.sin(y)
    return [x+r*Math.cos(a),79.91+0.6*Math.cos(y),-0.29+r*Math.sin(a)]
  }
  for (let i = 0; i < 8; i++) {
    f.face([p(i,0),p(i,1),p(i+1,1)],high)
    for (let j = 1; j < 3; j++) f.face([p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1)],trim)
    f.face([p(i,3),p(i+1,3),p(i,4)],shadow)
  }
}

function elevation(f, { axes, tiers, belts }, spruce) {
  const w = f.length
  const centers = spruce ? axes : [3.1,9,14.89,20.78,26.68]
  const start = spruce ? w - 12.142 : 0
  // No openings assumed in the hidden lowest stage.
  for (let i = 1; i < 16; i++) panel(f,0,i*0.6,w,i*0.6+0.065,0.025,shadow)
  let stop = 0
  for (const [i,x] of centers.entries()) {
    panel(f,stop,9.88,x-1.64,72.3,0.22,stone)
    bay(f,x,tiers)
    for (let j = 1; j < 17; j++) {
      const y = 9.9+j*0.6
      panel(f,stop,y,x-1.64,y+0.1,0.26,shadow)
    }
    if (!spruce || i >= 3) gallery(f,x)
    stop = x+1.64
  }
  panel(f,stop,9.88,w,72.3,0.22,stone)
  for (const x of [0,w]) f.face([[x,9.88,0],[x,72.3,0],[x,72.3,0.22],[x,9.88,0.22]],stone)
  for (const y of belts) f.box(-0.17,y-0.15,0,w+0.17,y+0.11,0.56,trim)
  f.box(-0.36,66.24,-0.12,w+0.36,66.62,0.88,high)
  for (let x = 0.32; x < w; x+=0.56) panel(f,x-0.15,65.89,x+0.15,66.24,0.61,shadow)
  f.box(start,77.61,0,w,78.14,0.47,high)
  f.box(start,78.14,-0.15,w,79.09,0.59,copper)
  terminal(f,start+0.17)
  if (!spruce) terminal(f,w-0.24)
  else f.box(0,73.03,0,start,74.2,0.41,high)
}

export function draw(batch,{ ring, fit }) {
  const frame = i => rowFrame(batch,ring[i],ring[(i+1)%ring.length],-0.68)
  const nassau = frame(0)
  roof(batch,ring,nassau)
  for (let i = 0; i < ring.length; i++) {
    const f = frame(i)
    panel(f,0,-0.6,f.length,deck,0,i === 0 || i === 7 ? stone : shadow)
  }
  elevation(nassau,fit,false)
  elevation(frame(7),fit,true)
}
