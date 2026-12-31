import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { archHead } from '../../kit/arches.js'
import { rakeBands, traceryBar } from '../../kit/rake.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { TILE } from '../../geo.js'

const wall = 0xcebfa7, light = 0xe7dbc6, trim = 0xb9a48a, shadow = 0x776957
const base = 0x747986, metal = 0x302e2c, glass = 0x414449, stone = 0xbcb1a3
const plinth = 1.55, frieze = 8.87, parapet = 13.04

function boss({ face }, x, y, r, d) {
  const p = (i) => [x + r*Math.cos(i*Math.PI/5), y + r*Math.sin(i*Math.PI/5), d]
  for (let i = 0; i < 10; i++) face([p(i),p(i+1),[x,y,d+0.055]], i%2 ? light : trim)
}

function pilaster(f, x) {
  const { box } = f
  box(x-0.32,plinth,0,x+0.32,8.57,0.17,wall)
  for (let j = -2; j <= 2; j++) {
    const a = x+j*0.122
    for (const sign of [-1,1]) {
      const edge = a + sign*0.051
      f.face([[edge,1.93,0.17],[edge,8.51,0.17],[a,8.51,0.212],[a,1.93,0.212]],sign<0 ? trim : light)
    }
  }
  for (const [b,h,w,d] of [[1.55,1.72,0.44,0.29],[1.72,1.83,0.39,0.24],[1.83,1.94,0.36,0.2],
    [8.53,8.68,0.41,0.21],[8.68,8.86,0.47,0.28]]) box(x-w,b,0,x+w,h,d,light)
  for (const a of [x-0.33,x+0.33]) boss(f,a,8.64,0.14,0.29)
  boss(f,x,9.63,0.25,0.067)
}

function gate(f, x) {
  const { box, face } = f
  // The entry is photographed closed. The surround is cooler than the pilasters.
  const paint = 0x9ba9b8, edge = 0xb8c1c9
  panel(f,x-1.27,0,x+1.27,4,-0.24,base)
  face([[x-1.27,4,-0.43],[x+1.27,4,-0.43],[x+1.27,4,-0.24],[x-1.27,4,-0.24]],metal)
  panel(f,x-0.91,0,x+0.91,3.41,-0.21,0x9faeae)
  for (let i=0; i<26; i++) panel(f,x-0.91,i*0.10,x+0.91,i*0.10+0.038,-0.18,0x49565b)
  sashFrame(f,x-1.24,0,x+1.24,3.41,{
    stiles: [0.33,-0.25,0.13,paint], rails: [0.44,-0.21,0.06,paint], at: [2.62], inset: 0.33,
  })
  sashFrame(f,x-1.10,0,x+1.10,3.11,{
    stiles: [0.08,0.13,0.17,edge], rails: [0.08,-0.21,0.17,edge], at: [3.11],
  })
  box(x-1.24,3.41,-0.24,x+1.24,3.72,0.13,paint)
  for (const dir of [-1,1]) {
    const a = x+dir*0.97, b = x+dir*1.28
    box(a-0.27,3.41,0.13,a+0.27,3.72,0.17,edge)
    box(b-0.04,2.74,0,b+0.04,3.87,0.27,trim)
  }
  box(x-1.24,3.72,-0.24,x+1.24,3.87,0.17,shadow)
  box(x-1.49,3.87,-0.16,x+1.49,4.04,0.35,light)
  face([[x-1.51,4.04,0.14],[x+1.51,4.04,0.14],[x,4.68,0.14]],trim)
  for (const dir of [-1,1]) {
    const t = x+dir*1.58, u = x+dir*1.23
    rakeBands(f,[x,4.79],[t,4.10],[[-0.12,0,0.39,trim,shadow]],{back:-0.14})
    face([[x,4.67,0.39],[t,3.98,0.39],[t,3.98,-0.14],[x,4.67,-0.14]],shadow)
    face([[t,3.98,0.39],[t,4.1,0.39],[t,4.1,-0.14],[t,3.98,-0.14]],trim)
    rakeBands(f,[x,4.67],[u,4.13],[[-0.09,0,0.31,light]])
    face([[x,4.58,0.31],[u,4.04,0.31],[u,4.04,0.14],[x,4.58,0.14]],shadow)
  }
}

function arch(f, x, entry) {
  const { face } = f
  const r = entry ? 1.27 : 1.23, l = x-r, right = x+r
  const b = entry ? 0 : 1.83, y = entry ? 6.69 : 6.46, d = entry ? -0.43 : -0.34
  // Faces on both sides of each cutout terminate at the actual glass plane.
  for (const u of [l,right]) face([[u,b,0],[u,y,0],[u,y,d],[u,b,d]],shadow)
  face([[l,b,d],[right,b,d],[right,b,0],[l,b,0]],trim)
  if (!entry) panel(f,l,plinth,right,b,0,wall)
  // Six tiers on the street windows. At the corner only two fine rails
  // remain visible between the pediment and the deep spring bar.
  const sill = entry ? 4 : b
  panel(f,l,sill,right,y,d,glass,9.375)
  for (let j=-3; j<=3; j++) {
    const a = x+j*0.31
    if (Math.abs(j) === 2) f.box(a-0.06,sill,d,a+0.06,y,d+0.15,metal)
    else panel(f,a-0.02,sill,a+0.02,y,d+0.07,metal)
  }
  for (const h of entry ? [4.86,5.55] : [2.55,3.27,3.99,4.71,5.43]) {
    panel(f,l,h-0.025,right,h+0.025,d+0.09,metal)
  }
  f.box(l,y-0.31,d,right,y,d+0.13,metal)

  // The heavy pair of posts carries a smaller arch. Its spokes stop at
  // the frame, not on the same radii as the outer fan.
  archHead(f,{x,spring:y,radius:r,segments:16},({spandrel,band,fan}) => {
    spandrel(frieze,wall)
    band(0,0,0,d,shadow)
    fan(d,glass,9.375)
    band(0,d+0.04,-0.08,d+0.04,metal)
    band(0.97-r,d+0.04,0.93-r,d+0.04,metal)
  })
  archHead(f,{x,spring:y,radius:0.68,segments:12},({band}) => {
    band(0,d,0,d+0.15,metal)
    band(0,d+0.15,-0.12,d+0.15,metal)
    band(-0.12,d+0.15,-0.12,d,metal)
    band(-0.30,d+0.04,-0.34,d+0.04,metal)
    band(-0.54,d+0.04,-0.58,d+0.04,metal)
  })
  for (const [count,inner,outer] of [[4,0.12,0.58],[7,0.66,r-0.04]]) {
    for (let i=1; i<count; i++) {
      const a = i*Math.PI/count
      const point = s => [x+s*Math.cos(a),y+s*Math.sin(a)]
      traceryBar(f,point(inner),point(outer),0.04,d+0.06,metal)
    }
  }
  face([[x-0.13,y+r,0.04],[x+0.13,y+r,0.04],[x+0.33,y+r+0.78,0.26],[x-0.33,y+r+0.78,0.26]],trim)
  boss(f,x,y+r+0.48,0.16,0.22)
  if (entry) gate(f,x)
}

function cornice(f) {
  const { box, length: w } = f
  panel(f,0,frieze,w,parapet,0,wall)
  for (const [b,h,d,c] of [[8.87,9.18,0.34,light],[9.18,9.28,0.17,trim],[10,10.29,0.19,shadow],
    [10.29,10.49,0.38,trim],[10.49,10.69,0.54,light],[10.69,10.93,0.43,trim],
    [10.93,11.1,0.15,light],[12.08,12.19,0.21,shadow],[12.19,12.41,0.31,light],
    [12.41,13.04,0.12,stone]]) box(0,b,-0.21,w,h,d,c)
  for (let x=0.05; x<w-0.13; x+=0.23) {
    panel(f,x,10.05,x+0.13,10.29,0.28,light)
    f.face([[x,10.05,0.19],[x,10.05,0.28],[x+0.13,10.05,0.28],[x+0.13,10.05,0.19]],trim)
  }
}

// Two small recesses between paired pilasters at either end of East 147th.
// The lower one at the far end reads dark; the other three have pale backs.
function endBay(f, l, r, x, glazed) {
  const a = x-0.63, b = x+0.63
  panel(f,l,plinth,a,frieze,0,wall)
  panel(f,b,plinth,r,frieze,0,wall)
  panel(f,a,plinth,b,2.4,0,wall)
  panel(f,a,5.1,b,6.6,0,wall)
  panel(f,a,7.8,b,frieze,0,wall)
  for (const [y,h,dark] of [[2.4,5.1,glazed],[6.6,7.8,false]]) {
    const to = dark ? -0.32 : -0.24
    rectReveal(f,a,y,b,h,{to,color:trim,light:[1,0.8,0.45,0.72]})
    panel(f,a,y,b,h,to,dark ? glass : stone,dark ? 9.375 : 0)
  }
  f.box(a,5.55,0,b,6.18,0.104,light)
  boss(f,x,5.87,0.27,0.11)
}

function elevation(f, { centers, columns, discs }, entry = false, east = false) {
  const { length:w, box } = f
  const pier = (l,r) => {
    panel(f,l,-0.54,r,plinth,0,base)
    if (east && l === 0) endBay(f,l,r,3.34,false)
    else if (east && r === w) endBay(f,l,r,27.78,true)
    else panel(f,l,plinth,r,frieze,0,wall)
    box(l,plinth-0.14,-0.01,r,plinth,0.06,base)
  }
  let edge = 0
  for (const x of centers) {
    const r = entry ? 1.27 : 1.23
    pier(edge,x-r)
    arch(f,x,entry)
    if (!entry) panel(f,x-r,-0.54,x+r,plinth,0,base)
    edge = x+r
  }
  pier(edge,w)
  for (const x of columns) pilaster(f,x)
  for (const x of discs) boss(f,x,7.79,0.29,0.02)
  if (east) {
    for (const x of centers) panel(f,x-0.55,0.09,x+0.55,0.53,0.022,shadow)
  }
  cornice(f)
}

function attic(f, centers) {
  const w = f.length
  let edge = 0
  for (const x of centers) {
    const l = x-0.72, r = x+0.72
    panel(f,edge,12.1,l,16.46,0,stone)
    panel(f,l,12.1,r,13.52,0,stone)
    panel(f,l,15.52,r,16.46,0,stone)
    for (const u of [l,r]) f.face([[u,13.52,0],[u,15.52,0],[u,15.52,-0.26],[u,13.52,-0.26]],shadow)
    for (const h of [13.52,15.52]) f.face([[l,h,0],[r,h,0],[r,h,-0.26],[l,h,-0.26]],trim)
    panel(f,l,13.52,r,15.52,-0.26,glass,9.375)
    edge = r
  }
  panel(f,edge,12.1,w,16.46,0,stone)
  f.box(0,15.89,-0.04,w,16.01,0.11,light)
  f.box(0,16.11,-0.07,w,16.46,0.14,stone)
}

export function draw(m, { ring, fit }) {
  const frame = (i) => rowFrame(m,ring[i],ring[(i+1)%5],-0.68)
  const f = frame(0), { box, face } = f
  elevation(f,fit.east,false,true)
  elevation(frame(4),fit.entry,true)
  elevation(frame(3),fit.third)
  for (const i of [1,2]) {
    const g = frame(i)
    panel(g,0,-0.54,g.length,12.1,0,stone)
    panel(g,0,12.1,g.length,parapet,0,trim)
  }
  // Cap to the skew lot lines, then two separately resolved levels of the roof.
  const unit = TILE/4096, [a,b] = ring, u = (b[0]-a[0])*unit/f.length, v = (b[1]-a[1])*unit/f.length
  const plan = ring.map(([i,j]) => {
    const x = (i-a[0])*unit, z = (j-a[1])*unit
    return [x*u+z*v,12.1,z*u-x*v]
  })
  for (let i=1; i<4; i++) face([plan[0],plan[i],plan[i+1]],0x847e74,5)
  const [l,r,d,e,h] = fit.high
  face([[l,h,-d],[r,h,-d],[r,h,-e],[l,h,-e]],0x948779,5)
  face([[r,12.1,-d],[r,h,-d],[r,h,-e],[r,12.1,-e]],stone)
  face([[l,12.1,-e],[r,12.1,-e],[r,h,-e],[l,h,-e]],stone)
  for (const [x0,x1,d0,d1,top] of fit.blocks) box(x0,12.07,-d1,x1,top,-d0,stone)
  const at = (x,d) => [a[0]+(u*x+v*d)/unit,a[1]+(v*x-u*d)/unit]
  const near = at(l,d)
  attic(rowFrame(m,near,at(r,d),-0.68),[4.35,8.2,12.06,15.96,19.83])
  attic(rowFrame(m,at(l,e),near,-0.68),[2.45,12.79])
}
