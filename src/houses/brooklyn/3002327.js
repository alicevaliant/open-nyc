import { TILE } from '../../geo.js'
import { lettering } from '../../lettering.js'
import { rowFrame } from '../../row-frame.js'
import { bars } from '../../kit/bars.js'
import { corniceBands } from '../../kit/cornice.js'
import { sashFrame } from '../../kit/sash.js'
import { trimBands } from '../../kit/trim.js'

const brick = 0xa75250,
  black = 0x24242c,
  iron = 0x343840,
  edge = 0x484c53,
  stone = 0xd2a68d,
  sandstone = 0xb78973,
  bronze = 0xc5ac8f

// All heights from pavement. z toward the street, opposite the survey depth d.
function plane(f, l, y, r, h, z, color, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function shell(f, { ring, fit: { deck, cap } }) {
  const { length: w, face } = f
  const [a, b] = ring
  const unit = TILE / 4096
  const u = ((b[0] - a[0]) * unit) / w,
    v = ((b[1] - a[1]) * unit) / w
  const roof = ring.map(([i, j]) => {
    const x = (i - a[0]) * unit,
      z = (j - a[1]) * unit,
      d = x * v - z * u
    return [x * u + z * v, deck.intercept + deck.slope * d, -d]
  })
  const foot = ([x, , z]) => [x, -0.6, z]
  for (let i = 1; i < 4; i++) {
    const start = roof[i], end = roof[(i + 1) % 4]
    face([foot(start), foot(end), end, start], 0x955345, 0, 0.81)
  }
  face(roof, 0x827974, 5)

  // The high returns are inset on *all four* sides. The long high spine
  // falls away to both ends as well as across the narrow direction.
  const [l, r, front, rear] = cap.extent
  const [x, near, far] = cap.ridge
  const rim = [[l, front], [r, front], [r, rear], [l, rear]].map(([s, d]) => [s, cap.edge, -d])
  const peak = (d) => [x, cap.edge + cap.rise, -d]
  const atDeck = ([s, , z]) => [s, deck.intercept - deck.slope * z, z]
  for (let i = 0; i < 4; i++) {
    const p = rim[i], q = rim[(i + 1) % 4]
    face([atDeck(p), atDeck(q), q, p], 0x766865, 0, i % 2 ? 0.84 : 1)
    const ends = i === 0 ? [near] : i === 1 ? [far, near] : i === 2 ? [far] : [near, far]
    face([p, q, ...ends.map(peak)], i % 2 ? 0x686663 : 0x77726d, 5)
  }
  f.box(l - 0.055, cap.edge - 0.14, -rear - 0.055, r + 0.055, cap.edge, -front + 0.055, iron)
}

// Eight black twelve-light windows. Their openings widen slightly toward
// the crown; the pale portal occupies the missing ninth bay.
const windows = [
  ...[3.46, 5.69].map((x) => [x - 0.525, 2.52, x + 0.525, 4.48]),
  ...[1.17, 3.46, 5.69].map((x) => [x - 0.54, 5.88, x + 0.54, 7.69]),
  ...[1.17, 3.46, 5.69].map((x) => [x - 0.55, 9.03, x + 0.55, 10.67]),
]
const door = [0.42, 1.95, 1.92, 4.59]

function wall(f, height) {
  const holes = [door, ...windows]
  const spans = (at, draw, thickness = 0) => {
    let start = 0
    for (const [l, y, r, h] of holes) {
      if (at + thickness <= y || at >= h) continue
      draw(start, l)
      start = r
    }
    draw(start, f.length)
  }
  const levels = [...new Set(holes.flatMap(([, y, , h]) => [y, h]))].sort((a, b) => a - b)
  let bottom = -0.6
  for (const top of [...levels, height]) {
    spans((bottom + top) / 2, (l, r) => plane(f, l, bottom, r, top, 0, brick))
    bottom = top
  }
  // Painted joints: low contrast with the occasional staggered perp visible.
  for (let i = 0; i < 132; i++) {
    const y = 1.96 + i * 0.075
    spans(y, (l, r) => {
      plane(f, l, y, r, y + 0.007, 0.007, 0x964a47)
      for (let x = 0.108 * ((i * 7) % 12); x < r - 0.07; x += 1.296) {
        if (x > l + 0.07) plane(f, x, y, x + 0.009, y + 0.055, 0.008, 0x984b47)
      }
    }, 0.055)
  }
}

function sash(f, [l, y, r, h]) {
  const { box, face } = f
  for (const x of [l, r]) {
    face([[x, y, 0], [x, h, 0], [x, h, -0.18], [x, y, -0.18]], brick, 0, 0.65)
  }
  box(l - 0.12, h, -0.19, r + 0.12, h + 0.245, 0.086, iron)
  box(l - 0.07, y - 0.12, -0.19, r + 0.07, y, 0.125, iron)
  box(l - 0.04, y - 0.15, -0.03, r + 0.04, y - 0.12, 0.079, black)
  sashFrame(f, l, y, r, h, {
    stiles: [0.068, -0.19, -0.055, iron],
    rails: [0.09, -0.184, -0.07, black], at: [y, h - 0.09],
  })
  const mid = (y + h) / 2
  for (const upper of [true, false]) {
    const z = upper ? -0.14 : -0.18
    const base = upper ? mid : y + 0.09, top = upper ? h - 0.09 : mid
    plane(f, l + 0.06, base, r - 0.06, top, z, y < 3 ? 0x343636 : 0x19283b, 9.375)
    for (const i of [1, 2]) {
      const x = l + 0.068 + ((r - l - 0.136) * i) / 3
      box(x - 0.012, base, z - 0.009, x + 0.012, top, z + 0.033, edge)
    }
    const s = (base + top) / 2
    box(l + 0.06, s - 0.019, z - 0.008, r - 0.06, s + 0.019, z + 0.042, iron)
  }
  box(l + 0.06, mid - 0.034, -0.185, r - 0.06, mid + 0.034, -0.085, iron)
}

function cornice(f, h) {
  const w = f.length
  plane(f, 0.38, 11.36, w - 0.38, 11.4, 0.014, 0x7d3431)
  trimBands(f, 0, w, [
    [11.4, 11.8, -0.38, -0.02, 0.066, 0xb05a54], [11.78, 11.86, -0.22, -0.02, 0.135, black],
    [11.86, 12.04, -0.15, -0.04, 0.105, black],
  ])
  bars(f, { x: 0.17, count: 51, pitch: (w - 0.34) / 51, first: 0.5 }, [[0.037, 11.88, 12.04, 0.092, 0.228, edge]])
  trimBands(f, 0, w, [
    [12.04, 12.12, -0.08, -0.12, 0.27, iron], [12.12, 12.23, -0.04, -0.17, 0.315, black],
  ])
  corniceBands(f, 0.014, w, 12.23, [[h - 0.09, -0.19, 0.365, iron], [h, -0.19, 0.425, edge]])
}

// The door detail shows paired leaves, not a single dark slab. Cut the
// two sunken panels in each leaf and bevel the edges into the door face.
function leaf(f, l, r, sign) {
  const { face, box } = f
  const a = l + (sign < 0 ? 0.16 : 0.19), b = r - (sign < 0 ? 0.19 : 0.16)
  plane(f, l, 1.95, a, 4.035, -0.28, black)
  plane(f, b, 1.95, r, 4.035, -0.28, black)
  let prev = 1.95
  for (const [y, h] of [[2.16, 3.51], [3.61, 3.91]]) {
    plane(f, a, prev, b, y, -0.28, black)
    const rect = (i, z) => [[a + i, y + i, z], [b - i, y + i, z], [b - i, h - i, z], [a + i, h - i, z]]
    const rim = rect(0, -0.28), panel = rect(0.018, -0.305)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([rim[i], rim[j], panel[j], panel[i]], iron, 0, [1.2, 0.7, 0.48, 0.83][i])
    }
    face(panel, 0x303039)
    prev = h
  }
  plane(f, a, prev, b, 4.035, -0.28, black)
  const hinge = sign < 0 ? l : r
  for (const y of [2.2, 2.99, 3.81]) box(hinge - 0.01, y, -0.29, hinge + 0.01, y + 0.13, -0.253, bronze)
  const x = 1.17 + sign * 0.082
  for (const y of [2.07, 3.97]) box(x - 0.054, y, -0.284, x + 0.054, y + 0.03, -0.263, bronze)
  box(x - 0.05, 2.70, -0.285, x + 0.05, 3.1, -0.258, bronze)
  for (const y of [2.83, 2.96]) box(x - 0.011, y, -0.26, x + 0.011, y + 0.023, -0.196, black)
  box(x - 0.011, 2.83, -0.205, x + 0.011, 2.983, -0.187, 0x8c745b)
}

function portal(f) {
  const { box, face } = f
  const [l, y, r, h] = door
  for (const x of [l - 0.345, r]) {
    box(x, 1.74, -0.32, x + 0.345, 4.39, 0.19, stone)
    box(x - 0.02, 1.73, -0.035, x + 0.365, 1.96, 0.23, sandstone)
    for (const [s, t, extra, z] of [[4.39, 4.44, 0.016, 0.218], [4.44, 4.52, 0.03, 0.24], [4.52, h, 0.05, 0.29]]) {
      box(x - extra, s, -0.305, x + 0.345 + extra, t, z, stone)
    }
  }
  box(0.06, h, -0.315, 2.28, 4.77, 0.21, stone)
  box(0.035, 4.77, -0.036, 2.305, 4.84, 0.262, sandstone)
  box(0.075, 4.84, -0.01, 2.265, 5.13, 0.193, stone)
  plane(f, 0.075, 5.08, 2.265, 5.13, 0.201, 0xa27a66)
  box(0.053, 5.13, -0.01, 2.287, 5.22, 0.268, sandstone)
  box(0.011, 5.22, -0.01, 2.329, 5.32, 0.38, stone)
  box(0.028, 5.195, 0.263, 2.312, 5.22, 0.332, 0x745242)
  box(0.12, 5.32, -0.01, 2.22, 5.44, 0.245, sandstone)
  box(l, 1.755, -0.32, r, y, 0.18, sandstone)
  box(l, y, -0.33, r, h, -0.311, 0x111017)
  for (const x of [l, r - 0.09]) box(x, y, -0.314, x + 0.09, h, -0.226, iron)
  leaf(f, l + 0.09, 1.164, -1)
  leaf(f, 1.176, r - 0.09, 1)
  lettering(f, '58', 0.825, 3.73, -0.296, 0.125, 0.08, bronze, 0.82, 0)
  box(1.39, 2.81, -0.31, 1.58, 3, -0.268, 0x483d39)
  const disc = (i, radius, z) => {
    const a = (i * Math.PI) / 6
    return [1.485 + radius * Math.cos(a), 2.905 + radius * Math.sin(a), z]
  }
  for (let i = 0; i < 12; i++) {
    face([disc(i, 0.02, -0.25), disc(i, 0.04, -0.25), disc(i + 1, 0.04, -0.25), disc(i + 1, 0.02, -0.25)], bronze)
  }
  box(l + 0.09, 4.035, -0.314, r - 0.09, 4.10, -0.233, iron)
  for (let i = 0; i < 13; i++) {
    const s = 4.1 + i * 0.037
    face([[0.51, s, -0.228], [1.83, s, -0.228], [1.83, s + 0.032, -0.303], [0.51, s + 0.032, -0.303]], iron, 0, 0.82)
  }
}

function rail(f, x, z0, y0, z1, y1, width) {
  const at = (z, h) => [[x - width, h, z], [x + width, h, z], [x + width, h + width * 2, z], [x - width, h + width * 2, z]]
  const a = at(z0, y0), b = at(z1, y1)
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    f.face([a[i], a[j], b[j], b[i]], iron, 0, [0.55, 0.79, 1.22, 0.85][i])
  }
  f.face(a, iron)
  f.face(b, iron)
}

function stoop(f) {
  const { box } = f
  const run = 0.24, rise = 0.195
  for (let i = 0; i < 9; i++) {
    const y = (i + 1) * rise, z = 2.39 - i * run
    plane(f, 0.056, y - 0.069, 2.286, y - 0.042, z + 0.007, 0x946952)
    box(0.056, i * rise - 0.001, 0.015, 2.286, y - 0.042, z, sandstone)
    box(0.044, y - 0.042, 0.012, 2.298, y, z + 0.035, stone)
  }
  for (const x of [0.168, 2.172]) {
    box(x - 0.09, rise, 2.214, x + 0.09, 0.27, 2.394, iron)
    box(x - 0.046, 0.27, 2.258, x + 0.046, 1.075, 2.35, black)
    for (const y of [0.31, 0.98, 1.04]) box(x - 0.063, y, 2.241, x + 0.063, y + 0.034, 2.367, edge)
    box(x - 0.032, 1.075, 2.272, x + 0.032, 1.134, 2.336, iron)
    rail(f, x, 0.175, 2.49, 0.47, 2.49, 0.026)
    rail(f, x, 0.47, 2.49, 2.298, 1.03, 0.026)
  }
  // Only the outer side has the visible line of thin intermediate rods.
  for (let i = 0; i < 15; i++) {
    const z = 0.51 + 0.117 * i, h = 2.5 - 0.8 * (z - 0.47)
    box(0.155, (8 - Math.floor((z - 0.47) / run)) * rise, z - 0.013, 0.181, h, z + 0.013, black)
  }
}

function areaway(f) {
  const { box, face } = f
  const l = 2.30, r = f.length - 0.07
  box(0.005, -0.02, -0.04, f.length, 1.89, 0.046, sandstone)
  box(l, 1.47, 0.043, r, 1.63, 0.123, black)
  box(l, 0, 0.02, r, 0.29, 2.37, sandstone)
  box(l, 0.29, 0.022, r, 0.35, 2.385, stone)
  // Shallow wedge behind the fence. Return its sloping cheeks into the base.
  const point = (x, t, lift = 0) => [x, 1.53 - t * 1.18 + lift, 0.105 + 2.016 * t]
  for (const x of [l, r]) face([point(x, 0), point(x, 1), [x, 0.35, 0.105]], 0x272938)
  const pitch = (r - l) / 3
  for (let i = 0; i < 3; i++) {
    const a = l + pitch * i, b = a + pitch
    face([point(a, 0), point(b, 0), point(b, 1), point(a, 1)], [0x293444, 0x30394b, 0x293448][i])
    if (i) rail(f, a, 0.105, 1.51, 2.121, 0.33, 0.022)
    for (const x of [a + 0.14, b - 0.14]) {
      face([point(x - 0.015, 0.13, 0.009), point(x + 0.015, 0.13, 0.009), point(x + 0.015, 0.15, 0.009), point(x - 0.015, 0.15, 0.009)], black)
    }
  }
  for (const y of [0.385, 0.57, 1.19]) box(l, y, 2.26, r, y + 0.026, 2.29, iron)
  for (let i = 0; i <= 24; i++) {
    const x = l + 0.02 + ((r - l - 0.04) * i) / 24
    box(x - 0.012, 0.35, 2.247, x + 0.012, 1.33, 2.278, black)
    if (i % 2 || i === 24) continue
    // Paired inward-turning frets in the foot rail.
    for (const s of [1, -1]) {
      const a = x + 0.095 + s * 0.042
      box(a - 0.009, 0.401, 2.252, a + 0.009, 0.53, 2.276, iron)
      box(a - 0.034, 0.519, 2.251, a + 0.034, 0.536, 2.277, iron)
    }
  }
  for (const x of [r - 0.05, r - 1.28]) {
    box(x - 0.025, 0.35, 2.224, x + 0.025, 1.28, 2.294, black)
    rail(f, x, 2.265, 1.19, 1.77, 0.544, 0.018)
  }
}

export function draw(m, spec) {
  const f = rowFrame(m, spec.ring[0], spec.ring[1], -0.68)
  shell(f, spec)
  wall(f, spec.fit.deck.intercept)
  cornice(f, spec.fit.eave)
  for (const opening of windows) sash(f, opening)
  portal(f)
  stoop(f)
  areaway(f)
}
