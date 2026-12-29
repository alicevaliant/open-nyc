import { rowFrame } from './row-frame.js'
import { wallPlan } from './facades.js'
import { lettering } from './lettering.js'
import { TILE } from './geo.js'

const red = 0xc57358, dark = 0x9f554c, iron = 0x273436, stone = 0xd0bf9d
const white = 0xedece4, metal = 0xbcc4c0, deep = 0x384954

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// Split at each sill and head so the glass and door are actually behind the brick.
function facade(m, f, { ring }, l, r, bottom, top, z, color, holes) {
  const [[a, b], [c, d]] = ring, unit = TILE / 4096
  const u = (c - a) * unit / f.length, v = (d - b) * unit / f.length
  const bond = wallPlan(f.length, top, 1, f.length, 3, 0, 'blank')
  const vertex = (x, h) => m.vertex(a * unit + x * u - z * v, h - 0.68,
    b * unit + x * v + z * u, color, 3, bond.code, x / 2.4)
  let y = bottom
  for (const h of [...new Set([top, ...holes.flatMap(p => [p[1], p[3]])])].sort((a,b) => a-b)) {
    if (h <= bottom) continue
    const xs = [l, r]
    for (const [a, s, b, t] of holes) if (s <= y && t >= h) xs.push(a, b)
    xs.sort((a,b) => a-b)
    for (let i = 0; i < xs.length; i += 2) {
      const a = xs[i], b = xs[i+1]
      if (b > a) m.quad(vertex(a, y), vertex(b, y), vertex(b, h), vertex(a, h))
    }
    y = h
  }
}

function reveal({ face }, [l,y,r,h], front, back, color) {
  const q = [[l,y],[r,y],[r,h],[l,h]]
  q.forEach((a,i) => {
    const b = q[(i+1)%4]
    face([[...a,front],[...b,front],[...b,back],[...a,back]], color, 0, [1,0.7,0.43,0.83][i])
  })
}

function window(f, hole, n, z = 0, old = false) {
  const { box } = f, [l,y,r,h] = hole, paint = old ? iron : white
  const split = y + (h-y) * (old ? 0.5 : 0.34), step = (r-l) / n
  reveal(f, hole, z, z-0.19, old ? dark : metal)
  panel(f,l,y,r,h,z-0.19,old ? deep : 0x708992,9.375)
  for (let i = 0; i <= n; i++) {
    const x = l + i * step
    box(x-0.031,y,z-0.19,x+0.031,h,z-0.057,paint)
  }
  for (const a of [y,split-0.035,h-0.064]) box(l,a,z-0.177,r,a+0.064,z-0.049,paint)
  if (old) {
    for (const x of [l+step/3,r-step/3]) panel(f,x-0.016,y,x+0.016,h,z-0.11,iron)
    for (const t of [0.25,0.75]) panel(f,l,y+(h-y)*t,r,y+(h-y)*t+0.03,z-0.105,iron)
    box(l-0.1,h,-0.05,r+0.1,h+0.17,0.072,stone)
  } else if (n === 9) {
    for (let i = 1; i < n; i += 2) {
      const x = l + i * step
      for (const a of [x+0.062,x+step-0.094]) panel(f,a,y,a+0.032,split,z-0.1,metal)
      panel(f,x,y+0.062,x+step,y+0.1,z-0.09,metal)
    }
  }
  box(l-0.05,y-0.068,z-0.09,r+0.05,y,z+0.102,old ? stone : metal)
}

function roof(f, { front: { splice: s }, fit }) {
  const { face, box, length: w } = f
  // OFM parallelogram: back edge shifts 14 cm to the right.
  const depth = 15.0647, left = d => 0.14185 * d / depth
  function strip(l,r,d,t,low,high,color) {
    const a = [l+left(d),low,-d], b = [r+left(d),high,-d]
    const c = [r+left(t),high,-t], e = [l+left(t),low,-t]
    face([a,b,c,e],0x787574,5)
    const wall = (p,q,h) => face([[p[0],h,p[2]],[q[0],h,q[2]],q,p],color,0,0.79)
    if (l === 0 || d === fit.step) wall(a,e,-0.65)
    if (l === 0 && d === 0) wall(b,c,11.32)
    if (r === w) wall(b,c,-0.65)
    if (t === depth) wall(c,e,-0.65)
    if (l === 0 && t === depth) wall(a,b,12.33)
  }
  for (const [d,t,[h,slope]] of [[0,7.8,fit.lowFront],[7.8,depth,fit.lowRear]])
    strip(0,s,d,t,h,h+s*slope,dark)
  strip(s,w,0,fit.step,fit.terrace,fit.terrace,red)
  strip(s,w,fit.step,depth,fit.upper,fit.upper,red)
  for (const [l,d,r,t,y,h] of [[10,4.95,s,7.8,12.36,fit.lowBox],
    [14.5,9.85,19.8,12.15,16.61,fit.highBox]]) {
    box(l,y,-t,r,h-0.08,-d,0x84605a)
    box(l-0.025,h-0.08,-t-0.025,r+0.025,h,-d+0.025,0x827f79,5)
  }
}

function lobby(f,s) {
  const { box,face } = f
  const p = (l,y,r,h,z,color,kind) => panel(f,s+l,y,s+r,h,z,color,kind)
  const b = (l,y,z,r,h,d,color,kind) => box(s+l,y,z,s+r,h,d,color,kind)
  reveal(f, [s,0,s+11.84,3.24],0,-1.43,red)
  b(0,-0.56,-1.48,11.84,0.23,0.014,0x88847c)
  b(0,0.22,-1.45,2.56,3.21,-0.11,white)
  b(0,3.17,-1.45,11.83,3.26,0.075,white)
  b(5.72,0.22,-0.39,5.99,3.19,-0.09,white)
  for (const [txt,y,w] of [['LITTLE RED SCHOOL HOUSE',2.59,1.63],['&',2.46,0.071],
    ['ELISABETH IRWIN HIGH SCHOOL',2.32,1.98]])
    lettering(f,txt,s+1.26,y,-0.092,w,0.101,deep,1,0)
  p(1.05,1.87,1.47,2.08,-0.09,metal)
  face([[s+1,2.08,-0.09],[s+1.26,2.28,-0.09],[s+1.52,2.08,-0.09]],metal)
  p(2.56,0.22,11.84,3.19,-1.43,deep,9.25)
  b(4.24,0.21,-1.45,10.73,1.03,-1.27,white)
  p(10.73,0.24,11.84,2.21,-1.39,0x723a33)
  for (let i=0;i<=8;i++) b(4.2+0.81*i,0.99,-1.43,4.26+0.81*i,3.19,-1.26,metal)
  for (const y of [1.01,1.54,3.04]) b(4.21,y,-1.42,10.73,y+0.06,-1.25,metal)
  for (const x of [2.55,3.32,4.09]) {
    b(x,0.22,-1.42,x+0.072,2.63,-1.26,0x805331)
    if (x > 3) b(x-0.11,1.05,-1.3,x-0.081,1.46,-1.17,stone)
  }
  for (const y of [0.24,0.48,2.54]) b(2.56,y,-1.4,4.19,y+0.094,-1.25,0x805331)
  for (const x of [3.1,4.77,5.43,7.55,9.07]) {
    b(x,2.63,-1.16,x+0.18,2.83,-0.99,0xffdda0,9.25)
    b(x+0.08,2.82,-1.08,x+0.1,3.18,-1.06,iron)
  }
  for (const [l,r] of [[0,2.63],[6.09,11.6]]) {
    for (const y of [0.26,1.51,1.65]) b(l,y,-0.032,r,y+0.04,0.021,white)
    for (let x=l+0.038;x<r;x+=0.148) b(x,0.23,0.015,x+0.027,1.78,0.05,white)
    for (const x of [l,r]) b(x,0.21,-0.06,x+0.066,1.8,0.055,white)
  }
}

export function draw(m,spec) {
  const { ring, fit, front: { splice: s, pairs, pairsY: [y,h], lights, oldColumn } } = spec
  const f = rowFrame(m,ring[0],ring[1],-0.68)
  const { box, length: w } = f
  roof(f,spec)
  // Repeat the single visible old stack as a rhythm estimate; only it carries projecting units.
  const old = []
  for (let i=0;i<5;i++) {
    const x = s - i * 2.79
    for (const [l,a,r,b] of oldColumn) old.push([x+l,a,x+r,b])
  }
  facade(m,f,spec,0,s,-0.65,fit.cornice,0,dark,old)
  for (const hole of old) window(f,hole,1,0,true)
  for (const y of [6.25,9.77]) {
    box(s-1.77,y,-0.07,s-1.03,y+0.39,0.34,metal)
    for (let j=0;j<6;j++) panel(f,s-1.74,y+0.04+j*0.051,s-1.06,y+0.068+j*0.051,0.35,iron)
  }
  box(0,1.34,0,s,1.55,0.09,dark)
  panel(f,s-2.82,0.19,s-1.75,0.97,0.031,iron)
  for (let x=s-2.77;x<s-1.75;x+=0.11) box(x,0.2,0.031,x+0.024,0.98,0.068,metal)
  box(s-2.87,0.14,0,s-1.7,0.23,0.107,stone)
  box(0,12.76,-0.19,s,13.84,0.103,iron)
  for (const [h,d] of [[12.76,0.17],[13.42,0.34],[13.73,0.51]]) box(0,h,-0.22,s,h+0.15,d,iron)
  for (let x=0.15;x<s-0.12;x+=0.77) box(x,12.9,0.095,x+0.17,13.74,0.39,iron)

  const windows = [...pairs.map(([l,r]) => [s+l,y,s+r,h]),
    [s+lights[0],lights[1],s+lights[2],lights[3]]]
  facade(m,f,spec,s,w,-0.65,fit.cap,0,red,[[s,0,s+11.84,3.24],...windows])
  for (const hole of windows) window(f,hole,hole[1] === y ? 2 : 9)
  lobby(f,s)
  // Small paired recesses interrupt the brick in a staggered grid.
  for (let i=0;i<16;i++) for (let j=0;j<12;j++) {
    const x = s+0.38+i*0.89, a = 3.72+j*0.68+(i%2)*0.34
    if (a>11.52 || windows.some(([l,b,r,h])=>x+0.24>l && x<r && a+0.18>b && a<h)) continue
    for (const t of [a,a+0.093]) panel(f,x,t,x+0.207,t+0.036,0.018,0x7e382e)
  }
  for (const [l,r] of [[s,s+2.93],[s+9.05,w]]) {
    box(l,11.66,-0.31,r,11.91,0.16,0xaaa194)
    box(l,11.9,-0.41,r,12.02,0.285,stone)
  }
  const upper = [[s+0.95,12.03,s+2.47,14.98],[s+6.91,12.03,s+10.49,14.98]]
  facade(m,f,spec,s,w+0.023,11.37,fit.parapet,-fit.step,red,upper)
  for (const hole of upper) window(f,hole,hole===upper[0]?2:5,-fit.step)
  box(s,15,-2.48,w,15.09,-2.3,dark)
  box(s,16.68,-2.6,w,17.05,-2.41,red)
  box(s,17.04,-2.66,w,fit.parapet,-2.28,metal)
  for (const a of [5.03,8.05]) box(w-1.98,a,-0.03,w-0.05,a+0.046,0.41,iron)
  panel(f,w-1.71,5.08,w-0.21,8.05,0.39,0xac1433)
  lettering(f,'LREI',w-0.96,5.29,0.402,0.74,0.2,white,1,0)
}
