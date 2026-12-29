import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

const wall = 0xcebfa7, light = 0xe7dbc6, trim = 0xb9a48a, shadow = 0x776957
const base = 0x747986, metal = 0x302e2c, glass = 0x414449, stone = 0xbcb1a3
const plinth = 1.55, frieze = 8.87, parapet = 13.04

function panel({ face }, l, b, r, t, d, c, kind = 0) {
  face([[l,b,d],[r,b,d],[r,t,d],[l,t,d]], c, kind)
}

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
  // The entry is photographed closed. Keep the shutter and corniced stone
  // casing, not the temporary marks or placards on them.
  panel(f,x-1.27,0,x+1.27,4,-0.24,base)
  panel(f,x-0.9,0,x+0.9,2.82,-0.21,stone)
  for (let i=0; i<25; i++) panel(f,x-0.9,i*0.11,x+0.9,i*0.11+0.038,-0.18,shadow)
  for (const u of [x-1.24,x+0.91]) box(u,0,-0.25,u+0.33,3.81,0.13,stone)
  box(x-1.28,3.41,-0.24,x+1.28,3.87,0.13,stone)
  box(x-1.49,3.87,-0.16,x+1.49,4.04,0.35,light)
  face([[x-1.51,4.04,0.14],[x+1.51,4.04,0.14],[x,4.68,0.14]],trim)
  for (const dir of [-1,1]) {
    const t = x+dir*1.58
    face([[x,4.65,0.39],[t,3.99,0.39],[t,4.1,0.39],[x,4.79,0.39]],light)
    face([[x,4.79,0.39],[t,4.1,0.39],[t,4.1,-0.14],[x,4.79,-0.14]],shadow)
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
  panel(f,l,b,right,y,d,glass,9.375)
  const radial = (a, s, z) => [x+s*Math.cos(a),y+s*Math.sin(a),z]
  for (let i=0; i<16; i++) {
    const a = i*Math.PI/16, e = (i+1)*Math.PI/16
    const p = radial(a,r,0), q = radial(e,r,0)
    face([p,q,[q[0],frieze,0],[p[0],frieze,0]],wall)
    face([p,q,radial(e,r,d),radial(a,r,d)],shadow)
    face([radial(a,r,d),radial(e,r,d),[x,y,d]],glass,9.375)
    for (const s of [0.29,0.7,1.06,1.21]) {
      face([radial(a,s,d+0.04),radial(e,s,d+0.04),radial(e,s-0.046,d+0.04),radial(a,s-0.046,d+0.04)],metal)
    }
    if (i>0 && i%2 === 0) {
      face([radial(a-0.09,0.24,d+0.06),radial(a+0.09,0.24,d+0.06),
        radial(a+0.02,r,d+0.06),radial(a-0.02,r,d+0.06)],metal)
    }
  }
  for (let j=-3; j<=3; j++) {
    const a = x+j*0.31, w = j%3 === 0 ? 0.043 : 0.021
    panel(f,a-w,b,a+w,y,d+0.07,metal)
  }
  for (const h of [3.78,5.62,y]) panel(f,l,h-0.076,right,h+0.045,d+0.09,metal)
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

function elevation(f, { centers, columns, discs }, entry = false, east = false) {
  const { length:w, box } = f
  const pier = (l,r) => {
    panel(f,l,-0.54,r,plinth,0,base)
    panel(f,l,plinth,r,frieze,0,wall)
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
    for (const x of [3.34,27.78]) {
      for (const [b,t] of [[2.47,5.13],[6.64,7.74]]) {
        panel(f,x-0.57,b,x+0.57,t,0.021,x>20 && b<3 ? glass : trim)
        panel(f,x-0.57,t-0.14,x+0.57,t,0.035,shadow)
      }
      box(x-0.61,5.55,0,x+0.61,6.18,0.104,light)
      boss(f,x,5.87,0.27,0.11)
    }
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
