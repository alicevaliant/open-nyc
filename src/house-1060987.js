import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'
import { lettering } from './lettering.js'

const buff = 0xf7e7c9, jamb = 0xad8a69, concrete = 0xadaea9, edge = 0xcfcec4
const metal = 0x343433, rail = 0x434d52, dark = 0x3a3833, glass = 0x617380
const left = 8.65, right = 16.98, base = 1.65

function pane(f, l, y, r, h, z, color, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// Three returns, a sill and the inset face; also used for the deep entry.
function inset(f, l, y, r, h, depth, back) {
  const z = -depth
  f.face([[l, y, 0], [l, y, z], [l, h, z], [l, h, 0]], jamb)
  f.face([[r, y, 0], [r, y, z], [r, h, z], [r, h, 0]], jamb)
  f.face([[l, h, 0], [r, h, 0], [r, h, z], [l, h, z]], dark)
  f.face([[l, y, 0], [r, y, 0], [r, y, z], [l, y, z]], concrete)
  pane(f, l, y, r, h, z, back)
}

function sash(f, l, y, r, h, n, ac) {
  inset(f, l, y, r, h, 0.165, metal)
  const unit = (r - l) / n, mid = (y + h) / 2
  for (let j = 0; j < n; j++) {
    const x = l + j * unit
    for (const [a, b, z] of [[y + 0.075, mid - 0.025, -0.143], [mid + 0.025, h - 0.074, -0.12]])
      pane(f, x + 0.045, a, x + unit - 0.045, b, z, glass, 9.375)
    if (j) f.box(x - 0.041, y, -0.16, x + 0.041, h, -0.065, metal)
  }
  f.box(l, mid - 0.027, -0.16, r, mid + 0.027, -0.078, metal)
  f.box(l - 0.024, y - 0.048, -0.17, r + 0.024, y + 0.012, 0.062, rail)
  if (ac != null) {
    const x = l + unit * (ac + 0.5)
    f.box(x - 0.294, y + 0.04, -0.14, x + 0.294, y + 0.43, 0.293, edge)
    pane(f, x - 0.27, y + 0.068, x + 0.27, y + 0.4, 0.305, metal)
    for (let j = 1; j < 6; j++) {
      const b = y + 0.07 + j * 0.054
      pane(f, x - 0.26, b, x + 0.26, b + 0.014, 0.318, rail)
    }
  }
}

function wings(f, fit) {
  // Fine pale horizontal joints, interrupted at the actual window returns.
  function brick(l, y, r, h) {
    pane(f, l, y, r, h, 0, buff)
    for (let j = Math.ceil(y / 0.112); j * 0.112 < h - 0.011; j++) {
      const t = j * 0.112
      pane(f, l, t, r, t + 0.009, 0.012, 0xd1bda3)
    }
  }
  const openings = [[0.54, 1.17], ...fit.bays]
  // Unit index within each opening, from the lowest row up.
  const units = [
    { 3: 1 }, { 1: 0, 3: 1, 4: 0 }, { 1: 0, 2: 1, 3: 0, 4: 1 },
    { 3: 1 }, { 2: 2, 4: 0 }, {},
  ]
  for (const [i, [l, r]] of openings.entries()) {
    let prev = base
    for (let j = 0; j < 6; j++) {
      const y = fit.sill + fit.pitch * j + (i === 0 ? 0.23 : 0), h = fit.sill + fit.pitch * j + fit.height
      brick(l, prev, r, y)
      sash(f, l, y, r, h, [1, 2, 3, 2, 2][i], units[j][i])
      prev = h
    }
    brick(l, prev, r, 18.21)
  }
  let last = 0
  for (const [l, r] of [...openings.slice(0, 3), [left, right], ...openings.slice(3)]) {
    brick(last, base, l, 18.21)
    last = r
  }
  brick(last, base, f.length, 18.21)
}

function entrance(f) {
  for (const [l, r] of [[0, left], [right, 22.76], [23.86, f.length]])
    pane(f, l, -0.34, r, base, 0, concrete)
  inset(f, 22.76, -0.34, 23.86, 1.54, 0.85, dark)
  pane(f, 22.76, 1.54, 23.86, base, 0, concrete)
  for (const [l, r] of [[left, 11.05], [14.35, right]]) {
    pane(f, l, -0.34, r, 4.15, 0, concrete)
    const x = (l + r) / 2
    pane(f, x - 0.247, 2.39, x + 0.247, 3.84, 0.043, metal)
    for (const y of [2.46, 3.15]) pane(f, x - 0.179, y, x + 0.179, y + 0.62, 0.065, glass, 9.375)
    pane(f, x - 0.32, 0.56, x + 0.32, 0.99, 0.028, 0x898781)
  }
  pane(f, 11.05, 3.05, 14.35, 4.15, 0, concrete)
  for (const y of [0.37, 1.02, 1.68, 2.34, 3.01, 3.67]) {
    const l = y < base ? 0 : left, r = y < base ? f.length : right
    pane(f, l, y, 11.05, y + 0.019, 0.013, 0x7d807e)
    pane(f, 14.35, y, Math.min(r, 22.76), y + 0.019, 0.013, 0x7d807e)
  }
  inset(f, 11.05, 0, 14.35, 3.05, 1.18, dark)
  f.box(11.05, -0.34, -1.18, 14.35, 0.035, 0.09, edge)
  for (const l of [11.15, 11.95, 12.75, 13.55]) {
    for (const [y, h] of [[0.23, 0.97], [1.06, 2.27], [2.38, 2.95]])
      pane(f, l, y, l + 0.71, h, -1.13, 0x394548, 9.375)
  }
  for (const x of [12.59, 12.84]) f.box(x, 0.92, -1.15, x + 0.041, 1.4, -1, edge)
  lettering(f, 'THE IVEY DELPH', 15.65, 2.1, 0.026, 1.48, 0.122, metal, 1, 0)
  lettering(f, 'APARTMENTS', 15.65, 1.92, 0.026, 1.44, 0.131, metal, 1, 0)
}

// The projecting lip wraps into the jambs; each terrace continues into a dark reveal.
function balconies(f, pitch) {
  const path = []
  const radius = 0.56
  for (const sign of [-1, 1]) for (let i = 0; i <= 8; i++) {
    const t = Math.PI * (sign < 0 ? i : 8 - i) / 16
    const x = sign < 0 ? left + radius : right - radius
    path.push([x + sign * radius * Math.cos(t), radius * Math.sin(t)])
  }
  function wrap(y, h, color, fill) {
    for (let i = 1; i < path.length; i++) {
      const [l, z] = path[i - 1], [r, d] = path[i]
      f.face([[l, y, z], [r, y, d], [r, h, d], [l, h, z]], color)
      if (fill) for (const height of [y, h]) {
        f.face([[12.81, height, 0], [l, height, z], [r, height, d]], height === y ? 0x787771 : color)
      }
    }
  }
  for (let i = 0; i < 5; i++) {
    const y = 4.15 + i * pitch, h = y + pitch
    inset(f, left, y, right, h, 1.45, 0x916e53)
    for (const l of [9.12, 13.2]) {
      pane(f, l, y + 0.24, l + 3.27, h - 0.33, -1.426, metal)
      for (let j = 0; j < 4; j++) {
        const x = l + 0.055 + j * 0.81
        pane(f, x, y + (j ? 0.93 : 0.31), x + 0.746, h - 0.39, -1.396, glass, 9.375)
      }
    }
    f.box(12.73, y, -1.45, 12.84, h, -0.25, concrete)
    wrap(y, y + 0.63, edge, true)
    for (const dz of [0.77, 1.054]) wrap(y + dz, y + dz + 0.058, rail, false)
    for (let j = 0; j <= 6; j++) {
      const x = left + radius + j * (right - left - radius * 2) / 6
      f.box(x - 0.021, y + 0.62, 0.503, x + 0.021, y + 1.11, 0.554, rail)
    }
  }
  const top = 4.15 + 5 * pitch
  pane(f, left, top, right, 18.21, 0, buff)
  wrap(top, top + 0.15, edge, true)
}

function shell(m, f, ring, roof) {
  const unit = TILE / 4096
  const [a, b] = ring, u = (b[0] - a[0]) * unit / f.length, v = (b[1] - a[1]) * unit / f.length
  const plan = ring.map(([x, z]) => [unit * ((x - a[0]) * u + (z - a[1]) * v),
    unit * ((z - a[1]) * u - (x - a[0]) * v)])
  const triangles = earcut(plan.flat())
  for (let i = 0; i < triangles.length; i += 3) {
    f.face(triangles.slice(i, i + 3).map(j => [plan[j][0], roof, plan[j][1]]), 0x787671)
  }
  for (let i = 1; i < ring.length; i++) {
    const wall = rowFrame(m, ring[i], ring[(i + 1) % ring.length], -0.68)
    pane(wall, 0, -0.34, wall.length, roof, 0, 0xb8a486)
    wall.box(0, roof, -0.18, wall.length, roof + 0.33, 0, 0xcab798)
  }
  f.box(0, roof, -0.21, f.length, 18.21, -0.012, buff)
  for (const h of [18.4, 18.69]) f.box(0, h, -0.16, f.length, h + 0.041, -0.1, rail)
  for (let j = 0; j <= 14; j++) {
    const x = 0.06 + (f.length - 0.12) * j / 14
    f.box(x - 0.017, 18.21, -0.157, x + 0.017, 18.72, -0.112, rail)
  }
  f.box(12.6, roof, -11.94, 17.46, 21.58, -8.6, concrete)
  f.box(12.6, roof, -12.94, 13.95, 21.58, -11.94, concrete)
  f.box(12.6, roof, -22.88, 15.75, 20.23, -16.77, 0xada08e)
}

export function draw(m, { ring, fit }) {
  const [a, b] = ring
  const f = rowFrame(m, a, b, -0.68)
  shell(m, f, ring, fit.roof)
  wings(f, fit)
  entrance(f)
  balconies(f, fit.pitch)
}
