import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { wallPlan } from '../../facades.js'

// 90 Church Street, Vesey Street elevation only. Heights here are elevations
// in the scan, not distances from the sloping wall foot in the photograph.
const paving = 5.49, datum = -0.68 - paving, deck = 46.29
const stone = 0xcac1af, ash = 0xb1ab9f, light = 0xe0d9c8, reveal = 0x736d65
const frame = 0x373c3f, pane = 0x536775, panel = 0x787a75, dark = 0x303639

function vesey({ box, face, length }) {
  function rect(l, y, r, h, z, tint, kind = 0) {
    face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], tint, kind)
  }
  function sash(x, bottom, top, z, single = false) {
    const w = single ? 0.74 : 0.87
    rect(x - w, bottom, x + w, top, z, frame)
    rect(x - w + 0.1, bottom + 0.23, x + w - 0.1, top - 0.1, z + 0.02, pane, 9.25)
    const rail = bottom + (top - bottom) * 0.41
    rect(x - w, rail, x + w, rail + 0.11, z + 0.045, frame)
    rect(x - 0.034, bottom + 0.23, x + 0.034, top - 0.1, z + 0.045, frame)
    box(x - w - 0.07, bottom - 0.12, z - 0.03, x + w + 0.07, bottom, z + 0.19, ash)
  }
  const tiers = [[15.3, 18.9], [21.67, 25.15], [28.25, 31.65], [34.62, 37.77]]
  // The paired stacks sit in a common reveal. The broad piers die into
  // the spandrel just below the lowest of the four upper sashes.
  box(0, 4.17, -0.52, length, 14.6, -0.12, stone)
  box(0, 14.6, -0.52, length, 38.05, -0.32, panel)
  box(0, 14.32, -0.14, length, 14.69, 0.21, light)
  box(0, 4.17, -0.14, length, 6.25, 0.07, ash)
  const centers = Array.from({ length: 11 }, (_, i) => 58.93 + (i - 5) * 9.22)
  for (const x of centers) {
    box(x - 0.88, 14.69, -0.34, x + 0.88, 38.05, -0.045, ash)
    box(x - 2.86, 19.7, -0.33, x + 2.86, 21.42, -0.04, ash)
    box(x - 2.86, 20.85, -0.05, x + 2.86, 21.38, 0.09, light)
    for (const side of [-1, 1]) {
      const lane = x + side * 1.81
      for (const [lo, hi] of tiers) sash(lane, lo, hi, -0.25)
      for (const y of [26.69, 33.06]) {
        rect(lane - 0.86, y - 1.18, lane + 0.86, y + 1.22, -0.27, 0x878984)
        rect(lane - 0.61, y - 0.94, lane + 0.61, y + 0.94, -0.23, panel)
      }
      const rib = x + side * 2.83
      box(rib - 0.12, 14.69, -0.34, rib + 0.12, 38.05, 0.14, light)
      // The grade-level pairs are closer together than those above.
      const low = x + side * 1.48
      sash(low, 8.33, 11.8, -0.065)
      for (const dx of [-1, 1]) {
        const jamb = low + dx * 0.91
        box(jamb - 0.07, 8.21, -0.14, jamb + 0.07, 11.95, 0.09, ash)
      }
      if (x > 20 && x < 99) {
        rect(low - 0.61, 6.34, low + 0.61, 7.46, -0.075, dark)
        for (const d of [-0.21, 0.21]) {
          rect(low + d - 0.055, 6.34, low + d + 0.055, 7.46, -0.045, ash)
          rect(low - 0.61, 6.85 + d, low + 0.61, 6.96 + d, -0.045, ash)
        }
      }
    }
  }
  for (const a of [0, length - 0.22]) box(a, 4.17, -0.51, a + 0.22, 14.32, 0.018, stone)
  for (let i = 1; i < centers.length; i++) {
    const x = (centers[i - 1] + centers[i]) / 2
    box(x - 1.67, 14.69, -0.34, x + 1.67, 38.05, 0.07, stone)
    box(x - 1.67, 14.69, 0.055, x + 1.67, 15.41, 0.18, light)
    for (const dx of [-1.21, 1.21]) {
      box(x + dx - 0.1, 15.41, 0.06, x + dx + 0.1, 37.58, 0.16, stone)
    }
    box(x - 1.67, 37.58, 0.055, x + 1.67, 38.05, 0.22, light)
    box(x - 1.51, 6.77, -0.14, x + 1.51, 13.46, 0.035, reveal)
    rect(x - 1.37, 6.94, x + 1.37, 13.31, 0.052, panel)
    for (let k=-5; k<=5; k++) rect(x + k * 0.23 - 0.038, 7, x + k * 0.23 + 0.038, 13.26, 0.068, reveal)
  }
  for (const [l, x, r] of [[0, 5.15, centers[0] - 2.89], [centers.at(-1) + 2.89, 112.43, length]]) {
    box(l, 14.69, -0.34, x - 0.81, 38.05, 0.07, stone)
    box(x + 0.81, 14.69, -0.34, r, 38.05, 0.07, stone)
    for (const [lo, hi] of tiers) sash(x, lo, hi, -0.18, true)
    rect(x - 0.73, 9.38, x + 0.73, 10.95, -0.07, dark)
    for (const offset of [-0.45, -0.15, 0.15, 0.45]) {
      rect(x + offset - 0.03, 9.38, x + offset + 0.03, 10.95, -0.025, panel)
    }
    box(x - 0.81, 9.25, -0.13, x + 0.81, 9.38, 0.1, ash)
  }

  // Attic ribbon: one circular boss at each end; pairs between fluted piers.
  box(0, 38.05, -0.52, length, 39.78, 0.05, stone)
  box(0, 39.78, -0.52, length, 42.67, -0.27, dark)
  box(0, 42.67, -0.52, length, 47.12, 0.05, stone)
  for (const y of [39.58, 42.67, 46.99]) box(0, y, -0.31, length, y + 0.27, 0.26, light)
  const pitch = length / 38
  for (let i = 0; i < 38; i++) {
    const x = (i + 0.5) * pitch
    if (i === 0 || i % 3 === 2 || i === 37) {
      box(x - 0.84, 39.78, -0.29, x + 0.84, 42.67, 0.11, ash)
      for (const dx of [-0.6, 0, 0.6]) box(x + dx - 0.12, 39.78, 0.09, x + dx + 0.12, 42.67, 0.23, light)
    } else {
      box(x - 0.87, 39.78, -0.29, x + 0.87, 42.67, 0.09, ash)
      const rim = (a, z) => [x + Math.cos(a) * 0.78, 41.26 + Math.sin(a) * 0.78, z]
      for (let k = 0; k < 12; k++) {
        const a = k * Math.PI / 6, b = (k + 1) * Math.PI / 6
        face([rim(a, 0.085), rim(b, 0.085), rim(b, 0.28), rim(a, 0.28)], ash)
        face([rim(a, 0.28), rim(b, 0.28), [x, 41.26, 0.36]], light)
      }
      // Paired square vents directly beneath the parapet coping.
      for (let k = 0; k < 8; k++) {
        const a = k * Math.PI / 4, u = Math.cos(a), v = Math.sin(a)
        const p = (r, s) => [x + u * r - v * s, 45.03 + v * r + u * s, 0.085]
        face([p(0.21, -0.05), p(0.72, -0.14), p(0.72, 0.14), p(0.21, 0.05)], reveal)
      }
    }
  }
}

export function draw(m, { ring }) {
  const corners = ring.map((p) => p.map((v) => v * TILE / 4096))
  m.flat(corners, deck + datum, 0x777877, 5)
  vesey(rowFrame(m, ring[0], ring[1], datum))
  // Retain procedural masonry for the three unfitted returns.
  for (let i = 1; i < 4; i++) {
    const [x, z] = corners[i], [X, Z] = corners[(i + 1) % 4]
    const { code, left, bays } = wallPlan(Math.hypot(X - x, Z - z), deck + datum, 1, 8, undefined, 1935)
    m.quad(
      m.vertex(x, -2, z, stone, 0.63, code, left), m.vertex(X, -2, Z, stone, 0.63, code, left + bays),
      m.vertex(X, deck + datum, Z, stone, 0.87, code, left + bays), m.vertex(x, deck + datum, z, stone, 0.87, code, left),
    )
    const f = rowFrame(m, ring[i], ring[(i + 1) % 4], datum)
    f.box(0, deck, -0.48, f.length, 47.26, 0.02, ash)
  }
}
