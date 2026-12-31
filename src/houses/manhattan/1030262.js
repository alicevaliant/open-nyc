import earcut from 'earcut'
import { dividedLight } from '../../kit/windows.js'
import { rectReveal } from '../../kit/sash.js'
import { brickFace, rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { depthPlan } from '../../kit/plan.js'

const brick = 0x8d4837, buff = 0xb09883, roof = 0x7a736b
const stone = 0xdacbb1, cap = 0xf1dec2, ash = 0x9d8874, granite = 0x927f74
const iron = 0x282125, pane = 0x544e4b, dark = 0x251e1c, teal = 0x19454d
const center = 11.96

function footprint(ring, length) {
  return depthPlan(ring)
}

function shell({ face }, plan, bottom, top, color) {
  const at = ([x, d], h) => [x, h, -d]
  for (let i = 0; i < plan.length; i++) {
    const p = plan[i], q = plan[(i + 1) % plan.length]
    face([at(p, bottom), at(q, bottom), at(q, top), at(p, top)], color, 0, i ? 0.83 : 1)
  }
  const tris = earcut(plan.flat())
  for (let i = 0; i < tris.length; i += 3) {
    face(tris.slice(i, i + 3).map(j => at(plan[j], top)), roof, 5)
  }
}

// The upper roof steps back unevenly from the two courts and both terraces.
function mass(f, ring) {
  const { box } = f
  shell(f, footprint(ring, f.length), -0.55, 43.04, brick)
  shell(f, [
    [0.78, 1.68], [9.9, 1.68], [9.9, 8.66], [10.8, 8.66], [10.8, 1.39], [13.49, 1.39], [13.49, 5.29],
    [17.51, 5.29], [17.51, 6.22], [22.8, 6.22], [22.8, 6.68], [17.58, 6.68],
    [17.58, 18.79], [22.76, 18.79], [22.76, 22.34], [1.15, 22.24],
    [1.15, 18.42], [5.55, 18.42], [5.55, 7.8], [0.78, 7.8],
  ], 42.98, 45.99, buff)
  box(10.77, 45.95, -11.49, 13.16, 48.64, -9.05, roof)
  box(10.34, 45.96, -20.54, 13.15, 51.86, -17.64, roof)
}

// The lower centre light is much wider than its two narrow side sashes.
function lowerSash(f, l, r, y, h, z) {
  panel(f, l, y, r, h, z, dark)
  const a = l + 0.49, b = r - 0.49, bottom = y + 0.065, top = h - 0.065
  const split = y + 0.59, head = h - 0.55
  for (const [u, v] of [[l + 0.06, a - 0.05], [b + 0.05, r - 0.06]]) {
    dividedLight(f, u, bottom, v, top, z + 0.02, pane, {
      trim: iron, edges: false, bars: [{ rows: 6, z: z + 0.045, half: i => i === 3 ? 0.04 : 0.014 }],
    })
  }
  for (const x of [a, b]) f.box(x - 0.046, y, z, x + 0.046, h, z + 0.094, iron)
  dividedLight(f, a + 0.044, split, b - 0.044, head, z + 0.036, pane, {
    trim: iron, edges: false, bars: [{ columns: 4, z: z + 0.063, half: 0.015 }, { rows: 3, z: z + 0.057, half: 0.015 }],
  })
  for (const [lo, hi] of [[bottom, split], [head, top]]) {
    panel(f, a, lo, b, hi, z + 0.02, pane, 9.375)
    for (const x of [a + 0.38, b - 0.38]) panel(f, x - 0.015, lo, x + 0.015, hi, z + 0.048, iron)
  }
  for (const v of [split, head]) f.box(a, v - 0.034, z, b, v + 0.034, z + 0.09, iron)
}

function sash(f, l, r, y, h, z, divided) {
  if (divided && r - l > 2) return lowerSash(f, l, r, y, h, z)
  const middle = (l + r) / 2, mid = (y + h) / 2
  panel(f, l, y, r, h, z, dark)
  const bars = r - l > 1.6 ? 3 : 1
  for (let i = 0; i < bars; i++) {
    const a = l + i * (r - l) / bars, b = a + (r - l) / bars
    panel(f, a + 0.045, y + 0.065, b - 0.045, h - 0.065, z + 0.02, pane, 9.375)
  }
  if (divided) {
    for (const x of [middle, middle - (r - l) / 3, middle + (r - l) / 3])
      panel(f, x - 0.014, y, x + 0.014, h, z + 0.044, iron)
    for (let j = 1; j < 6; j++) {
      const b = y + (h - y) * j / 6
      panel(f, l, b - 0.013, r, b + 0.013, z + 0.039, iron)
    }
  }
  panel(f, l, mid - 0.035, r, mid + 0.035, z + 0.055, iron)
}

function balcony(f, l, r, y, z) {
  const { box, face } = f
  if (r - l > 2) {
    // Open grating seen from below. Four bent knees carry five long runners.
    for (let i = 0; i < 5; i++) {
      const t = 0.267 + (z - 0.267) * i / 4
      box(l, y - 0.054, t - 0.041, r, y, t, iron)
    }
    for (let i = 0; i < 4; i++) {
      const x = l + (r - l) * i / 3
      box(x - 0.028, y - 0.114, 0.17, x + 0.028, y - 0.054, z, iron)
      box(x - 0.034, y - 0.49, 0.164, x + 0.034, y - 0.114, 0.213, iron)
      const knee = [[0.19, 0.49], [0.28, 0.295], [0.45, 0.18], [z - 0.02, 0.114]]
      for (let j = 1; j < knee.length; j++) {
        const [a, b] = knee[j - 1], [c, d] = knee[j]
        for (const t of [x - 0.026, x + 0.026]) {
          face([[t, y - b, a], [t, y - d, c], [t, y - d + 0.047, c], [t, y - b + 0.047, a]], iron)
        }
        face([[x - 0.026, y - b, a], [x + 0.026, y - b, a], [x + 0.026, y - d, c], [x - 0.026, y - d, c]], iron)
      }
    }
  } else box(l, y - 0.08, 0.33, r, y, z, iron)
  box(l, y + 0.83, z - 0.037, r, y + 0.889, z + 0.026, iron)
  const count = Math.round((r - l) / 0.144)
  for (let i = 1; i < count; i++) {
    const x = l + (r - l) * i / count
    panel(f, x - 0.015, y, x + 0.015, y + 0.845, z, iron)
  }
  for (const x of [l, r]) {
    box(x - 0.022, y, z - 0.023, x + 0.022, y + 0.878, z + 0.022, iron)
    box(x - 0.02, y + 0.83, 0.11, x + 0.02, y + 0.883, z, iron)
    if (r - l > 2) {
      box(x - 0.021, y, 0.17, x + 0.021, y + 0.036, z, iron)
      for (const t of [0.32, 0.46, 0.6]) face([[x, y, t], [x, y + 0.83, t], [x, y + 0.83, t + 0.03], [x, y, t + 0.03]], iron)
    }
  }
}

// The photograph resolves two lower bays left of the entry and the inner one at right.
// Reflect the outer bay; continue the lower rhythm, not unseen ornament, above the crop.
function windows(f) {
  const { box, length } = f
  const spans = [[2.99, 1.85], [7.82, 2.52], [center, 1.18], [16.02, 2.5], [20.93, 1.85]]
  let prev = 1.12
  for (let floor = 0; floor < 12; floor++) {
    const bottom = 1.87 + floor * 3.51, top = bottom + (floor === 1 ? 2.3 : floor < 3 ? 2.13 : 1.97)
    panel(f, 0, prev, length, bottom, 0.17, brick, brickFace)
    let left = 0
    for (const [x, width] of spans) {
      const outer = x < 5 || x > 19, central = x === center
      const offset = x === 16.02 && floor === 1 ? 0.115 : 0
      const l = x + offset - width / 2, r = x + offset + width / 2
      panel(f, left, bottom, l, top, 0.17, brick, brickFace)
      left = r
      if (central && !floor) continue
      // Head and jambs return to the sash. The projecting sill closes the fourth side.
      for (const u of [l, r]) f.face([[u, bottom, 0.028], [u, bottom, 0.17], [u, top, 0.17], [u, top, 0.028]], brick, 0, 0.76)
      f.face([[l, top, 0.028], [r, top, 0.028], [r, top, 0.17], [l, top, 0.17]], brick, 0, 0.56)
      sash(f, l, r, bottom, top, 0.028, !floor)
      box(l - 0.076, bottom - 0.105, 0.025, r + 0.076, bottom, 0.218, floor ? ash : brick)
      if ((floor === 1 || floor === 2) && !outer) {
        balcony(f, l - 0.16, r + 0.16, bottom, central ? 0.5 : 0.74)
      }
      if (outer && floor === 2) {
        for (const a of [l - 0.21, r]) box(a, bottom - 0.12, 0.16, a + 0.21, top + 0.08, 0.29, ash)
        for (const y of [bottom - 0.25, top]) box(l - 0.29, y, 0.17, r + 0.29, y + 0.24, 0.42, stone)
      }
      if (central && floor <= 2) {
        for (const a of [l - 1.57, r]) box(a, bottom - 1.37, 0.151, a + 1.57, top + 0.12, 0.325, stone)
        for (const a of [l - 0.11, r]) box(a, bottom, 0.03, a + 0.11, top, 0.39, cap)
        for (const y of [bottom - 0.13, top]) box(l - 0.36, y, 0.15, r + 0.36, y + 0.127, 0.433, cap)
        box(l - 1.57, top, 0.16, r + 1.57, top + 1.14, 0.323, stone)
      }
    }
    panel(f, left, bottom, length, top, 0.17, brick, brickFace)
    prev = top
  }
  panel(f, 0, prev, length, 43.04, 0.17, brick, brickFace)
  for (const x of [0, length]) f.face([[x, 1.12, 0], [x, 1.12, 0.17], [x, 43.04, 0.17], [x, 43.04, 0]], brick, 0, 0.83)
}

function entry(f) {
  const { box, face, length } = f
  for (const [a, b, axis] of [[0, center - 1.39, 7.82], [center + 1.39, length, 16.02]]) {
    panel(f, a, -0.45, b, 0.14, 0.205, granite)
    panel(f, a, 0.79, b, 0.87, 0.205, granite)
    box(a, 0.87, -0.01, b, 1.12, 0.305, stone)
    let pier = a
    for (const d of [-0.87, 0, 0.87]) {
      const x = axis + d, l = x - 0.33, r = x + 0.33
      panel(f, pier, 0.14, l, 0.79, 0.205, granite)
      pier = r
      rectReveal(f, l, 0.14, r, 0.79, { from: 0.205, to: 0.026, color: granite, light: [0.97, 0.71, 0.55, 0.67] })
      panel(f, l, 0.14, r, 0.79, 0.026, dark)
      panel(f, l + 0.046, 0.2, r - 0.046, 0.74, 0.04, pane)
      if (axis > center && d > 0) {
        for (let i = -2; i <= 2; i++) panel(f, x + i * 0.113 - 0.014, 0.14, x + i * 0.113 + 0.014, 0.79, 0.179, iron)
        for (const y of [0.23, 0.6]) panel(f, l, y, r, y + 0.027, 0.17, iron)
      }
    }
    panel(f, pier, 0.14, b, 0.79, 0.205, granite)
    const end = axis < center ? a : b
    face([[end, -0.45, 0], [end, 0.87, 0], [end, 0.87, 0.205], [end, -0.45, 0.205]], granite)
  }
  const x = center, spring = 2.84
  box(x - 2.16, 0.98, 0.18, x + 2.16, 5.29, 0.329, stone)
  panel(f, x - 1.29, 0, x + 1.29, spring, 0.35, dark)
  for (const side of [-1, 1]) {
    const a = x + side * 1.71
    box(a - 0.36, 0, 0, a + 0.36, 5.31, 0.499, stone)
    box(a - 0.39, 0, 0.2, a + 0.39, 0.917, 0.545, granite)
    box(a - 0.39, 4.89, 0.18, a + 0.39, 5.04, 0.592, cap)
    panel(f, a - 0.256, 1.18, a + 0.256, 4.72, 0.504, buff)
    panel(f, a - 0.225, 1.21, a + 0.225, 4.68, 0.511, stone)
    const d = x + side * 0.57
    panel(f, d - 0.5, 0.21, d + 0.5, 2.47, 0.365, pane, 9.25)
    box(d - 0.059, 1.07, 0.37, d + 0.059, 1.36, 0.42, buff)
  }
  const pt = (i, radius, z) => [x + radius * Math.cos(i * Math.PI / 24), spring + radius * Math.sin(i * Math.PI / 24), z]
  for (let i = 0; i < 24; i++) {
    face([[x, spring, 0.35], pt(i, 1.29, 0.35), pt(i + 1, 1.29, 0.35)], dark)
    for (const [r, R, z, c] of [[1.29, 1.34, 0.404, cap], [1.34, 1.43, 0.395, ash], [1.43, 1.51, 0.43, cap]])
      face([pt(i, r, z), pt(i + 1, r, z), pt(i + 1, R, z), pt(i, R, z)], c)
  }
  box(x - 0.16, 4.32, 0.326, x + 0.16, 4.78, 0.488, cap)
  box(x - 1.42, 4.85, 0.323, x + 1.42, 5.11, 0.563, cap)
  const hood = (i, z) => [x + 1.29 * Math.cos(i * Math.PI / 18), 3.03 + 0.67 * Math.sin(i * Math.PI / 18), z]
  for (let i = 0; i < 18; i++) {
    face([hood(i, 0.354), hood(i + 1, 0.354), hood(i + 1, 4.82), hood(i, 4.82)], teal)
    face([[x, 3.03, 4.82], hood(i, 4.82), hood(i + 1, 4.82)], teal)
  }
  box(x - 1.3, 2.55, 0.34, x + 1.3, 3.03, 4.82, 0x123039)
  box(x - 1.305, 2.543, 0.335, x + 1.305, 2.574, 4.824, stone)
  for (const a of [x - 1.236, x + 1.236]) box(a - 0.03, 0, 4.52, a + 0.03, 2.56, 4.58, iron)
}

function fittings(f) {
  const { box } = f
  for (const [x, y] of [[8.04, 1.89], [3.17, 6.96], [16.34, 3.36]]) {
    box(x - 0.42, y, 0.064, x + 0.42, y + 0.55, 0.608, ash)
    panel(f, x - 0.396, y + 0.042, x + 0.396, y + 0.52, 0.614, iron)
    for (let i = 1; i <= 6; i++) panel(f, x - 0.381, y + i * 0.071, x + 0.381, y + i * 0.071 + 0.019, 0.62, buff)
  }
  for (const x of [14.35, 14.52]) box(x, 1.8, 0.172, x + 0.137, 2.11, 0.2, dark)
  box(14.34, 1.42, 0.172, 14.69, 1.63, 0.2, dark)
  // The lantern hangs inside the left jamb, just below the canopy.
  box(10.62, 1.99, 0.42, 10.82, 2.39, 0.625, 0xffcd78)
  for (const x of [10.61, 10.71, 10.81]) box(x, 1.99, 0.61, x + 0.02, 2.39, 0.64, iron)
  for (const y of [1.96, 2.39]) box(10.58, y, 0.35, 10.85, y + 0.034, 0.65, iron)
}

function parapet({ box, length }) {
  box(0, 43.04, -0.28, length, 44.17, 0.17, brick)
  box(0, 44.17, -0.33, length, 44.24, 0.32, stone)
  for (const x of [3, 7.95, center, 16.08, 21.28]) {
    const width = x < 5 || x > 19 ? 1.55 : 0.5, y = width > 1 ? 44.92 : 44.63
    box(x - width, 44.23, -0.21, x + width, y - 0.08, 0.19, brick)
    box(x - width - 0.04, y - 0.08, -0.29, x + width + 0.04, y, 0.235, stone)
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  mass(f, spec.ring)
  windows(f)
  entry(f)
  fittings(f)
  parapet(f)
}
