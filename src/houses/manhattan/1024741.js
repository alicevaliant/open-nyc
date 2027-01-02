import { frame, poster, ringFrame } from '../../times-poster.js'
import { rowFrame } from '../../row-frame.js'
import { bars } from '../../kit/bars.js'
import { panel } from '../../kit/panel.js'
import { frontPlan } from '../../kit/plan.js'
import { turned } from '../../kit/profiles.js'
import { traceryBar } from '../../kit/rake.js'
import { roofCap } from '../../kit/roofs.js'
import { rectReveal } from '../../kit/sash.js'
import { trimBands } from '../../kit/trim.js'

const steel = 0x46505a, iron = 0x303340, silver = 0xb5b5ab, zinc = 0x858888
const dark = 0x1a1e28, cream = 0xe6ddc7, brass = 0xae8864, lamp = 0xffe4ba
const deck = 13.46, cap = 16.11

function shell(f, ring) {
  const { face, box } = f
  const rim = roofCap(f, frontPlan(ring), deck, 0x797776)
  for (let i = 1; i < 4; i++) {
    const a = rim[i], b = rim[(i + 1) % 4]
    face([a, b, [b[0], -0.42, b[2]], [a[0], -0.42, a[2]]], 0x8d7b71, 0, 0.85)
  }
  // Only the levels are resolved. No assignment of a mechanical function.
  for (const [x, r, near, far, top] of [
    [10.87, 13.36, 4.38, 7.08, 17.5], [10.25, 13.68, 11.88, 14.78, 14.14],
    [3.36, 6.71, 9.2, 11.94, 14.94],
  ]) {
    box(x, deck - 0.05, -far, r, top - 0.09, -near, zinc)
    box(x - 0.045, top - 0.1, -far - 0.045, r + 0.045, top, -near + 0.045, silver)
  }
}

function cladding(f) {
  const { box, length: w } = f
  panel(f, 0, 3.9, w, deck, 0, steel)
  box(0.3, deck - 0.05, -1.06, w, 15.995, -0.025, zinc)
  // Narrow overlapping courses and scattered patches seen between campaigns.
  for (let i = 0; i < 23; i++) {
    const y = 6.22 + i * 0.36
    box(0.024, y, -0.06, w - 0.024, y + 0.337, 0.08, i % 3 ? 0xb4ad96 : 0xbeb7a2)
  }
  for (const [x, y, width, height] of [
    [1.5, 10.76, 0.88, 1.95], [3, 11.85, 1.06, 1.26], [9.55, 10.82, 1.08, 1.88], [15.85, 11.91, 1.21, 1.23],
  ]) panel(f, x, y, x + width, y + height, 0.098, 0xd8d5c9)
  for (const y of [9.58, 11.08, 12.73, 14.1]) {
    for (let i = 0; i < 10; i++) {
      const x = 1.06 + i * 2
      box(x, y, 0.075, x + 0.125, y + 0.14, 0.169, iron)
    }
  }
  box(5.31, 6.38, 0.072, 14.81, 9.33, 0.135, iron)
  for (let i = 0; i < 6; i++) {
    const x = 5.39 + i * 1.56
    panel(f, x, 6.47, x + 1.505, 9.15, 0.15, i % 2 ? 0xb79a74 : 0xae916f)
  }
  // Deep bed and folded metal cap, distinct from the rig behind it.
  trimBands(f, 0.3, w, [
    [14.47, 14.88, 0, -0.06, 0.18, iron], [14.88, 15.02, 0, -0.03, 0.44, steel],
    [15.02, 15.99, 0, -0.05, 0.4, 0xb5a392], [15.99, cap, 0, -1.08, 0.47, silver],
  ])
  bars(f, { x: 1.7, count: 12, pitch: 1.52 }, [[0.017, 15.02, 15.99, 0.393, 0.418, zinc]])
}

function lattice(f) {
  const { box } = f
  // Seven stations below, only the two crossed top bays and a center mast above.
  bars(f, { x: 1.65, count: 7, pitch: 2.8 }, (i) => {
    const h = i === 0 || i === 6 ? 27.42 : i === 3 ? 35.52 : 35.36
    return [
      [0.38, deck - 0.01, deck + 0.28, -2.15, -1.08, zinc],
      [0.09, deck + 0.28, h, -1.86, -1.45, steel], [0.145, deck + 0.28, h, -1.47, -1.39, zinc],
    ]
  })
  for (const y of [17.26, 18.5, 22.4, 24.6, 27.54]) {
    box(1.47, y - 0.23, -1.76, 18.63, y - 0.06, -1.34, iron)
    box(1.45, y - 0.075, -1.8, 18.65, y, -1.3, steel)
  }
  const cross = (x, r, y, h) => {
    traceryBar(f, [x, y], [r, h], 0.098, -1.49, zinc, { back: -1.59, shade: iron })
    traceryBar(f, [x, y], [r, h], 0.098, -1.59, steel)
    traceryBar(f, [r, y], [x, h], 0.098, -1.61, steel, { back: -1.71, shade: iron })
    traceryBar(f, [r, y], [x, h], 0.098, -1.71, iron)
  }
  for (const x of [4.45, 12.85]) {
    box(x - 0.14, 35.28, -1.97, x + 2.94, 35.52, -1.35, iron)
    cross(x, x + 2.8, 27.48, 35.4)
  }
  for (const x of [1.65, 10.05]) cross(x, x + 8.4, 17.18, 24.54)
  // Raking struts land back on the deck. Draw them in vertical depth sections.
  for (const x of [4.45, 7.25, 12.85, 15.65]) {
    const section = { face: (pts, ...rest) => f.face(pts.map(([d, y, s]) => [x + s, y, -d]), ...rest) }
    // The third rake meets the raised central volume before reaching the main roof.
    const [foot, level] = x === 12.85 ? [5.78, 17.5] : [6.98, deck]
    for (const [a, b] of [[[1.73, 35.34], [2.8, 27.45]], [[2.8, 27.48], [foot, level]]]) {
      traceryBar(section, a, b, 0.19, 0.08, steel, { back: -0.08, shade: zinc })
      traceryBar(section, a, b, 0.19, -0.08, iron)
    }
    box(x - 0.083, 27.28, -2.9, x + 0.083, 27.52, -1.7, iron)
    box(x - 0.27, level - 0.02, -foot - 0.27, x + 0.27, level + 0.23, -foot + 0.34, zinc)
  }
}

// The curve is inside the entrance, not a canopy over the sidewalk. Keep
// the broad central slot open all the way through to the square post.
function cove(f) {
  const { face, box } = f
  const x = f.length / 2
  const point = (i, y, setback) => {
    const t = (i - 10) / 10
    return [x + 4.42 * t, y, -2.88 + 2.51 * t * t - setback]
  }
  for (let i = 0; i < 20; i++) {
    const strip = (y, back, h, front, color, light) => {
      face([point(i, y, back), point(i + 1, y, back), point(i + 1, h, front), point(i, h, front)], color, 0, light)
    }
    strip(2.81, 0, 3.9, 0, cream, 0.84 + 0.12 * Math.cos(i * 0.26))
    strip(2.81, 0.31, 2.81, 0, silver, 0.73)
    strip(2.81, 0.31, 3.9, 0.31, steel)
    strip(2.84, -0.017, 2.91, -0.017, brass)
    strip(3.75, -0.017, 3.9, -0.017, steel)
    if (i === 0 || i === 19) {
      const n = i ? 20 : 0
      face([point(n, 2.81, 0), point(n, 3.9, 0), point(n, 3.9, 0.31), point(n, 2.81, 0.31)], zinc)
    }
    const [u, , v] = point(i + 0.5, 0, 0.155)
    box(u - 0.046, 2.785, v - 0.046, u + 0.046, 2.814, v + 0.046, lamp, 9)
  }
  box(x - 0.21, 3.55, -3.16, x + 0.21, 3.91, -0.04, cream)
  box(x - 0.31, 0, -3.91, x + 0.31, 3.91, -3.29, silver)
  for (const [y, h, radius, color] of [[0, 0.23, 0.355, steel], [2.41, 2.57, 0.34, brass], [2.57, 3.24, 0.41, cream]]) {
    box(x - radius, y, -3.6 - radius, x + radius, h, -3.6 + radius, color)
  }
  for (const side of [-1, 1]) {
    const u = x + side * 1.42
    box(u - 0.045, 3.78, -2.59, u + 0.045, 3.91, 0, iron)
    for (let i = 0; i < 5; i++) {
      const z = -0.26 - i * 0.51
      turned(f, u, z, { profile: [[3.57, 0.096], [3.75, 0.075], [3.79, 0.036]], segments: 8, color: steel })
      box(u - 0.064, 3.555, z - 0.064, u + 0.064, 3.58, z + 0.064, lamp, 9)
    }
  }
}

function entrance(f) {
  const { box, length: w } = f
  const l = 1.45, r = w - 1.45
  panel(f, 0, -0.42, l, 3.9, 0, silver)
  panel(f, r, -0.42, w, 3.9, 0, silver)
  rectReveal(f, l, 0.04, r, 3.9, { from: -4.96, to: 0, color: steel, light: [1.2, 0.71, 0.38, 0.59] })
  panel(f, l, -0.42, r, 0.04, 0, iron)
  panel(f, l, 0.04, r, 3.9, -4.96, dark)
  box(l, 0.034, -0.23, r, 0.056, 0.054, silver)
  // Line the outer jambs and roll the fascia back to the ceiling.
  for (const a of [0.12, r + 0.04]) {
    const b = a + 1.29
    box(a, -0.12, -0.04, b, 3.9, 0.086, zinc)
    box(a, -0.11, 0.045, b, 0.37, 0.114, iron)
    for (const y of [0.4, 1.54, 2.68]) panel(f, a + 0.05, y, b - 0.05, y + 1.11, 0.103, silver)
  }
  // Shaded flanks and the receding planes behind them are a shallow
  // reading of the interior. Stop short of furnishing the store.
  for (const side of [-1, 1]) {
    const x = w / 2 + side * 5.5
    for (const u of [x - 1.62, x, x + 1.62]) {
      box(u - 0.027, 3.79, -4.95, u + 0.027, 3.92, -0.12, iron)
      for (const z of [-0.27, -1.14, -2.01, -2.88, -3.75, -4.62]) {
        box(u - 0.067, 3.72, z - 0.071, u + 0.067, 3.8, z + 0.071, lamp, 9)
      }
    }
    box(x - 3.02, 0.04, -4.93, x + 3.02, 0.37, -0.77, iron)
    for (let i = 0; i < 4; i++) {
      const a = x - 3 + i * 1.5
      panel(f, a, 0.37, a + 1.47, 2.57, -1.16, i % 2 ? 0x485965 : 0x615c57, 9.375)
      box(a - 0.04, 0.32, -1.23, a + 0.04, 2.64, -1.09, silver)
    }
    box(x + 2.96, 0.32, -1.23, x + 3.04, 2.64, -1.09, silver)
    box(x - 3.07, 2.56, -1.27, x + 3.07, 2.69, -0.99, steel)
    box(x - 3.04, 0.36, -1.2, x + 3.04, 0.44, -0.74, brass)
    // The inner edges of the cases turn back along the open aisle.
    const edge = x - side * 3
    f.face([[edge, 0.37, -1.16], [edge, 0.37, -4.93], [edge, 2.57, -4.93], [edge, 2.57, -1.16]], 0x394551, 9.375)
    box(edge - 0.061, 2.55, -4.95, edge + 0.061, 2.68, -1.23, steel)
    box(edge - 0.041, 0.34, -4.95, edge + 0.041, 0.425, -1.18, brass)
    for (const d of [2.39, 3.66, 4.92]) box(edge - 0.039, 0.37, -d - 0.037, edge + 0.039, 2.56, -d + 0.037, silver)
    for (const u of [x - 2.28, x + 2.28]) {
      turned(f, u, -0.69, { profile: [[0.04, 0.107], [0.18, 0.107], [0.22, 0.058], [3.62, 0.058], [3.71, 0.092], [3.9, 0.092]], segments: 10, color: silver })
    }
    const u = w / 2 + side * 1.44
    panel(f, u - 0.84, 0.16, u + 0.84, 2.61, -4.94, 0x6c5542, 9.25)
  }
  cove(f)
}

export function draw(m, { ring }) {
  const f = rowFrame(m, ring[0], ring[1], -0.68)
  shell(f, ring)
  entrance(f)
  m.overhang(() => {
    const { box, length: w } = f
    trimBands(f, 0.06, w - 0.06, [
      [3.84, 3.98, 0, -0.035, 0.52, silver], [3.98, 4.18, 0, -0.02, 0.39, iron],
      [4.18, 5.87, 0, -0.03, 0.34, 0x666c74], [5.87, 6.05, 0, -0.035, 0.48, zinc],
      [6.05, 6.3, 0, -0.02, 0.29, iron],
    ])
    for (let i = 0; i < 10; i++) {
      const x = 0.13 + i * 1.99
      panel(f, x, 4.24, x + 1.953, 5.8, 0.353, i % 2 ? 0xb3afa5 : 0xaaa79f)
      box(x + 0.86, 3.814, 0.15, x + 1.09, 3.85, 0.27, lamp, 9)
    }
    cladding(f)
  })
  lattice(f)

  const automat = ringFrame(m, ring[0], ring[1])
  // The wide upper board is set back over the parapet on the steel gantry.
  const high = frame(m, automat.point(0, -1.36), automat.point(automat.span, -1.36))
  poster(high, high.span / 2, 17.58, 17, 8.3, 'FLY', 0xff682c, 0x640341, 0xffbe39)
}
