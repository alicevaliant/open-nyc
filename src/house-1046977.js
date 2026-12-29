import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const brick = 0x735449, shadow = 0x4a3530, lintel = 0x916e5d
const limestone = 0xbfae96, pale = 0xd9c9b1, reveal = 0x785f51, steel = 0x302e2d
const glass = 0x475360, slate = 0x606066

function panel({face},l,b,r,t,z,c,kind=0) {
  face([[l,b,z],[r,b,z],[r,t,z],[l,t,z]],c,kind)
}

// The front and the adjoining long north elevation meet at the corner.
function roof(f,ring) {
  const {face,box} = f
  const [[a,b],[c,d]] = ring
  const s = TILE/4096/Math.hypot(c-a,d-b)
  const outline = ring.map(([x,z])=> [((x-a)*(c-a)+(z-b)*(d-b))*s,((z-b)*(c-a)-(x-a)*(d-b))*s])
  const points = outline.map(([x,z])=>[x,47.24,z])
  const indices = earcut(outline.flat())
  for(let i=0;i<indices.length;i+=3) face(indices.slice(i,i+3).map(j=>points[j]),slate,5)
  for(let i=2;i<points.length;i++) {
    const a=points[i], b=points[(i+1)%points.length]
    face([[a[0],-0.65,a[2]],[b[0],-0.65,b[2]],b,a],brick,0,0.74)
  }
  // Scan sections narrow the high deck at the light court and the rear wing.
  for (const [l,r,d,b,h] of [
    [0.6,11.82,1,14.42,51.02],[5.25,12.38,14.42,27.64,50.85],
    [12.38,15.12,13.15,25.2,49.88],[-10.8,12.41,27.64,35.4,50.73],
    [0.6,12.41,35.4,39.6,50.73],[-6.3,-1.7,27.64,29.7,52.2],
  ]) {
    box(l,47.06,-b,r,h-0.18,-d,brick)
    box(l-0.04,h-0.18,-b-0.04,r+0.04,h,-d+0.04,slate,5)
  }
  box(3.62,50,-10.97,10.16,56.87,-4.64,brick)
  box(3.48,56.87,-11.12,10.31,57.24,-4.5,limestone)
  box(3.58,57.24,-10.97,10.18,58.18,-4.62,brick)
  box(5.7,58.18,-9.15,9.04,58.99,-5.81,slate,5)
  for(const x of [3.84,5.47,8.35,9.93]) {
    box(x-0.14,51,-4.67,x+0.14,56.85,-4.47,limestone)
    panel(f,x-0.27,57.35,x+0.27,58.05,-4.58,pale)
  }
  panel(f,6.19,51.1,7.72,55.14,-4.59,glass,9.25)
  box(6,55.14,-4.7,7.93,55.42,-4.34,limestone)
}

// Floor pairs are sill and head above local grade.
const openings = [
  [2.98,5.1],[6.46,8.66],[9.95,12.18],[13.86,15.66],
  [17.06,18.98],[20.24,22.16],[23.42,25.34],[26.6,28.52],
  [29.78,31.7],[32.96,34.88],[36.14,38.06],[39.32,41.24],
  [42.5,44.17],[45.01,46.69],
]
const park = [2.65,4.13,6.66,8.09,9.57,12.03,13.51]
// Beyond the central opening the shaded, foreshortened rhythm is approximate.
const north = [1.86,3.34,6.32,8.42,10.46,12.51,14.56,16.61,19.51,21.28,
  23.05,25.95,28,30.05,32.1,34.14,36.24,39.22,40.7]

function windowBay(f,x,y,t,r,level,side) {
  const {face}=f, l=x-r, h=x+r
  const jamb = level===0 || level===13
  const z=side?-0.14:-0.25
  panel(f,l,y,h,t,z,level<3?0x2a3740:glass,9.25)
  for (const a of [l,h]) {
    face([[a,y,0],[a,t,0],[a,t,z],[a,y,z]],a===l?shadow:reveal)
    if (jamb) panel(f,a-0.103,y,a+0.103,t,0.034,limestone)
  }
  face([[l,t,z],[h,t,z],[h,t,0],[l,t,0]],steel)
  face([[l,y,z],[h,y,z],[h,y,0.083],[l,y,0.083]],limestone)
  panel(f,l-0.09,y-0.08,h+0.09,y,0.083,jamb?limestone:lintel)
  panel(f,l,y+(t-y)*0.49,h,y+(t-y)*0.49+0.078,z+0.046,steel)
  if (level===0 || level===8 || level===13) {
    panel(f,x-0.025,y,x+0.025,t,z+0.05,steel)
    for (const part of [0.25,0.75]) panel(f,l,y+(t-y)*part,h,y+(t-y)*part+0.039,z+0.055,steel)
  }
  if(!side) {
    for(const a of [l,h]) panel(f,a-0.04,y,a+0.04,t,z+0.07,steel)
    panel(f,l-0.11,t,h+0.11,t+0.12,0.04,jamb?limestone:shadow)
    if(level===13) {
      for(const a of [l,h]) f.box(a-0.083,y,-0.03,a+0.083,t,0.145,pale)
    }
  }
}

function pediment(f,x,y,r) {
  const a=[x-r,y,0.19], b=[x+r,y,0.19], c=[x,y+0.52,0.19]
  f.face([a,b,c],shadow)
  for (const d of [a,b]) f.face([d,c,[x,c[1]+0.09,0.25],[d[0],y+0.09,0.25]],pale)
  panel(f,x-0.1,y,x+0.1,y+0.45,0.23,limestone)
}

function details(f,x) {
  const {box}=f
  panel(f,x-1.02,9.13,x+1.02,9.79,0.05,limestone)
  for(const a of [-0.46,0.46]) panel(f,x+a-0.27,9.27,x+a+0.27,9.61,0.074,reveal)
  // Shallow iron guards on the second-storey pairs.
  box(x-1.61,6.32,-0.02,x+1.61,6.5,0.29,steel)
  box(x-1.61,6.86,-0.03,x+1.61,6.936,0.32,steel)
  for(let i=-8;i<=8;i++) panel(f,x+0.19*i-0.021,6.5,x+0.19*i+0.021,6.87,0.27,steel)
  panel(f,x-0.17,16.28,x+0.17,16.62,0.076,limestone)
  for(const dx of [-1.38,0,1.38]) box(x+dx-0.1,39.15,-0.01,x+dx+0.1,41.29,0.19,limestone)
  for(const y of [38.59,39.07,41.24]) box(x-1.58,y,-0.04,x+1.58,y+0.15,0.24,pale)
  for(const dx of [-0.75,0.75]) pediment(f,x+dx,41.4,0.71)
}

function wall(f,cols,side) {
  const {length:w,box} = f
  box(0,-0.65,-0.02,w,2.98,0.056,limestone)
  box(0,1.38,-0.04,w,1.52,0.17,pale)
  let bottom=2.98
  for (const [level,[y,t]] of openings.entries()) {
    if (bottom<y) panel(f,0,bottom,w,y,0,brick)
    let last=0
    for(const [j,x] of cols.entries()) {
      const inner=x>4.2 && x<w-4.2
      const r=inner?0.475:0.535
      panel(f,last,y,x-r,t,0,brick)
      // The entrance zone on the return is in shadow behind a vehicle.
      if(side && level===0 && j>=8 && j<=10) panel(f,x-r,y,x+r,t,0,shadow)
      else windowBay(f,x,y,t,r,level,side)
      last=x+r
    }
    panel(f,last,y,w,t,0,brick)
    bottom=t
  }
  panel(f,0,bottom,w,47.24,0,brick)
  for(const x of [0,w]) {
    const sign=x? -1:1
    box(Math.min(x,x+sign*0.92),2.98,-0.026,Math.max(x,x+sign*0.92),13.15,0.08,limestone)
    for(let j=0;j<7;j++) panel(f,x,3.37+j*1.38,x+sign*1.14,4.02+j*1.38,0.108,limestone)
    panel(f,x+sign*0.56,45.18,x+sign*1.1,46.56,0.08,pale)
  }
  for(const [y,h,d,c] of [[12.87,13.11,0.14,reveal],[13.11,13.61,0.14,limestone],
    [13.61,13.83,0.37,shadow],[44.17,44.44,0.21,limestone],[44.44,44.91,0.17,shadow],
    [44.91,45.01,0.33,pale],[46.69,47,0.2,limestone],[47,47.31,0.33,pale]]) {
    box(-0.06,y,-0.09,w+0.06,h,d,c)
  }
  for(let x=0.32;x<w;x+=0.61) panel(f,x-0.085,44.56,x+0.085,44.91,0.27,limestone)
  for(const x of [(cols[0]+cols[1])/2,(cols.at(-2)+cols.at(-1))/2]) details(f,x)
  if(!side) {
    const x=park[3]
    for(const dx of [-0.62,0.62]) box(x+dx-0.09,6.52,-0.03,x+dx+0.09,8.89,0.16,limestone)
    box(x-0.9,8.89,-0.01,x+0.9,9.06,0.21,limestone)
    pediment(f,x,9.06,0.85)
  }
}

export function draw(batch,spec) {
  const [a,b,c]=spec.ring
  const front=rowFrame(batch,a,b,-0.68)
  roof(front,spec.ring)
  wall(front,park,false)
  wall(rowFrame(batch,b,c,-0.68),north,true)
}
