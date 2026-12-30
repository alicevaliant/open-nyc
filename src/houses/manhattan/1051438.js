import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const stone = 0xe1ceb6, cream = 0xf2e2ca, sand = 0xc4a988, joint = 0xa28c79
const paint = 0x38645b, shade = 0x193b35, iron = 0x232625, slate = 0x656975
const bays = [2.46, 5.98, 9.65]

// West to east, with positive z over the sidewalk. The rear wraps a polygonal bow.
function shell(f, ring, fit) {
  const { length, box, face } = f, [a, b] = ring, unit = TILE / 4096
  const u = (b[0] - a[0]) * unit / length, v = (b[1] - a[1]) * unit / length
  const [A, B, C, D, E, F, G, H, I, J, K, L, M] = ring.map(([x, z]) => {
    const i = (x - a[0]) * unit, j = (z - a[1]) * unit
    return [u * i + v * j, v * i - u * j]
  })
  const pos = ([x, d], h) => [x, h, -d]
  function wall(p, q, h, t = h, base = -1.2, tint = 0x998979) {
    face([pos(p, base), pos(q, base), pos(q, t), pos(p, h)], tint, 0, 0.86)
  }
  const right = (d) => [length + (C[0] - length) * d / C[1], d]
  const left = (d) => [M[0] * d / M[1], d]
  function roof(h, ...points) {
    for (let i = 2; i < points.length; i++) {
      face([points[0], points[i - 1], points[i]].map((p) => pos(p, h)), 0x8d8883, 5)
    }
  }
  const { eave, flat, bridge, bow, west, east, cap } = fit
  const profile = [[0, eave], [1.55, 18.15], [4.73, 20.22]]
  for (let i = 1; i < profile.length; i++) {
    const [d, h] = profile[i - 1], [s, t] = profile[i]
    face([pos(left(d), h), pos(right(d), h), pos(right(s), t), pos(left(s), t)], slate, 5)
    wall(left(d), left(s), h, t)
    wall(right(d), right(s), h, t)
    for (let j = 1; j < 13; j++) {
      const y = h + j * (t - h) / 13, z = -d - j * (s - d) / 13
      box(0, y, z - 0.04, right(-z)[0], y + 0.024, z + 0.034, 0x454958)
    }
  }
  const l = left(4.73), r = right(4.73), p = right(L[1]), q = right(23.14), n = [5.7, 23.14]
  wall(l, r, flat, flat, 20.22, slate)
  wall(l, M, flat); wall(M, L, flat); wall(r, p, flat)
  roof(flat, l, r, p, L); roof(flat, l, L, M)
  wall(L, p, flat, flat, bridge); wall(L, K, bridge); wall(p, q, bridge)
  roof(bridge, L, p, right(K[1]), K)
  roof(bridge, K, right(K[1]), right(G[1]), G)
  roof(bridge, G, right(G[1]), q, n)
  wall(K, G, bridge, bridge, bow); wall(G, n, bridge)
  for (const [s, t] of [[K, J], [J, I], [I, H], [H, G]]) wall(s, t, bow)
  roof(bow, K, J, I, H, G)
  wall(n, q, bridge, bridge, east); wall(n, F, east); wall(q, C, east)
  const mid = [F[0], D[1] + (C[1] - D[1]) * (F[0] - D[0]) / (C[0] - D[0])]
  wall(C, mid, east); wall(mid, F, east, east, west)
  roof(east, n, q, right(F[1]), F); roof(east, F, right(F[1]), C, mid)
  roof(west, F, mid, D, E); wall(mid, D, west); wall(D, E, west); wall(E, F, west)
  box(9, east - 0.1, -29.56, 11.32, cap, -26.58, sand)
  box(9.08, bridge - 0.1, -15, 11.49, fit.box, -13, sand)
}

export function draw(batch, {ring, fit}) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const { length: w, face, box } = f
  shell(f, ring, fit)
  function panel(l, b, r, t, z, c, kind = 0) {
    face([[l,b,z], [r,b,z], [r,t,z], [l,t,z]], c, kind)
  }
  function arc(x, y, z, r, h, width, tint) {
    const p = (i, t) => [x + (r + t) * Math.cos(i * Math.PI / 16), y + (h + t) * Math.sin(i * Math.PI / 16), z]
    for (let i = 0; i < 16; i++) face([p(i, 0), p(i, width), p(i + 1, width), p(i + 1, 0)], tint)
  }
  function light(x, half, lo, hi, rise, z, dormer = false) {
    const l = x - half, r = x + half, glass = z - 0.206, door = lo === 0, barred = lo === 1.04
    const pane = door ? 0x693420 : barred ? 0x232423 : dormer ? 0x6a818f : 0x384c56
    panel(l, lo, r, hi, glass, pane, door || barred ? 0 : 9.375)
    for (const a of [l, r]) face([[a,lo,z], [a,hi,z], [a,hi,glass], [a,lo,glass]], sand)
    face([[l,lo,z], [r,lo,z], [r,lo,glass], [l,lo,glass]], cream)
    if (!rise) face([[l,hi,z], [r,hi,z], [r,hi,glass], [l,hi,glass]], joint)
    else {
      // Close the spandrels above each semicircle, leaving its fanlight recessed.
      function p(i, depth, offset = 0) {
        const theta = Math.PI * i / 16 + offset
        return [x + half * Math.cos(theta), hi + rise * Math.sin(theta), depth]
      }
      for (let i = 0; i < 16; i++) {
        const a = p(i, z), b = p(i + 1, z)
        face([a, b, [b[0],hi+rise+0.03,z], [a[0],hi+rise+0.03,z]], stone)
        face([a, b, p(i+1, glass), p(i, glass)], sand)
        face([[x,hi,glass], p(i, glass), p(i+1, glass)], pane, 9.375)
        if (i && !(i % 2)) face([[x,hi,glass+0.02], p(i, glass+0.02), p(i, glass+0.02, 0.046)], dormer ? cream : paint)
      }
      arc(x, hi, z + 0.016, half, rise, 0.16, cream)
      arc(x, hi, z + 0.021, half + 0.1, rise + 0.1, 0.04, sand)
    }
    if (door) {
      for (const a of [x-0.6, x+0.6]) {
        for (const [s,t] of [[0.14,0.72],[0.8,2.63],[2.73,3.43]]) {
          box(a-0.49,s,glass,a+0.49,t,glass+0.05,0x46291d)
          box(a-0.445,s+0.047,glass,a+0.445,t-0.047,glass+0.08,0x804128)
        }
      }
      box(x-0.028,0,glass,x+0.028,hi,-0.08,0x40281e)
      box(x+0.6,1.22,glass,x+0.76,1.55,-0.054,0x362820)
      box(x+0.55,1.64,glass,x+0.83,1.71,-0.042,0x9e7951)
      return
    }
    const transom = dormer ? hi-0.81 : hi-0.93
    for (const a of dormer ? [l,r] : [l,x,r]) box(a-0.034,lo,glass,a+0.034,hi,glass+0.082,paint)
    for (const y of [lo,transom,hi-0.07]) box(l,y,glass,r,y+0.069,glass+0.09,paint)
    if (dormer) return
    for (const a of [x-half/2,x+half/2]) panel(a-0.014,lo,a+0.014,hi,glass+0.03,paint)
    for (let y=lo+0.45;y<hi-0.14;y+=0.46) panel(l,y,r,y+0.025,glass+0.033,paint)
    if (barred) {
      for (let a=l+0.09;a<r;a+=0.16) box(a-0.016,lo,glass+0.09,a+0.016,hi,-0.045,iron)
      for (const y of [1.26,2.81]) box(l,y,-0.063,r,y+0.048,-0.024,iron)
    }
    for (const s of [-1,1]) {
      const a = x + s * (half + 0.305), t = rise ? hi + 0.49 : hi
      box(a-0.315,lo,0,a+0.315,t,0.094,paint)
      for (let y=lo+0.076;y<t-0.085;y+=0.083) {
        if (Math.abs(y-transom)<0.06 || Math.abs(y-lo-0.94)<0.05) continue
        panel(a-0.257,y,a+0.257,y+0.065,0.101,shade)
      }
    }
  }

  // Stone piers between real cuts, with a separate wood gate at street left.
  for (const [lo,hi,rise,half] of [[1.04,3.34,0,0.69],[4.82,8.04,0.88,0.735],[10.84,13.33,0,0.68]]) {
    const bottom = lo<2 ? -1.2 : lo<6 ? 4.62 : 9.61
    const top = lo<2 ? 4.62 : lo<6 ? 9.61 : 15
    let start = 0
    for (const x of bays) {
      const gate = x===bays[0] && lo<2, a = gate ? 1.2 : half
      const b = gate ? 0 : lo, h = gate ? 3.56 : hi
      panel(start,bottom,x-a,top,0,stone)
      panel(x-a,bottom,x+a,b,0,stone)
      panel(x-a,h+(rise ? rise+0.03 : 0),x+a,top,0,stone)
      light(x,a,b,h,rise,0)
      if (!gate) box(x-a-0.33,b-0.16,-0.02,x+a+0.33,b,0.178,cream)
      start = x+a
    }
    panel(start,bottom,w,top,0,stone)
  }
  for (const x of [0.48,4.2,7.83,w-0.49]) {
    const outer = x<1 || x>11, l = x-0.483, r = x+0.483
    box(l,-0.22,-0.02,r,outer ? 14.52 : 4.33,0.047,stone)
    box(l,-0.22,0.04,r,0.71,0.078,0xb8afa2)
    for (let y=0.71;y<(outer?14.43:4);y+=0.385) panel(l,y,r,y+0.025,0.056,joint)
    for (const offset of [-0.09,0,0.09]) {
      const a = x+offset
      face([[a-0.04,3.24,0.07],[a-0.04,4.39,0.93],[a+0.04,4.39,0.93],[a+0.04,3.24,0.07]],cream)
      for (const b of [a-0.04,a+0.04]) face([[b,3.24,0.07],[b,4.39,0.93],[b,4.39,0.07]],sand)
    }
    box(x-0.17,4.25,0.04,x+0.17,4.61,0.973,cream)
    box(x-0.1,4.32,0.96,x+0.1,4.52,1,sand)
  }
  box(0.25,1.23,0.05,0.78,1.66,0.1,0x474042)
  for (const x of bays) {
    for (let i=-3;i<=3;i++) {
      const a = x+i*0.371, b = x+i*0.441
      face([[a-0.168,3.63,0.043],[a+0.168,3.63,0.043],[b+0.215,4.24,0.043],[b-0.215,4.24,0.043]],sand)
    }
    box(x-0.99,13.41,0,x+0.99,13.54,0.13,cream)
    box(x-0.09,13.34,0,x+0.09,13.83,0.19,sand)
    for (const s of [-1,1]) box(x+s*0.97-0.1,10.23,0,x+s*0.97+0.1,10.68,0.144,sand)
    for (let i=-9;i<9;i++) {
      const p = (t,k) => [x+t*0.096,10.13+0.51*(t/9)**2+k,0.081]
      face([p(i,0),p(i+1,0),p(i+1,0.106),p(i,0.106)],cream)
    }
    const z = 0.234
    box(x-0.931,15,-1.52,x+0.931,16.65,z-0.27,stone)
    // Cheeks stop short of the glass plane in the central opening.
    for (const s of [-1,1]) {
      const a=x+s*0.8
      box(a-0.157,15,-1.44,a+0.157,16.67,z+0.07,cream)
      box(a-0.2,15,0,a+0.2,15.28,z+0.135,sand)
    }
    for (let i=0;i<16;i++) {
      const p=(j,d)=>[x+0.938*Math.cos(Math.PI*j/16),16.65+1.34*Math.sin(Math.PI*j/16),d]
      face([p(i,z),p(i+1,z),p(i+1,-1.6),p(i,-1.6)],slate)
      const rim = (j) => [x+0.645*Math.cos(Math.PI*j/16),16.65+0.75*Math.sin(Math.PI*j/16),z-0.013]
      face([rim(i),rim(i+1),p(i+1,z),p(i,z)],stone)
    }
    arc(x,16.65,z+0.01,0.645,0.75,0.31,stone)
    arc(x,16.65,z+0.057,0.92,0.983,0.072,cream)
    arc(x,16.65,z+0.013,0.81,0.847,0.106,sand)
    light(x,0.645,15,16.65,0.75,z,true)
  }
  box(0,4.58,0,w,4.82,1.037,cream)
  for (const y of [4.87,5.47,5.74]) box(0,y,0.95,w,y+0.043,1,iron)
  for (const x of [0,w]) box(x-0.02,5.74,0,x+0.02,5.783,0.98,iron)
  for (let i=0;i<=30;i++) {
    const x=w*i/30
    box(x-0.018,4.82,0.95,x+0.018,5.78,0.994,iron)
    if (i===30) break
    const a=x+w/60
    arc(a,5.21,0.984,0.139,0.415,0.023,iron)
    arc(a,5.21,0.984,0.139,-0.251,-0.023,iron)
  }
  for (let i=0;i<20;i++) {
    const a=0.217+i*(w-0.434)/19
    box(a-0.082,14.39,0,a+0.082,14.72,0.48,sand)
    box(a-0.111,14.58,0,a+0.111,14.72,0.589,cream)
  }
  box(0,14.68,0,w,14.87,0.61,sand)
  box(0,14.87,0,w,15,0.693,cream)
}
