// Frontage plane: Baxter Street. Both outer sections advance beyond the nave.
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

function shell({ face, length }, ring, fit) {
  const [a, b] = ring
  const local = ring.map(([x, z]) => {
    const u = b[0] - a[0], v = b[1] - a[1], scale = (TILE / 4096) ** 2 / length
    return [((x - a[0]) * u + (z - a[1]) * v) * scale, ((x - a[0]) * v - (z - a[1]) * u) * scale]
  })
  const wall = (p, q, floor = -0.45) => face([[p[0], floor, p[2]], [q[0], floor, q[2]], q, p], brick)
  function section(corners, height, omit = []) {
    const pts = corners.map(t => typeof t === 'number' ? local[t] : t)
      .map(([x, d]) => [x, height(x), -d])
    face(pts, slate, 5)
    for (let i = 0; i < 4; i++) {
      if (!omit.includes(i)) wall(pts[i], pts[(i + 1) % 4])
    }
  }
  // Linear interpolation keeps all three roof steps on the same rear wall.
  const [l, dl] = local[7], [r, dr] = local[6]
  const rear = x => [x, dl + (dr - dl) * (x - l) / (r - l)]
  const [p, u, q, v] = fit.planes, ridge = (q - p) / (u - v)
  const [left, right] = fit.shoulders
  section([[left, 0], [ridge, 0], rear(ridge), rear(left)], x => p + u * x, [0, 1])
  section([[ridge, 0], [right, 0], rear(right), rear(ridge)], x => q + v * x, [0, 3])
  section([8, [left, 4.37], rear(left), 7], x => 11.92 + 0.22 * x, [0, 1])
  section([[right, 8.59], 5, 6, rear(right)], x => 16.02 - 0.041 * x, [0, 3])
  const cut = [0, 4.37], wing = [length, 4.25]
  // Common façade planes through the median wall returns, not the stepped caps.
  local[10][1] = -1.38
  local[11] = [0, -1.38]
  local[2] = [length, -1.67]
  local[3][1] = -1.67
  section([10, 11, cut, 9], () => 19.24, [0])
  section([0, [left, 0], [left, 4.37], cut], x => p + u * x, [0, 1, 3])
  section([2, 3, [17.53, 4.25], wing], () => 19.27, [0])
  section([[right, 0], 1, wing, [right, 4.25]], x => q + v * x, [0, 1, 2, 3])
  section([[right, 4.25], [17.53, 4.25], 4, [right, 8.59]], () => 17.795, [0, 3])
}

const brick = 0x9e8266, slate = 0x655e5a, stone = 0xd7c7a8, light = 0xeee1c7
const recess = 0x776653, glass = 0x455057, iron = 0x322f2e, gold = 0xc19953

function panel(f, l, b, r, t, z, color, kind = 0) {
  f.face([[l,b,z], [r,b,z], [r,t,z], [l,t,z]], color, kind)
}

// Face the backing wall with coursed stone, leaving space for the recessed lights.
function ashlar(f, w, t, openings) {
  panel(f, 0, -0.45, w, t, -0.36, recess)
  const cuts = [-0.45, 0]
  for (let y = 0.52; y < t; y += 0.52) cuts.push(y)
  cuts.push(t, ...openings.flatMap(([,b,,h]) => [b,h]))
  const levels = [...new Set(cuts)].sort((a,b) => a - b)
  for (let i = 1; i < levels.length; i++) {
    const b = levels[i-1], h = levels[i], edges = [0, w]
    for (const [l, low, r, top] of openings) if (b >= low && h <= top) edges.push(l, r)
    edges.sort((a,b) => a-b)
    for (let j = 0; j < edges.length; j += 2) {
      const l = edges[j], r = edges[j+1]
      panel(f, l, b, r, h, 0, stone)
      if (Math.abs(h / 0.52 - Math.round(h / 0.52)) < 0.001)
        panel(f, l, h-0.014, r, h, 0.004, 0xaa987c)
    }
  }
}

function column(f, x, b, t, z, r, gilded = false) {
  const capital = gilded ? gold : light
  const ring = (i, y) => [x + r * Math.cos(i*Math.PI/4), y, z + r * Math.sin(i*Math.PI/4)]
  for (let i = 0; i < 8; i++) f.face([ring(i,b),ring(i+1,b),ring(i+1,t),ring(i,t)],
    light, 0, 0.76 + 0.26 * Math.sin((i+0.1)*Math.PI/4))
  for (const [y, a, color] of [[b,1.5,stone],[t-2*r,1.18,capital],[t-r,1.55,capital]])
    f.box(x-a*r, y, z-a*r, x+a*r, y+r, z+a*r, color)
}

function arch(f, x, b, spring, r, z, rings, door = false) {
  const n = r < 0.2 ? 6 : r < 1 ? 12 : 16
  const point = (i, radius, d) => [x + radius*Math.cos(i*Math.PI/n), spring + radius*Math.sin(i*Math.PI/n), d]
  const fill = door ? iron : glass, kind = door ? 0 : 9.375
  panel(f, x-r,b,x+r,spring,z,fill,kind)
  for (let i = 0; i < n; i++) {
    f.face([[x,spring,z], point(i,r,z),point(i+1,r,z)],fill,kind)
    let a = r, d = z
    for (const [width, depth, color] of rings) {
      const next = a + width
      f.face([point(i,a,d),point(i+1,a,d),point(i+1,next,depth),point(i,next,depth)], color)
      a = next
      d = depth
    }
    const p = point(i,r,0), q = point(i+1,r,0), h = spring + r
    const poly = [p,q]
    if (i !== n/2-1) poly.push([q[0],h,0])
    if (i !== n/2) poly.push([p[0],h,0])
    f.face(poly, stone)
  }
  for (const side of [-1,1]) {
    const u = x + side*r
    f.face([[u,b,z],[u,spring,z],[u,spring,0],[u,b,0]], recess)
  }
  if (!door) {
    panel(f,x-0.023,b,x+0.023,spring,z+0.026,iron)
    for (let h = spring; h > b; h -= 0.83) panel(f,x-r,h-0.044,x+r,h,z+0.032,iron)
  }
}

const mould = [[0,0.037,recess],[0.075,0.116,light],[0.062,0.052,stone],[0.072,0.1,light],[0.052,0.014,brick]]
function pair(f, x, b, h, r, spacing) {
  for (const u of [x-spacing, x+spacing]) arch(f,u,b,h-r,r,-0.225,mould)
  column(f,x,b,h-r,0.043,0.125)
  for (const u of [x-spacing-r-0.12,x+spacing+r+0.12]) f.box(u-0.135,h-r-0.104,0,u+0.135,h-r,0.137,light)
}

function band(f, l, r) {
  f.box(l,8.11,-0.1,r,8.21,0.107,light)
  for (let x = l+0.24; x < r-0.08; x += 0.54) f.box(x-0.09,7.79,0,x+0.09,8.12,0.156,stone)
  for (const [b,h,z,color] of [[8.2,8.32,0.19,brick],[8.32,8.42,0.24,slate],[8.42,8.53,0.31,light]])
    f.box(l,b,-0.05,r,h,z,color)
  for (let x = l+0.05; x < r; x += 0.159) panel(f,x-0.024,8.25,x+0.024,8.33,0.207,light)
}

function door(f, x, w, b, t) {
  panel(f,x-w,b,x+w,t,-0.287,iron)
  for (const u of [x-w,x+w]) f.box(u-0.072,b,-0.35,u+0.072,t,0.055,light)
  for (const sign of [-1,1]) {
    const u = x+sign*w*0.5
    for (const y of [b+0.08,b+1.21]) f.box(u-w*0.424,y,-0.29,u+w*0.424,y+1,-0.237,0x4a352d)
    f.box(x+sign*0.12-0.023,b+0.9,-0.24,x+sign*0.12+0.023,b+1.25,-0.188,gold)
  }
  f.box(x-w-0.12,t,-0.2,x+w+0.12,t+0.12,0.124,light)
}

function tower(f, w) {
  const x = w / 2, holes = [[x-0.9,0,x+0.9,3.05],[x-1.125,4.23,x+1.125,7.06]]
  const rows = [[8.54,10.65],[11.84,14.01],[15.12,17.35]]
  for (const [b,h] of rows) for (const u of [x-0.595,x+0.595]) holes.push([u-0.49,b,u+0.49,h])
  ashlar(f,w,18.81,holes)
  door(f,x,0.9,0,3.05)
  f.box(x-1.77,3.91,-0.1,x+1.77,4.13,0.193,stone)
  f.box(x-1.96,4.13,-0.1,x+1.96,4.24,0.32,light)
  arch(f,x,4.23,5.935,1.125,-0.322,mould,true)
  pair(f,x,4.23,6.36,0.386,0.52)
  for (const u of [x-1.075,x+1.075]) column(f,u,4.23,5.935,0.05,0.106)
  band(f,0,w)
  for (const [b,h] of rows) pair(f,x,b,h,0.49,0.595)
  f.box(-0.054,18.61,-0.33,w+0.054,18.79,0.154,slate)
  f.box(-0.105,18.79,-0.38,w+0.105,18.93,0.226,0x393333)
  f.box(0,18.81,-0.34,w,19.27,0,slate)
}

function ramp(f, x1,y1,x2,y2,h,z,color) {
  const edge = d => [[x1,y1,d],[x2,y2,d],[x2,y2+h,d],[x1,y1+h,d]]
  const a = edge(z), b = edge(-0.03)
  f.face(a,color)
  for (let i = 0; i < 4; i++) {
    const j = (i+1)%4
    f.face([a[i],a[j],b[j],b[i]],color,0,i === 0 ? 0.53 : 0.84)
  }
}

function nave(f) {
  const w = f.length, x = w/2
  const holes = [[x-2.22,0,x+2.22,7.46],[x-1.55,10.1,x+1.55,15.66]]
  for (const s of [-1,1]) {
    const u = x + s*3.53, v = x + s*4.76
    holes.push([u-0.814,10.1,u+0.814,13.86],[v-0.58,2.76,v+0.58,4.96])
  }
  ashlar(f,w,17.42,holes)
  f.face([[0,17.42,0],[x,20.62,0],[w,17.42,0]],stone)
  f.face([[0,17.42,-0.38],[x,20.62,-0.38],[w,17.42,-0.38]],brick)
  for (const s of [-1,1]) {
    ramp(f,x,20.38,x+s*x,17.18,0.28,0.21,slate)
    ramp(f,x,20.66,x+s*x,17.46,0.105,0.27,light)
    for (let j = 0; j < 9; j++) {
      const u = 0.36 + 0.645*j, t = 19.56 - 0.536*u, a = x + s*u
      f.box(a-0.113,t-0.38,0,a+0.113,t,0.092,stone)
      arch(f,a,t-0.21,t+0.12,0.142,0.014,[[0.093,0.092,light]],true)
    }
    const u = x + s*3.53, v = x + s*4.76
    arch(f,u,10.1,13.046,0.814,-0.25,mould)
    arch(f,v,2.76,4.38,0.58,-0.19,mould)
    for (const side of [-1,1]) {
      column(f,u+side*1.013,10.1,13.046,0.05,0.128)
      column(f,v+side*0.702,2.76,4.38,0.05,0.087)
    }
    f.box(v-0.74,2.676,0,v+0.74,2.76,0.139,light)
    band(f,s<0 ? 0 : w-2,s<0 ? 2 : w)
    ramp(f,x,9.68,x+s*3.98,8.14,0.265,0.36,light)
    ramp(f,x,9.95,x+s*3.98,8.41,0.13,0.411,slate)
    for (let i=0;i<6;i++) {
      const d = 0.31 + i*0.647, a = x+s*d, h = 9.51-0.389*d
      f.box(a-0.11,h-0.32,0,a+0.11,h,0.19,stone)
    }
  }
  f.box(x-0.107,20.37,-0.249,x+0.107,21.68,0.012,light)
  f.box(x-0.447,21.136,-0.249,x+0.447,21.334,0.012,light)
  f.box(x-0.452,17.46,0,x+0.452,18.36,0.083,light)
  panel(f,x-0.394,17.52,x+0.394,18.29,0.09,0x69654a)
  f.box(x-0.048,17.59,0.09,x+0.048,18.235,0.118,gold)
  f.box(x-0.315,17.93,0.09,x+0.315,18.031,0.118,gold)
  f.box(0.78,9.89,-0.055,w-0.78,10.1,0.258,light)
  arch(f,x,10.1,14.11,1.55,-0.34,mould,true)
  pair(f,x,10.1,14.79,0.59,0.749)
  for (let i = 0; i < 20; i++) {
    const p = (j,r,z) => [x+r*Math.cos(Math.PI*j/10),15.067+r*Math.sin(Math.PI*j/10),z]
    f.face([[x,15.067,-0.17],p(i,0.375,-0.17),p(i+1,0.375,-0.17)],glass,9.375)
    f.face([p(i,0.375,-0.17),p(i+1,0.375,-0.17),p(i+1,0.446,0.091),p(i,0.446,0.091)],light)
  }
  for (const u of [x-1.74,x+1.74]) column(f,u,10.1,14.11,0.049,0.154)
  arch(f,x,1.13,5.24,2.22,-0.334,[[0,0.39,brick],[0.14,0.425,light],[0.32,0.431,recess],[0.104,0.492,stone]],true)
  const point = (j,r) => [x+r*Math.cos(Math.PI*j/32),5.24+r*Math.sin(Math.PI*j/32),0.445]
  for (let i=0;i<32;i+=2) f.face([point(i,2.362),point(i+1,2.676),point(i+2,2.362)],light)
  f.box(x-2.85,4.51,-0.07,x+2.85,4.97,0.518,stone)
  f.box(x-2.91,4.97,-0.07,x+2.91,5.17,0.591,light)
  door(f,x,1.27,1.13,3.94)
  for (const s of [-1,1]) {
    for (const d of [1.681,2.337,2.977]) column(f,x+s*d,1.13,4.51,0.407,0.195,true)
    const u = x+s*2.67
    f.box(u-0.636,4.51,0,u+0.636,5.08,0.879,stone)
    f.box(u-0.74,5.08,0,u+0.74,5.24,0.953,light)
  }
  for (let i=0;i<7;i++) f.box(x-3.33,-0.12,-0.34,x+3.33,1.13-i*0.158,0.954+i*0.27,stone)
  for (const u of [x-2.122,x,x+2.122]) {
    for (let i=0;i<11;i++) {
      const z = 0.862+i*0.163
      f.box(u-0.02,0.967-i*0.091,z-0.02,u+0.02,1.991-i*0.091,z+0.02,iron)
    }
    f.face([[u,1.987,0.832],[u,1.045,2.52],[u,1.103,2.52],[u,2.045,0.832]],iron)
  }
}

export function draw(m, { ring, fit }) {
  const f = rowFrame(m,ring[0],ring[1],-0.68)
  shell(f,ring,fit)
  nave(f)
  for (const [l,z,w] of [[-5.91,1.38,5.91],[f.length,1.67,5.62]]) {
    tower({
      face: (pts,...args) => f.face(pts.map(([x,y,d]) => [x+l,y,d+z]), ...args),
      box: (a,b,c,d,e,g,color) => f.box(a+l,b,c+z,d+l,e,g+z,color),
    },w)
  }
  // Compact high returns behind the parapets; silhouettes only.
  f.box(-3.45,19.2,-2.37,-2.84,22.46,-0.57,brick)
  f.box(14.95,19.2,-1.56,15.73,21.1,-0.96,slate)
}
