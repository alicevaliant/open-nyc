import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'
import { wallPlan } from './facades.js'

// The southwest, south and southeast strips outside 3781277912. The core,
// upper setbacks and equipment stay in the worker’s original building ranges.
function podium(m, ring) {
  const unit = TILE / 4096, top = 45.46 - 0.68
  const [a, b, c, d] = ring
  const west = ring.at(-2), corner = ring.at(-1)
  const rim = [a, b, c, d, [-1910, 2196], [-1925, 2247], [-2016, 2223], [-1998, 2169], west, corner]
  const cap = rim.map(([x, z]) => m.vertex(x * unit, top, z * unit, 0x9f9991, 1, 5))
  for (const j of earcut(rim.flat())) m.indices.push(cap[j])
  for (let i = 0; i < rim.length; i++) {
    if (i >= 4 && i <= 6) continue
    const [x, z] = rim[i], [X, Z] = rim[(i + 1) % rim.length]
    const length = Math.hypot(X - x, Z - z) * unit
    const { left, bays, code } = wallPlan(length, top, 1, 0, 11, 1887)
    const side = i === 2, kind = side ? code : 0
    const vertex = (p, q, h, t) => m.vertex(p * unit, h, q * unit, stone, side ? 0.83 : 1, kind, t)
    m.quad(vertex(x, z, -2, left), vertex(X, Z, -2, left + bays),
      vertex(X, Z, top, left + bays), vertex(x, z, top, left))
  }
}

const stone = 0xe4dbca, edge = 0xf2ead9, trim = 0xc0b6a7, shadow = 0x756e67
const iron = 0x383634, pane = 0x455767
const south = [3.32, 7.86, 12.54, 17.86, 22.82, 28.1, 33.5, 37.9, 42.26]
const west = [4.29, 8.3, 12.53, 16.8, 20.77, 24.91]
const floors = [13.1, 16.78, 20.48, 24.1, 27.83, 31.42]

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function jambs(f, l, y, r, h) {
  for (const x of [l, r]) {
    f.face([[x, y, 0.04], [x, h, 0.04], [x, h, 0.27], [x, y, 0.27]], x === l ? shadow : trim)
  }
  panel(f, l, y, r, h, 0.04, iron)
}

function light(f, x, y, width, height) {
  const l = x - width / 2, r = x + width / 2, h = y + height
  jambs(f, l, y, r, h)
  for (const t of [y, h]) {
    f.face([[l, t, 0.04], [r, t, 0.04], [r, t, 0.27], [l, t, 0.27]], t === h ? shadow : edge)
  }
  panel(f, l + 0.06, y + 0.06, r - 0.06, h - 0.06, 0.066, pane, 9.375)
  panel(f, l, y + height / 2 - 0.034, r, y + height / 2 + 0.034, 0.089, iron)
  panel(f, l - 0.08, y - 0.105, r + 0.08, y, 0.30, edge)
}

// Outer voussoirs, soffit and fanlight. The stone above the curve fills
// the interval to the next full-width belt, without covering the glass.
function arch(f, x, y, r, h, top, awning) {
  jambs(f, x - r, y, x + r, h)
  const point = (i, radius, z) => [x - radius * Math.cos(i * Math.PI / 10), h + radius * Math.sin(i * Math.PI / 10), z]
  const above = i => [point(i, r, 0)[0], top, 0.27]
  for (let i = 0; i < 10; i++) {
    const j = i + 1, a = point(i, r, 0.27), b = point(j, r, 0.27)
    const c = point(i, r, 0.04), d = point(j, r, 0.04)
    f.face([a, b, above(j), above(i)], stone)
    f.face([a, b, d, c], shadow)
    f.face([[x, h, 0.04], c, d], pane, 9.375)
    f.face([point(i, r, 0.32), point(j, r, 0.32), point(j, r + 0.22, 0.32), point(i, r + 0.22, 0.32)], i % 2 ? edge : 0xdacfba)
  }
  for (const side of [-1, 1]) {
    const l = side < 0 ? x - r + 0.10 : x + 0.04
    const right = side < 0 ? x - 0.04 : x + r - 0.10
    panel(f, l, y + 0.09, right, h - 0.09, 0.066, pane, 9.375)
  }
  panel(f, x - r, y + 1.55, x + r, y + 1.68, 0.10, iron)
  f.box(x - r - 0.09, y - 0.16, 0.02, x + r + 0.09, y, 0.37, edge)
  if (awning) {
    const outer = 1.15
    f.face([[x - r, h, 0.29], [x + r, h, 0.29], [x + r, h - 1, outer], [x - r, h - 1, outer]], 0xa6b9ca)
    panel(f, x - r, h - 1.28, x + r, h - 1, outer, 0x386197)
    for (const a of [x - r, x + r]) {
      f.face([[a, h, 0.29], [a, h - 1, outer], [a, h - 1, 0.29]], 0x91a7bf)
    }
  }
}

function row(f, bottom, top, centers, r, fill, l = 0, end = f.length) {
  for (const x of centers) {
    panel(f, l, bottom, x - r, top, 0.27, stone)
    fill(x)
    l = x + r
  }
  panel(f, l, bottom, end, top, 0.27, stone)
}

function belts(f) {
  for (const [y, h, z, color] of [
    [10.34, 10.62, 0.46, trim], [10.62, 11.03, 0.57, edge],
    [11.44, 11.62, 0.39, trim], [14.78, 14.95, 0.47, edge], [33.33, 33.55, 0.43, trim],
    [33.55, 33.84, 0.53, edge], [40.94, 41.18, 0.54, trim], [41.28, 41.53, 0.77, shadow],
    [41.53, 41.83, 0.94, edge], [44.82, 45.08, 0.46, trim], [45.08, 45.46, 0.55, edge],
  ]) f.box(0, y, 0, f.length, h, z, color)
}

function elevation(f, centers) {
  const w = f.length
  const pairs = centers.flatMap(x => [x - 0.78, x + 0.78])
  // Keep the existing 4.04 m frontage slot, centered 28.19 m along
  // Battery Place, clear from the paving through the top of its frame.
  const strips = centers === west ? [[0, w]] : [[0, 26.08], [30.30, w]]
  for (const [l, r] of strips) {
    const bays = centers.filter(x => x > l && x < r)
    panel(f, l, -1.32, r, 0.33, 0.27, stone)
    row(f, 0.33, 2.16, bays, 1.03, x => light(f, x, 0.33, 2.06, 1.83), l, r)
    panel(f, l, 2.16, r, 2.84, 0.27, stone)
    f.box(l, 2.44, 0, r, 2.67, 0.42, edge)
    row(f, 2.84, 10.12, bays, 1.5, x => {
      arch(f, x, 2.84, 1.5, 7.42, 10.12, centers === west ? x > 15 : x < 21)
    }, l, r)
  }
  if (centers === south) {
    row(f, 4.55, 10.12, [28.1], 1.5, x => arch(f, x, 4.55, 1.5, 7.42, 10.12, false), 26.08, 30.30)
  }
  for (const x of centers) f.box(x - 0.21, 8.86, 0.24, x + 0.21, 9.56, 0.47, trim)
  let prev = 10.12
  for (const h of floors) {
    panel(f, 0, prev, w, h - 1.22, 0.27, stone)
    row(f, h - 1.22, h + 1.22, pairs, 0.54, x => light(f, x, h - 1.22, 1.08, 2.44))
    prev = h + 1.22
  }
  if (centers === south) {
    // Low relief in the first spandrel band; no lettering or insignia.
    for (let i = 0; i <= centers.length; i++) {
      const x = ((centers[i - 1] ?? -1.32) + (centers[i] ?? w + 1.32)) / 2
      f.box(x - 0.66, 12.13, 0.23, x + 0.66, 14.21, 0.35, trim)
      panel(f, x - 0.45, 12.92, x + 0.45, 13.82, 0.39, shadow)
      f.face([[x - 0.45, 12.92, 0.39], [x + 0.45, 12.92, 0.39], [x, 12.50, 0.39]], shadow)
      panel(f, x - 0.36, 13.28, x + 0.36, 13.68, 0.44, stone)
    }
  }
  panel(f, 0, prev, w, 34.49, 0.27, stone)
  row(f, 34.49, 40.94, centers, 1.21, x => {
    arch(f, x, 34.49, 1.21, 38.76, 40.94, false)
    f.box(x - 1.27, 36.1, 0.075, x + 1.27, 36.54, 0.38, trim)
    panel(f, x - 1.21, 36.53, x + 1.21, 36.85, 0.17, iron)
  })
  panel(f, 0, 40.94, w, 42.3, 0.27, stone)
  row(f, 42.3, 43.85, pairs, 0.49, x => light(f, x, 42.3, 0.98, 1.55))
  panel(f, 0, 43.85, w, 45.01, 0.27, stone)
  for (let x = 0.38; x < w - 0.12; x += 0.72) f.box(x - 0.09, 41.09, 0.42, x + 0.09, 41.36, 0.71, edge)
  belts(f)
}

function chamfer(f) {
  const x = f.length / 2
  panel(f, 0, -1.32, f.length, 45.02, 0.024, stone)
  for (const h of [...floors, 35.61, 43.07]) light(f, x, h - 1.06, 1.65, 2.12)
  const p = (i, r, z) => [x + r * Math.cos(i * Math.PI / 10), 38.24 + r * Math.sin(i * Math.PI / 10), z]
  for (let i = 0; i < 20; i++) {
    f.face([p(i, 1.21, 0.34), p(i + 1, 1.21, 0.34), p(i + 1, 0.9, 0.34), p(i, 0.9, 0.34)], edge)
    f.face([p(i, 0.9, 0.34), p(i + 1, 0.9, 0.34), p(i + 1, 0.9, 0.07), p(i, 0.9, 0.07)], shadow)
    f.face([p(i, 0.9, 0.07), p(i + 1, 0.9, 0.07), [x, 38.24, 0.07]], pane, 9.375)
  }
  f.box(x - 1.46, 2.69, 0, x + 1.46, 6.88, 0.18, trim)
  f.box(x - 1.51, 6.81, 0, x + 1.51, 6.99, 0.41, edge)
  light(f, x, 0.26, 2.18, 1.88)
  belts(f)
}

export function draw(batch, { ring }) {
  podium(batch, ring)
  const wall = i => rowFrame(batch, ring[i], ring[(i + 1) % ring.length], -0.68)
  elevation(wall(0), south)
  elevation(wall(14), west)
  chamfer(wall(15))
}
