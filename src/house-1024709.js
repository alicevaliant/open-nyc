import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const stucco = 0xceb9a7, trim = 0xe3d0b7, base = 0xae9480, shadow = 0x806958
const grille = 0x3e4944, verdigris = 0x54736c, bronze = 0x9d8b6f, edge = 0xc2ae89

function massing(f, { ring, fit }) {
  const { face, box, length: w } = f
  const [a,b] = ring, unit = TILE / 4096
  const u = (b[0]-a[0])*unit/w, v = (b[1]-a[1])*unit/w
  function local([x,z]) {
    const dx = (x-a[0])*unit, dz = (z-a[1])*unit
    return [dx*u+dz*v, dx*v-dz*u]
  }
  const [lx,ld] = local(ring[3]), [rx,rd] = local(ring[2])
  function point(x,d,h) {
    const depth = d === 31 ? ld+(rd-ld)*x/w : d
    if (x===0) return [lx*depth/ld,h,-depth]
    if (x===w) return [w+(rx-w)*depth/rd,h,-depth]
    return [x,h,-depth]
  }
  // Abutting patches, not a full slab underneath the lowered well and rear apron.
  const xs = [0,9.32,14.4,20.1,22.9,24.54,w], ds = [0,7.5,20.83,27.43,31]
  for (const [j,row] of fit.levels.entries()) for (const [i,h] of row.entries()) {
    const l = xs[i], r = xs[i+1], n = ds[j], d = ds[j+1]
    const top = [point(l,n,h),point(r,n,h),point(r,d,h),point(l,d,h)]
    face(top,0x817771,5)
    const adjacent = [fit.levels[j-1]?.[i],row[i+1],fit.levels[j+1]?.[i],row[i-1]]
    adjacent.forEach((height,k) => {
      if (j===0 && k===0) return // Street wall is drawn separately.
      const [x,,z] = top[k], [X,,Z] = top[(k+1)%4], lower = height ?? -0.57
      if (h>lower) face([[x,lower,z],[X,lower,Z],[X,h,Z],[x,h,z]],0x947262)
    })
  }
  for (const [l,r,n,d,y,h] of fit.raised) {
    box(l,y,-d,r,h-0.115,-n,0x997e6a)
    box(l-0.04,h-0.115,-d-0.04,r+0.04,h,-n+0.04,0x786f66,5)
  }
  // Narrow upstand in front of the two roof levels.
  box(0,21.56,-0.54,9.32,24,-0.02,stucco)
  box(9.32,22.67,-0.54,w,24,-0.02,stucco)
}

function panel({face},l,b,r,t,z,c,k=0) {
  face([[l,b,z],[r,b,z],[r,t,z],[l,t,z]],c,k)
}

function attic(f,lights) {
  const { face, box, length:w } = f
  panel(f,0,6,w,24,0,stucco)
  for (const s of [-1,1]) {
    const x = s<0 ? 0 : w
    for (let i=0;i<16;i++) {
      const width = i%2 ? 1.33 : 0.86, y=6.06+i*1.032
      box(x-(s>0?width:0),y,-0.03,x+(s>0?0:width),y+0.951,0.106, i%2 ? 0xc1ab96 : trim)
    }
  }
  for (const [i,x] of lights.entries()) {
    box(x-0.879,19.856,0,x+0.879,22.012,0.116,base)
    panel(f,x-0.724,19.96,x+0.724,21.92,0.133,grille)
    panel(f,x-0.633,20.047,x+0.633,21.817,0.153,0x526067,9.375)
    box(x-0.043,19.96,0.142,x+0.043,21.92,0.189,bronze)
    for (const y of [20.69,21.34]) panel(f,x-0.67,y,x+0.67,y+0.056,0.179,bronze)
    if (i%2===0) {
      box(x-0.986,21.94,0,x+0.986,22.128,0.314,trim)
      box(x-0.962,19.76,0,x+0.962,19.89,0.232,trim)
      for (const s of [-1,1]) box(x+s*0.61-0.128,19.486,0,x+s*0.61+0.128,19.76,0.16,base)
    }
  }
  for (const x of [7.1,29.86]) {
    const p = (i,r,z) => [x+r*Math.cos(i*Math.PI/16),20.94+r*Math.sin(i*Math.PI/16),z]
    for (let i=0;i<32;i++) {
      face([p(i,0,0.046),p(i,0.832,0.046),p(i+1,0.832,0.046)],0x354750,9.375)
      for (const [r,R,z,c] of [[0.83,0.913,0.141,shadow],[0.913,1.073,0.199,base],[1.073,1.127,0.241,trim]])
        face([p(i,r,z),p(i,R,z),p(i+1,R,z),p(i+1,r,z)],c)
      face([p(i,1.127,0),p(i+1,1.127,0),p(i+1,1.127,0.241),p(i,1.127,0.241)],base)
    }
    box(x-0.043,20.09,0.045,x+0.043,21.79,0.103,bronze)
    box(x-0.84,20.9,0.046,x+0.84,20.98,0.11,bronze)
  }
  box(0,22.419,-0.016,w,22.565,0.18,trim)
  box(0,22.565,-0.016,w,23.578,0.051,base)
  box(0,23.578,-0.016,w,23.79,0.192,trim)
  box(0,23.79,-0.018,w,24,0.381,base)
  for (let j=0;j<30;j++) {
    const x=w*(j+0.5)/30
    panel(f,x-0.47,22.668,x+0.47,23.487,0.084,shadow)
    box(x-0.405,22.718,0.06,x+0.405,23.433,0.122,stucco)
    face([[x,22.805,0.145],[x+0.249,23.073,0.145],[x,23.341,0.145],[x-0.249,23.073,0.145]],base)
  }
}

function lattice({face},l,r,b,t,z,n) {
  const step = (r-l)/n
  for (let j=0; j<n; j++) for (const s of [-1,1]) {
    const a=l+(j+0.5)*step, x=a-s*step*0.48, X=a+s*step*0.48
    face([[x-0.028,b,z],[x+0.028,b,z],[X+0.028,t,z],[X-0.028,t,z]], bronze)
  }
}

function balcony(f) {
  const {face,box} = f
  box(13.09,5.114,0,24.91,6.14,2.35,trim)
  box(13.03,6.06,0,24.97,6.22,2.44,base)
  box(13.08,13.027,0,24.92,13.84,2.35,grille)
  box(13.02,13.84,-0.025,24.98,13.97,2.434,bronze,5)
  for (let j=0;j<4;j++) {
    const x=13.1+j*11.8/3
    box(x-0.206,6.2,2.03,x+0.206,13.05,2.387,verdigris)
    for(const dx of [-0.136,0,0.136])
      box(x+dx-0.024,6.37,2.374,x+dx+0.024,12.76,2.441,bronze)
    for (const y of [6.22,12.77]) box(x-0.288,y,1.93,x+0.288,y+0.251,2.527,verdigris)
    for (const [y,r,h] of [[13.97,0.134,0.136],[14.106,0.056,0.399],[14.505,0.088,0.095],[14.6,0.033,0.165]])
      box(x-r,y,2.204-r,x+r,y+h,2.204+r,grille)
  }
  for (let j=0;j<3;j++) {
    const x=13.1+(j+0.5)*11.8/3
    const p = (i,r,z) => [x+r*Math.cos(i*Math.PI/24),11.059+r*Math.sin(i*Math.PI/24),z]
    for (let i=0;i<24;i++) {
      const a=p(i,1.769,2.329),b=p(i+1,1.769,2.329)
      face([b,a,[a[0],13.025,a[2]],[b[0],13.025,b[2]]],grille)
      for (const [r,R,z,c] of [[1.538,1.588,2.353,grille],[1.588,1.689,2.408,edge],[1.689,1.776,2.367,bronze]])
        face([p(i,r,z),p(i,R,z),p(i+1,R,z),p(i+1,r,z)],c)
      face([p(i,1.538,2.034),p(i+1,1.538,2.034),p(i+1,1.538,2.353),p(i,1.538,2.353)],grille)
    }
    for (let i=1;i<12;i++) face([p(i*2-0.32,0.357,2.244),p(i*2-0.1,1.55,2.244),
      p(i*2+0.1,1.55,2.244),p(i*2+0.32,0.357,2.244)], bronze)
    for (let i=0;i<12;i++) face([p(i*2,0.29,2.25),p(i*2,0.38,2.25),
      p(i*2+2,0.38,2.25),p(i*2+2,0.29,2.25)],edge)
    box(x-1.79,11.001,2.09,x+1.79,11.108,2.358,bronze)
    for (const s of [-1,1]) {
      const a=x+s*1.651
      box(a-0.11,6.185,2.045,a+0.11,11.07,2.382,bronze)
      box(x+s*1.02-0.206,5.473,2.346,x+s*1.02+0.206,5.96,2.402,base)
    }
    for (const y of [6.365,9.12,9.56,10.082,10.534,13.029,13.728])
      box(x-1.83,y,2.089,x+1.83,y+0.073,2.391,grille)
    for (let k=-7;k<=7;k++) {
      const a=x+k*0.203
      box(a-0.022,6.37,2.21,a+0.022,10.99,2.27,grille)
    }
    lattice(f,x-1.556,x+1.556,9.18,9.548,2.351,9)
    lattice(f,x-1.556,x+1.556,9.62,10.083,2.351,9)
    lattice(f,x-1.762,x+1.762,13.197,13.685,2.368,10)
  }
  // Side grilles are visible in the oblique street photograph.
  for (const x of [13.1,24.9]) {
    for (let k=0;k<10;k++) {
      const z=0.059+k*0.219
      box(x-0.026,6.22,z,x+0.026,13.031,z+0.046,grille)
    }
    for (const y of [6.36,9.135,9.596,10.091,10.58,11.003,12.73])
      box(x-0.108,y,0,x+0.108,y+0.091,2.061,bronze)
  }
}

function baseWall(f) {
  const { length:w, box } = f
  panel(f,0,-0.57,w,6,0,base)
  panel(f,0,0,1.89,2.9,0.031,shadow)
  panel(f,0.109,0,1.774,2.748,0.048,0x59463c)
  box(0,5.842,0,w,6.033,0.155,trim)
  box(0,0,0,11.12,0.279,0.136,shadow)
  // The recessed side opening and the masonry frame remain without the tenant artwork.
  panel(f,2.78,1.4,9.55,4.63,0.033,shadow)
  panel(f,2.91,1.53,9.42,4.5,0.072,0x998675)
  box(2.643,1.31,0,9.69,1.448,0.233,trim)
  box(2.643,4.583,0,9.69,4.721,0.196,trim)
  for (const x of [2.69,9.48]) box(x,1.396,0,x+0.145,4.595,0.152,base)
  panel(f,10.032,0,11.338,2.985,0.033,shadow)
  panel(f,10.132,0,11.238,2.845,0.069,0x403b35)
  // The projecting hood has no posters, show titles or rooftop lettering.
  box(11.62,3.426,-0.013,w,4.072,4.065,grille)
  for (const y of [3.432,3.967]) box(11.58,y,-0.024,w,y+0.108,4.132,bronze)
  for (let i=0; i<31; i++) {
    const x=11.76+i*0.834
    panel(f,x,3.622,x+0.622,3.888,4.089,0x81705a)
  }
  for (let i=0; i<38; i++) {
    const x=13.12+i*0.31
    box(x,4.072,0,x+0.29,5.11,1.955,i%2 ? verdigris : grille)
  }
  // Only the middle door bank is legible below the awning.
  for (let i=0;i<3;i++) {
    const x=13.1+(i+0.5)*11.8/3
    panel(f,x-1.66,0,x+1.66,3.416,0.031,grille)
    panel(f,x-1.56,2.339,x+1.56,3.358,0.074,0xa9a48f,9.375)
    for (let j=-1;j<=1;j++) {
      const a=x+j*1.06
      panel(f,a-0.464,0.133,a+0.464,2.199,0.061,0x544336)
      panel(f,a-0.379,0.456,a+0.379,2.084,0.077,0x433c36,9.375)
      box(a-0.394,0.927,0.071,a+0.394,0.98,0.167,bronze)
    }
    for (const s of [-1,1]) {
      const a=x+s*1.794
      box(a-0.139,0,0,a+0.139,3.426,0.237,trim)
    }
  }
}

export function draw(m, spec) {
  const f = rowFrame(m,spec.ring[0],spec.ring[1],-0.68)
  massing(f,spec)
  attic(f,spec.front.lights)
  baseWall(f)
  balcony(f)
}
