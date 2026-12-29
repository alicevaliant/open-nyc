import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

// Lewis H. Latimer House. Across the east front x runs north, depth west.
// Each wall has its own outward z; y is height above the lawn.
const cream = 0xf4e5bd, lap = 0xdecda4, butter = 0xffedbe, wine = 0x913e40
const rose = 0xa75550, oxblood = 0x652d2c, dark = 0x4a3031, cedar = 0x9a7866
const slate = 0x4d5059, zinc = 0x84838a, glass = 0x394552

function panel({ face }, l, y, r, h, z, tint, kind = 0, light = 1) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], tint, kind, light)
}

function boards(f, a, b, y, h, tint = cream) {
  panel(f, a, y, b, h, 0, tint)
  const pitch = 0.116
  for (let j = Math.ceil(y / pitch); j * pitch < h - 0.014; j++) {
    panel(f, a, j * pitch, b, j * pitch + 0.014, 0.009, tint === cream ? lap : 0x805b52)
  }
}

function shutter(f, a, b, y, h, z) {
  panel(f, a, y, b, h, z + 0.044, wine)
  for (const edge of [a, b]) f.face([[edge, y, z], [edge, h, z], [edge, h, z + 0.044], [edge, y, z + 0.044]], oxblood)
  const mid = (y + h) / 2
  for (const [l, t] of [[y + 0.063, mid - 0.038], [mid + 0.038, h - 0.063]]) {
    panel(f, a + 0.042, l, b - 0.042, t, z + 0.054, oxblood)
    const n = Math.round((t - l) / 0.087)
    for (let i = 0; i < n; i++) {
      const u = l + (t - l) * i / n
      panel(f, a + 0.047, u, b - 0.047, u + 0.059, z + 0.067, rose)
    }
  }
}

// Bright narrow lights run around three sides of the upper sash, not a
// full grid. A single vertical bar divides the lower light.
function sash(f, x, y, w, h, compact) {
  const a = x - w / 2, b = x + w / 2, t = y + h, mid = y + h * 0.48
  panel(f, a, y, b, t, -0.105, glass, y > 3 ? 9.375 : 9.25)
  for (const edge of [a, b]) {
    f.box(edge - 0.044, y, -0.114, edge + 0.044, t, 0.035, wine)
    panel(f, edge - 0.022, y, edge + 0.022, t, 0.046, cream)
  }
  for (const v of [y, t]) f.box(a - 0.052, v - 0.033, -0.114, b + 0.052, v + 0.033, 0.061, wine)
  panel(f, a, mid - 0.024, b, mid + 0.022, -0.063, cream)
  panel(f, x - 0.011, y, x + 0.011, mid, -0.066, butter)
  if (compact) return
  for (const edge of [a + 0.134, b - 0.134]) {
    panel(f, edge - 0.009, mid, edge + 0.009, t, -0.066, butter)
    const outer = edge < x ? a : b
    for (let j = 1; j < 5; j++) {
      const v = mid + (t - mid) * j / 5
      panel(f, Math.min(outer, edge), v, Math.max(outer, edge), v + 0.018, -0.066, butter)
    }
  }
  panel(f, a, t - 0.14, b, t - 0.123, -0.062, cream)
  for (const u of [x - w / 9, x + w / 9]) panel(f, u - 0.009, t - 0.14, u + 0.009, t, -0.066, cream)
}

function door(f, a, b, y, h) {
  const x = (a + b) / 2
  panel(f, a, y, b, h, -0.115, dark)
  for (const l of [a, x]) {
    const r = l + (b - a) / 2
    panel(f, l + 0.008, y, r - 0.008, h, -0.101, 0xc5a26b)
    panel(f, l + 0.072, y + 0.19, r - 0.072, h - 0.11, -0.08, 0xe9c997)
    for (const edge of [l + 0.066, r - 0.066]) f.box(edge - 0.012, y + 0.18, -0.1, edge + 0.012, h - 0.1, -0.054, cream)
  }
  for (const edge of [a, b]) f.box(edge - 0.065, y, -0.117, edge + 0.065, h, 0.074, wine)
  f.box(a - 0.094, h, -0.115, b + 0.094, h + 0.128, 0.1, wine)
  f.box(x - 0.08, y + 0.89, -0.101, x - 0.018, y + 1.02, -0.015, dark)
}

// Each opening is [center, sash width, optional second sash width].
// The shared central shutter is often partly folded out from the wall.
function storey(f, base, cap, sill, height, openings, tint = cream) {
  let left = 0
  for (const [x, w, second, type] of openings) {
    const a = x - w / 2, r = x + w / 2, b = second ? r + 0.394 + second : r
    const y = type === 'door' ? 0.59 : sill, h = type === 'door' ? 2.82 : y + height
    if (a > left) boards(f, left, a, base, cap, tint)
    if (base < y) boards(f, a, b, base, y, tint)
    boards(f, a, b, h, cap, tint)
    left = b
    if (type === 'door') {
      door(f, a, b, y, h)
      continue
    }
    const small = height < 1.1
    sash(f, x, y, w, height, small)
    if (second) {
      boards(f, r, r + 0.394, y, h, tint)
      sash(f, b - second / 2, y, second, height, small)
      shutter(f, r + 0.048, r + 0.35, y, h, 0.11)
      f.box(r + 0.341, y, 0.052, r + 0.38, h, 0.35, wine)
    }
    const leaf = type === 'narrow' ? 0.104 : small ? 0.232 : 0.345
    if (type !== 'plain') {
      shutter(f, a - 0.068 - leaf, a - 0.068, y, h, 0.036)
      shutter(f, b + 0.068, b + 0.068 + leaf, y, h, 0.036)
    }
    f.box(a - 0.079, y - 0.072, -0.04, b + 0.079, y, 0.108, wine)
    panel(f, a - 0.118, h + 0.02, b + 0.118, h + 0.135, 0.088, wine)
    f.box(a - 0.166, h + 0.135, -0.027, b + 0.166, h + 0.172, 0.134, rose)
  }
  if (left < f.length) boards(f, left, f.length, base, cap, tint)
}

function attic(f, x) {
  const { face } = f
  const arc = (i, r, z) => [x + r * Math.cos(i * Math.PI / 16), 6.84 + r * Math.sin(i * Math.PI / 16), z]
  panel(f, x - 0.39, 6.55, x + 0.39, 6.84, 0.025, glass, 9.375)
  for (let i = 0; i < 16; i++) {
    face([[x, 6.84, 0.025], arc(i, 0.39, 0.025), arc(i + 1, 0.39, 0.025)], glass, 9.375)
    for (const [r, outer, z, tint] of [[0.38, 0.414, 0.071, butter], [0.414, 0.543, 0.092, wine]]) {
      face([arc(i, r, z), arc(i + 1, r, z), arc(i + 1, outer, z), arc(i, outer, z)], tint)
      face([arc(i, r, z), arc(i + 1, r, z), arc(i + 1, r, 0), arc(i, r, 0)], tint, 0, 0.76)
    }
  }
  for (const s of [-1, 1]) {
    f.box(x + 0.477 * s - 0.066, 6.5, -0.01, x + 0.477 * s + 0.066, 6.84, 0.092, wine)
    for (const r of [0.13, 0.38]) {
      const t = x + s * r
      panel(f, t - 0.011, 6.53, t + 0.011, 6.84 + Math.sqrt(0.39 ** 2 - r ** 2), 0.074, butter)
    }
  }
  panel(f, x - 0.386, 6.818, x + 0.386, 6.838, 0.074, butter)
  f.box(x - 0.57, 6.465, -0.023, x + 0.57, 6.55, 0.13, wine)
}

function gable(f, x, half, base, rise, overhang, main) {
  const { face } = f
  face([[x - half, base, 0], [x, base + rise, 0], [x + half, base, 0]], oxblood)
  const pitch = main ? 0.134 : 0.117
  // Rounded individual tabs stop short of the attic opening.
  for (let j = 0; j * pitch + 0.15 < rise; j++) {
    const y = base + j * pitch, span = half * (1 - (y - base + 0.14) / rise)
    for (let u = x + (j % 2) * 0.07 - Math.floor(span / 0.14) * 0.14; u + 0.07 < x + span; u += 0.14) {
      if (main && y > 6.34 && y < 7.38 && Math.abs(u - x) < 0.56) continue
      const p = (a, b) => [u + a, y + b, 0.018]
      face([p(-0.069, 0.069), p(-0.04, 0.019), p(0.04, 0.019), p(0.069, 0.069)], wine)
      face([p(-0.069, 0.069), p(0.069, 0.069), p(0.069, 0.141), p(-0.069, 0.141)], rose)
    }
  }
  if (main) attic(f, x)
  for (const sign of [-1, 1]) {
    const point = (t, drop, z) => [x + sign * half * t, base + rise * (1 - t) - drop, z]
    face([point(0, 0, 0), point(1, 0, 0), point(1, 0, overhang), point(0, 0, overhang)], dark)
    for (const [lo, hi, z, tint] of [[0, 0.05, overhang + 0.03, slate], [0.05, 0.133, overhang, wine], [0.133, 0.152, overhang - 0.008, butter]]) {
      face([point(0, lo, z), point(1, lo, z), point(1, hi, z), point(0, hi, z)], tint)
    }
    // Pale scrollwork: an open wave with a narrow lower chord.
    const n = main ? 13 : 5
    const band = (i, offset) => point(i / (n * 8), 0.212 + 0.05 * Math.sin(i * Math.PI / 4) + offset, overhang - 0.014)
    for (let i = 0; i < n * 8; i++) face([band(i, -0.022), band(i + 1, -0.022), band(i + 1, 0.022), band(i, 0.022)], butter)
    const l = main ? 0.27 : 0.25
    face([point(0, l, overhang), point(1, l, overhang), point(1, l + 0.034, overhang), point(0, l + 0.034, overhang)], butter)
  }
}

function porch(f) {
  const { box, face } = f
  box(-0.118, -1.43, -1.47, 6.64, 0.508, 0.51, wine)
  box(-0.157, 0.508, -1.48, 6.68, 0.59, 0.574, rose)
  // Front beam, balusters and the narrow porch return on each flank.
  for (const x of [0.097, 2.46, 6.363]) {
    box(x - 0.078, 0.59, 0.214, x + 0.078, 3.19, 0.37, wine)
    box(x - 0.115, 0.59, 0.216, x + 0.115, 1.571, 0.444, rose)
    box(x - 0.143, 1.54, 0.192, x + 0.143, 1.61, 0.469, wine)
    for (const sign of [-1, 1]) {
      if ((x < 1 && sign < 0) || (x > 6 && sign > 0)) continue
      face([[x, 2.68, 0.33], [x + sign * 0.363, 3.063, 0.33], [x, 3.063, 0.33]], wine)
    }
  }
  for (const y of [0.687, 1.421]) {
    box(2.46, y, 0.291, 6.36, y + 0.065, 0.405, butter)
    for (const x of [0.097, 6.363]) box(x - 0.048, y, -1.43, x + 0.048, y + 0.065, 0.3, cream)
  }
  for (let j = 1; j <= 28; j++) {
    const x = 2.54 + j * 0.129
    box(x - 0.018, 0.739, 0.336, x + 0.018, 1.425, 0.378, butter)
  }
  for (const x of [0.097, 6.363]) for (let j = 0; j < 12; j++) {
    const z = 0.079 - j * 0.124
    box(x - 0.021, 0.739, z - 0.021, x + 0.021, 1.425, z + 0.021, butter)
  }
  for (let i = 0; i < 4; i++) {
    const y = 0.146 * (i + 1), z = 1.81 - i * 0.32
    box(0.402, -1.19, 0.505, 2.151, y - 0.028, z, wine)
    box(0.381, y - 0.028, 0.5, 2.172, y, z + 0.039, rose)
  }
  for (const x of [0.44, 2.113]) {
    const rail = (x, z, h) => [x, h + 1.715 - 0.427 * z, z]
    for (let j = 0; j < 10; j++) {
      const z = 0.445 + j * 0.15, r = j === 0 || j === 9 ? 0.057 : 0.016
      box(x - r, 0.005, z - r, x + r, 1.715 - 0.427 * z + r, z + r, butter)
    }
    face([rail(x - 0.043, 0.41, 0), rail(x + 0.043, 0.41, 0), rail(x + 0.043, 1.85, 0), rail(x - 0.043, 1.85, 0)], butter)
    face([rail(x, 0.41, 0), rail(x, 0.41, -0.07), rail(x, 1.85, -0.07), rail(x, 1.85, 0)], cream)
  }
  box(-0.133, 3.044, -1.43, 6.65, 3.26, 0.521, wine)
  box(-0.194, 3.26, -1.43, 6.715, 3.313, 0.567, oxblood)
  face([[-0.18, 3.313, 0.581], [6.71, 3.313, 0.581], [6.71, 3.624, -1.462], [-0.18, 3.624, -1.462]], slate, 5)
  for (const x of [-0.18, 6.71]) face([[x, 3.313, 0.568], [x, 3.624, -1.46], [x, 3.298, -1.46]], cedar)
  const peak = [1.26, 3.943, 0.656]
  for (const x of [0.015, 2.505]) face([peak, [x, 3.249, 0.656], [x, 3.249, -1.42], [1.26, 3.943, -1.42]], slate, 5)
}

function roofs(f, wall) {
  const { face, box } = f
  const peak = (d) => [3.42 - 0.018 * d, 8.152, -d]
  const low = (d) => [3.51 - 0.016 * d, 7.364, -d]
  for (const sign of [-1, 1]) {
    const eave = (d) => [peak(d)[0] + sign * 3.72, 5.856, -d]
    const rear = (d) => [low(d)[0] + sign * 2.978, 5.446, -d]
    face([eave(1.007), peak(1.007), peak(11.161), eave(11.161)], slate, 5)
    const fascia = (d) => [eave(d)[0], 5.738, -d]
    face([fascia(1.007), eave(1.007), eave(11.161), fascia(11.161)], zinc)
    face([fascia(1.007), fascia(11.161), [3.2, 5.738, -11.161], [3.2, 5.738, -1.007]], dark)
    face([rear(10.911), low(10.911), low(15.836), rear(15.836)], slate, 5)
    // A broad, nearly flat cap stands above each main pitch. The street
    // gable remains exposed for the first 2.5 m, and again behind it.
    const x = sign < 0 ? 0.172 : 6.194, end = x + sign * 0.11
    const edge = (d) => [end, sign < 0 ? 7.954 : 7.928, -d]
    face([peak(3.538), edge(3.538), edge(8.301), peak(8.301)], slate, 5)
    for (const d of [3.62, 8.217]) {
      face([[x, 5.984, -d], [x, 7.962, -d], peak(d)], cedar)
      for (let j = 1; j < 13; j++) {
        const h = 6 + j * 0.148, r = x - sign * (h - 6) * 1.426, z = d < 4 ? -d + 0.016 : -d - 0.016
        panel(f, Math.min(x, r), h, Math.max(x, r), h + 0.016, z, dark)
      }
    }
    const shed = sign < 0 ? wall(x, 8.217, x, 3.62) : wall(x, 3.62, x, 8.217)
    storey(shed, 6.01, 7.94, 6.558, 0.955, [[1.52, 0.63], [2.922, 0.63]], cedar)
    shed.box(-0.09, 7.823, -0.13, 4.68, 7.949, 0.144, zinc)
    shed.box(-0.026, 7.72, -0.06, 4.632, 7.823, 0.097, wine)
  }
  face([[0.002, 5.734, -10.96], peak(10.96), [6.52, 5.734, -10.96]], cream)
  face([[0.438, 5.44, -15.48], low(15.48), [6.136, 5.44, -15.48]], cream)
  box(3.356, 8.08, -1.264, 3.435, 8.862, -1.184, butter)
  box(3.317, 8.204, -1.3, 3.468, 8.402, -1.148, butter)
  box(3.006, 8.03, -6.776, 3.276, 9.088, -6.343, 0x815949)
  box(2.95, 9.072, -6.83, 3.33, 9.165, -6.279, slate)
}

function wing(f, wall) {
  const { face, box } = f
  // The rear roof drops close to 80 cm. Below it a much lower, lightly
  // pitched L wraps the southwest corner and returns behind the gable.
  box(0.452, -1.421, -15.487, 6.117, 0.462, -10.928, wine)
  box(0.452, 0.45, -15.506, 6.148, 5.488, -15.47, cream)
  box(0.452, 0.45, -15.493, 0.491, 5.488, -10.928, cream)
  const north = wall(6.14, 10.976, 6.14, 15.503)
  storey(north, 0.451, 2.934, 1.121, 1.351, [[2.27, 0.746]])
  storey(north, 2.934, 5.405, 3.421, 1.362, [[1.712, 0.784, 0.737]])
  const side = wall(-3.48, 10.64, 0.452, 10.64)
  storey(side, 0.221, 3.748, 1.09, 1.446, [[1.16, 0.79]])
  const back = wall(4.7, 16.684, -3.054, 17.024)
  storey(back, 0.52, 3.269, 1.32, 1.29, [[1.49, 1.71, 0, 'door'], [6.64, 0.674]])
  back.box(3.93, 2.06, -0.04, 4.661, 2.95, 0.074, wine)
  for (let i = 0; i < 10; i++) panel(back, 4.01, 2.148 + i * 0.071, 4.584, 2.19 + i * 0.071, 0.086, cream)
  const edge = wall(-3.054, 17.024, -3.48, 10.64)
  boards(edge, 0, edge.length, -1.428, 3.31)
  const p = (x, d) => [x, 4.812 + 0.019 * x - 0.0876 * d, -d]
  const q = [4.7, 16.684], r = [-3.054, 17.024]
  face([[q[0], 3.268, -q[1]], [r[0], 3.268, -r[1]], p(...r), p(...q)], lap)
  face([[-3.48, 3.747, -10.64], [0.452, 3.747, -10.64], p(0.452, 10.64), p(-3.48, 10.64)], wine)
  face([p(-3.754, 10.37), p(0.55, 10.37), p(0.55, 17.163), p(-3.36, 17.34)], slate, 5)
  face([p(0.55, 15.45), p(4.91, 15.45), p(4.91, 16.97), p(0.55, 17.163)], slate, 5)
  face([[-3.48, 3.266, -10.64], p(-3.48, 10.64), p(-3.054, 17.024), [-3.054, 3.266, -17.024]], wine)
  box(-3.48, -1.425, -17.024, 0.487, 0.222, -10.64, wine)
  box(-3.08, -1.425, -16.671, 4.706, 0.566, -15.45, wine)
  box(4.68, 0.554, -16.692, 4.704, 3.427, -15.47, lap)
  for (let i = 0; i < 4; i++) box(4.921, -1.42, -17.857, 6.067 - 0.281 * i, 0.158 * (i + 1), -16.701, rose)
  for (const z of [-17.85, -16.71]) {
    for (const x of [4.95, 5.94]) box(x - 0.036, 0, z - 0.036, x + 0.036, x < 5 ? 1.54 : 1.035, z + 0.036, butter)
    face([[4.95, 1.54, z], [4.95, 1.478, z], [5.94, 0.974, z], [5.94, 1.035, z]], butter)
  }
  box(-3.628, 3.689, -10.74, 0.42, 3.817, -10.412, wine)
}

function ramp({ face, box }) {
  // Two runs and a common landing visible beyond the west wall.
  box(-3.188, -1.425, -18.026, 4.966, 0.604, -16.627, wine)
  box(-3.196, 0.601, -18.03, 4.991, 0.68, -16.618, rose)
  box(-3.196, -1.429, -19.26, -1.849, 0.68, -17.983, rose)
  const y = (x) => 0.68 - (x + 1.849) * 0.085
  face([[-1.849, 0.68, -18], [-1.849, 0.68, -19.26], [4.95, y(4.95), -19.26], [4.95, y(4.95), -18]], rose)
  // Set the skirt into the park surface. The lower boards return to
  // the grass beyond the steps; that transition is not a measured slope.
  for (const z of [-18.04, -19.26]) {
    face([[-1.849, -1.42, z], [4.95, -1.42, z], [4.95, y(4.95), z], [-1.849, 0.68, z]], wine)
  }
  face([[4.95, y(4.95), -18], [4.95, y(4.95), -19.26], [7.8, -0.9, -19.26], [7.8, -0.9, -18]], rose)
  for (const z of [-18, -19.26]) {
    face([[4.95, -1.42, z], [7.8, -1.42, z], [7.8, -0.9, z], [4.95, y(4.95), z]], wine)
  }
  for (const z of [-17.99, -19.244]) {
    for (let i = 0; i <= 6; i++) {
      const x = -1.83 + i * 1.119, h = z > -19 ? 0.68 : y(x)
      box(x - 0.02, h - 0.028, z - 0.02, x + 0.02, h + 0.87, z + 0.02, cream)
    }
    for (const t of [0.422, 0.864]) {
      const h = (z > -19 ? 0.68 : y(4.95)) + t
      face([[-1.86, 0.68 + t, z], [4.95, h, z], [4.95, h + 0.038, z], [-1.86, 0.718 + t, z]], butter)
    }
  }
}

function bay(f, wall) {
  const { face, box } = f
  const a = [6.471, 5.94], b = [7.026, 6.54], c = [7.026, 9.19], d = [6.471, 9.804]
  for (const [p, q, openings] of [[a, b, [[0.405, 0.434, 0, 'narrow']]], [b, c, [[0.727, 0.692, 0.693]]], [c, d, [[0.405, 0.434, 0, 'narrow']]]]) {
    const section = wall(...p, ...q)
    boards(section, 0, section.length, 0.43, 1.04, rose)
    storey(section, 1.04, 3.042, 1.207, 1.533, openings)
    section.box(-0.034, 2.984, -0.044, section.length + 0.034, 3.121, 0.108, wine)
  }
  face([[6.46, 0.43, -5.94], [7.026, 0.43, -6.54], [7.026, 0.43, -9.19], [6.46, 0.43, -9.804]], dark)
  box(6.482, 3.027, -9.29, 6.935, 3.113, -6.381, dark)
  const p = [6.445, 3.691, -6.304], q = [6.445, 3.691, -9.421]
  const l = [7.186, 3.113, -6.421], r = [7.186, 3.113, -9.298]
  face([p, q, r, l], slate, 5)
  face([p, l, [6.433, 3.113, -5.765]], slate, 5)
  face([q, r, [6.433, 3.113, -9.98]], slate, 5)
}

// May 2025 shows low leaves across the base of the railing; the much
// taller evergreen in the 2014 photograph no longer blocks both windows.
function garden({ face }) {
  // The generic pavement ends at a drop into the park. Taper the sod
  // below the bay to meet the mapped path rather than raising the path.
  const turf = 0x89aa59
  face([[6.411, 0, 0.514], [7.692, -0.93, 0.514], [8.194, -0.93, -16.14], [6.047, -0.026, -16.14]], turf, 8)
  face([[6.047, -0.026, -16.14], [8.194, -0.93, -16.14], [6.047, -0.93, -16.84]], turf, 8)
  face([[2.206, 0, 0.476], [6.741, 0, 0.476], [6.741, 0, 1.76], [2.206, 0, 1.76]], turf, 8)
  for (let i = 0; i < 11; i++) {
    const x = 2.506 + i * 0.393, z = 0.93 + 0.198 * Math.sin(i * 5), h = 0.448 + 0.153 * Math.sin(i * 3.8)
    for (let j = 0; j < 8; j++) {
      const point = (a, y, r) => [x + r * Math.cos(a), y, z + r * Math.sin(a)]
      const a = i + j * Math.PI / 4
      const tip = point(a, h * (0.87 + 0.13 * Math.sin(a)), 0.326)
      const l = point(a - 0.45, 0.54 * h, 0.204), r = point(a + 0.45, 0.54 * h, 0.204)
      face([[x, -0.085, z], l, tip, r], j % 2 ? 0x688645 : 0x57733b)
    }
  }
}

export function draw(m, { ring }) {
  const [a, b] = ring, dx = b[0] - a[0], dz = b[1] - a[1]
  const k = (4096 / TILE) / Math.hypot(dx, dz)
  const map = (x, d) => [a[0] + (dx * x + dz * d) * k, a[1] + (dz * x - dx * d) * k]
  const wall = (x, d, u, v) => rowFrame(m, map(x, d), map(u, v), -0.68)
  const f = wall(0, 0, 1, 0)
  const front = wall(0, 1.41, 6.48, 1.41)
  const south = wall(0, 10.969, 0, 1.41), north = wall(6.48, 1.41, 6.48, 10.969)
  const entrance = [1.285, 1.369, 0, 'door']
  f.box(0, -1.428, -10.97, 6.48, 0.592, -1.413, wine)
  storey(front, 0.585, 3.45, 1.182, 1.521, [entrance, [3.831, 0.788, 0.692]])
  storey(front, 3.45, 5.851, 3.852, 1.445, [[1.417, 0.786], [3.861, 0.787, 0.581]])
  storey(south, 0.558, 3.45, 1.18, 1.501, [[2.206, 0.737, 0.752]])
  storey(south, 3.45, 5.809, 3.872, 1.431, [[1.384, 0.743], [3.362, 0.775]])
  storey(north, 0.56, 3.461, 1.181, 1.543, [[2.451, 0.726]])
  storey(north, 3.461, 5.814, 3.884, 1.408, [[5.547, 0.782, 0.772]])
  for (const x of [0, 6.48]) f.box(x - 0.042, 0.494, -1.524, x + 0.043, 5.815, -1.354, butter)
  // The high porch fascia turns the corner and narrows at the wall.
  const fascia = wall(6.72, -0.57, 6.72, 1.412)
  for (let j = 0; j < 4; j++) {
    const y = 3.106 + j * 0.096
    panel(fascia, 0.26 + j * 0.382, y, 1.982, y + 0.088, 0.012, j % 2 ? rose : wine)
  }
  f.box(-0.023, 0.291, -10.982, 6.501, 5.754, -10.965, lap)
  north.box(8.732, 0.026, 0.023, 8.794, 5.772, 0.097, butter)
  for (const side of [north, south]) {
    for (let i = 0; i < 11; i++) side.box(i * 0.91, 5.52, 0, i * 0.91 + 0.078, 5.747, 0.292, oxblood)
    side.box(-0.055, 5.627, -0.033, side.length, 5.742, 0.192, wine)
  }
  roofs(f, wall)
  gable(front, 3.396, 3.72, 5.856, 2.296, 0.403, true)
  porch(f)
  gable(wall(0, -0.487, 1, -0.487), 1.26, 1.245, 3.249, 0.694, 0.169, false)
  wing(f, wall)
  bay(f, wall)
  ramp(f)
  garden(f)
}
