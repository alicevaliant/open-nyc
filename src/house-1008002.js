import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const ivory = 0xf3e8d5, stone = 0xe5d5bd, cream = 0xfff6e6, shadow = 0xb6a58f
const frame = 0xbeb8aa, dark = 0x443c36, glass = 0x485a68, roof = 0x836e61
const prince = [2.89, 5.08, 7.6, 10.04, 12.22]
const greene = [1.44, 4.1, 6.79, 10.29, 12.9, 15.82, 19.1, 21.81, 24.41]
const levels = [[6.63, 9.51], [11.09, 13.67], [15.36, 17.72], [19.51, 21.46]]

function panel(f, l, y, r, h, z, color, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// The glass is behind the iron face. The low arch closes against the solid
// strip above each light; the sill sits on the projecting course below it.
function window(f, x, y, h, w, tint) {
  const l = x - w, r = x + w, z = -0.173
  const spring = h - 0.127
  for (const a of [l, r]) {
    f.face([[a, y, z], [a, spring, z], [a, spring, 0], [a, y, 0]], shadow)
    const b = a === l ? l - 0.065 : r
    panel(f, b, y, b + 0.065, spring, 0.023, cream)
  }
  panel(f, l, y, r, spring, z, tint, 9.375)
  f.face([[l, y, 0], [r, y, 0], [r, y, z], [l, y, z]], stone)
  function at(i, rise, depth) {
    const t = (i - 2) / 2
    return [x + w*t, h - 0.127*t*t + rise, depth]
  }
  for (let i = 0; i < 4; i++) {
    f.face([[x, spring, z], at(i, 0, z), at(i + 1, 0, z)], tint, 9.375)
    f.face([at(i, 0, z), at(i+1, 0, z), at(i+1, 0, 0.061), at(i, 0, 0.061)], shadow)
    f.face([at(i, 0, 0.061), at(i+1, 0, 0.061), at(i+1, 0.085, 0.061), at(i, 0.085, 0.061)], cream)
    f.face([at(i, 0.085, 0.061), at(i+1, 0.085, 0.061), at(i+1, 0.085, 0), at(i, 0.085, 0)], stone)
    f.face([at(i, 0, 0), at(i+1, 0, 0), [at(i+1,0,0)[0], h+0.19, 0], [at(i,0,0)[0], h+0.19, 0]], ivory)
  }
  const mid = (h + y) / 2 - 0.052
  panel(f, x - 0.052, y, x + 0.052, h, -0.098, ivory)
  panel(f, l, mid - 0.041, r, mid + 0.041, -0.114, frame)
  panel(f, l, mid, r, mid + 0.035, -0.105, cream)
}

function pier(f, x, y, h) {
  f.box(x - 0.128, y, -0.016, x + 0.128, h, 0.13, ivory)
  for (const d of [-0.091, -0.022, 0.047]) panel(f, x + d, y+0.16, x+d+0.04, h-0.19, 0.142, stone)
  panel(f, x - 0.163, h - 0.21, x + 0.163, h - 0.132, 0.151, stone)
  f.box(x - 0.21, h - 0.087, 0.058, x + 0.21, h, 0.212, cream)
  f.box(x - 0.161, y, 0, x + 0.161, y + 0.154, 0.175, stone)
}

function elevation(f, bays, w, quoins) {
  const { length: end, box } = f
  let base = 5.52
  for (const [y, h] of levels) {
    const cap = h + 0.19
    panel(f, 0, base, end, y, 0, stone)
    let left = 0
    for (const x of bays) {
      panel(f, left, y, x-w, cap, 0, ivory)
      window(f, x, y, h, w, y > 19 ? 0x344e63 : glass)
      left = x + w
    }
    panel(f, left, y, end, cap, 0, ivory)
    for (let i = 1; i < bays.length; i++) {
      const x = (bays[i-1] + bays[i]) / 2
      if (!quoins.some((q) => Math.abs(x-q) < 0.55)) pier(f, x, y, h+0.23)
    }
    for (const x of quoins) {
      box(x-0.211, y, -0.03, x+0.211, h+0.219, 0.117, ivory)
      for (let a = y + 0.32; a < h; a += 0.565) panel(f, x-0.211, a, x+0.211, a+0.038, 0.13, shadow)
    }
    box(-0.072, y-0.39, -0.08, end+0.072, y-0.19, 0.183, ivory)
    box(-0.112, y-0.188, -0.079, end+0.112, y-0.08, 0.276, shadow)
    box(-0.142, y-0.08, -0.086, end+0.142, y, 0.343, cream)
    box(-0.043, h+0.173, -0.05, end+0.043, h+0.3, 0.124, cream)
    base = cap
  }
  panel(f, 0, base, end, 24.49, 0, ivory)
  for (const [y, h, depth, c] of [[22.19, 22.32, 0.18, stone], [22.32, 22.45, 0.253, cream],
    [23.22, 23.35, 0.182, shadow], [23.62, 23.84, 0.36, ivory], [23.84, 24.11, 0.47, stone],
    [24.11, 24.36, 0.6, ivory], [24.36, 24.55, 0.742, cream]]) {
    box(-depth*0.433, y, -0.22, end+depth*0.433, h, depth, c)
  }
  for (const [a, b, dz] of [[5.4,5.72,0.322],[23.39,23.63,0.247]]) {
    for (let x = 0.12; x < end-0.15; x += 0.265) {
      panel(f, x, a, x+0.12, b, dz, cream)
      f.face([[x, a, 0], [x+0.12, a, 0], [x+0.12, a, dz], [x, a, dz]], shadow)
      for (const t of [x, x+0.12]) f.face([[t, a, 0], [t, a, dz], [t, b, dz], [t, b, 0]], stone)
    }
  }
  for (const x of [0.19, ...bays.slice(1).map((b,i) => (b+bays[i])/2), end-0.19]) {
    box(x-0.14, 22.46, -0.05, x+0.14, 23.74, 0.304, stone)
    box(x-0.18, 23.29, 0.21, x+0.18, 23.74, 0.538, ivory)
  }
}

function pediment(f) {
  const l = 8.56, r = 17.53, x = (l+r)/2
  f.face([[l,24.54,0.1], [r,24.54,0.1], [x,25.88,0.1]], stone)
  for (const a of [l, r]) {
    for (const [dy, z, c] of [[0,0.46,ivory],[0.21,0.68,cream]]) {
      const low = 24.41+dy, top = 25.68+dy
      f.face([[a,low,z], [x,top,z], [x,top+0.215,z], [a,low+0.215,z]], c)
      f.face([[a,low+0.215,z], [x,top+0.215,z], [x,top+0.215,-0.2], [a,low+0.215,-0.2]], stone)
    }
  }
}

function base(f, bays, entry = false) {
  const end = f.length
  let l = 0
  for (const x of bays) {
    const w = entry ? 1.04 : 0.897
    panel(f, l, -1.4, x-w, 5.52, 0, stone)
    panel(f, x-w, -1.4, x+w, 0, 0, shadow)
    panel(f, x-w, 0, x+w, 4.52, -0.18, entry ? dark : glass, 9.25)
    panel(f, x-w, 4.52, x+w, 5.52, 0, stone)
    for (const a of [x-w, x+w]) {
      f.face([[a, 0, 0], [a, 4.52, 0], [a, 4.52, -0.18], [a, 0, -0.18]], shadow)
      const p = a + (a > x ? 0.064 : -0.064)
      f.box(p-0.063, 0, -0.018, p+0.063, 4.67, 0.088, ivory)
    }
    f.box(x-w, 0, -0.21, x+w, entry ? 0.087 : 0.436, 0.051, stone)
    f.box(x-w, 4.52, -0.23, x+w, 4.66, 0.097, ivory)
    f.box(x-w, 3.46, -0.185, x+w, 3.68, 0.036, frame)
    if (entry) {
      f.box(x-0.055, 0, -0.2, x+0.055, 3.46, -0.051, ivory)
      for (const t of [x-0.2,x+0.2]) f.box(t-0.025, 1.05, -0.175, t+0.025, 1.73, -0.04, frame)
    }
    l = x+w
  }
  panel(f, l, -1.4, end, 5.52, 0, stone)
  f.box(-0.05, 4.79, -0.03, end+0.05, 4.91, 0.125, ivory)
  f.box(-0.13, 5.72, -0.058, end+0.13, 5.84, 0.401, cream)
  f.box(-0.152, 5.88, -0.045, end+0.152, 6.026, 0.42, stone)
}

function corner(f) {
  const mid = f.length / 2
  base(f, [mid], true)
  elevation(f, [mid+0.045], 0.959, [0.225, f.length-0.225])
  for (const [y, h] of levels) for (const x of [0.325, f.length-0.325]) pier(f, x, y, h+0.23)
  const at = (i, r) => [mid + r * Math.sin(i*Math.PI/8), 22.84 + r * Math.cos(i*Math.PI/8), 0.115]
  for (let i = 0; i < 16; i++) f.face([at(i,0.222), at(i,0.305), at(i+1,0.305), at(i+1,0.222)], cream)
  for (const x of [0, f.length]) {
    f.box(x-0.092, 24.54, 0.27, x+0.092, 24.776, 0.452, ivory)
    for (const d of [0.27, 0.452]) f.face([[x-0.092,24.775,d], [x+0.092,24.775,d], [x,25.06,0.36]], cream)
  }
}

export function draw(batch, { ring }) {
  const walls = ring.map((a,i) => rowFrame(batch, a, ring[(i+1)%ring.length], -0.68))
  const [p, c, g] = walls
  // Leave the reviewed 7.46 m Prince slot (x = 0.63–8.09) on its original wall plane.
  base(p, prince.slice(3))
  elevation(p, prince, 0.65, [0.29, p.length-0.214])
  corner(c)
  base(g, greene)
  elevation(g, greene, 0.704, [0.23, 8.56, 17.53, 26.36])
  pediment(g)
  for (const f of walls.slice(3)) panel(f, 0, -1.4, f.length, 24.12, 0, 0x977362)

  const [a,b] = ring, dx = b[0]-a[0], dz = b[1]-a[1]
  const scale = TILE / (4096 * Math.hypot(dx,dz))
  const plan = ring.map(([x,z]) => [((x-a[0])*dx+(z-a[1])*dz)*scale, ((z-a[1])*dx-(x-a[0])*dz)*scale])
  const ids = earcut(plan.flat())
  for (let i = 0; i < ids.length; i += 3) {
    p.face(ids.slice(i,i+3).map((j) => [plan[j][0],23.97,plan[j][1]]), roof, 5)
  }
  for (const [l,r,d,e,h] of [[2.57, 7.34, 16.31, 24.31, 27.4], [7.34, 12.56, 16.87, 27.27, 27.43], [12.56,14.7,24.76,28.54,26.53]]) {
    p.box(l, 23.93, -e, r, h-0.13, -d, 0x9f897b)
    p.box(l-0.046, h-0.135, -e-0.045, r+0.038, h, -d+0.044, roof, 5)
  }
}
