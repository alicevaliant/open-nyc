import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'
import { lettering } from './lettering.js'

const limestone = 0xd2c1ae, trim = 0xe3d4bf, reveal = 0x9d8b7a, dark = 0x28242a
const frame = 0xf0ede1, slate = 0x525565, glass = 0x554e48

function panel({ face }, l, b, r, t, z, color, kind = 0) {
  face([[l,b,z], [r,b,z], [r,t,z], [l,t,z]], color, kind)
}

function fill(face, loop, holes, color, kind = 0) {
  const points = loop.slice(), cuts = []
  for (const path of holes) {
    cuts.push(points.length)
    points.push(...path)
  }
  const indices = earcut(points.flatMap(([x, y]) => [x, y]), cuts)
  for (let i = 0; i < indices.length; i += 3)
    face(indices.slice(i, i + 3).map(k => points[k]), color, kind)
}

// Faceted segmental heads, repeated on the gate, hooded panels and dormers.
function bow({ face }, x, y, half, rise, band, z, color) {
  const point = (i, dy) => {
    const u = i / 6 - 1
    return [x + half * u, y + rise * (1 - u * u) + dy, z]
  }
  for (let i = 0; i < 12; i++)
    face([point(i, 0), point(i + 1, 0), point(i + 1, band), point(i, band)], color)
}

function recess({ face }, holes, x, half, b, top, rise, z, color, kind) {
  const path = [[x-half,b,0], [x+half,b,0]]
  const n = rise ? 12 : 1
  for (let i = 0; i <= n; i++) {
    const u = 1 - 2 * i / n
    path.push([x+half*u, top+rise*(1-u*u), 0])
  }
  holes.push(path)
  const back = path.map(([x,y]) => [x,y,z])
  fill(face, back, [], color, kind)
  path.forEach((p,i) => {
    const j = (i + 1) % path.length
    face([p, path[j], back[j], back[i]], reveal, 0, i === 0 ? 1.14 : 0.84)
  })
}

function sash(f, holes, x, half, [b, t], floor) {
  const z = -0.16
  recess(f, holes, x, half, b, t, 0, z, glass, 9.375)
  for (const sign of [-1, 1]) {
    const l = x + sign * (half - 0.038)
    f.box(l-0.038,b,z,l+0.038,t,-0.02,frame)
    const bar = x + sign * half / 2
    panel(f, bar-0.016,b,bar+0.016,t,z+0.025,frame)
  }
  f.box(x-0.053,b,z,x+0.053,t,-0.075,frame)
  const transom = t - [0.51,1.12,0.77,0.52][floor]
  for (const y of [b+0.035, transom, t-0.035]) f.box(x-half,y-0.036,z,x+half,y+0.036,-0.054,frame)
  const count = [4,5,4,3][floor]
  for (let i = 1; i < count; i++) {
    const y = b + (transom - b) * i / count
    panel(f, x-half,y-0.015,x+half,y+0.015,z+0.028,frame)
  }
  if (floor === 1) panel(f, x-half,transom+0.53,x+half,transom+0.56,z+0.028,frame)
  f.box(x-half-0.09,b-0.11,-0.014,x+half+0.09,b+0.014,0.13,trim)
  if (floor === 0) {
    for (let i = -5; i <= 5; i++) {
      const u = x + i * 0.123
      f.box(u-0.014,b,-0.016,u+0.014,t,0.012,dark)
    }
    for (const y of [b+0.14,t-0.12]) f.box(x-half,y,-0.024,x+half,y+0.037,0.023,dark)
  }
}

function rail(f, x, w, z) {
  const { box, face } = f
  for (const y of [4.48,5.32]) box(x-w,y,z-0.038,x+w,y+0.06,z+0.043,dark)
  const count = w > 1 ? 10 : 4, dx = 2 * w / count
  for (let i = 0; i <= count; i++) {
    const u = x - w + i * dx
    box(u-0.016,4.5,z-0.025,u+0.016,5.34,z+0.025,dark)
    if (i === count) break
    const loop = (j, k) => [u+dx*(0.5+0.49*k*Math.cos(j*Math.PI/6)),4.91+0.39*k*Math.sin(j*Math.PI/6),z]
    for (let j = 0; j < 12; j++) face([loop(j,1),loop(j+1,1),loop(j+1,0.88),loop(j,0.88)],dark)
  }
}

function gate(f, holes, x) {
  const { box } = f
  recess(f, holes, x, 1.2, -0.08, 3.34, 0.27, -0.235, 0x172022, 0)
  for (const sign of [-1, 1]) {
    const c = x + sign * 0.57, u = x + sign * 0.14
    box(c-0.48,0.3,-0.23,c+0.48,2.64,-0.185,0x313638)
    panel(f,c-0.43,0.36,c+0.43,2.57,-0.18,0x192124)
    box(c-0.5,2.7,-0.23,c+0.5,2.79,-0.155,0x30383b)
    bow(f,c,2.62,0.41,-0.1,0.044,-0.134,0x454949)
    box(u-0.031,1.02,-0.24,u+0.031,1.4,-0.104,0xbb9861)
    const l = x + sign * 1.75
    box(l-0.066,2.74,0,l+0.066,3,0.39,dark)
    box(l-0.14,2.58,0.21,l+0.14,2.93,0.49,0xffcc79,9.25)
    for (const offset of [-0.13,0.13]) box(l+offset-0.016,2.55,0.47,l+offset+0.016,2.94,0.52,dark)
    for (const [y,r] of [[2.52,0.13],[2.93,0.22],[2.99,0.11]])
      box(l-r,y,0.35-r,l+r,y+0.06,0.35+r,dark)
  }
  box(x-0.21,3.72,0.04,x+0.21,3.99,0.102,0x284670)
  lettering(f,'15',x,3.765,0.112,0.29,0.177,frame,1,0)
}

function elevation(f, fit) {
  const { face, box, length:w } = f, holes = []
  gate(f, holes, fit.bays[0])
  fit.bays.forEach((x,i) => {
    if (i) sash(f,holes,x,0.75,fit.courses[0],0)
    sash(f,holes,x,0.81,fit.courses[1],1)
    sash(f,holes,x,0.84,fit.courses[2],2)
    const shoulder = i === 1 ? 1.46 : 1.2
    bow(f,x,3.32,shoulder,0.265,0.075,0.028,reveal)
    for (let j = -5; j <= 5; j++) {
      const u = j / 5, l = x+u*shoulder, r = x+u*(shoulder+0.33), y = 3.38+0.265*(1-u*u)
      face([[l,y,0.049],[l+0.029,y,0.049],[r+0.029,4.16,0.049],[r,4.16,0.049]], reveal)
    }
    // Carved panel below the upper sill: scrolls flank a raised boss.
    box(x-0.83,8.69,0,x+0.83,9.41,0.043,0xc3ad96)
    box(x-0.86,9.4,0,x+0.86,9.47,0.099,trim)
    box(x-0.16,8.88,0.04,x+0.16,9.29,0.11,limestone)
    bow(f,x,10.02,0.7,-0.166,0.069,0.091,trim)
    for (const sign of [-1,1]) {
      const l = x+sign*0.79
      box(l-0.075,9.85,0,l+0.075,10.12,0.115,trim)
      bow(f,x+sign*0.41,8.99,0.31,0.19,0.076,0.086,trim)
      bow(f,x+sign*0.51,9.05,0.24,-0.22,0.061,0.082,limestone)
    }
    if (i !== 1) rail(f,x,0.833,0.113)
  })
  fill(face, [[0,-0.65,0],[w,-0.65,0],[w,fit.eave,0],[0,fit.eave,0]],holes,limestone)
  for (const [l,r] of [[0.04,1.03],[3.63,4.59],[7.14,8.12],[10.63,w-0.04]]) {
    for (let i = 0; i < 34; i++) {
      const y = 0.08 + i * 0.394
      box(l,y,-0.012,r,y+0.355,0.071,trim)
    }
  }
  const x = fit.bays[1]
  box(0,4.13,-0.06,w,4.39,0.187,trim)
  box(x-2.09,4.12,0.12,x+2.09,4.48,0.938,trim)
  for (const l of [x-1.76,x+1.76]) {
    box(l-0.134,3.27,0.065,l+0.134,4.14,0.282,reveal)
    box(l-0.17,3.83,0.191,l+0.17,4.14,0.859,limestone)
    box(l-0.079,3.89,0.851,l+0.079,4.06,0.9,trim)
  }
  rail(f,x,1.99,0.864)
  for (const l of [x-1.99,x+1.99]) {
    for (let i = 0; i < 5; i++) box(l-0.02,4.48,0.1+i*0.16,l+0.02,5.35,0.14+i*0.16,dark)
    box(l-0.029,5.32,0.04,l+0.029,5.38,0.86,dark)
  }
  for (const [y,h,z] of [[13.47,0.13,0.16],[13.6,0.54,0.105],[14.14,0.09,0.49],[14.23,0.14,0.61],[14.37,0.19,0.72]])
    box(-0.047,y,-0.11,w+0.047,y+h,z,trim)
  for (let i = 0; i < 20; i++) {
    const u = (i+0.5)*w/20
    box(u-0.115,13.75,0.085,u+0.115,14.15,0.423,limestone)
    box(u-0.128,14.02,0.401,u+0.128,14.16,0.475,trim)
  }
}

function dormer(f, fit, x) {
  const { face, box } = f, holes = []
  sash(f,holes,x,0.61,fit.courses[3],3)
  const y = fit.dormer - 0.57
  fill(face, [[x-1,14.45,0],[x+1,14.45,0],[x+1,y,0],[x-1,y,0]],holes,trim)
  for (const s of [-1,1]) {
    const l = x + s
    face([[l,14.46,0],[l,14.46,-2],[l,y,-2],[l,y,0]],reveal)
    box(l-0.05,14.54,-0.04,l+0.05,17.18,0.068,limestone)
  }
  box(x-0.74,16.57,-0.02,x+0.74,16.69,0.137,limestone)
  box(x-1.16,y-0.12,-2,x+1.16,y,0.167,trim)
  for (let i = 0; i < 12; i++) {
    const p = j => {
      const u = j/6-1
      return [x+1.08*u,y+0.57*(1-u*u),0.085]
    }
    const a = p(i), b = p(i+1)
    face([a,b,[b[0],b[1],-2.15],[a[0],a[1],-2.15]],slate,5)
    face([[x,y,0.085],a,b],limestone)
  }
  bow(f,x,y,1.08,0.57,-0.078,0.104,slate)
  bow(f,x,y,0.97,0.46,-0.097,0.125,trim)
}

function shell(f, ring, fit) {
  const { face, box, length:w } = f
  const [[a,b],[c,d]] = ring, scale = (TILE / 4096) ** 2 / w
  const points = ring.map(([x,z]) => [
    ((x-a)*(c-a)+(z-b)*(d-b))*scale,
    ((x-a)*(d-b)-(z-b)*(c-a))*scale,
  ])
  function wall(p,q,base = -0.65) {
    face([p,q,[q[0],base,q[2]],[p[0],base,p[2]]],0x987b6a,0,0.87)
  }
  const [h,u,v] = fit.plane
  const sections = [[0,fit.eave],[0.27,fit.eave],[2],[5.18],[5.18,fit.deck],[9.42,fit.deck]]
  const slices = sections.map(([depth,level]) => [0,1].map(i => {
    const [end,dist] = points[i ? 2 : points.length-1]
    const x = i*w + (end-i*w)*depth/dist
    return [x,level ?? h+u*x+v*depth,-depth]
  }))
  for (let i = 1; i < slices.length; i++) {
    const [l,r] = slices[i-1], [a,b] = slices[i]
    face([l,r,b,a],i < 4 ? slate : 0x706865,5)
    if (i !== 4) { wall(l,a); wall(r,b) }
  }
  const [l,r] = slices.at(-1)
  const rear = [l,r,...points.slice(2).map(([x,d]) => [x,0,-d])].map(([x,,z]) => [x,fit.back,z])
  wall(rear[0],rear[1],fit.deck)
  for (let i = 1; i < rear.length; i++) wall(rear[i],rear[(i+1)%rear.length])
  const cap = earcut(rear.flatMap(([x,,z]) => [x,z]))
  for (let i = 0; i < cap.length; i += 3) face(cap.slice(i,i+3).map(k => rear[k]),0x706865,5)
  box(0.32,fit.back-0.01,-10,11.8,22.335,-9.48,0x887773,5)
  for (const [x,x1,d,d1,y] of fit.raised) box(x,fit.back-0.02,-d1,x1,y,-d,0x91827a,5)
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(f, ring, fit)
  elevation(f, fit)
  for (const x of fit.dormers) dormer(f, fit, x)
}
