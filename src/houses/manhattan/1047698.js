import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { sashFrame } from '../../kit/sash.js'
import { traceryBar } from '../../kit/rake.js'

const brick = 0xac5a42, oxblood = 0x874432, rust = 0x99513d, clay = 0xb6684b
const stone = 0xded5bf, cream = 0xfff5db, glass = 0x354557, iron = 0x322e2c
const slate = 0x6a6762, bronze = 0x695342
const left = 2.28, right = 6.21

// One narrow avenue elevation. Across the lot, the lower roof shoulder and
// upper deck reappear behind the recess on East 85th Street.
function envelope({ length, face, box }, ring) {
  const [a, b] = ring, k = (TILE / 4096) ** 2 / length
  const [o, end, c, d, e, f, g, h, i, j] = ring.map(([x, z]) => [
    k * ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])),
    k * ((z - a[1]) * (b[0] - a[0]) - (x - a[0]) * (b[1] - a[1])),
  ])
  const at = ([x, z], y) => [x, y, z]
  const lerp = (p, q, t) => p.map((v, n) => v + (q[n] - v) * t)
  const party = p => lerp(end, c, p[1] / c[1])
  function wall(p, q, y, top = y, base = -0.7) {
    face([at(p, base), at(q, base), at(q, top), at(p, y)], rust)
  }
  function roof(p, q, u, v, lo, hi, start = lo, finish = hi) {
    face([at(p, start), at(q, finish), at(u, hi), at(v, lo)], slate, 5)
  }
  const bands = [0, 0.058, 0.115, 0.305, 0.392, 0.636, 0.959, 1]
  const roofline = [13.51, 14.5, 15.75, 15.83, 17.04, 17.04, 17.04, 17.04]
  const front = [14.36, 14.36, 14.85, 16.46, 17.2, 17.2, 14.36, 14.36]
  for (let n = 1; n < bands.length; n++) {
    const l = bands[n - 1], r = bands[n], y = roofline[n - 1], top = roofline[n]
    const p = lerp(o, end, l), q = lerp(o, end, r), u = lerp(j, party(j), r), v = lerp(j, party(j), l)
    const l1 = lerp(p, v, 0.09), r1 = lerp(q, u, 0.09)
    if (l >= 0.636) {
      // Below the party wall, the first returns still follow the gable
      // at 1.26 m depth. The high deck only appears around 2.7 m back.
      const low = l === 0.636 ? y : 13.86
      const a1 = lerp(p, v, 0.103), b1 = lerp(q, u, 0.103)
      const a2 = lerp(p, v, 0.216), b2 = lerp(q, u, 0.216)
      roof(p, q, b1, a1, low, 13.86, front[n - 1], front[n])
      roof(a1, b1, b2, a2, y, top, low, 13.86)
      roof(a2, b2, u, v, y, top)
      if (r === 1) {
        wall(end, b1, 14.36, 13.86)
        wall(b1, b2, 13.86, top)
        wall(b2, u, top)
      }
    } else {
      roof(p, q, r1, l1, y, top, front[n - 1], front[n])
      roof(l1, r1, u, v, y, top)
    }
    wall(v, u, y, top)
    if (n === 1) {
      wall(o, l1, 14.36, y)
      wall(l1, j, y)
    }
    const s = lerp(d, c, l), z = lerp(d, c, r)
    const frontLeft = lerp(e, party(e), l), frontRight = lerp(e, party(e), r)
    roof(frontLeft, frontRight, z, s, y, top)
    wall(frontLeft, frontRight, y, top)
    wall(z, s, top, y)
  }
  wall(d, e, 13.51)
  wall(c, party(e), 17.04)
  roof(i, party(i), party(g), g, 17.04, 17.04)
  face([at(i, 17.04), at(g, 17.04), at(h, 17.04)], slate, 5)
  wall(i, h, 17.04)
  wall(h, g, 17.04)
  wall(party(i), party(g), 17.04)
  roof(g, party(g), party(f), f, 16.12, 17.51)
  wall(g, f, 16.12)
  wall(party(g), party(f), 17.51)
  wall(g, party(g), 17.04, 17.51, 16.12)
  wall(f, party(f), 16.12, 17.51, 16)
  // Concentration of high returns just inside the stepped courtyard.
  box(3.57, 16.76, -13.96, 5.51, 20.64, -11.95, oxblood)
  box(3.53, 20.54, -14, 5.55, 20.68, -11.91, slate, 5)
}

function masonry(frame, l, r, y, h) {
  panel(frame, l, y, r, h, 0, brick)
  // Mottled red field, with scattered headers rather than uniform mortar stripes.
  for (let i = Math.ceil(y / 0.094); i * 0.094 < h - 0.075; i++) {
    for (let j = i % 3; j < (r - l) / 0.24; j += 3) {
      const x = l + j * 0.24 + (i % 2 ? 0.12 : 0)
      const variant = (i * 17 + j * 13 + i * j) % 11
      if (variant < 5 && x + 0.21 < r) panel(frame, x, i * 0.094, x + 0.2, i * 0.094 + 0.07, 0.008, variant < 2 ? rust : clay)
    }
  }
}

function sash(frame, x, base, top, tier) {
  const { box, face } = frame, l = x - 0.78, r = x + 0.78
  const door = tier === 2, low = base + (door ? 0.61 : 0.09), high = top - 0.13
  const depth = tier === 0 ? -0.23 : -0.16
  for (const a of [l, r]) face([[a, base, 0], [a, base, depth], [a, top, depth], [a, top, 0]], oxblood)
  box(l - 0.04, base - 0.071, depth, r + 0.04, base + 0.045, 0.15, cream)
  box(l, top - 0.11, depth, r, top, 0.091, stone)
  for (const a of [l, r - 0.117]) box(a, base, depth, a + 0.117, top, 0.082, cream)
  panel(frame, l, base, r, top, depth, stone)
  panel(frame, l + 0.1, low, r - 0.1, high, depth + 0.012, door ? 0x263039 : glass, 9.375)
  if (tier > 0) {
    // Set the inner white frame back from the outer casing; the header
    // and bottom rail overlap the glazing, not the street face of the sill.
    sashFrame(frame, l + 0.105, low - 0.054, r - 0.105, high + 0.04, {
      stiles: [0.071, depth + 0.008, -0.057, stone],
      rails: [0.074, depth + 0.007, -0.041, cream],
      at: [low - 0.054, high - 0.027], inset: 0.046,
    })
    box(l - 0.018, top - 0.04, 0.07, r + 0.018, top + 0.022, 0.138, cream)
  }
  // Three equal lights across the clear width. Keep the finer basement
  // bars behind the grille and give the exposed meeting rails more weight.
  const offset = tier ? 0.201 : 0.22, stile = tier ? 0.032 : 0.017
  const rail = tier ? 0.031 : 0.018, meeting = tier ? 0.046 : 0.038
  for (const a of [x - offset, x + offset]) {
    box(a - stile, low, depth, a + stile, high, depth + (tier ? 0.091 : 0.059), tier ? stone : cream)
  }
  for (let n = 1; n <= 3; n++) {
    const a = low + (high - low) * n / 4, w = n === 2 ? meeting : rail
    box(l + 0.1, a - w, depth, r - 0.1, a + w, depth + (tier ? 0.105 : 0.065), cream)
  }
  if (tier === 0) {
    for (let n = -5; n <= 5; n++) box(x + n * 0.132 - 0.016, base, 0.09, x + n * 0.132 + 0.016, top, 0.14, iron)
    for (const y of [0.35, 0.91, 1.27]) box(l, y, 0.087, r, y + 0.032, 0.16, iron)
  } else if (tier <= 2) {
    for (const a of [-1, 0, 1]) {
      const u = x + 0.58 * a, v = u + a * 0.17
      const color = a && door ? rust : stone
      const outline = [[u - 0.11, top], [u + 0.11, top], [v + 0.14, top + 0.39], [v - 0.14, top + 0.39]]
      const raised = outline.map(p => [...p, a ? 0.06 : 0.113])
      face(raised, color)
      for (let i = 1; i <= 3; i++) {
        const j = (i + 1) % 4
        face([raised[i], raised[j], [...outline[j], 0], [...outline[i], 0]], color, 0, i === 2 ? 1 : 0.73)
      }
    }
  }
}

// Carry the brick down from the rake to the outside of the curved reveal.
// The straight legs of the fan meet a sill and an upright on the inner side.
function fan(frame, x, s, shoulder, neck) {
  const { face, box } = frame
  const spring = 13.78, glassZ = -0.14, radius = 1.22
  const p = (i, r, z) => [x + s * r * Math.cos(i * Math.PI / 32), spring + r * Math.sin(i * Math.PI / 32), z]
  const rake = u => [u, 14.36 + 2.84 * (u - shoulder) / (neck - shoulder), 0]
  const outer = x + s * radius
  for (const [a, b] of [[shoulder, outer], [x, neck]]) {
    face([[a, spring, 0], [b, spring, 0], rake(b), rake(a)], brick)
  }
  for (let i = 0; i < 16; i++) {
    const a = p(i, radius, 0), b = p(i + 1, radius, 0)
    face([a, b, rake(b[0]), rake(a[0])], brick)
    face([p(i, 0, glassZ), p(i, radius, glassZ), p(i + 1, radius, glassZ)], glass, 9.375)
    const band = (r, z, end, depth, color) => {
      face([p(i, r, z), p(i + 1, r, z), p(i + 1, end, depth), p(i, end, depth)], color)
    }
    band(radius, glassZ, radius, 0.15, 0xab9984)
    band(radius, 0.15, 1.35, 0.15, cream)
    band(1.35, 0.15, 1.35, 0, oxblood)
    band(0.49, -0.089, 0.535, -0.089, cream)
    band(1.1, -0.089, 1.145, -0.089, cream)
    if (i > 0 && i % 4 === 0) {
      traceryBar(frame, [x, spring], p(i, radius, 0), 0.046, -0.066, cream, { back: glassZ, shade: stone })
    }
  }
  box(x - 0.052, spring, glassZ, x + 0.052, 15.13, 0.165, cream)
  box(Math.min(x, x + s * 1.35), spring - 0.06, glassZ, Math.max(x, x + s * 1.35), spring + 0.05, 0.175, cream)
}

function gable(frame) {
  const { face, box, length } = frame
  const l = 3.17, r = 5.15
  for (const [u, v] of [[0.47, l], [length * 0.959, r]]) {
    face([[u, 14.31, 0.094], [v, 17.15, 0.094], [v, 17.29, 0.094], [u, 14.45, 0.094]], cream)
    face([[u, 14.45, 0.094], [v, 17.29, 0.094], [v, 17.29, -0.19], [u, 14.45, -0.19]], stone)
  }
  panel(frame, l, 13.78, r, 17.19, 0, brick)
  for (const [a, b] of [[0, 0.47], [length * 0.959, length]]) {
    panel(frame, a, 13.78, b, 14.36, 0, brick)
    box(a, 14.28, -0.19, b, 14.45, 0.084, stone)
  }
  fan(frame, 2.98, -1, 0.47, l)
  fan(frame, 5.45, 1, length * 0.959, r)
  const x = 4.16
  for (const [a, b] of [[l, x - 0.22], [x + 0.22, r]]) box(a, 17, -0.42, b, 19, 0.04, rust)
  box(l, 18.17, -0.42, r, 18.91, 0.05, rust)
  box(l - 0.08, 18.9, -0.49, r + 0.08, 19.05, 0.14, stone)
  box(x - 0.25, 17.12, -0.46, x + 0.25, 17.22, 0.1, stone)
  for (let i = 0; i < 12; i++) {
    const edge = (j, z) => [x + 0.22 * Math.cos(j * Math.PI / 12), 17.95 + 0.22 * Math.sin(j * Math.PI / 12), z]
    const a = edge(i, 0.026), b = edge(i + 1, 0.026)
    face([a, b, [b[0], 18.2, 0.026], [a[0], 18.2, 0.026]], rust)
    face([a, b, edge(i + 1, -0.42), edge(i, -0.42)], oxblood)
  }
}

function balcony({ box, face }) {
  const l = 1.15, r = 7.33, z = 0.97
  box(l, 5.2, 0, r, 5.35, 1.01, iron)
  for (const y of [5.36, 6.19]) {
    box(l, y, z - 0.03, r, y + 0.048, z + 0.03, iron)
    for (const x of [l, r]) box(x - 0.022, y, 0, x + 0.022, y + 0.048, z, iron)
  }
  for (const x of [l, r]) {
    for (let i = 0; i <= 7; i++) box(x - 0.013, 5.33, i * 0.136, x + 0.013, 6.2, i * 0.136 + 0.025, iron)
    face([[x, 5.19, 0.92], [x, 5.19, 0], [x, 4.85, 0]], iron)
  }
  for (let j = 0; j <= 47; j++) {
    const x = l + (r - l) * j / 47
    if (Math.min(Math.abs(x - left), Math.abs(x - right)) > 0.35) box(x - 0.011, 5.33, 0.953, x + 0.011, 6.2, 0.98, iron)
  }
  for (const x of [left, right]) {
    box(x - 0.017, 5.39, 0.955, x + 0.017, 6.21, 0.996, iron)
    const p = (i, radius) => [x + Math.sin(i * Math.PI / 12) * radius, 5.79 + Math.cos(i * Math.PI / 12) * radius, 0.993]
    for (let i = 0; i < 24; i++) {
      face([p(i, 0.347), p(i, 0.373), p(i + 1, 0.373), p(i + 1, 0.347)], iron)
      if (i % 3 === 0) face([p(i - 0.45, 0.055), p(i - 0.18, 0.35), p(i + 0.18, 0.35), p(i + 0.45, 0.055)], iron)
    }
  }
}

export function draw(batch, spec) {
  const frame = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  const { length, box } = frame
  envelope(frame, spec.ring)
  let last = -0.7
  for (const [tier, y, h] of [[0, 0.16, 1.42], [1, 2.17, 4.62], [2, 5.45, 8.49], [3, 9.98, 12.53]]) {
    masonry(frame, 0, length, last, y)
    masonry(frame, 0, left - 0.78, y, h)
    masonry(frame, left + 0.78, right - 0.78, y, h)
    masonry(frame, right + 0.78, length, y, h)
    for (const x of [left, right]) sash(frame, x, y, h, tier)
    last = h
  }
  masonry(frame, 0, length, last, 13.78)
  box(0, 1.48, -0.02, length, 1.8, 0.1, stone)
  box(0.4, 9.31, 0, length - 0.38, 9.39, 0.041, oxblood)
  box(0.42, 2.28, 0, 1.05, 2.73, 0.057, bronze)
  gable(frame)
  balcony(frame)
}
