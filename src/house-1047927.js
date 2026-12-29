import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'
import { lettering } from './lettering.js'

// 1025 Park Avenue. Looking east: the highest roof is behind the right wing.
const stone = 0xd3bcaa, ash = 0xe7d2bd, pale = 0xf7e5cf, reveal = 0x9d8373
const brick = 0x91685e, mortar = 0xb98b7d, iron = 0x29262b, lead = 0x665f59
const roof = 0x85817e, slate = 0x574e50, sash = 0x312a27, bronze = 0xaa8253

function shell(f, ring, { terrace, step, left, right, court }) {
  const { length: w, face } = f, unit = TILE / 4096
  const [a, b] = ring
  const u = (b[0] - a[0]) * unit / w, v = (b[1] - a[1]) * unit / w
  function local([x, z]) {
    const i = (x - a[0]) * unit, j = (z - a[1]) * unit
    return [u * i + v * j, v * i - u * j]
  }
  const [A, B, C, D] = ring.map(local)
  const at = ([x, d], y) => [x, y, -d]
  const l = d => [D[0] * d / D[1], d]
  const r = d => [w + (C[0] - w) * d / C[1], d]
  const rear = x => [x, D[1] + (x - D[0]) * (C[1] - D[1]) / (C[0] - D[0])]
  function wall(p, q, h, b = -1.3, tint = brick) {
    face([at(p, b), at(q, b), at(q, h), at(p, h)], tint, 0, 0.83)
  }
  function cap(p, q, r, s, h) {
    face([p, q, r, s].map(t => at(t, h)), roof, 5)
  }
  // The ashlar wall stops at the belt; brick above sets back from the two oriels.
  for (const [p, q] of [[l, A], [r, B]]) {
    wall(q, p(0.62), 5.03, -1.3, stone)
    wall(p(0.62), p(3), terrace)
    wall(p(3), p(9.1), step)
  }
  cap(A, B, r(0.62), l(0.62), 5.03)
  cap(l(0.62), r(0.62), r(3), l(3), terrace)
  wall(l(3), r(3), step, terrace)
  cap(l(3), r(3), r(9.1), l(9.1), step)
  const split = [7.45, 9.1], side = [7.45, 18], inside = [14.55, 18]
  wall(l(9.1), split, left, step)
  wall(l(9.1), D, left)
  wall(D, rear(7.45), left)
  cap(l(9.1), split, rear(7.45), D, left)
  wall(split, r(9.1), right, step)
  wall(split, side, right, left)
  wall(r(9.1), C, right)
  wall(C, rear(14.55), right)
  cap(split, r(9.1), r(18), side, right)
  cap(inside, r(18), C, rear(14.55), right)
  // Low return inside the notch at the rear.
  wall(side, rear(7.45), left, court)
  wall(side, inside, right, court)
  wall(inside, rear(14.55), right, court)
  cap(side, inside, rear(14.55), rear(7.45), court)
  wall(rear(7.45), rear(14.55), court)
}

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l,y,z], [r,y,z], [r,h,z], [l,h,z]], color, kind)
}

// A window spans a segment in plan, including the two splayed returns of each oriel.
function light(f, [l,z], [r,t], b, h, color, rows, center = false) {
  const { face } = f
  const p = (u, y, out) => [l + (r - l) * u, y, z + (t - z) * u + out]
  const strip = (a, y, c, top, d, tint, k = 0) =>
    face([p(a,y,d), p(c,y,d), p(c,top,d), p(a,top,d)], tint, k)
  const depth = center ? -0.17 : -0.092
  strip(0,b,1,h,depth,color,9.375)
  for (const a of [0,1]) face([p(a,b,0), p(a,h,0), p(a,h,depth), p(a,b,depth)], reveal)
  for (const y of [b,h]) face([p(0,y,0), p(1,y,0), p(1,y,depth), p(0,y,depth)], y === b ? ash : lead)
  for (const a of [0,0.94]) strip(a,b,a+0.06,h,depth+0.014,sash)
  for (const y of [b,h-0.054]) strip(0,y,1,y+0.054,depth+0.015,sash)
  const n = center ? 3 : 4
  for (let i=1; i<n; i++) strip(i/n-0.012,b,i/n+0.012,h,depth+0.021,center ? iron : lead)
  for (let i=1; i<rows; i++) {
    const y = b + i*(h-b)/rows, s = center && i === rows/2 ? 0.028 : 0.01
    strip(0,y-s,1,y+s,depth+0.024,center ? iron : lead)
  }
}

function centerWall(f) {
  const { box, length:w } = f, mid = w/2 + 0.116
  let start = 0
  for (const x of [mid-1.55, mid, mid+1.55]) {
    const l = x-0.395, r = x+0.395
    panel(f,start,5.03,l,10.91,-0.62,ash)
    panel(f,l,5.03,r,5.6,-0.62,ash)
    panel(f,l,7.84,r,8.79,-0.62,ash)
    panel(f,l,10.31,r,10.91,-0.62,ash)
    for (const [b,h,shade] of [[5.6,7.84,0x374048], [8.79,10.31,x > mid ? 0x627d92 : 0x455063]]) {
      light(f,[l,-0.62],[r,-0.62],b,h,shade,4,true)
      box(l-0.07,b-0.086,-0.63,r+0.07,b,-0.496,pale)
    }
    for (let y=7.91; y<10.9; y+=0.36) panel(f,start,y,l,y+0.016,-0.61,stone)
    start = r
  }
  panel(f,start,5.03,w,10.91,-0.62,ash)
  // Only fragments of the attic lights are visible through the canopy.
  start = 0
  for (const x of [mid-1.12, mid, mid+1.12]) {
    panel(f,start,10.91,x-0.402,15.04,-0.62,brick)
    panel(f,x-0.402,10.91,x+0.402,11.83,-0.62,brick)
    panel(f,x-0.402,13.23,x+0.402,15.04,-0.62,brick)
    light(f,[x-0.402,-0.62],[x+0.402,-0.62],11.83,13.23,0x677380,2,true)
    box(x-0.46,11.74,-0.65,x+0.46,11.83,-0.48,ash)
    start = x+0.402
  }
  panel(f,start,10.91,w,15.04,-0.62,brick)
  for (const [b,h,z,tint] of [[10.67,10.81,-0.41,ash],[10.81,10.91,-0.29,pale],
    [14.75,14.88,-0.41,stone],[14.88,15.04,-0.23,ash],[15.04,15.31,-0.11,pale],
    [15.31,16.41,-0.57,brick],[16.41,16.56,-0.48,ash]]) box(0,b,-0.93,w,h,z,tint)
}

function oriel(f, x) {
  const { face, box } = f
  const segments = [[x-2,-0.62], [x-1.19,0.31], [x+1.19,0.31], [x+2,-0.62]]
  function band(i, b, h, z, color) {
    const [l,s] = segments[i], [r,t] = segments[i+1]
    face([[l,b,s+z], [r,b,t+z], [r,h,t+z], [l,h,s+z]], color)
  }
  for (let i=0; i<3; i++) {
    const [l,s] = segments[i], [r,t] = segments[i+1]
    const n = i === 1 ? 3 : 1
    const along = a => [l+(r-l)*a/n, s+(t-s)*a/n]
    band(i,5.03,6.04,0,brick)
    for (let j=1; j<=9; j++) band(i,5.03+j*0.1,5.046+j*0.1,0.01,mortar)
    band(i,6.04,6.23,0,ash)
    band(i,8.56,8.71,0,pale)
    band(i,9.58,9.71,0,pale)
    band(i,10.55,10.89,0,ash)
    for (let j=0; j<n; j++) {
      const [a,z] = along(j+0.093), [c,d] = along(j+0.907)
      for (const [b,h,rows] of [[6.23,8.56,10], [8.71,9.58,4], [9.71,10.55,3]]) {
        light(f,[a,z],[c,d],b,h,rows === 10 ? 0x48505b : 0x596b76,rows)
      }
    }
    for (let j=0; j<=n; j++) {
      const [a,z] = along(j)
      box(a-0.081,6.04,z-0.19,a+0.081,10.56,z+0.081,pale)
    }
    for (const y of [6.14,10.76,10.91,11.77]) {
      const d = y === 10.91 ? 0.19 : 0.12
      face([[l,y,s-0.17], [l,y,s+d], [r,y,t+d], [r,y,t-0.17]], ash)
      band(i,y-0.115,y,d,pale)
    }
    // Pierced stone screens above each bay.
    for (let j=0; j<n; j++) {
      const [u,v] = along(j), [a,b] = along(j+1)
      box(u-0.06,10.91,v-0.18,u+0.06,11.68,v+0.08,stone)
      for (const [y,t] of [[10.96,11.62],[11.62,10.96],[11.29,11.29]]) {
        face([[u,y-0.053,v], [a,t-0.053,b], [a,t+0.053,b], [u,y+0.053,v]], pale)
      }
    }
  }
  box(x+1.94,10.91,-0.8,x+2.06,11.68,-0.54,stone)
  face([[x-2,10.91,-0.62], [x-1.19,10.91,0.31], [x+1.19,10.91,0.31], [x+2,10.91,-0.62]], stone)
  for (const [k,z,tint] of [[0.272,0.343,pale], [0.17,0.355,brick]]) {
    face([[x-k,5.57,z], [x,5.57+k,z], [x+k,5.57,z], [x,5.57-k,z]], tint)
  }
}

function base(f) {
  const { box, face, length:w } = f
  let start = 0
  for (const x of [4.12,6.93,w-6.77,w-3.86]) {
    const side = x < 5 || x > w-5
    const n = side ? 4 : 1, pitch = side ? 0.803 : 0.46
    const l = x - pitch*n/2, r = x + pitch*n/2
    const b = side ? 1.705 : 2.29, h = side ? 4.055 : 3.76
    panel(f,start,-1.3,l,5.03,0,ash)
    for (let y=0.22; y<4.3; y+=0.436) panel(f,start,y,l,y+0.017,0.01,stone)
    panel(f,l,-1.3,r,b,0,ash)
    panel(f,l,h,r,5.03,0,ash)
    box(l-0.08,b-0.08,-0.16,r+0.08,b,0.084,stone)
    const bar = side ? 3.08 : 2.97
    box(l,bar,-0.16,r,bar+0.13,0.07,pale)
    for (let j=0; j<n; j++) {
      const a = l+j*pitch
      light(f,[a+0.056,0],[a+pitch-0.056,0],b,h,0x384042,side ? 10 : 6)
    }
    for (let j=0; j<=n; j++) {
      const a = l+j*pitch
      box(a-0.059,b,-0.13,a+0.059,h,0.078,ash)
    }
    start = r
  }
  panel(f,start,-1.3,w,5.03,0,ash)
  for (const [b,h,d,tint] of [[4.13,4.23,0.13,pale],[4.23,4.34,0.19,stone],
    [4.34,4.77,0.26,ash],[4.77,4.91,0.36,pale],[4.91,5.03,0.48,slate]]) {
    box(0,b,-0.08,w,h,d,tint)
  }
  for (let j=0; j<=12; j++) {
    const a = w/2 + (j-6)*0.536
    for (const d of [-0.083,0,0.083]) box(a+d-0.027,4.35,0.25,a+d+0.027,4.75,0.34,stone)
  }
  for (const [l,r] of [[0,w/2-1.32],[w/2+1.32,w]]) {
    for (const y of [1.29,1.51]) box(l,y,1.06,r,y+0.031,1.1,iron)
    const n = Math.round((r-l)/0.167)
    for (let j=0; j<=n; j++) {
      const a = l+j*(r-l)/n
      box(a-0.015,-0.34,1.06,a+0.015,1.58,1.096,iron)
      face([[a-0.036,1.58,1.079], [a+0.036,1.58,1.079], [a,1.71,1.079]], iron)
    }
  }
}

function entry(f) {
  const { face, box } = f, x = f.length/2
  box(x-1.14,-0.26,0,x+1.14,0.156,1.04,stone)
  box(x-1.12,0.156,0,x+1.12,0.31,0.77,ash)
  box(x-0.895,0.31,0.02,x+0.895,2.91,0.09,iron)
  for (const side of [-1,1]) {
    const a = x+side*0.42
    panel(f,a-0.316,1.47,a+0.316,2.67,0.106,0x3d3934,9.375)
    box(a-0.335,0.47,0.08,a+0.335,1.25,0.134,0x211e1b)
    box(a-0.297,0.53,0.13,a+0.297,1.2,0.15,sash)
    box(a-side*0.31,1.29,0.114,a-side*0.31+0.037,1.53,0.184,bronze)
    const c = x+side*1.37
    for (let j=0; j<12; j++) {
      const post = (i,y) => [c+0.222*Math.cos(i*Math.PI/6),y,0.29+0.222*Math.sin(i*Math.PI/6)]
      face([post(j,0.29), post(j+1,0.29), post(j+1,4.14), post(j,4.14)], ash,0,0.88+0.12*Math.sin(j*Math.PI/6))
    }
    for (const [b,h,s] of [[-0.2,0.29,0.29],[4.08,4.21,0.26],[4.21,4.32,0.317],[4.32,4.86,0.269],[4.86,5.03,0.352]]) {
      box(c-s,b,0,c+s,h,0.29+s,b === 4.86 ? slate : pale)
    }
    const rosette = x+side*0.89
    for (let j=0; j<16; j++) {
      const at = k => {
        const r = k%2 ? 0.138 : 0.184
        return [rosette+r*Math.cos(k*Math.PI/8),3.97+r*Math.sin(k*Math.PI/8),0.022]
      }
      face([at(j), at(j+1), [rosette,3.97,0.134]], j%2 ? stone : pale)
    }
    const lantern = x+side*1.025
    box(lantern-0.03,2.43,0.16,lantern+0.03,2.49,0.25,iron)
    box(lantern-0.113,2.19,0.22,lantern+0.113,2.53,0.46,iron)
    panel(f,lantern-0.078,2.24,lantern+0.078,2.49,0.475,0xc6ae8d)
    box(lantern-0.014,2.22,0.46,lantern+0.014,2.52,0.49,iron)
    face([[lantern-0.151,2.53,0.46],[lantern+0.151,2.53,0.46],[lantern,2.73,0.46]], iron)
    box(x+side*0.996-0.097,0.31,0,x+side*0.996+0.097,2.96,0.18,stone)
  }
  box(x-0.731,1.37,0.081,x-0.21,1.49,0.163,lead)
  box(x-0.206,2.735,0.094,x+0.206,2.912,0.154,bronze)
  panel(f,x-0.192,2.75,x+0.192,2.9,0.163,iron)
  lettering(f,'1025',x,2.77,0.18,0.338,0.108,pale,1,0)
  const arc = (r,j,z) => [x+r*Math.cos(j*Math.PI/24),2.91+1.085*r*Math.sin(j*Math.PI/24),z]
  for (let j=0; j<24; j++) {
    face([arc(0.87,j,0.103), arc(0.87,j+1,0.103), [x,2.91,0.103]], 0x403830,9.375)
    for (const [a,c,z,tint] of [[0.87,0.946,0.16,iron],[0.946,1.16,0.195,pale],[1.16,1.232,0.252,stone]]) {
      face([arc(a,j,z), arc(c,j,z), arc(c,j+1,z), arc(a,j+1,z)], tint)
      face([arc(a,j,z), arc(a,j+1,z), arc(a,j+1,0.055), arc(a,j,0.055)], reveal)
    }
    if (j%3 === 0) face([arc(0.951,j,0.21), arc(1.158,j,0.21), arc(1.158,j+0.086,0.21), arc(0.951,j+0.086,0.21)], reveal)
  }
  face([[x-0.063,3.96,0.27], [x+0.063,3.96,0.27], [x+0.13,4.21,0.27], [x-0.13,4.21,0.27]], pale)
  box(6.53,1.51,0,7.14,2.03,0.05,lead)
}

function balcony(f) {
  const { box, face } = f, x = f.length/2
  box(x-3.08,5.02,0.03,x+3.08,6.14,0.463,stone)
  box(x-3.13,6.14,0,x+3.13,6.24,0.56,pale)
  for (const p of [x-2.96,x-1.39,x+1.39,x+2.96]) {
    box(p-0.19,5.02,0,p+0.19,6.23,0.676,ash)
    for (const b of [5.03,6.18]) box(p-0.258,b,0,p+0.258,b+0.139,0.75,pale)
  }
  box(x-0.308,5.52,0.431,x+0.308,6.04,0.72,stone)
  // Faceted shield flanked by curled relief, without attempting the carving.
  for (const s of [-1,1]) {
    face([[x,5.27,0.798], [x+s*0.332,5.54,0.723], [x+s*0.359,6.04,0.723], [x,6.11,0.798]], s < 0 ? pale : ash)
    for (let j=0; j<16; j++) {
      const at = (k,r) => [x+s*(0.26+r*Math.sin(Math.PI*k/16)),5.74+1.97*r*Math.cos(Math.PI*k/16),0.69]
      face([at(j,0.213), at(j,0.301), at(j+1,0.301), at(j+1,0.213)], j%3 ? pale : stone)
    }
  }
  face([[x-0.21,6.12,0.81],[x,6.53,0.81],[x+0.21,6.12,0.81],[x,6.018,0.81]], ash)
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch,ring[0],ring[1],-0.68)
  shell(f,ring,fit)
  centerWall(f)
  for (const x of [4.59,f.length-4.59]) oriel(f,x)
  base(f)
  entry(f)
  balcony(f)
}
