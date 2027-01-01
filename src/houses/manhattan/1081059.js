import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { bars } from '../../kit/bars.js'
import { panel } from '../../kit/panel.js'

const brick = 0x995e50, pale = 0xdac9ae, cut = 0xb9a288, ashlar = 0xc9b297
const iron = 0x3e3735, shade = 0x302e2e, gleam = 0x675749
const sills = [10.46, 13.44, 16.87, 20.54, 23.74, 27.06, 30.18, 33.72, 37.67, 39.87]
const centers = [9.55, 11.22, 12.89]
const stacks = [2.14, 5.95, 16.02, 19.75]

// The facets continue between floors. Only a stack end needs a cap.
const profile = [[-1.27, 0.02], [-0.62, 0.71], [0.62, 0.71], [1.27, 0.02]]
function oriel({ face }, x, y, top, bottom, end) {
  for (let i = 0; i < 3; i++) {
    const [u, z] = profile[i], [v, d] = profile[i + 1]
    const p = (t, h, offset = 0) => [x + u + (v - u) * t, h, z + (d - z) * t + offset]
    const light = [1.06, 0.94, 0.76][i]
    function strip(b, t, depth, color, kind = 0) {
      face([p(0, b, depth), p(1, b, depth), p(1, t, depth), p(0, t, depth)], color, kind, light)
    }
    // Return both edges of each rail to the facet. The underside is the
    // visible edge when looking up the stacks from the opposite curb.
    function rail(b, t, depth, color) {
      strip(b, t, depth, color)
      face([p(0, b), p(1, b), p(1, b, depth), p(0, b, depth)], iron, 0, 0.56)
      face([p(0, t), p(1, t), p(1, t, depth), p(0, t, depth)], gleam, 0, light)
      if (i !== 1 && depth > 0.035) {
        const e = i === 0 ? 0 : 1
        face([p(e, b, 0.035), p(e, t, 0.035), p(e, t, depth), p(e, b, depth)], iron, 0, light)
      }
    }
    if (i !== 1) {
      const e = i === 0 ? 0 : 1
      face([p(e, bottom, -0.02), p(e, top, -0.02), p(e, top, 0.035), p(e, bottom, 0.035)], shade, 0, light)
    }
    strip(bottom, y, 0, iron)
    strip(y, top, 0, i === 1 ? 0x59626b : 0x748088, 9.375)
    const mid = (top + y) / 2
    rail(mid - 0.034, mid + 0.034, 0.024, shade)
    for (const h of [bottom + 0.12, y - 0.15]) rail(h, h + 0.042, 0.016, gleam)
    for (const h of [y, top]) rail(h - 0.065, h, 0.067, shade)
    for (const a of [0, 0.94]) {
      const b = a + 0.06, edge = a === 0 ? b : a
      face([p(a, bottom, 0.035), p(b, bottom, 0.035), p(b, top, 0.035), p(a, top, 0.035)], shade, 0, light)
      face([p(edge, bottom), p(edge, top), p(edge, top, 0.035), p(edge, bottom, 0.035)], iron, 0, 0.74)
    }
  }
  // The two lower ends are inside the ledges at the base and cornice.
  if (end) face(profile.map(([u, z]) => [x + u, top, z]), iron)
}

function frontage(f) {
  const { length: w, face, box } = f
  let below = 9.54
  for (const [i, y] of sills.entries()) {
    const top = y + (i === 0 ? 1.95 : i === 8 ? 1.19 : i === 9 ? 1.88 : 2.09)
    panel(f, 0, below, w, y, 0, brick)
    const band = i === 8 ? pale : ashlar
    panel(f, 0, y - 0.59, w, y - 0.28, 0.016, band)
    if (i > 0 && i < 8) {
      // Dark grilles under the middle light. Spacing is schematic.
      panel(f, 10.79, y - 0.6, 11.65, y - 0.12, 0.03, shade, 0, 0.56)
      bars(f, { x: 11.22, first: -2, count: 5, pitch: 0.19 }, [
        [0.028, y - 0.6, y - 0.12, 0.022, 0.08, gleam],
      ])
    }
    let left = 0
    for (const x of centers) {
      const l = x - 0.545, r = x + 0.545
      panel(f, left, y, l, top, 0, brick)
      left = r
      for (const a of [l, r]) {
        face([[a, y, 0], [a, top, 0], [a, top, -0.23], [a, y, -0.23]], cut)
        const u = a === l ? a - 0.22 : a
        panel(f, u, y, u + 0.22, top, 0.043, pale)
      }
      for (const h of [y, top]) face([[l, h, 0], [r, h, 0], [r, h, -0.23], [l, h, -0.23]], cut)
      panel(f, l, y, r, top, -0.23, 0x4d5861, 9.375)
      box(l, y + (top - y) * 0.48, -0.22, r, y + (top - y) * 0.48 + 0.065, -0.14, shade)
      box(l - 0.24, top, -0.03, r + 0.24, top + 0.13, 0.09, band)
    }
    panel(f, left, y, w, top, 0, brick)
    box(8.99, y - 0.12, -0.1, 13.45, y, 0.18, pale)
    if (i !== 9) for (const x of stacks) oriel(f, x, y, top, i === 8 ? 37.25 : below, i === 7)
    below = top
  }
  panel(f, 0, below, w, 44, 0, brick)
  for (const x of stacks) {
    for (const l of [x - 1.5, x + 1.28]) panel(f, l, 9.74, l + 0.22, 42, 0.023, pale)
    for (const a of [x - 1.15, x + 0.05]) {
      panel(f, a, 40.15, a + 1.09, 41.82, 0.056, 0x55606b, 9.375)
      box(a, 40.92, 0.06, a + 1.09, 40.98, 0.12, iron)
    }
    oriel(f, x, 39.81, 40.02, 38.86, true)
  }
  for (const x of [0, w - 0.33]) panel(f, x, 9.54, x + 0.33, 43.8, 0.026, pale)
  for (const [h, d] of [[36.57, 0.38], [36.96, 0.8], [42, 0.27]]) {
    box(0, h, -0.04, w, h + 0.25, d, cut)
    box(0, h + 0.25, -0.04, w, h + 0.4, d + 0.12, pale)
  }
  // The 44 m lip was sampled outboard of the wall, not at the deck.
  // Approximate its edge within the 0.12–0.86 m projection strip.
  box(0, 43.56, -0.04, w, 43.81, 0.34, cut)
  box(0, 43.81, -0.005, w, 44, 0.8, pale)
  for (let x = 0.2; x < w - 0.3; x += 0.48) box(x, 43.24, 0, x + 0.19, 43.56, 0.26, pale)
  for (let x = 0.3; x < w; x += 3.54) {
    box(x, 35.71, 0, x + 0.36, 36.61, 0.29, cut)
    box(x - 0.08, 36.21, 0, x + 0.44, 36.48, 0.39, pale)
  }
}

function base(f) {
  // Only the head of the base is visible; leave the unseen entry unarticulated.
  const { length: w, box } = f
  panel(f, 0, -1.4, w, 9.54, 0, ashlar)
  for (let h = 0.6; h < 8; h += 0.64) panel(f, 0, h, w, h + 0.025, 0.012, cut)
  for (const x of [0.46, 4.11, 7.76, 14.31, 17.96, 21.46]) {
    box(x - 0.28, 0, 0, x + 0.28, 8.96, 0.16, pale)
    box(x - 0.34, 7.89, 0, x + 0.34, 8.93, 0.39, cut)
    box(x - 0.42, 8.51, 0, x + 0.42, 9.07, 0.55, pale)
    for (const dx of [-0.19, 0, 0.19]) panel(f, x + dx - 0.052, 8, x + dx + 0.052, 8.36, 0.41, gleam)
  }
  box(0, 8.98, 0, w, 9.28, 0.4, cut)
  box(0, 9.28, 0, w, 9.57, 0.8, pale)
  for (const [x, r] of [[0, 0.83], [3.45, 4.62], [17.4, 18.36], [21, w]]) {
    box(x, 9.57, 0, r, 10.16, 0.22, cut)
    box(x, 10.16, 0, r, 10.31, 0.31, pale)
  }
  // Carry the middle rail on piers and pickets, with the shadow plane
  // set back against the wall instead of just behind the picket noses.
  box(8.22, 9.57, 0, 14.18, 9.68, 0.22, cut)
  box(8.22, 10.16, 0, 14.18, 10.31, 0.31, pale)
  let left = 8.22
  for (const x of centers) {
    box(left, 9.68, 0, x - 0.56, 10.16, 0.22, cut)
    panel(f, x - 0.56, 9.68, x + 0.56, 10.16, 0.03, shade)
    bars(f, { x, first: -2, count: 5, pitch: 0.214 }, [
      [0.043, 9.68, 10.16, 0.08, 0.28, pale],
    ])
    left = x + 0.56
  }
  box(left, 9.68, 0, 14.18, 10.16, 0.22, cut)
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const { box, face, length: w } = f
  const [a, b] = ring, u = TILE / 4096
  const at = ([x, z], h) => {
    const X = (x - a[0]) * u, Z = (z - a[1]) * u
    const c = (b[0] - a[0]) * u / w, s = (b[1] - a[1]) * u / w
    return [X * c + Z * s, h, Z * c - X * s]
  }
  const roof = ring.map(p => at(p, fit.deck))
  face(roof, 0x8a8278, 5)
  for (let i = 1; i < 4; i++) {
    const j = (i + 1) % 4
    face([at(ring[i], -1.4), at(ring[j], -1.4), roof[j], roof[i]], 0x988378, 0, 0.86)
  }
  box(0, fit.deck, -0.25, w, 44, -0.005, cut)
  box(4.18, fit.deck, -8.8, 16.49, fit.rise - 0.1, -3.36, 0xa39080)
  box(4.14, fit.rise - 0.1, -8.85, 16.53, fit.rise, -3.31, 0x817c75, 5)
  base(f)
  frontage(f)
}
