import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'
import { wallPlan } from '../../facades.js'

function shell(m, f, ring, fit) {
  const [a, b] = ring, unit = TILE / 4096
  const u = (b[0] - a[0]) * unit / f.length, v = (b[1] - a[1]) * unit / f.length
  const top = ring.map(([x, z]) => {
    const depth = ((x - a[0]) * v - (z - a[1]) * u) * unit
    return fit.intercept + fit.slope * depth
  })
  const indices = earcut(ring.flat())
  const roof = ring.map(([x, z], i) => m.vertex(x * unit, top[i] - 0.68, z * unit, 0x877e72, 1, 5))
  for (const i of indices) m.indices.push(roof[i])
  for (let i = 1; i < ring.length; i++) {
    const j = (i + 1) % ring.length
    const w = Math.hypot(ring[j][0] - ring[i][0], ring[j][1] - ring[i][1]) * unit
    const plan = wallPlan(w, fit.intercept - 0.68, 1, 0, 13, 1899)
    const vertex = (k, y, s) => m.vertex(ring[k][0] * unit, y - 0.68, ring[k][1] * unit,
      0xb9987e, 0.87, plan.code, s)
    m.quad(vertex(i, -0.55, 0), vertex(j, -0.55, plan.bays),
      vertex(j, top[j], plan.bays), vertex(i, top[i], 0))
  }
  for (const [l, r, near, far, h] of fit.upper) {
    f.box(l, 48.46, -far, r, h - 0.11, -near, 0x948574)
    f.box(l - 0.04, h - 0.11, -far - 0.04, r + 0.04, h, -near + 0.04, 0x78726b, 5)
  }
}

const stone = 0xdccfbd, rim = 0xf2e5cf, recess = 0xa29286
const metal = 0x302c2a, glass = 0x45535b

// All carving coordinates are in metres relative to the axis of the opening.
function portal({ face, box }, cx) {
  const block = (l, b, r, t, z, color, back = 0) => box(cx+l, b, back, cx+r, t, z, color)
  const panel = (l, b, r, t, z, color, kind = 0) => face([
    [cx+l,b,z], [cx+r,b,z], [cx+r,t,z], [cx+l,t,z],
  ], color, kind)
  const pt = (x,y,z) => [cx+x,y,z]

  block(-1.28, 0, 1.28, 0.12, 0.15, recess, -1.13)
  block(-1.22, 0.12, 1.22, 0.16, 0.18, rim, -1.1)
  block(-1.29, 3.18, 1.29, 3.29, 0.16, recess, -1.13)
  for (const s of [-1,1]) {
    const x = s * 1.43
    block(x-0.22,0,x+0.22,2.29,0.16,stone,-1.13)
    block(x-0.22,2.29,x+0.22,3.18,0.18,recess,-1.13)
    for (let i = 0; i < 6; i++) {
      const b = i * 0.382
      panel(x-0.218,b,x+0.218,b+0.375,0.17,i===0 ? 0x908984 : i%2 ? stone : 0xd4c4b3)
    }
  }
  panel(-1.21,0.16,1.21,3.18,-1.1,metal)
  panel(-1.15,2.32,1.15,2.94,-1.075,0xf5d594,9.25)
  for (const s of [-1,1]) {
    const x = s * 0.387
    panel(x-0.294,0.43,x+0.294,2.09,-1.068,0xe3b778,9.25)
    panel(s*0.988-0.16,0.44,s*0.988+0.16,2.12,-1.066,0xf5cc83,9.25)
    block(x-0.325,1.04,x+0.325,1.075,-0.991,0x79583c,-1.085)
    panel(x-0.296,0.92,x+0.296,0.943,-1.04,metal)
  }
  block(-1.21,2.19,1.21,2.29,-1.02,metal,-1.12)
  block(-0.039,0.17,0.039,2.23,-1.015,metal,-1.12)

  // A raised winding strip and a darker undercut trace each volute.
  function scroll(x,y,rx,ry,z,s) {
    const arc = (i,dr,dz) => {
      const t = i / 26, a = 11*t - 1.43
      const r = 1 - 0.9*t + dr
      return pt(x+s*rx*r*Math.cos(a), y+ry*r*Math.sin(a), z+dz)
    }
    for (let i=0; i<26; i++) {
      face([arc(i,0,0), arc(i+1,0,0), arc(i+1,0.145,0), arc(i,0.145,0)], rim)
      face([arc(i,0,0), arc(i+1,0,0), arc(i+1,0,-0.028), arc(i,0,-0.028)], 0x79685e)
    }
  }
  function leaf(x,y,dx,dy,z) {
    const tip = pt(x+dx,y+dy,z), root = pt(x,y,z)
    const mid = pt(x+dx/2,y+dy/2,z+0.048)
    for (const s of [-1,1]) {
      const side = pt(x+dx*0.62+s*dy*0.25,y+dy*0.62-s*dx*0.25,z)
      face([root,side,tip,mid],s<0 ? rim : stone)
    }
  }
  function flower(x,y,r,z) {
    for (let j=0; j<8; j++) {
      const t = j*Math.PI/4
      leaf(x,y,r*Math.sin(t),r*Math.cos(t),z)
    }
  }
  block(-1.67,3.18,1.67,4.1,0.183,recess)
  block(-1.24,3.18,1.24,3.235,0.241,rim)
  for (const s of [-1,1]) {
    const x = 1.92*s
    block(x-0.26,0,x+0.26,4.14,0.245,stone)
    block(x-0.29,0,x+0.29,0.36,0.296,0x928780)
    for (const [b,t,w,depth] of [[0,0.075,0.385,0.446],[0.075,0.137,0.35,0.385],
      [0.137,0.204,0.317,0.33],[0.36,0.405,0.279,0.32],[3.995,4.09,0.298,0.35]])
      block(x-w,b,x+w,t,depth,stone)
    for (const dx of [-0.228,-0.084,0.084,0.228])
      block(x+dx-0.022,0.205,x+dx+0.022,4.002,0.34,rim,0.235)
    panel(x-0.207,2.29,x+0.207,3.98,0.253,recess)
    for (let j=0;j<10;j++) for (const k of [-1,0,1])
      leaf(x+0.13*k-0.026*s,2.305+0.166*j,0.052*s,0.14,0.264)
    for (let j=0;j<3;j++) flower(1.432*s,2.448+j*0.29,0.135,0.2)
    scroll(0.2*s,3.52,0.12,0.145,0.275,s)
    scroll(0.629*s,3.611,0.298,0.31,0.287,s)
    scroll(1.147*s,3.669,0.234,0.24,0.273,-s)
    flower(1.453*s,3.42,0.207,0.242)
    leaf(0.275*s,3.25,0.69*s,0.057,0.238)
    for (let j=0;j<5;j++) flower((0.17+j*0.302)*s,3.936,0.102,0.231)
  }
  flower(0,3.717,0.196,0.3)
  leaf(0,3.59,0,-0.332,0.276)
  for (const [b,t,w,z,color] of [[4.05,4.12,2.28,0.34,recess],[4.12,4.19,2.39,0.44,stone],
    [4.19,4.32,2.47,0.47,recess],[4.32,4.385,2.49,0.55,rim],[4.385,4.49,2.19,0.327,stone]])
    block(-w,b,w,t,z,color)
  for (let i=-21;i<=21;i++) leaf(i*0.112-0.027,4.195,0.055,0.116,0.48)

  const arch = (i,r,z) => {
    const t = Math.PI*i/36
    return pt(1.59*r*Math.cos(t),4.49+1.87*r*Math.sin(t),z)
  }
  for (let i=0; i<36; i++) {
    face([pt(0,4.49,0.196),arch(i,1,0.196),arch(i+1,1,0.196)],0xbdae9e)
    face([arch(i,1,0),arch(i+1,1,0),arch(i+1,1,0.36),arch(i,1,0.36)],stone)
    for (const [r,R,z,color] of [[0.927,0.955,0.258,recess],[0.955,0.983,0.31,rim],[0.983,1,0.36,stone]])
      face([arch(i,r,z),arch(i,R,z),arch(i+1,R,z),arch(i+1,r,z)],color)
    if (i%2===0) {
      const [x,y] = arch(i+1,0.88,0)
      flower(x-cx,y,0.104,0.247)
    }
  }
  block(-0.34,4.76,0.34,5.21,0.25,stone,0.19)
  for (const h of [4.7,5.21]) block(-0.48,h,0.48,h+0.044,0.287,rim,0.195)
  for (const s of [-1,1]) {
    scroll(s*0.974,4.995,0.34,0.355,0.313,s)
    scroll(s*0.575,5.644,0.28,0.267,0.316,-s)
    leaf(0.11*s,5.244,0.61*s,0.113,0.254)
    leaf(0.11*s,5.244,0.222*s,0.63,0.25)
    flower(1.29*s,4.673,0.126,0.269)
    flower(0.67*s,4.622,0.127,0.272)
    const x = s*1.953
    for (const [y,h,w] of [[4.49,4.55,0.304],[4.55,4.635,0.236],[4.635,4.702,0.276],
      [4.702,5.03,0.105],[5.03,5.097,0.181]])
      block(x-w,y,x+w,h,0.34,stone,0.046)
    leaf(x,5.087,0,0.159,0.203)
    for (const k of [-1,1]) leaf(x,4.77,0.292*k,0.134,0.21)
    flower(0.233*s,6.566,0.172,0.226)
  }
  flower(0,5.869,0.261,0.312)
  block(-0.099,6.304,0.099,6.795,0.239,stone,0.039)
  flower(0,6.712,0.214,0.26)
}

export function draw(m, { ring, fit, front }) {
  const f = rowFrame(m, ring[0], ring[1], -0.68)
  const { face, box, length: w } = f
  shell(m,f,ring,fit)
  const { axis, step } = front
  const panel = (l,y,r,h,z,c,k=0) => face([[l,y,z],[r,y,z],[r,h,z],[l,h,z]],c,k)
  panel(0,-0.55,w,0,0,recess)
  panel(0,0,axis-1.21,5.47,0,stone)
  panel(axis+1.21,0,w,5.47,0,stone)
  panel(axis-1.21,3.18,axis+1.21,5.47,0,stone)
  for (let j=1;j<6;j++) {
    const x=axis+j*step
    panel(x-1.745,0.12,x+1.745,3.86,0.018,glass,9.375)
    for (const s of [-1,0,1]) box(x+s*1.74-0.056,0,0,x+s*1.74+0.056,3.93,0.067,metal)
    box(x-1.79,2.39,0,x+1.79,2.48,0.08,metal)
    box(x-1.83,3.84,0,x+1.83,3.975,0.087,recess)
  }
  // The crop shows only part of the adjoining opening and one upper register.
  // Repeat that spacing as an estimate, not a survey of the upper storeys.
  panel(0,5.47,w,fit.intercept,0,stone)
  for (let j=0;j<6;j++) {
    const x=axis-0.11+j*step
    box(x-1.82,5.39,0,x+1.82,5.51,0.123,rim)
    for (let k=0;k<12;k++) {
      const y=5.51+k*3.585
      panel(x-1.64,y,x+1.64,y+2.668,0.018,metal)
      panel(x-1.57,y+0.06,x+1.57,y+2.58,0.042,glass,9.375)
      for (const s of [-1,1]) {
        const u=x+s*0.886
        panel(u-0.04,y,u+0.04,y+2.66,0.073,metal)
      }
      panel(x-1.572,y+0.741,x+1.572,y+0.806,0.065,metal)
      box(x-1.68,y-0.108,0,x+1.68,y-0.027,0.176,rim)
    }
  }
  for (let j=0;j<=6;j++) {
    const x=axis-0.11+(j-0.5)*step
    box(x-0.159,5.378,0,x+0.159,49.24,0.224,stone)
    box(x-0.076,5.41,0.22,x+0.076,49.23,0.272,rim)
  }
  box(0,48.65,-0.05,w,49.12,0.72,recess)
  box(0,49.12,-0.12,w,49.62,1.49,stone)
  portal(f,axis)
}
