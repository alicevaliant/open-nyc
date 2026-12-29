import { lettering } from './lettering.js'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

function panel({ face }, l, b, r, h, z, color, kind = 0) {
  face([[l, b, z], [r, b, z], [r, h, z], [l, h, z]], color, kind)
}

function local({ length }, ring) {
  const [a, b] = ring, unit = TILE / 4096
  const u = (b[0] - a[0]) * unit / length, v = (b[1] - a[1]) * unit / length
  return ring.map(([x, z]) => {
    const dx = (x - a[0]) * unit, dz = (z - a[1]) * unit
    return [dx * u + dz * v, dz * u - dx * v]
  })
}

const brick = 0xc09168, belt = 0xb2a38f, ledge = 0xd1c0a1, sash = 0xd1c5ad
const roof = 0x8a5040, slate = 0x685e58, trim = 0x504540, reveal = 0x695142
const glass = 0x4e5554, doors = 0x542e24, shadow = 0x352c29

function structure(f, { ring, fit: { eave, ridge, court } }) {
  const { box, face } = f, plan = local(f, ring)
  const wall = (p, q, h = -1.12) => {
    face([p,q,[q[0],h,q[2]],[p[0],h,p[2]]],brick,0,0.83)
  }
  const point = (i, h) => [plan[i][0], h, plan[i][1]]
  const cut = (i,j,z,h) => {
    const [x,a] = plan[i], [u,b] = plan[j]
    return [x + (u - x) * (z - a) / (b - a), h, z]
  }
  const c = cut(0,13,-5.26,ridge), d = cut(1,2,-5.26,ridge)
  const l = point(13,24.02), r = point(2,24.02)
  const seam = (x) => l[2] + (r[2] - l[2]) * (x - l[0]) / (r[0] - l[0])
  face([point(0,eave),point(1,eave),d,c],roof,5)
  face([c,d,r,l],roof,5)
  wall(point(0,eave),c)
  wall(point(1,eave),d)
  wall(c,l)
  wall(d,r)
  wall(l,[10.55,24.02,seam(10.55)],court)

  // Recessed yard and low northern annexe occupy the same mapped shell.
  const a = point(12,court), b = cut(12,11,-24.37,court)
  const p = [10.55,court,seam(10.55)], q = [10.55,court,-24.37]
  face([a,p,q,b],slate,5)
  face([a,point(13,court),p],slate,5)
  wall(a,b)
  wall(a,point(13,court))
  const e = point(11,6.22), g = point(10,6.22)
  const back = [10.55,6.22,g[2]], front = [10.55,6.22,-24.37], edge = cut(12,11,-24.37,6.22)
  face([edge,front,back,g],slate,5)
  face([edge,g,e],slate,5)
  wall([10.55,24.02,g[2]],point(10,23.64),6.22)
  wall(edge,e)
  wall(edge,front)
  wall(e,g)
  box(1.36,6.18,-28.75,4.83,8.77,-26.12,slate)
  box(2.95,6.17,-36,4.92,8.86,-31,slate)

  // Long transverse pitch falls much more abruptly at its south edge.
  const high = (z) => [25.28,27.115,z]
  const north = (z) => [10.55,24.02,z]
  const start = north(seam(10.55)), peak = high(seam(25.28))
  const finish = north(-43.8)
  face([start,peak,high(-43.9),finish],roof,5)
  wall(start,finish)
  face([start,peak,r],brick)
  wall(finish,high(-43.9))
  const s = point(9,23.64), t = point(10,23.64)
  wall(s,t)
  wall(finish,s)
  face([s,t,north(g[2]),finish],roof,5)
  let prev = peak, lip = r
  for (let i = 2; i < 8; i++) {
    const v = i === 2 ? r : point(i,23.12), w = point(i+1,23.12), next = high(i === 7 ? -43.9 : w[2])
    const end = [28.22,23.12,w[2]]
    face([prev,lip,end,next],roof,5)
    if (i === 2) face([v,w,end],roof,5)
    else face([lip,v,w,end],roof,5)
    lip = end
    wall(v,w)
    prev = next
  }
  wall(prev,lip)
  wall(lip,point(8,23.12))
  for (const [x,l,r,z,h] of [[12,10.5,22,12.5,27.975],[12.25,36.95,15.96,41.5,29.725],
    [25.25,20.5,28.8,23.23,27.56]]) {
    box(x,23.01,-z,r,h - 0.12,-l,brick)
    box(x - 0.031,h - 0.12,-z - 0.031,r + 0.031,h,-l + 0.031,slate,5)
  }
}

function bank(f, x, width, count, y, h, z) {
  const { face, box } = f, l = x - width/2, r = x + width/2
  const w = (width - 0.2) / count
  panel(f,l,y,r,h,z,reveal)
  panel(f,l + 0.08,y + 0.06,r - 0.08,h - 0.08,z + 0.019,shadow)
  for (let j = 0; j < count; j++) {
    const a = l + 0.1 + w*j, b = a + w
    panel(f,a,y + 0.09,b,h - 0.16,z + 0.038,glass,9.375)
    for (const k of [0,0.49,1]) {
      const u = a + w*k, m = k === 0.49 ? 0.025 : 0.052
      panel(f,u - m,y + 0.07,u + m,h - 0.15,z + (k === 0 ? 0.087 : 0.064),sash)
    }
    for (let k = 0; k <= 5; k++) {
      const u = y + 0.096 + k * (h - y - 0.28)/5
      panel(f,a,u,b,u + (k % 2 === 0 ? 0.083 : 0.04),z + 0.103,sash)
    }
  }
  for (const a of [l,r]) face([[a,y,z],[a,h,z],[a,h,z + 0.112],[a,y,z + 0.112]],reveal)
  box(l - 0.17,y - 0.163,z - 0.099,r + 0.17,y - 0.056,z + 0.15,trim)
  box(l - 0.185,y - 0.076,z - 0.121,r + 0.185,y,z + 0.211,ledge)
}

function dormer(f, x, wide) {
  const { box, face } = f, w = wide ? 2.94 : 1.24, b = wide ? 25.15 : 24.45
  const h = wide ? 27.74 : 25.43, z = wide ? 0.211 : 0.092, d = wide ? -5.4 : -3.39
  box(x - w,21.23,d,x + w,b,z,brick)
  face([[x - w,b,z],[x + w,b,z],[x,h,z]],brick)
  for (const s of [-1,1]) {
    const v = x + s*w
    face([[v,b,z],[v,b,d],[x,h,d],[x,h,z]],roof,5)
    face([[v,b,z+0.067],[x,h,z+0.067],[x,h+0.132,z+0.067],[v,b+0.132,z+0.067]],trim)
    box(v - 0.087,b - 0.31,-0.19,v + 0.087,b + 0.186,z+0.091,belt)
  }
  face([[x - w,b,d],[x + w,b,d],[x,h,d]],brick)
  box(x - 0.076,h - 0.41,-0.113,x + 0.076,h + 0.51,z + 0.14,trim)
  if (!wide) {
    bank(f,x,1.27,1,21.61,23.97,z + 0.025)
    const loop = i => [x + 0.145*Math.cos(i*Math.PI/6),24.41 + 0.145*Math.sin(i*Math.PI/6),z + 0.033]
    for (let i = 0; i < 12; i++) face([loop(i),loop(i+1),[x,24.41,z + 0.033]],shadow)
    return
  }
  for (const s of [-1,0,1]) {
    const a = x + s * 1.29, top = s === 0 ? 24.62 : 24.03
    bank(f,a,0.87,1,21.68,top,z + 0.021)
    const arc = (j,r,t) => [a + r*Math.cos(j*Math.PI/10),top + r*Math.sin(j*Math.PI/10),z + t]
    for (let j = 0; j < 10; j++) {
      face([arc(j,0.43,0.063),arc(j+1,0.43,0.063),[a,top,z + 0.063]],glass,9.375)
      face([arc(j,0.43,0.063),arc(j+1,0.43,0.063),arc(j+1,0.54,0.145),arc(j,0.54,0.145)],trim)
    }
    box(a - 0.66,top + 0.61,0.09,a + 0.66,top + 0.75,z + 0.17,belt)
  }
}

function front(f, { bays, ranks, eave }) {
  const { length:w, box } = f
  panel(f,0,-1.1,w,eave,0,brick)
  box(0,-1.17,-0.12,w,1.05,0.094,reveal)
  for (const y of [1.04,5.11,10.12,15.14,20.13]) panel(f,0,y,w,y + 0.32,0.016,belt)
  for (const [x,size,n] of bays) {
    for (const [y,h] of ranks) {
      if (y > 2 || n === 3 || size === 2.91) bank(f,x,size,n,y,h,0.035)
      else {
        panel(f,x - 0.76,1.4,x + 0.76,h,0.073,shadow)
        panel(f,x - 0.66,1.46,x + 0.66,h - 0.83,0.104,doors)
        box(x - 0.77,h - 0.84,-0.02,x + 0.77,h - 0.78,0.18,ledge)
      }
    }
  }
  for (const x of [8.57,20.97]) box(x - 0.095,0,-0.089,x + 0.095,21.45,0.22,trim)
  for (const [l,r] of [[0,11.89],[17.69,w]]) {
    box(l,21.12,-0.1,r,21.37,0.73,trim)
    box(l,21.37,-0.09,r,21.49,0.78,ledge)
    box(l,21.49,-0.15,r,22.45,0.011,shadow)
    for (let i = 0; i < 30; i++) {
      const x = l + (r-l)*(i + 0.5)/30
      box(x - 0.062,21.47,-0.022,x + 0.062,22.36,0.163,belt)
    }
    box(l,22.33,-0.1,r,22.46,0.252,ledge)
  }
  for (const x of [3.17,7.03,22.55,26.41]) dormer(f,x,false)
  dormer(f,14.79,true)
}

function stairs({ box, face }, x, side, z) {
  const u = x + side * 1.38, v = u + side * 2.56
  box(x - 1.38,-1.1,-0.082,x + 1.38,1.73,z,slate)
  box(x - 1.39,1.73,-0.077,x + 1.39,1.82,z + 0.05,ledge)
  for (let i = 0; i < 10; i++) {
    const a = u + side * i * 0.256, b = a + side * 0.256
    box(Math.min(a,b),-0.48,0.24,Math.max(a,b),1.82*(10-i)/11,z - 0.18,belt)
  }
  box(x - 1.39,1.81,z - 0.34,x + 1.39,2.54,z,slate)
  box(x - 1.4,2.54,z - 0.38,x + 1.4,2.62,z + 0.07,ledge)
  for (let j = -3; j <= 3; j++) {
    panel({ face },x + j*0.37 - 0.014,1.82,x + j*0.37 + 0.014,2.54,z + 0.011,trim)
  }
  box(x - 1.43,1.68,z - 0.41,x + 1.43,1.76,z + 0.063,belt)
  for (const t of [z,z - 0.34]) {
    face([[u,-0.35,t],[v,-0.35,t],[v,0.79,t],[u,2.54,t]],slate)
    face([[u,2.54,t],[v,0.79,t],[v,0.88,t],[u,2.63,t]],ledge)
  }
  face([[u,2.63,z],[v,0.88,z],[v,0.88,z - 0.34],[u,2.63,z - 0.34]],ledge)
  face([[v,-0.35,z],[v,0.88,z],[v,0.88,z - 0.34],[v,-0.35,z - 0.34]],slate)
}

function porch(f) {
  const { box, face } = f, c = 14.79
  stairs(f,7.03,-1,2.32)
  stairs(f,22.55,1,2.32)
  stairs(f,c,-1,2.69)
  for (let j = 0; j < 10; j++) {
    const x = c + 1.38 + j * 0.256
    box(x,-0.42,0.24,x + 0.256,1.82*(10-j)/11,2.31,belt)
  }
  for (const z of [2.35,2.69]) face([[c+1.38,0,z],[c+3.94,0,z],[c+3.94,0.83,z],[c+1.38,2.6,z]],slate)
  face([[c+1.38,2.6,2.35],[c+3.94,0.83,2.35],[c+3.94,0.83,2.69],[c+1.38,2.6,2.69]],ledge)
  for (let j = -2; j <= 2; j++) {
    const x = c + j * 0.413
    panel(f,x - 0.122,2.04,x + 0.122,2.36,2.723,trim)
    face([[x - 0.122,2.36,2.723],[x + 0.122,2.36,2.723],[x,2.47,2.723]],trim)
  }
  for (const x of [c-1.22,c+1.22]) {
    box(x-0.134,1.82,2.26,x+0.134,4.94,2.54,ledge)
    for (const y of [2.64,2.78,4.52,4.72]) box(x-0.204,y,2.19,x+0.204,y+0.105,2.62,belt)
    box(x-0.181,1.78,-0.012,x+0.181,5.55,0.34,belt)
  }
  for (const at of [(t,y,z)=>[c+t,y,2.55+z],(t,y,z)=>[c-1.32-z,y,1.32+t],(t,y,z)=>[c+1.32+z,y,1.32+t]]) {
    const arch = (i,t,z) => {
      const x = i/8 - 1
      return at(x*1.19,4.57 + 0.87 * Math.sqrt(1 - Math.abs(x)) + t,z)
    }
    for (let i = 0; i < 16; i++) {
      const a = arch(i,0.16,0), b = arch(i+1,0.16,0), l = i/8 - 1
      face([arch(i,0,0),arch(i+1,0,0),b,a],ledge)
      face([arch(i,0,0),arch(i+1,0,0),arch(i+1,0,-0.19),arch(i,0,-0.19)],trim)
      face([a,b,at((l+0.125)*1.19,5.65,0),at(l*1.19,5.65,0)],belt)
    }
  }
  box(c - 1.62,5.64,-0.03,c + 1.62,5.82,2.81,trim)
  box(c - 1.51,5.82,-0.02,c + 1.51,6.49,2.65,belt)
  box(c - 1.56,6.49,-0.01,c + 1.56,6.57,2.69,ledge)
  for (const x of [c-1.25,c+1.25]) box(x - 0.106,5.76,2.42,x + 0.106,6.88,2.75,trim)
  lettering(f,'PUBLIC SCHOOL',c,6.06,2.678,2.04,0.209,shadow,1,0)
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  structure(f,spec)
  front(f,spec.fit)
  porch(f)
}
