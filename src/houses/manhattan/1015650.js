import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

// The 1912 print records relative tones, not the actual stone and metal colours.
const stone = 0xc7b8a6, ash = 0xb09f8d, trim = 0xe3d6be, reveal = 0x927e6d
const glass = 0x354552, metal = 0x3d3937, slate = 0x60646a, roof = 0x858483

function elevation({ face, box, length }, centers, avenue) {
  function panel(l, y, r, h, z, color, kind = 0) {
    face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
  }
  function jamb(x, y, h, z, color) {
    face([[x, y, z], [x, y, 0], [x, h, 0], [x, h, z]], color)
  }
  function flat(l, r, y, z, color) {
    face([[l, y, z], [r, y, z], [r, y, 0], [l, y, 0]], color)
  }
  function pier(l, r, y, h, color = stone) {
    panel(l, y, r, h, 0, color)
    jamb(l, y, h, -0.26, reveal)
    jamb(r, y, h, -0.26, ash)
  }
  function arch(x, r, y, spring, rise, head, tall) {
    const l = x - r, b = x + r
    const at = (i, z, d = 0) => {
      const a = Math.PI * i / 12
      return [x + (r + d) * Math.cos(a), spring + (rise + d) * Math.sin(a), z]
    }
    panel(l, y, b, spring, -0.25, glass, 9.25)
    panel(x - 0.06, y, x + 0.06, spring + rise, -0.19, metal)
    for (let i = 0; i < 12; i++) {
      const a = at(i, 0), c = at(i + 1, 0)
      face([a, c, [c[0], head, 0], [a[0], head, 0]], stone)
      face([a, c, at(i + 1, -0.25), at(i, -0.25)], reveal)
      face([at(i, -0.25), at(i + 1, -0.25), [x, spring, -0.25]], glass, 9.25)
      face([a, c, at(i + 1, 0.08, 0.15), at(i, 0.08, 0.15)], i % 2 ? ash : trim)
    }
    const breaks = tall ? [62.6, 66.24] : [4.24]
    for (const h of breaks) {
      panel(l, h, b, h + 0.82, -0.16, metal)
      for (const j of [h + 0.08, h + 0.69]) panel(l, j, b, j + 0.065, -0.12, reveal)
    }
    for (const j of [y + 1, spring - 0.13]) panel(l, j, b, j + 0.13, -0.15, metal)
    if (tall) {
      for (const p of [l, b]) box(p - 0.24, spring - 0.31, 0, p + 0.24, spring, 0.25, trim)
      box(x - 0.18, spring + rise - 0.1, 0, x + 0.18, spring + rise + 0.37, 0.22, trim)
    }
  }

  // A broad, shallow middle arch on Fifth spans two of the upper bay axes.
  const base = avenue ? [[centers[0], 1.22], [8.12, 3.22], [centers[3], 1.22]] : centers.map(x => [x, 1.27])
  let left = 0
  for (const [x, r] of base) {
    pier(left, x - r, -1.4, 10.25)
    arch(x, r, 0.26, 8.42, r > 2 ? 0.91 : 0.46, 10.25, false)
    panel(x - r, -1.4, x + r, 0.26, 0, ash)
    if (r > 2) {
      for (const d of [-1.7, 1.7]) panel(x + d - 0.1, 0.26, x + d + 0.1, 8.38, -0.13, metal)
      panel(x - r, 3.1, x + r, 3.63, -0.11, metal)
    }
    if (avenue && x > 12) {
      box(x - r - 0.13, 4.23, -0.22, x + r + 0.13, 4.51, 0.3, trim)
      panel(x - r, 0.26, x + r, 4.24, -0.09, ash)
      panel(x - 0.79, 0.26, x + 0.79, 2.87, -0.06, metal)
      for (let j = 0; j < 10; j++) {
        const p = i => [x + Math.cos(i * Math.PI / 10) * 0.79, 2.87 + Math.sin(i * Math.PI / 10), -0.06]
        face([[x, 2.87, -0.06], p(j), p(j + 1)], metal)
      }
    }
    left = x + r
  }
  pier(left, length, -1.4, 10.25)

  // Eleven regularly spaced tiers. The five middle stacks on 26th are tied
  // together vertically by recessed spandrels and capped by shallow arches.
  function row(y, h, top, shaft, last) {
    let start = 0
    for (const [i, x] of centers.entries()) {
      const center = shaft && !avenue && i >= 2 && i <= 6
      const r = center ? 1.16 : 1.28
      pier(start, x - r, y, h)
      flat(x - r, x + r, y, -0.25, trim)
      flat(x - r, x + r, h, -0.25, reveal)
      panel(x - r, y, x + r, h, -0.245, glass, 9.25)
      panel(x - r, y + 1.44, x + r, y + 1.52, -0.21, metal)
      const m = center ? 0.075 : 0.18
      pier(x - m, x + m, y, h, center ? metal : stone)
      if (center && last) {
        for (let j = 0; j < 10; j++) {
          const p = t => [x + t * r, h - 0.03 - 0.55 * t * t, 0.016]
          const a = p(j / 5 - 1), b = p((j + 1) / 5 - 1)
          face([a, b, [b[0], h, 0.016], [a[0], h, 0.016]], stone)
        }
      }
      start = x + r
    }
    pier(start, length, y, h)
    panel(0, h, length, top, 0, stone)
    if (shaft && !last && !avenue) {
      for (const x of centers.slice(2, 7)) {
        panel(x - 1.16, h, x + 1.16, top, 0.01, ash)
        panel(x - 1, h + 0.16, x + 1, top - 0.17, 0.03, reveal)
      }
    }
  }
  panel(0, 10.25, length, 10.74, 0, ash)
  row(10.74, 13.28, 14.58)
  for (let i = 0; i < 11; i++) {
    const y = 14.58 + i * 3.715
    row(y, y + 2.44, i === 10 ? 55.72 : y + 3.715, true, i === 10)
  }
  if (!avenue) {
    for (let i = 2; i <= 7; i++) {
      const x = (centers[i - 1] + centers[i]) / 2
      for (const dx of [-0.5, 0.5]) box(x + dx - 0.09, 14.08, 0, x + dx + 0.09, 55.2, 0.11, trim)
    }
  }
  row(55.72, 58.25, 59.8)
  left = 0
  for (const x of centers) {
    pier(left, x - 1.28, 59.8, 70.95)
    arch(x, 1.28, 59.8, 68.05, 1.39, 70.95, true)
    left = x + 1.28
  }
  pier(left, length, 59.8, 70.95)
  row(70.95, 72.96, 74.08)
  for (const [y, h, d] of [[9.99, 0.29, 0.47], [13.78, 0.29, 0.39], [55.07, 0.22, 0.24],
    [58.6, 0.34, 0.46], [59.12, 0.45, 0.68], [70.21, 0.31, 0.42], [73.33, 0.52, 0.64]]) {
    box(avenue ? 0 : -d, y - 0.15, 0, length + d, y, d * 0.69, reveal)
    box(avenue ? 0 : -d, y, 0, length + d, y + h, d, trim)
  }
}

function roofs({ face, box }, { west, east, flat }) {
  // The central roof is mostly flat behind a short steep front skirt. Only
  // the two end pavilions reach the higher pair of levels in the laser scan.
  function hip(l, r, depth, h) {
    const plan = (s, y) => [[l + s, y, -s], [r - s, y, -s], [r - s, y, -depth + s], [l + s, y, -depth + s]]
    const lo = plan(0, flat), hi = plan(2.16, h)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([lo[i], lo[j], hi[j], hi[i]], slate, 5, i === 0 ? 1 : 0.83)
    }
    face(hi, roof, 5)
    for (const z of [-2, -depth + 2]) {
      box(l + 1.92, h - 0.24, z - 0.24, r - 1.92, h + 0.11, z + 0.24, ash)
      box(l + 2, h + 0.11, z - 0.04, r - 2, h + 0.66, z + 0.04, metal)
      for (let i = 0; i <= 8; i++) {
        const x = l + 2 + (r - l - 4) * i / 8
        box(x - 0.05, h + 0.66, z - 0.05, x + 0.05, h + (i % 4 ? 0.96 : 1.66), z + 0.05, metal)
      }
    }
  }
  hip(0.1, 8.8, 15, west)
  hip(29.95, 38.84, 16.2, east)
  face([[8.8, flat, 0], [29.95, flat, 0], [29.95, 78.8, -1.94], [8.8, 78.8, -1.94]], slate, 5)
  for (const x of [8.8, 29.95]) {
    face([[x, flat, 0], [x, flat, -1.92], [x, 78.8, -1.92]], slate, 5)
  }
  box(8.8, flat, -2.33, 29.95, 78.8, -1.92, slate)
  box(8.7, 78.55, -2.36, 30, 78.88, -1.74, metal)
  box(7.3, flat, -14.55, 11.6, 77.73, -9.12, roof)
  box(22.4, flat, -15.2, 26, 79.58, -11.27, roof)
}

function dormer({ box }, x, y, z) {
  box(x - 0.77, y, z - 0.92, x + 0.77, y + 2.64, z, ash)
  box(x - 0.53, y + 0.18, z, x + 0.53, y + 2.31, z + 0.08, glass, 9.25)
  box(x - 0.89, y + 2.5, z, x + 0.89, y + 2.75, z + 0.22, trim)
}

export function draw(batch, { ring, fit }) {
  const front = rowFrame(batch, ring[0], ring[1], -0.68)
  const side = rowFrame(batch, ring[1], ring[2], -0.68)
  const { face } = front, unit = TILE / 4096
  const u = (ring[1][0] - ring[0][0]) * unit / front.length
  const v = (ring[1][1] - ring[0][1]) * unit / front.length
  const plan = ring.map(([x, z]) => {
    const a = (x - ring[0][0]) * unit, b = (z - ring[0][1]) * unit
    return [u * a + v * b, u * b - v * a]
  })
  const at = (i, y) => [plan[i][0], y, plan[i][1]]
  const cap = earcut(plan.flat())
  for (let i = 0; i < cap.length; i += 3) face(cap.slice(i, i + 3).map(p => at(p, fit.flat)), roof, 5)
  for (let i = 2; i < plan.length; i++) {
    const j = (i + 1) % plan.length
    face([at(i, -1.4), at(j, -1.4), at(j, fit.flat), at(i, fit.flat)], ash)
  }
  elevation(front, fit.street, false)
  elevation(side, fit.avenue, true)
  roofs(front, fit)
  for (const x of fit.street) dormer(front, x, fit.flat, -0.15)
  for (const x of fit.avenue) {
    dormer(side, x, fit.flat, -0.15)
    dormer(side, x, 78.34, -1.19)
  }
}
