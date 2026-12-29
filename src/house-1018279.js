import earcut from 'earcut'
import { TILE } from './geo.js'
import { wallPlan } from './facades.js'
import { rowFrame } from './row-frame.js'

const brick = 0xba6650, dark = 0x733e36, arch = 0xc5806a, stone = 0xa37a70
const cream = 0xfff1d7, shade = 0x453839, iron = 0x352d36, grade = -0.68

// Both pitched planes meet along a ridge slightly north of the centre line.
function shell(batch, ring) {
  const [a, b] = ring, f = rowFrame(batch, a, b, grade)
  const unit = TILE / 4096, u = (b[0] - a[0]) * unit / f.length, v = (b[1] - a[1]) * unit / f.length
  const plan = ring.map(([x, z]) => [
    unit * ((x - a[0]) * u + (z - a[1]) * v),
    unit * ((z - a[1]) * u - (x - a[0]) * v),
  ])
  const offset = ([x, z]) => x - 8.046 + 0.0167 * z
  const height = p => 15.373 + 0.00213 * p[1] + Math.min(0.5601 * offset(p), -0.5773 * offset(p))
  const atRidge = (p, q) => p.map((x, i) => x + (q[i] - x) * offset(p) / (offset(p) - offset(q)))
  const [l, r, back, end, j, k] = plan
  const peak = atRidge(l, r), rear = atRidge(back, end)
  for (const polygon of [[peak, r, back, rear], [l, peak, rear, end, j, k]]) {
    const ix = earcut(polygon.flat())
    const roof = polygon.map(p => [p[0], height(p), p[1]])
    for (let i = 0; i < ix.length; i += 3)
      f.face([roof[ix[i]], roof[ix[i + 1]], roof[ix[i + 2]]], 0x635b59)
  }
  const code = wallPlan(f.length, 11, 1, f.length, 3, 0, 'blank').code
  const path = [l, peak, r, back, rear, end, j, k, l]
  for (let i = 1; i < path.length; i++) {
    const p = path[i - 1], q = path[i]
    function corner([x, z], y) {
      return batch.vertex(a[0] * unit + u*x - v*z, y + grade, a[1] * unit + v*x + u*z,
        brick, 3, code, (i < 3 ? x : i === 3 ? -z : x + z) / 2.39)
    }
    batch.quad(corner(p, -1.32), corner(q, -1.32), corner(q, height(q)), corner(p, height(p)))
    if (i < 3) {
      const edge = (p, y, z) => [p[0], height(p) + y, z]
      for (const [y, t, c] of [[-0.39, -0.13, shade], [-0.13, 0.14, cream]]) {
        f.face([edge(p, y, .42), edge(q, y, .42), edge(q, t, .42), edge(p, t, .42)], c)
        f.face([edge(p, y, 0), edge(q, y, 0), edge(q, y, .42), edge(p, y, .42)], c)
      }
      f.face([edge(p, .14, 0), edge(q, .14, 0), edge(q, .14, .42), edge(p, .14, .42)], cream)
    }
  }
  return f
}

function panel(f, l, y, r, h, z, c, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], c, kind)
}
function arc(f, x, y, inner, outer, z, c, steps = 18) {
  function point(i, r) {
    const a = Math.PI * i / steps
    return [x + r * Math.cos(a), y + r * Math.sin(a), z]
  }
  for (let i = 0; i < steps; i++) {
    const band = [point(i, inner), point(i, outer), point(i + 1, outer)]
    if (inner) band.push(point(i + 1, inner))
    f.face(band, c)
  }
}

function light(f, x, bottom, spring, radius) {
  panel(f, x - radius, bottom, x + radius, spring, .065, 0x48424f, 9.375)
  arc(f, x, spring, 0, radius, .065, 0x4f4851)
  arc(f, x, spring, radius, radius + .09, .104, cream)
  arc(f, x, spring, radius + .09, radius + .16, .095, dark)
  for (const sign of [-1, 1]) {
    const x1 = x + sign * (radius + .04)
    f.box(x1 - .05, bottom, .02, x1 + .05, spring, .106, cream)
  }
  const mid = (spring + bottom) / 2
  for (const y of [bottom, mid, spring]) panel(f, x - radius, y, x + radius, y + .064, .115, cream)
  // Diamond leading simplified to a chain in each light.
  const n = Math.round((spring - bottom) / .45), step = (spring - bottom) / n
  for (let i = 0; i < n; i++) {
    const y = bottom + i * step
    for (const sign of [-1, 1]) {
      const dx = (radius - .03) * sign
      for (const h of [y, y + step]) {
        const t = y + step * .5
        f.face([[x, h, .085], [x + dx, t, .085], [x + dx, t + .019, .085], [x, h + .019, .085]], 0xa39283)
      }
    }
  }
}
function pair(f, x, y, spring, split = .5) {
  for (const sign of [-1, 1]) light(f, x + split * sign, y, spring, .386)
  f.box(x - split - .62, y - .16, -.04, x + split + .62, y, .22, stone)
  f.box(x - split - .57, y - .054, .135, x + split + .57, y, .25, cream)
}
function band(f) {
  f.box(0, 2.92, -.03, f.length, 3.06, .178, dark)
  f.box(0, 3.06, -.03, f.length, 3.18, .204, stone)
}
function nave(f) {
  band(f)
  f.box(0, 10.77, -.06, f.length, 11.04, .49, cream)
  f.box(0, 11.04, -.06, f.length, 11.23, .54, 0xeee2ca)
  light(f, 1.35, 4.49, 9.54, .387)
  f.box(.78, 4.33, -.05, 1.94, 4.5, .19, stone)
  f.box(.97, 0, -.01, 1.99, 2.73, .09, cream)
  panel(f, 1.06, .03, 1.9, 2.57, .116, shade)
  for (let i = 0; i < 6; i++) {
    const x = 4.12 + 3.35 * i
    pair(f, x, 4.49, 9.56, .56)
    f.box(x - 1.86, 3.18, -.04, x - 1.49, 10.8, .133, arch)
    for (const c of [x - .52, x + .52]) {
      panel(f, c - .36, .55, c + .36, 2.68, .044, shade)
      panel(f, c - .29, .66, c + .29, 2.6, .064, 0x50505b, 9.375)
      panel(f, c - .29, 1.67, c + .29, 1.73, .08, cream)
    }
  }
  for (const x of [6.84, 13.53, 20.26]) f.box(x - .073, .02, .08, x + .073, 10.81, .26, 0xc4b9a6)
}

function rail(f, a, b, z, base) {
  for (const y of [base + .12, base + 1.03]) f.box(a, y, z - .036, b, y + .063, z + .036, iron)
  const n = Math.ceil((b - a) / .23)
  for (let i = 0; i <= n; i++) {
    const x = a + (b - a) * i / n, r = i % 5 ? .017 : .042
    f.box(x - r, base, z - r, x + r, base + 1.12, z + r, iron)
  }
}
function porch(f) {
  const x = 7.94
  arc(f, x, 6.04, 0, 2.03, .13, shade)
  arc(f, x, 6.04, 2.03, 2.23, .21, arch, 32)
  arc(f, x, 6.04, 2.23, 2.29, .235, stone, 32)
  panel(f, x - 2.03, 2, x + 2.03, 6.04, .13, shade)
  arc(f, x, 6.04, 0, 1.77, .154, cream)
  panel(f, x - 1.77, 2, x + 1.77, 6.04, .154, cream)
  for (const s of [-1, 1]) {
    const c = x + s * 1.32
    arc(f, c, 4.98, 0, .36, .19, stone, 10)
    panel(f, c - .36, 2.12, c + .36, 4.98, .19, stone)
    panel(f, c - .27, 2.12, c + .27, 4.98, .207, cream)
    const pier = x + s * 1.93
    f.box(pier - .15, 2, -.03, pier + .15, 6.08, .34, cream)
    for (const y of [2.02, 5.22, 6.02]) f.box(pier - .22, y, .05, pier + .22, y + .16, .41, cream)
  }
  arc(f, x, 4.91, 0, .77, .21, 0x50413d)
  for (let i = 1; i < 8; i++) {
    const t = i * Math.PI / 8
    f.face([[x - .02, 4.91, .23], [x + .02, 4.91, .23], [x + .76 * Math.cos(t), 4.91 + .76 * Math.sin(t), .23]], cream)
  }
  panel(f, x - .85, 2.02, x + .85, 4.86, .196, stone)
  for (const l of [x - .81, x + .025]) {
    f.box(l, 2.02, .186, l + .786, 4.84, .228, 0xf5ecd7)
    for (const y of [2.31, 3.52]) panel(f, l + .09, y, l + .696, y + .98, .24, 0xe1d9c6)
  }
  // High landing with a sideways flight, not steps projecting across the sidewalk.
  f.box(6, -.17, .02, 9.58, 2.04, 1.5, brick)
  rail(f, 6, 9.58, 1.45, 2.04)
  for (let i = 0; i < 12; i++) {
    const a = 6 - .295 * (i + 1), h = (12 - i) * .17
    f.box(a, -.14, .06, a + .295, h, 1.5, stone)
    f.box(a + .12, h, 1.407, a + .164, h + 1.04, 1.451, iron)
  }
  f.face([[2.46, 1.12, 1.43], [6, 3.02, 1.43], [6, 3.117, 1.43], [2.46, 1.217, 1.43]], iron)
  rail(f, 9.83, 11.73, 1.23, .02)
  rail(f, 13.64, 15.38, 1.23, .02)
}

export function draw(batch, { ring }) {
  const f = shell(batch, ring)
  nave(rowFrame(batch, ring[1], ring[2], grade))
  band(f)
  for (const x of [3.26, 12.73]) {
    arc(f, x, 9.18, 0, .96, .022, shade)
    arc(f, x, 9.18, .96, 1.13, .046, arch)
    panel(f, x - .96, 4.47, x + .96, 9.18, .028, cream)
    pair(f, x, 4.48, 9.38, .47)
  }
  pair(f, 8, 9.46, 11.96, .52)
  panel(f, 7.32, 8.67, 8.69, 9.2, .04, stone)
  for (const x of [5.48, 10.56]) {
    f.box(x - .075, 3.15, -.016, x + .075, 10.74, .118, arch)
    f.box(x - .58, 10.49, -.03, x + .58, 10.98, .185, stone)
  }
  arc(f, 8.02, 10.75, 2.46, 2.56, .076, dark, 32)
  arc(f, 8.02, 10.75, 2.56, 2.74, .139, arch, 32)
  // Shallow blind roundels step up behind the rake.
  for (let i = -11; i <= 11; i++) {
    const x = 7.98 + i * .544, top = 14.37 - Math.abs(i) * .284
    const base = Math.abs(i) < 5 ? 10.75 + Math.sqrt(2.75 ** 2 - (i * .544) ** 2) : top - .52
    arc(f, x, top, 0, .185, .033, dark, 8)
    panel(f, x - .185, base, x + .185, top, .033, dark)
    panel(f, x - .12, base, x + .185, top - .013, .049, arch)
  }
  f.box(11.82, -.12, .02, 13.57, 2.73, .13, 0xab3837)
  panel(f, 12.08, .04, 13.31, 2.54, .16, shade)
  panel(f, 12.23, .04, 13.17, 1.95, .18, cream)
  f.box(11.76, 1.96, .13, 13.64, 2.06, .22, 0x8b3434)
  porch(f)
}
