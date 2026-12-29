import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

// The enclosed porch, pediment and two outer bays have different setbacks.
// Heights include the rise from the Lefferts sidewalk to the house.
const gold = 0xf2c34b, lap = 0xc38d42, white = 0xf8f0dc, ivory = 0xe2d8c2
const iron = 0x292c2a, shadow = 0x98856c, slate = 0x726e63, stone = 0x918782

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// Clip each lap, including the narrow shadow line, at the casings.
function boards(f, low, high, cuts, n) {
  const step = (high - low) / n
  const levels = new Set(cuts.flatMap(([, y, , h]) => [y, h]))
  for (let i = 0; i <= n; i++) levels.add(low + step * i)
  const rows = [...levels].sort((a, b) => a - b)
  for (let i = 1; i < rows.length; i++) {
    const y = rows[i - 1], h = rows[i]
    if (h - y < 1e-5) continue
    const edge = Math.abs(Math.round((y - low) / step) * step + low - y) < 1e-6
    const xs = [0, f.length]
    for (const [a, b, r, t] of cuts) if (y < t - 1e-6 && h > b + 1e-6) xs.push(a, r)
    xs.sort((a, b) => a - b)
    for (let k = 1; k < xs.length; k += 2) {
      const a = xs[k - 1], b = xs[k]
      panel(f, a, y, b, h, 0, gold)
      if (edge) panel(f, a, y, b, Math.min(h, y + 0.021), 0.012, lap)
    }
  }
}

function casing(f, [l, y, r, h], t = 0.098) {
  const { box } = f
  for (const x of [l, r - t]) box(x, y, -0.158, x + t, h, 0.049, white)
  box(l + t, y, -0.158, r - t, y + t, 0.077, ivory)
  box(l + t, h - t, -0.158, r - t, h, 0.055, white)
  box(l - 0.025, h - 0.043, 0.041, r + 0.025, h, 0.094, ivory)
}

// Round upper sash, with a smaller arch and fan of rays in the porch lights.
function arch(f, center, y, spring, r, rise, type) {
  const { face, box } = f, lower = type === 'porch' || type === 'leaf'
  const glass = lower ? 0x392f20 : 0x30383d, z = -0.124
  const segments = lower ? 8 : 16
  const point = (i, scale, d) => {
    const a = i * Math.PI / segments
    return [center + Math.cos(a) * r * scale, spring + Math.sin(a) * rise * scale, d]
  }
  const anchor = [center, spring, z]
  if (spring > y) panel(f, center - r, y, center + r, spring, z, glass, 9.375)
  for (let i = 0; i < segments; i++) {
    face([anchor, point(i, 1, z), point(i + 1, 1, z)], glass, 9.375)
    const head = (j) => [point(j, 1, 0)[0], spring + rise + 0.035, -0.025]
    face([point(i, 1, -0.025), point(i + 1, 1, -0.025), head(i + 1), head(i)], type === 'upper' ? gold : ivory)
    face([point(i, 1, z), point(i + 1, 1, z), point(i + 1, 1, 0.036), point(i, 1, 0.036)], shadow)
    face([point(i, 0.955, 0.037), point(i + 1, 0.955, 0.037), point(i + 1, 1.10, 0.037), point(i, 1.10, 0.037)], white)
    if (!lower) continue
    face([point(i, 0.49, -0.08), point(i + 1, 0.49, -0.08), point(i + 1, 0.55, -0.08), point(i, 0.55, -0.08)], ivory)
  }
  if (lower) {
    for (const s of [-1, 1]) {
      const x = center + r * s * 0.52
      panel(f, x - 0.012, y, x + 0.012, spring, -0.08, white)
      const a = center + r * s
      panel(f, Math.min(x, a), spring - 0.012, Math.max(x, a), spring + 0.012, -0.076, white)
    }
  }
  if (lower || type === 'fan') {
    for (const fraction of [0.25, 0.5, 0.75]) {
      const i = segments * fraction
      const scale = lower ? 0.52 : 0.14
      const offset = (j, k, d) => {
        const [x, t] = point(j, k, 0)
        return [x + d * 0.012 * Math.sin(j * Math.PI / segments), t - d * 0.012 * Math.cos(j * Math.PI / segments), -0.073]
      }
      face([offset(i, scale, -1), offset(i, 1, -1), offset(i, 1, 1), offset(i, scale, 1)], ivory)
    }
  } else {
    box(center - r, spring - 0.043, z, center + r, spring + 0.018, -0.034, white)
  }
}

function porchLights(f, cut) {
  const [l, y, r, h] = cut, mid = (l + r) / 2
  casing(f, cut)
  f.box(mid - 0.054, y + 0.098, -0.153, mid + 0.054, h - 0.098, 0.048, white)
  for (const [a, b] of [[l + 0.098, mid - 0.054], [mid + 0.054, r - 0.098]]) {
    const center = (a + b) / 2
    panel(f, a, y + 0.098, b, 3.52, -0.124, 0x392f20, 9.375)
    f.box(a, 3.49, -0.135, b, 3.535, -0.041, white)
    arch(f, center, 3.535, 4.048, (b - a) / 2, 0.428, 'porch')
  }
}

function door(f) {
  const { box } = f
  const mid = 6.34
  for (const x of [5.41, 7.16]) box(x, 2.01, -0.16, x + 0.11, 4.6, 0.081, white)
  box(5.52, 4.473, -0.15, 7.16, 4.6, 0.078, white)
  arch(f, mid, 3.96, 3.96, 0.82, 0.48, 'fan')
  box(5.52, 3.88, -0.15, 7.16, 3.96, 0.065, ivory)
  for (const x of [5.93, 6.75]) {
    box(x - 0.406, 2.01, -0.184, x + 0.406, 3.19, -0.056, white)
    for (const s of [-1, 1]) {
      const a = x + 0.168 * s
      panel(f, a - 0.134, 2.14, a + 0.134, 3.06, -0.046, ivory)
      panel(f, a - 0.107, 2.18, a + 0.107, 3.03, -0.039, white)
      const j = s === -1 ? x - 0.41 : x + 0.264
      box(j, 3.19, -0.18, j + 0.146, 3.88, -0.057, white)
    }
    box(x - 0.408, 3.78, -0.18, x + 0.408, 3.88, -0.052, white)
    arch(f, x, 3.19, 3.476, 0.264, 0.277, 'leaf')
    box(x - 0.31, 3.15, -0.094, x + 0.31, 3.195, 0.005, ivory)
    box(x - 0.4, 2.015, -0.053, x + 0.4, 2.094, -0.031, shadow)
  }
  box(5.761, 3.06, -0.056, 6.099, 3.15, -0.01, 0x926c32)
  box(6.38, 2.66, -0.056, 6.45, 2.88, 0.03, iron)
  box(6.41, 2.743, 0.025, 6.54, 2.781, 0.09, 0x85652e)
}

// A descending carved cheek profile: the long top scroll and knee project
// independently of the fascia. Use a smaller version below the porch eave.
function corbel(f, x, h, depth, height, w) {
  const profile = [[0, 1], [0.18, 1], [0.18, 0.78], [0.32, 0.75], [0.32, 0.59],
    [0.41, 0.46], [0.54, 0.36], [0.7, 0.31], [0.82, 0.35], [0.92, 0.31], [0.98, 0.18], [0.98, 0]]
  const p = (s, [z, y]) => [x + s * w / 2, h - y * height, z * depth]
  for (let i = 1; i < profile.length; i++) {
    const a = profile[i - 1], b = profile[i]
    f.face([p(-1, a), p(1, a), p(1, b), p(-1, b)], i % 2 ? ivory : white)
    for (const s of [-1, 1]) f.face([p(s, [0, 0]), p(s, a), p(s, b)], ivory, 0, 0.72)
  }
  f.box(x - 0.68 * w, h - height * 0.115, 0, x + 0.68 * w, h, depth, white)
}

function attic(f, x) {
  const cut = [x - 0.87, 9.176, x + 0.87, 9.735]
  casing(f, cut, 0.072)
  panel(f, x - 0.798, 9.248, x + 0.798, 9.663, -0.11, 0x313739, 9.375)
  f.box(x - 0.04, 9.248, -0.117, x + 0.04, 9.663, 0.051, white)
  for (const a of [x - 0.406, x + 0.406]) panel(f, a - 0.011, 9.248, a + 0.011, 9.663, -0.08, shadow)
  return cut
}

function rectangle(f, x) {
  const cut = [x - 0.625, 6.057, x + 0.625, 8.03]
  casing(f, cut)
  panel(f, x - 0.53, 6.15, x + 0.53, 7.935, -0.11, 0x384347, 9.375)
  f.box(x - 0.53, 7.032, -0.115, x + 0.53, 7.09, -0.047, white)
  return cut
}

function upper(frame) {
  const f = frame(3.06, 2.37, 9.58, 2.37), mid = 3.29
  boards(f, 5.89, 9.91, [[mid - 1.02, 6.062, mid + 1.02, 8.47], attic(f, 3.33)], 20)
  for (const x of [mid - 1.02, mid - 0.063, mid + 0.894]) {
    f.box(x, 6.06, -0.151, x + 0.126, 7.942, 0.049, white)
    panel(f, x, 7.942, x + 0.126, 8.47, 0, gold)
  }
  f.box(mid - 1.07, 6.062, -0.145, mid + 1.07, 6.16, 0.114, white)
  for (const x of [mid - 0.4785, mid + 0.4785]) {
    arch(f, x, 6.16, 7.942, 0.4155, 0.493, 'upper')
    f.box(x - 0.42, 6.973, -0.13, x + 0.42, 7.025, -0.033, white)
  }
  for (const x of [0.087, 2.2, 4.39, 6.427]) corbel(f, x, 9.91, 1.14, 0.884, 0.144)
  for (const x of [0, f.length - 0.086]) f.box(x, 5.9, -0.025, x + 0.086, 9.91, 0.058, white)
  // The side lights of the projecting bay are described in the Commons
  // metadata. They and both attic returns use estimated depths and sizes.
  for (const side of [frame(3.06, 5.52, 3.06, 2.37), frame(9.58, 2.37, 9.58, 5.52)]) {
    boards(side, 5.89, 9.91, [rectangle(side, 1.57), attic(side, 1.57)], 20)
    for (const x of [0.13, 2.98]) corbel(side, x, 9.91, 1.087, 0.88, 0.144)
  }
  for (const [side, center] of [[frame(0, 5.52, 3.06, 5.52), 1.545], [frame(9.58, 5.52, 12.74, 5.52), 1.555]]) {
    boards(side, 5.89, 9.89, [rectangle(side, center)], 20)
    for (const x of [0.107, 1.53, side.length - 0.107]) corbel(side, x, 9.89, 0.74, 0.974, 0.14)
    for (const x of [0, side.length - 0.084]) side.box(x, 5.9, -0.01, x + 0.084, 9.89, 0.049, white)
  }
}

function porch(f, frame) {
  const { box, length: w } = f
  const cuts = [0.48, 3, 7.6, 10.04].map((x) => [x, 2.43, x + 2.08, 4.605])
  for (const cut of cuts) porchLights(f, cut)
  boards(f, 1.84, 5.53, [...cuts, [5.41, 2.01, 7.27, 4.6]], 32)
  door(f)
  panel(f, 0, -0.44, w, 1.84, 0, 0x844c3e)
  for (const x of [1.52, 4.04, 8.64, 11.08]) {
    box(x - 0.82, 1.253, 0, x + 0.82, 1.784, 0.037, stone)
  }
  for (const x of [0, w - 0.097]) box(x, 1.84, -0.033, x + 0.097, 5.53, 0.046, white)
  // The cornice carries four closely spaced pairs, not a uniform row.
  for (const x of [0.28, 0.8, 1.4, 2.02, 2.65, 2.96, 3.59, 4.22, 4.84, 5.16,
    5.81, 6.46, 7.13, 7.44, 8.08, 8.76, 9.41, 9.72, 10.36, 11, 11.64, 11.98, 12.32]) {
    corbel(f, x, 5.61, 0.247, 0.409, 0.088)
  }
  box(-0.03, 5.135, -0.044, w + 0.03, 5.21, 0.085, ivory)
  box(-0.08, 5.21, -0.071, w + 0.08, 5.61, 0.02, ivory)
  box(-0.35, 5.61, -4.75, w + 0.35, 5.826, 0.225, ivory)
  box(-0.45, 5.826, -4.75, w + 0.45, 5.9, 0.26, white)
  box(5.047, -0.391, 0.061, 5.119, 5.731, 0.141, 0x928872)
  for (const [x, y] of [[0.152, 4.916], [6.34, 4.718], [w - 0.16, 4.91]]) {
    box(x - 0.031, y - 0.166, 0.012, x + 0.031, y + 0.128, 0.198, iron)
    box(x - 0.068, y - 0.081, 0.133, x + 0.068, y + 0.098, 0.243, iron)
    panel(f, x - 0.044, y - 0.058, x + 0.044, y + 0.08, 0.25, 0xe6ba65, 9)
    box(x - 0.099, y + 0.098, 0.089, x + 0.099, y + 0.132, 0.28, iron)
  }
  for (const side of [frame(0.016, 4.725, 0, 0), frame(w, 0, 12.541, 4.725)]) {
    const openings = [0.18, 2.46].map((x) => [x, 2.43, x + 2.08, 4.605])
    boards(side, 1.84, 5.61, openings, 33)
    for (const cut of openings) porchLights(side, cut)
    panel(side, 0, -0.44, side.length, 1.84, 0, 0x844c3e)
  }
}

function roof({ face, box }, frame) {
  // Front gable, long shallow cross roof, then narrower rear ridge. The
  // thin fascias sit below the laser planes, not on top of them.
  function pitch(l, x, r, d, end, h, k, base) {
    const point = (a, b) => [a, h - k * Math.abs(a - x), -b]
    const basePoint = (a, b) => [a, base, -b]
    for (const a of [l, r]) {
      face([point(a, d), point(x, d), point(x, end), point(a, end)], slate, 5, a === l ? 0.94 : 1)
      face([point(a, d), basePoint(a, d), basePoint(a, end), point(a, end)], ivory)
      for (const b of [d, end]) face([point(a, b), point(x, b), basePoint(x, b), basePoint(a, b)], ivory)
    }
    face([basePoint(l, d), basePoint(r, d), basePoint(r, end), basePoint(l, end)], ivory, 0, 0.82)
  }
  pitch(1.9, 6.36, 10.82, 1.13, 5.58, 11.18, 0.2242, 9.91)
  pitch(-1.34, 6.05, 14.08, 4.71, 14.92, 11.1, 0.134, 9.89)
  pitch(-0.16, 5.77, 11.69, 14.92, 20.12, 11.13, 0.195, 9.746)
  const ped = (s, t, z) => [6.36 + s, 11.18 - Math.abs(s) * 0.2242 - t, -z]
  face([ped(-3.35, 0.339, 1.087), ped(0, 0.339, 1.087), ped(3.35, 0.339, 1.087)], gold)
  for (const s of [-1, 1]) {
    for (const [offset, width, span, z, tint] of [[0, 0.043, 4.46, 1.1, slate], [0.043, 0.12, 4.46, 1.08, white],
      [0.163, 0.071, 4.1, 1.074, shadow], [0.234, 0.122, 3.82, 1.069, ivory]]) {
      face([ped(0, offset, z), ped(s * span, offset, z), ped(s * span, offset + width, z), ped(0, offset + width, z)], tint)
    }
  }
  box(1.921, 9.998, -1.14, 10.797, 10.089, -1.035, white)
  box(-1.332, 9.992, -4.733, 1.903, 10.076, -4.65, white)
  box(10.817, 9.94, -4.733, 14.07, 10.01, -4.65, white)
  // Small stacks supported both by the file notes and high clusters.
  for (const [x, d, w, h] of [[0.16, 9.26, 0.65, 12.07], [5.66, 16.07, 1.26, 12.51]]) {
    box(x - w / 2, 10.13, -d - 0.315, x + w / 2, h - 0.101, -d + 0.315, 0x985c48)
    box(x - w / 2 - 0.046, h - 0.101, -d - 0.365, x + w / 2 + 0.046, h, -d + 0.365, 0x67453d)
  }
  box(3.71, 13.162, -12.08, 8.03, 13.35, -7.92, ivory)
  box(3.66, 13.302, -12.13, 8.08, 13.36, -7.87, slate, 5)
  const corners = [[4.31, 8.44], [7.43, 8.44], [7.43, 11.56], [4.31, 11.56]]
  corners.forEach((corner, i) => {
    const side = frame(...corner, ...corners[(i + 1) % 4])
    const cuts = [0.879, 2.241].map((x) => [x - 0.486, 11.311, x + 0.486, 12.761])
    boards(side, 10.51, 13.162, cuts, 14)
    for (const cut of cuts) {
      const x = (cut[0] + cut[2]) / 2
      casing(side, cut, 0.067)
      arch(side, x, 11.378, 12.482, 0.419, 0.182, 'cap')
      panel(side, x - 0.014, 11.378, x + 0.014, 12.651, -0.082, ivory)
      side.box(x - 0.418, 11.901, -0.125, x + 0.418, 11.946, -0.034, white)
    }
    for (const x of [0.094, 0.263, 1.472, 1.648, 2.857, 3.026]) corbel(side, x, 13.162, 0.48, 0.392, 0.086)
  })
}

function body({ face, box }) {
  const wall = ([x, d], [a, b], y, h, color) => face([[x, y, -d], [a, y, -b], [a, h, -b], [x, h, -d]], color)
  // The city outline includes the flaring east eave. Retain the small
  // rear dogleg; the last two metres have a separate low deck and cap.
  const ring = [[0.016, 4.725], [0, 5.52], [0, 14.92], [-0.209, 15.043],
    [-0.53, 22.501], [11.781, 22.372], [12.1, 15.043], [12.74, 14.92], [12.74, 5.52], [12.541, 4.725]]
  for (let i = 1; i < ring.length; i++) {
    wall(ring[i - 1], ring[i], -0.44, 1.84, 0x874f3b)
    wall(ring[i - 1], ring[i], 1.84, i === 1 || i === ring.length - 1 ? 5.9 : 5.98, 0xcda549)
  }
  face([[0.016, 5.9, -4.725], [12.541, 5.9, -4.725], [12.74, 5.9, -5.52], [0, 5.9, -5.52]], slate, 5)
  face([[-0.209, 5.98, -15.043], [-0.53, 5.98, -22.501], [11.781, 5.98, -22.372], [12.1, 5.98, -15.043]], slate, 5)
  face([[0, 5.98, -14.92], [12.74, 5.98, -14.92], [12.1, 5.98, -15.043], [-0.209, 5.98, -15.043]], slate, 5)
  for (const x of [0, 12.74]) {
    wall([x, 5.52], [x, 14.92], 5.89, 9.89, 0xe4b64b)
    wall([x, 14.92], [x ? 11.46 : 0.25, 14.92], 5.89, 9.89, 0xe1b340)
  }
  box(0.25, 5.81, -19.845, 11.46, 9.746, -14.92, 0xd6a948)
  box(7.49, 5.95, -22.34, 10.48, 8.538, -19.83, 0xcda549)
  box(7.41, 8.538, -22.39, 10.56, 8.63, -19.81, slate, 5)
}

function approach({ box, face }) {
  // Carry the granite down to the city's flat ground. The photograph
  // and the scan constrain the upper flight, not every bottom riser.
  box(5.346, -0.431, -0.05, 7.334, 2.01, 0.501, stone)
  for (let i = 0; i < 10; i++) {
    const h = 2.01 - (i + 1) * 0.184, z = 0.5 + i * 0.246
    box(5.346, -0.431, z, 7.334, h, z + 0.246, stone)
    box(5.337, h - 0.034, z + 0.225, 7.343, h, z + 0.268, 0xb9ab98)
  }
  for (const x of [5.402, 7.278]) {
    const rail = (z) => 2.95 - (z - 0.5) * (0.184 / 0.246)
    for (let i = 0; i <= 5; i++) {
      const z = 0.5 + i * 0.492
      box(x - 0.021, rail(z) - 1.22, z - 0.018, x + 0.021, rail(z), z + 0.018, iron)
    }
    box(x - 0.025, 2.902, 0, x + 0.025, 2.95, 0.51, iron)
    for (const s of [-1, 1]) {
      const a = x + s * 0.026
      face([[a, 2.95, 0.5], [a, 1.11, 2.96], [a, 1.055, 2.96], [a, 2.895, 0.5]], iron)
    }
    face([[x - 0.026, 2.95, 0.5], [x + 0.026, 2.95, 0.5], [x + 0.026, 1.11, 2.96], [x - 0.026, 1.11, 2.96]], iron)
  }
}

export function draw(batch, { ring }) {
  const [[x, z], [r, t]] = ring
  const k = 4096 / TILE / Math.hypot(r - x, t - z), u = (r - x) * k, v = (t - z) * k
  const local = (a, d) => [x + a * u + d * v, z + a * v - d * u]
  const frame = (a, d, b, e) => rowFrame(batch, local(a, d), local(b, e), -0.68)
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  body(f)
  porch(f, frame)
  upper(frame)
  roof(f, frame)
  approach(f)
}
