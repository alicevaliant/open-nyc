import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

// Conference House. The long slope is not a symmetric gable: it bends
// into the clapboard addition. Dimensions are in the west porch frame.
const mortar = 0xc5bba4, field = [0x806756, 0x685953, 0x876f58, 0x705a49, 0x917864, 0x5e5149, 0x766c61]
const trim = 0xf8f4e7, white = 0xe8e3d3, shadow = 0xb8b4a9, brick = 0x864c39, iron = 0x2a3031
const wood = 0x52443b, slate = 0x58575b, glass = 0x334459, step = 0x76675a

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// Leave a band of pale mortar around each stone. Vary the bed and
// head joints locally, without moving any jambs or sharing random state.
function stone(f, a, y, b, h) {
  panel(f, a, y, b, h, -0.041, mortar)
  let seed = Math.round(2183 * a + 337 * y + 1751 * b)
  function roll() {
    seed = Math.imul(seed, 1664525) + 1013904223 | 0
    return (seed >>> 0) / 4294967296
  }
  for (let l = y; l < h;) {
    const k = h - l < 0.397 ? h : l + 0.192 + roll() * 0.137
    let x = a
    while (x < b) {
      const r = b - x < 0.676 ? b : x + 0.322 + roll() * 0.31
      if (r - x < 0.113 || k - l < 0.096) break
      const z = roll() * 0.027, t = roll() * 0.043, u = roll() * 0.054
      const p = [x + 0.012 + t, l + 0.016, z], q = [r - 0.012, l + 0.013 + u, z - 0.014]
      const s = [r - 0.019 - t, k - 0.009, z], v = [x + 0.007, k - 0.022 - u, z - 0.012]
      const color = field[Math.floor(roll() * field.length)]
      f.face([p, q, s, v], color)
      if (u > 0.023) f.face([p, [r - 0.064, l + 0.007, z - 0.009], q], color, 0, 0.86)
      x = r
    }
    l = k
  }
}

function head({ face }, x, h, r) {
  const at = (i, y, z) => [x + r * i, h + y + (1 - i * i) * 0.067, z]
  for (let j = -6; j <= 6; j++) {
    const a = (j - 0.466) / 6.5, b = (j + 0.466) / 6.5
    face([at(a, 0, 0.055), at(b, 0, 0.055), at(b * 1.052, 0.196, 0.062), at(a * 1.052, 0.196, 0.062)], j % 3 ? brick : 0x713f34)
  }
}

function light(f, x, y, h, w, cols, rows, lit) {
  const { box } = f, a = x - w / 2, b = x + w / 2
  panel(f, a, y, b, h, -0.138, glass, lit ? 9.25 : 9.37)
  for (const u of [a, b]) box(u - 0.048, y, -0.162, u + 0.048, h, 0.063, trim)
  box(a - 0.068, y - 0.052, -0.152, b + 0.068, y + 0.045, 0.079, white)
  box(a - 0.049, h - 0.053, -0.152, b + 0.049, h + 0.058, 0.059, trim)
  for (let j = 1; j < cols; j++) {
    const u = a + j * w / cols
    panel(f, u - 0.014, y, u + 0.014, h, -0.098, trim)
  }
  for (let j = 1; j < rows; j++) {
    const t = y + (h - y) * j / rows
    panel(f, a, t - 0.014, b, t + (j * 2 === rows ? 0.047 : 0.014), -0.091, trim)
  }
}

function band(f, centers, l, r, y, h, w, cols, rows, arches = false) {
  for (const x of centers) {
    stone(f, l, y, x - w / 2, h)
    light(f, x, y, h, w, cols, rows, x < 3 || x > 10)
    if (arches) head(f, x, h + 0.058, w / 2 + 0.118)
    l = x + w / 2
  }
  stone(f, l, y, r, h)
}

function entry(f) {
  const { box } = f, x = 6.832
  panel(f, x - 0.613, 1.223, x + 0.613, 3.715, -0.183, white)
  light(f, x, 3.146, 3.543, 1.077, 5, 1, true)
  for (const side of [-1, 1]) {
    const u = x + side * 0.568, v = x + side * 0.237
    box(u - 0.063, 1.201, -0.199, u + 0.063, 3.736, 0.082, trim)
    for (const [y, h] of [[1.438, 2.436], [2.554, 2.954]]) {
      panel(f, v - 0.203, y, v + 0.203, h, -0.157, shadow)
      panel(f, v - 0.181, y + 0.022, v + 0.181, h - 0.021, -0.144, trim)
    }
  }
  box(x - 0.641, 3.543, -0.19, x + 0.641, 3.718, 0.068, trim)
  head(f, x, 3.736, 0.764)
  for (const [u, y] of [[5.413, 2.324], [7.947, 2.319], [8.125, 2.911]]) {
    box(u - 0.202, y - 0.199, 0.028, u + 0.202, y + 0.198, 0.093, iron)
    panel(f, u - 0.173, y - 0.164, u + 0.173, y + 0.164, 0.101, 0x534434)
  }
}

function stairs({ face, box }) {
  const x = 6.832
  box(x - 1.417, 1.055, -0.18, x + 1.417, 1.302, 1.334, step)
  for (let j = 0; j < 6; j++) {
    const z = 1.332 + j * 0.288, h = 1.307 - j * 0.21
    box(x - 0.723, -0.722, z - 0.021, x + 0.723, h, z + 0.289, step)
    box(x - 0.755, h - 0.033, z - 0.028, x + 0.755, h + 0.018, z + 0.32, 0x928575)
  }
  for (const sign of [-1, 1]) {
    const outer = x + sign * 1.368, inner = x + sign * 0.693
    for (const [u, z, y, h] of [[outer, 0.132, -0.696, 2.235], [outer, 1.286, -0.696, 2.235], [inner, 1.286, 1.207, 2.235], [inner, 2.956, 0.121, 1.146]]) {
      box(u - 0.051, y, z - 0.051, u + 0.051, h, z + 0.051, white)
      box(u - 0.067, h, z - 0.067, u + 0.067, h + 0.045, z + 0.067, trim)
    }
    for (const y of [1.421, 2.137]) {
      box(outer - 0.041, y, 0.112, outer + 0.041, y + 0.076, 1.331, white)
      box(Math.min(inner, outer), y, 1.267, Math.max(inner, outer), y + 0.076, 1.346, trim)
    }
    for (const [y, h] of [[1.446, 2.127], [2.127, 1.446]]) {
      face([[inner, y, 1.312], [outer, h, 1.312], [outer, h + 0.094, 1.312], [inner, y + 0.094, 1.312]], trim)
      face([[outer, y, 0.154], [outer, h, 1.245], [outer, h + 0.087, 1.245], [outer, y + 0.087, 0.154]], trim)
    }
    face([[inner, 2.142, 1.315], [inner, 1.075, 2.97], [inner, 1.161, 2.97], [inner, 2.233, 1.315]], white)
    face([[inner - 0.043, 2.233, 1.315], [inner - 0.043, 1.161, 2.97], [inner + 0.043, 1.161, 2.97], [inner + 0.043, 2.233, 1.315]], trim)
  }
}

function front(f) {
  const bays = [1.988, 4.288, 6.832, 9.364, 11.902]
  stone(f, 0, -0.842, 14.204, 0.063)
  band(f, bays.slice(3), 0, 14.204, 0.063, 0.679, 1.092, 12, 1, true)
  for (const x of bays.slice(3)) f.box(x - 0.052, 0.044, -0.14, x + 0.052, 0.716, 0.071, white)
  stone(f, 0, 0.679, 14.204, 1.228)
  stone(f, 0, 1.228, 6.251, 1.64)
  stone(f, 7.414, 1.228, 14.204, 1.64)
  band(f, bays.slice(0, 2), 0, 6.251, 1.64, 3.719, 1.014, 4, 6, true)
  band(f, bays.slice(3), 7.414, 14.204, 1.64, 3.719, 1.014, 4, 6, true)
  stone(f, 0, 3.719, 14.204, 4.934)
  band(f, bays, 0, 14.204, 4.934, 6.347, 0.967, 4, 4)
  stone(f, 0, 6.347, 14.204, 6.842)
  entry(f)
  stairs(f)
  for (const x of [0.143, 14.063]) f.box(x - 0.046, -0.452, 0.043, x + 0.046, 6.698, 0.14, 0x584b40)
}

// The ridge skews slightly across the length of the house. Use the
// same stations for the roof, verge and stone ends to avoid light gaps.
function profile(x) {
  const front = 6.604 + 0.0393 * x, back = 16.823 - 0.0202 * x
  const ridge = (back - front) / (1.1448 + 1.1159)
  const joint = (back - 13.836 + 0.022 * x) / (1.1159 - 0.7592)
  return [[-0.243, front - 0.171], [ridge, back - 1.1159 * ridge],
    [joint, back - 1.1159 * joint], [13.876, 13.836 - 0.022 * x - 0.7592 * 13.876]]
}

function saltbox({ face, box }) {
  const right = 14.204, left = profile(0), end = profile(right)
  for (let j = 1; j <= 3; j++) {
    const at = (x, t, delta) => {
      const a = x ? end : left, [d, y] = a[j - 1], [e, h] = a[j]
      return [x, y + t * (h - y) + delta, -d - t * (e - d)]
    }
    for (let i = 0; i < 38; i++) {
      const a = i / 38, b = (i + 1) / 38
      face([at(0, a, 0), at(right, a, 0), at(right, b, 0), at(0, b, 0)], slate, 0, 0.963 + (i % 4) * 0.031)
    }
    for (const x of [0, right]) {
      const rise = j === 3 ? 0 : 0.136
      face([at(x, 0, -0.259), at(x, 1, -0.259), at(x, 1, rise), at(x, 0, rise)], j === 3 ? white : field[2])
      if (j !== 3) {
        const shift = (p) => [p[0] + (x ? -0.218 : 0.218), p[1], p[2]]
        const a = at(x, 0, rise), b = at(x, 1, rise)
        face([a, b, shift(b), shift(a)], field[0])
        face([shift(a), shift(b), shift(at(x, 1, -0.1)), shift(at(x, 0, -0.1))], brick)
      }
    }
    if (j === 2) continue
    const t = j === 1 ? 0 : 1
    face([at(0, t, 0), at(right, t, 0), at(right, t, -0.199), at(0, t, -0.199)], wood)
  }
  for (const [x, d, w, r, y] of [[0.285, 4.141, 0.307, 0.752, 12.821], [13.71, 3.869, 0.492, 0.391, 12.654],
    [13.984, 4.623, 0.243, 0.376, 12.654], [0.582, 10.343, 0.283, 0.433, 8.084], [11.62, 12.069, 0.272, 0.298, 6.161]]) {
    box(x - w, y - 3.14, -d - r, x + w, y, -d + r, brick)
    box(x - w - 0.038, y - 0.128, -d - r - 0.041, x + w + 0.038, y + 0.018, -d + r + 0.041, 0x753f32)
    box(x - w + 0.067, y + 0.016, -d - r + 0.067, x + w - 0.067, y + 0.03, -d + r - 0.067, iron)
  }
}

function endWall(f, right) {
  const width = 8.49, at = d => right ? d : width - d
  const bays = right ? [1.827, 6.936] : [1.932]
  if (!right) stone(f, 0, -0.864, width, 1.651)
  else {
    stone(f, 0, -0.864, 0.661, 1.651)
    stone(f, 2.013, -0.864, width, 1.651)
    stone(f, 0.661, 1.034, 2.013, 1.651)
    for (const x of [0.661, 2.013]) f.box(x - 0.022, -0.497, -0.376, x + 0.022, 1.036, 0, field[1])
    f.box(0.661, 0.989, -0.377, 2.013, 1.039, 0.012, field[4])
    head(f, 1.334, 0.997, 0.842)
    panel(f, 0.661, -0.466, 2.013, 0.99, -0.364, iron)
    for (const x of [0.998, 1.676]) panel(f, x - 0.327, -0.404, x + 0.327, 0.944, -0.347, white)
    panel(f, 6.996, 0.216, 7.514, 0.761, 0.081, iron)
  }
  band(f, bays, 0, width, 1.651, 3.165, 0.734, 4, 6)
  stone(f, 0, 3.165, width, 4.778)
  band(f, bays, 0, width, 4.778, 6.147, 0.702, 4, 4)
  stone(f, 0, 6.147, width, 6.529)
  const [[, y], [ridge, peak], [, h]] = profile(right ? 14.204 : 0)
  const edge = (t, d, base) => d + (ridge - d) * Math.max(0, (t - base) / (peak - base))
  const point = (d, level) => [at(d), level, -0.052]
  f.face([point(0, 6.52), point(width, 6.52), point(width, h), point(0, y)], mortar)
  f.face([point(0, y), point(width, h), point(ridge, peak)], mortar)
  for (let t = 6.529; t < peak; t += 0.297) {
    const top = Math.min(t + 0.297, peak)
    const a = at(edge(top, 0, y)), b = at(edge(top, width, h))
    if (Math.abs(a - b) > 0.15) stone(f, Math.min(a, b), t, Math.max(a, b), top)
  }
  for (const x of [2.208, 5.911]) {
    panel(f, x - 0.296, 8.279, x + 0.296, 9.056, 0.046, trim)
    panel(f, x - 0.228, 8.352, x + 0.228, 8.984, 0.057, glass)
    panel(f, x - 0.021, 8.352, x + 0.021, 8.984, 0.065, white)
    panel(f, x - 0.227, 8.657, x + 0.227, 8.698, 0.063, white)
  }
}

function boards(f, l, y, r, h) {
  for (let t = y; t < h - 0.003; t += 0.203) {
    const b = Math.min(t + 0.203, h)
    f.face([[l, t, 0.027], [r, t, 0.027], [r, b, 0], [l, b, 0]], white)
    panel(f, l, t, r, t + 0.024, 0.035, shadow)
  }
}

function leanTo(f, right) {
  const width = 4.89, at = d => right ? d : width - d
  // The return seen at the right of the front has two windows and
  // a cellar hatch. At the other end stone runs up to the upper light.
  if (right) {
    stone(f, 0, -0.806, width, 0.678)
    panel(f, 1.953, -0.324, 2.969, 0.652, 0.051, trim)
    panel(f, 2.277, 0.317, 2.617, 0.589, 0.084, iron)
    boards(f, 0, 0.678, width, 1.461)
    const x = 2.467
    boards(f, 0, 1.461, x - 0.42, 2.709)
    light(f, x, 1.461, 2.709, 0.84, 3, 4, false)
    boards(f, x + 0.42, 1.461, width, 2.709)
  } else stone(f, 0, -0.806, width, 3.493)
  const top = d => 13.836 - (right ? 0.316 : 0) - 0.7592 * (8.49 + d)
  for (let j = 0; j < 23; j++) {
    const y = (right ? 2.709 : 3.493) + j * 0.204, h = Math.min(y + 0.204, top(0))
    if (h <= y) break
    const extent = t => Math.min(width, (top(0) - t) / 0.7592)
    const pts = [[at(0), y, 0.023], [at(extent(y)), y, 0.023], [at(0), h, 0]]
    if (h < top(0)) pts.splice(2, 0, [at(extent(h)), h, 0])
    f.face(pts, white)
    panel(f, at(0), y, at(extent(y)), y + 0.023, 0.035, shadow)
  }
  const u = at(1.271)
  panel(f, u - 0.398, 3.976, u + 0.398, 5.254, 0.062, trim)
  panel(f, u - 0.34, 4.051, u + 0.34, 5.177, 0.069, glass)
  for (let i = 1; i < 4; i++) panel(f, u - 0.34, 4.023 + 0.284 * i, u + 0.34, 4.056 + 0.284 * i, 0.079, white)
  for (const i of [-1, 1]) panel(f, u + i * 0.113 - 0.014, 4.032, u + i * 0.113 + 0.014, 5.202, 0.081, white)
}

function rear(f) {
  const { box } = f
  stone(f, 0, -0.823, 14.204, 0.661)
  boards(f, 0, 0.661, 14.204, 1.32)
  let l = 0
  for (const x of [2.287, 4.936, 9.11, 12.193]) {
    boards(f, l, 1.32, x - 0.462, 2.611)
    light(f, x, 1.32, 2.611, 0.924, 3, 4, false)
    l = x + 0.462
  }
  boards(f, l, 1.32, 14.204, 2.611)
  boards(f, 0, 2.611, 14.204, 3.57)
  box(6.444, 0.626, 0.028, 7.667, 2.784, 0.115, white)
  panel(f, 6.521, 0.661, 7.592, 2.718, 0.124, wood)
  box(5.698, 0.419, 0, 8.344, 0.643, 1.227, step)
  box(5.655, 2.806, -0.026, 8.409, 2.985, 1.321, white)
  for (const x of [5.821, 8.222]) box(x - 0.067, -0.726, 1.123, x + 0.067, 2.835, 1.237, white)
  for (let i = 0; i < 3; i++) box(6.327, -0.702, 1.069, 7.714, 0.168 * (i + 1), 2.092 - i * 0.284, step)
}

// The service loop floats 66 cm above the park plane. Fit the bank
// between the cellar sills and its outer verge; do not move the drive.
// Stations are [wall x,z, verge x,z, lawn x,z] in the same frame as the stair.
function bank({ face }) {
  const stations = [
    [0.12, -13.48, -5.59, -13.62, -7.99, -13.73],
    [0.12, -2.16, -6.67, -1.79, -9.14, -1.67],
    [0.12, -0.68, -5.83, 2.48, -8.05, 3.88],
    [0.54, -0.09, -1.92, 5.37, -3.05, 7.58],
    [4.82, -0.09, 3.94, 7.24, 3.59, 9.7],
    [8.11, -0.09, 9.03, 7.1, 9.46, 9.54],
    [11.38, -0.09, 13.56, 5.62, 14.64, 7.84],
    [14.09, -0.11, 18.48, 2.32, 20.6, 3.85],
    [14.09, -2.93, 19.75, -2.28, 22.22, -2.03],
    [14.09, -5.19, 19.5, -5.71, 21.94, -5.95],
    [14.09, -13.48, 18.56, -13.55, 21, -13.85],
  ]
  // Recess a continuous bed beneath the outer half of the drive. The
  // map draws separate rectangular strips, leaving gaps at each bend.
  let prev
  for (const [x, z, a, b, u, v] of stations) {
    const row = [[x, 0.01, z], [a, 0.134, b], [u, -0.755, v],
      [a + 0.72 * (a - u), 0.155, b + 0.72 * (b - v)], [a, 0.155, b]]
    if (prev) {
      for (const j of [0, 1]) face([prev[j], row[j], row[j + 1], prev[j + 1]], 0x4b8848, 8)
      face([prev[3], row[3], row[4], prev[4]], 0xb6b4af, 4)
    }
    prev = row
  }
}

export function draw(m, { ring }) {
  const a = ring[2], b = ring[3], u = b[0] - a[0], v = b[1] - a[1]
  const k = 4096 / TILE / Math.hypot(u, v)
  const map = (x, d) => [a[0] + k * (x * u + d * v), a[1] + k * (x * v - d * u)]
  const frame = (x, d, t, e) => rowFrame(m, map(x, d), map(t, e), -1.08)
  const f = frame(0, 0, 14.204, 0)
  bank(f)
  front(f)
  endWall(frame(0, 8.49, 0, 0), false)
  endWall(frame(14.204, 0, 14.204, 8.49), true)
  leanTo(frame(0, 13.38, 0, 8.49), false)
  leanTo(frame(14.204, 8.49, 14.204, 13.38), true)
  rear(frame(14.204, 13.38, 0, 13.38))
  saltbox(f)
}
