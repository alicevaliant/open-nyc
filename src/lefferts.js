import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

// Lefferts Historic House. The east (formal) door and west (park) door
// differ. Work outwards from each wall; the wing is on the north end.
const paint = 0xe9e6da, lap = 0xdedacf, trim = 0xfffbee, reveal = 0xa29e90, stone = 0x756d63
const pine = 0x356351, green = 0x487765, glass = 0x354758, iron = 0x273239
const wood = 0x716456, shake = 0x524941, brick = 0x934d3c

function panel({ face }, l, y, r, h, z, color, kind = 0, light = 1) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind, light)
}

function clapboard(f, l, y, r, h) {
  for (let i = Math.floor(y / 0.254); i * 0.254 < h; i++) {
    const a = Math.max(y, i * 0.254), b = Math.min(h, (i + 1) * 0.254)
    if (b - a <= 0.002) continue
    f.face([[l, a, 0.026], [r, a, 0.026], [r, b, 0], [l, b, 0]], i % 4 ? paint : lap)
    panel(f, l, a, r, a + 0.017, 0.027, 0xc2bcad)
  }
}

function sash(f, x, sill, h, width, shutters = true) {
  const { box } = f
  const l = x - width / 2, r = x + width / 2, mid = (sill + h) / 2
  panel(f, l, sill, r, h, -0.095, glass, x < 4 ? 9.3 : 9.37)
  for (const side of [-1, 1]) {
    const a = x + side * width / 2, b = a + side * 0.262
    box(a - 0.041, sill, -0.109, a + 0.041, h, 0.083, trim)
    panel(f, x + side * 0.143 - 0.017, sill, x + side * 0.143 + 0.017, h, -0.051, trim)
    if (!shutters) continue
    box(b - 0.196, sill, 0.039, b + 0.196, h, 0.107, pine)
    for (const i of [0, 1, 2]) {
      const y = sill + i * (h - sill) / 3
      panel(f, b - 0.143, y + 0.056, b + 0.143, y + (h - sill) / 3 - 0.056, 0.114, green)
    }
    for (const y of [sill + 0.109, h - 0.109]) panel(f, a - 0.064, y, a + 0.064, y + 0.037, 0.119, iron)
  }
  for (let j = 1; j < 6; j++) {
    if (!shutters && j % 3) continue
    const y = sill + (h - sill) * j / 6
    panel(f, l, y - 0.012, r, y + (j === 3 ? 0.044 : 0.012), -0.043, trim)
  }
  box(l - 0.073, sill - 0.066, -0.11, r + 0.073, sill + 0.029, 0.112, trim)
  box(l - 0.067, h - 0.042, -0.11, r + 0.067, h + 0.061, 0.085, trim)
}

// Coordinates along the wall. Openings stay cut out behind the sash.
function wall(f, span, bays, base, top, sill = 1.49, head = 3.02) {
  let l = 0
  for (const [x, w = 0.85, door = false] of bays) {
    const a = x - w / 2, b = x + w / 2
    clapboard(f, l, base, a, top)
    if (!door) {
      clapboard(f, a, base, b, sill)
      sash(f, x, sill, head, w)
    }
    clapboard(f, a, door ? 3.28 : head, b, top)
    l = b
  }
  clapboard(f, l, base, span, top)
}

function arch(f, x, y, r) {
  const point = (a, radius, z) => [x + radius * Math.cos(a), y + radius * Math.sin(a), z]
  for (let i = 0; i < 14; i++) {
    const a = i * Math.PI / 14, b = (i + 1) * Math.PI / 14
    f.face([[x, y, 0.033], point(a, r, 0.033), point(b, r, 0.033)], glass)
    f.face([point(a, r, 0.087), point(b, r, 0.087), point(b, r + 0.063, 0.087), point(a, r + 0.063, 0.087)], trim)
  }
  for (let i = 1; i < 6; i++) {
    const a = i * Math.PI / 6
    f.face([point(a, 0.02, 0.067), point(a - 0.035, r, 0.067), point(a + 0.035, r, 0.067)], trim)
  }
}

function eastDoor(f) {
  const { face, box } = f, x = 7.12
  panel(f, x - 1.18, 0.51, x + 1.18, 3.57, -0.113, reveal)
  panel(f, x - 0.464, 0.617, x + 0.464, 2.602, -0.083, paint)
  panel(f, x - 0.466, 2.632, x + 0.466, 2.986, -0.072, glass, 9.36)
  panel(f, x - 0.475, 1.467, x + 0.475, 1.49, -0.064, wood)
  box(x - 1.254, 3.388, -0.131, x + 1.254, 3.493, 0.153, trim)
  box(x - 1.179, 2.978, -0.119, x + 1.179, 3.398, 0.065, paint)
  box(x - 0.481, 2.58, -0.118, x + 0.481, 2.651, 0.032, trim)
  const oval = (a, z) => [x + 0.337 * Math.cos(a), 3.174 + 0.119 * Math.sin(a), z]
  for (let j = 0; j < 24; j++) {
    const t = j * Math.PI / 12
    face([[x, 3.174, 0.091], oval(t, 0.083), oval(t + 0.123, 0.083)], wood)
  }
  for (const side of [-1, 1]) {
    const u = x + side * 0.826, v = x + side * 0.21
    for (const [a, b] of [[0.793, 1.311], [1.632, 2.128], [2.252, 2.459]]) {
      panel(f, v - 0.143, a, v + 0.143, b, -0.062, reveal)
      panel(f, v - 0.124, a + 0.021, v + 0.124, b - 0.021, -0.048, trim)
    }
    box(u - 0.203, 0.534, -0.134, u + 0.203, 1.491, 0.012, paint)
    panel(f, u - 0.192, 1.475, u + 0.192, 3, -0.052, glass, 9.25)
    for (const w of [x + side * 0.548, x + side * 1.078]) {
      box(w - 0.078, 0.538, -0.124, w + 0.078, 3.386, 0.104, trim)
      for (const y of [0.564, 2.917, 3.312]) box(w - 0.095, y, -0.08, w + 0.095, y + 0.078, 0.139, paint)
      for (let i = -1; i <= 1; i++) panel(f, w + i * 0.038 - 0.007, 0.72, w + i * 0.038 + 0.007, 2.914, 0.115, lap)
    }
    for (let j = 0; j < 4; j++) {
      const y = 1.507 + j * 0.361
      for (const sign of [-1, 1]) {
        const at = (i, offset) => [u + sign * 0.181 * Math.sin(i * Math.PI / 6) + offset, y + i * 0.061, -0.013]
        for (let i = 0; i < 6; i++) face([at(i, 0), at(i, 0.016), at(i + 1, 0.016), at(i + 1, 0)], paint)
      }
    }
  }
  for (const v of [x - 0.21, x + 0.21]) {
    for (const sign of [-1, 1]) {
      const a = [v + sign * 0.182, 2.81, -0.018], b = [v + sign * 0.159, 2.81, -0.018]
      face([[v, 2.635, -0.018], a, b], trim)
      face([[v, 2.972, -0.018], a, b], trim)
    }
  }
  box(x - 0.039, 2.08, -0.084, x + 0.039, 2.21, 0.021, iron)
  box(x + 0.337, 1.354, -0.084, x + 0.396, 1.407, 0.007, iron)
  box(8.731, 2.109, 0.018, 8.942, 2.465, 0.262, iron)
  panel(f, 8.763, 2.153, 8.91, 2.415, 0.27, glass, 9.25)
}

function westDoor(f, x) {
  panel(f, x - 0.52, 0.542, x + 0.52, 3.295, -0.054, paint)
  panel(f, x - 0.327, 1.68, x + 0.327, 2.512, -0.036, glass, 9.25)
  for (const side of [-1, 1]) {
    const a = x + side * 0.449, b = x + side * 0.11, y = 2.098 + side * 0.134
    f.box(a - 0.058, 0.57, -0.113, a + 0.058, 2.72, 0.075, trim)
    panel(f, b - 0.016, 1.68, b + 0.016, 2.512, -0.008, paint)
    panel(f, x - 0.327, y - 0.016, x + 0.327, y + 0.016, -0.008, paint)
  }
  f.box(x - 0.553, 2.657, -0.078, x + 0.553, 2.746, 0.089, trim)
}

// Stations [depth, height] include the kick over each porch. The
// low wing has its own ridge, displaced nearly a metre to the west.
const main = [
  [-0.27, 4.16], [0.61, 4.45], [1.45, 4.79], [2.17, 5.31], [2.81, 5.97],
  [4.59, 8.27], [7.17, 9.24], [9.59, 8.31], [11.31, 6.13], [12.08, 5.22],
  [12.81, 4.81], [13.51, 4.48], [14.49, 4.06],
]
const wing = [[2.27, 4.01], [3.57, 4.23], [8.11, 7.38], [12.53, 4.18], [13.48, 3.98]]

function roof({ face, box }, start, end, profile) {
  for (let i = 1; i < profile.length; i++) {
    const [d, y] = profile[i - 1], [e, h] = profile[i]
    const point = (x, t, drop) => [x, y + t * (h - y) - drop, -d + t * (d - e)]
    const rows = Math.ceil(Math.hypot(e - d, y - h) / 0.178)
    for (let j = 0; j < rows; j++) {
      const a = j / rows, b = (j + 1) / rows
      face([point(start, a, 0), point(end, a, 0), point(end, b, 0), point(start, b, 0)], shake, 0, 1.1 - (j % 4) * 0.037)
    }
    for (const x of [start, end]) {
      face([point(x, 0, 0), point(x, 1, 0), point(x, 1, 0.158), point(x, 0, 0.158)], trim)
    }
    face([point(start, 0, 0.158), point(start, 1, 0.158), point(end, 1, 0.158), point(end, 0, 0.158)], lap, 0, 0.81)
  }
  for (const [d, y] of [profile[0], profile.at(-1)]) {
    box(start, y - 0.199, -d - 0.061, end, y - 0.023, -d + 0.051, paint)
    box(start, y - 0.05, -d - 0.078, end, y + 0.02, -d + 0.067, wood)
  }
}

function dormer(f, x, peak) {
  const { face, box } = f
  const bottom = peak - 1.816, spring = peak - 0.708
  for (const sign of [-1, 1]) {
    const u = x + sign * 0.656, b = x + sign * 0.735
    face([[u, bottom, 0], [u, peak - 0.3, 0], [u, peak - 0.3, -2.19], [u, bottom, -2.19]], wood)
    face([[x, peak, 0.146], [b, peak - 0.301, 0.146], [b, peak - 0.301, -2.36], [x, peak, -2.36]], shake)
    face([[x, peak, 0.146], [b, peak - 0.301, 0.146], [b, peak - 0.375, 0.146], [x, peak - 0.074, 0.146]], trim)
    face([[x, peak - 0.042, 0], [b, peak - 0.326, 0], [x, peak - 0.326, 0]], paint)
    box(Math.min(u, x + sign * 0.397), bottom, -0.127, Math.max(u, x + sign * 0.397), spring, 0.027, paint)
  }
  panel(f, x - 0.656, spring, x + 0.656, peak - 0.299, 0, paint)
  sash(f, x, bottom + 0.062, spring, 0.792, false)
  arch(f, x, spring, 0.377)
}

function stack({ box }, x, d, y, width, depth) {
  box(x - width, y - 2.28, -d - depth, x + width, y, -d + depth, brick)
  box(x - width - 0.05, y - 0.154, -d - depth - 0.05, x + width + 0.05, y + 0.034, -d + depth + 0.05, 0x743e32)
  box(x - width + 0.064, y + 0.032, -d - depth + 0.063, x + width - 0.064, y + 0.051, -d + depth - 0.063, iron)
}

function porch(f, west = false) {
  const { face, box } = f, deck = 0.59, z = 2.27, column = 2.109
  const gray = 0x777975
  box(0, 0.189, 1.964, 14.17, 0.381, 2.11, wood)
  box(-0.05, 0.367, -0.083, 14.214, deck, z, gray)
  box(0.017, 3.807, 0, 14.151, 3.918, z, paint)
  box(0, 3.698, 1.973, 14.17, 3.891, z, trim)
  for (let i = 0; i < 6; i++) {
    const x = 0.249 + i * 2.736
    const at = (a, y, r) => [x + r * Math.cos(a), y, column + r * Math.sin(a)]
    box(x - 0.134, -0.143, 1.92, x + 0.134, 0.412, 2.165, stone)
    box(x - 0.141, deck, 1.97, x + 0.141, 0.712, 2.248, trim)
    for (let j = 0; j < 10; j++) {
      const a = j * Math.PI / 5, b = (j + 1) * Math.PI / 5
      face([at(a, 0.712, 0.102), at(b, 0.712, 0.102), at(b, 3.638, 0.079), at(a, 3.638, 0.079)], trim, 0, 0.91 + 0.12 * Math.cos(a))
    }
    box(x - 0.127, 3.62, 1.989, x + 0.127, 3.736, 2.233, paint)
  }
  for (let i = 0; i < 3; i++) box(6.111, -0.09, 2.241, 8.111, 0.148 * (i + 1), 3.206 - i * 0.31, gray)
  if (!west) return
  box(7.69, 3.112, 1.697, 7.718, 3.818, 1.724, iron)
  box(7.578, 2.748, 1.594, 7.819, 3.114, 1.803, iron)
  panel(f, 7.608, 2.791, 7.786, 3.04, 1.817, glass, 9.25)
  for (const x of [1.156, 12.35]) {
    box(x - 4.221, 0.209, 3.645, x + 3.343, 0.272, 3.721, paint)
    box(x - 4.221, 0.646, 3.645, x + 3.343, 0.71, 3.721, paint)
    for (let i = 0; i < 53; i++) {
      const a = x - 4.197 + i * 0.143
      panel(f, a, 0.043, a + 0.077, 0.806, 3.74, trim)
      face([[a, 0.806, 3.74], [a + 0.077, 0.806, 3.74], [a + 0.038, 0.914, 3.74]], trim)
    }
  }
  for (const x of [6.198, 7.973]) {
    box(x - 0.053, 0.138, 3.063, x + 0.053, 1.073, 3.178, paint)
    face([[x, 1.075, 3.14], [x, 1.547, 2.11], [x, 1.473, 2.11], [x, 1.001, 3.14]], iron)
  }
}

function ramp({ face, box }) {
  const at = (t, h, z) => [10.848 - 10.372 * t, 0.044 + 0.548 * t + h, z]
  face([at(0, 0, 0.074), at(1, 0, 0.074), at(1, 0, 1.38), at(0, 0, 1.38)], wood)
  for (const z of [0.094, 1.341]) {
    for (const h of [0, 0.516, 0.902]) face([at(0, h, z), at(1, h, z), at(1, h - 0.086, z), at(0, h - 0.086, z)], h === 0.902 ? iron : reveal)
    for (let i = 0; i <= 9; i++) {
      const [x, y] = at(i / 9, 0, z)
      box(x - 0.045, -0.163, z - 0.048, x + 0.045, y + 0.967, z + 0.048, paint)
    }
  }
  for (const x of [-1.779, -0.726]) box(x, -0.118, 1.246, x + 0.089, 1.564, 1.347, paint)
  for (const y of [0.687, 1.105, 1.461]) box(-1.803, y, 1.278, 0.507, y + 0.072, 1.322, reveal)
  box(-1.813, 0.404, -0.09, 0.517, 0.59, 1.376, wood)
}

function gable(f, profile, reverse, width, origin) {
  const ridge = profile === main ? 6 : 2
  function edge(y, sign) {
    let i = ridge
    while (profile[i + sign] && profile[i + sign][1] > y) i += sign
    const [x, a] = profile[i], [u, b] = profile[i + sign]
    const d = x + (u - x) * (a - y) / (a - b)
    return reverse ? width - d + origin : d - origin
  }
  const peak = profile[ridge][1]
  for (let y = 4.16; y < peak; y += 0.245) {
    const h = Math.min(y + 0.245, peak)
    const points = [[edge(y, -1), y, 0.023], [edge(y, 1), y, 0.023], [edge(h, 1), h, 0]]
    if (h < peak) points.push([edge(h, -1), h, 0])
    f.face(points, paint)
    panel(f, edge(y, -1), y, edge(y, 1), y + 0.016, 0.028, reveal)
  }
}

function closed(f, x, y, h) {
  f.box(x - 0.452, y - 0.063, 0.034, x + 0.452, h + 0.056, 0.129, trim)
  for (const side of [-1, 1]) {
    const u = x + side * 0.209
    f.box(u - 0.201, y, 0.127, u + 0.201, h, 0.188, green)
    for (const t of [y + 0.139, h - 0.188]) panel(f, u - 0.156, t, u + 0.156, t + 0.042, 0.197, pine)
  }
}

function kitchen(frame, f) {
  const east = frame(14.16, 2.79, 22.433, 2.79), west = frame(22.433, 13.072, 14.16, 13.072)
  const end = frame(22.433, 2.79, 22.433, 13.072)
  f.box(14.153, -0.32, -13.072, 22.433, 0.585, -2.79, stone)
  wall(east, 8.273, [[1.183], [4.295], [6.771]], 0.583, 4.132, 1.417, 2.896)
  clapboard(west, 0, 0.581, 8.273, 4.118)
  for (const x of [1.343, 6.937]) closed(west, x, 1.428, 2.871)
  for (const x of [2.363, 4.766, 6.194]) panel(west, x, 3.389, x + 0.475, 3.755, 0.064, iron)
  wall(end, 10.282, [[8.474]], 0.571, 4.164)
  gable(end, wing, false, 10.282, 2.79)
  for (const x of [2.894, 7.728]) closed(end, x, 4.362, 5.368)
  roof(f, 14.014, 22.609, wing)
  stack(f, 22.28, 8.273, 8.757, 0.249, 0.374)

  // The glazed projection is on the park side, not the formal front.
  const { box } = west
  box(2.162, 0.146, 0, 5.927, 1.687, 1.059, paint)
  box(2.203, 1.68, 0.031, 5.886, 2.683, 1.026, glass, 9.37)
  box(2.044, 2.662, -0.016, 6.042, 2.781, 1.149, wood)
  for (let i = 0; i < 13; i++) {
    const x = 2.208 + i * 0.305
    box(x - 0.023, 1.653, 0.991, x + 0.023, 2.683, 1.087, trim)
  }
  box(2.161, 2.224, 0.995, 5.884, 2.274, 1.061, trim)
  for (const x of [3.095, 4.036]) box(x, 0.497, 1.041, x + 0.077, 2.691, 1.101, trim)
  for (let i = 0; i < 3; i++) box(2.916, -0.111, 0.946, 4.253, 0.158 * (i + 1), 1.958 - i * 0.268, stone)
}

export function draw(m, { ring }) {
  const a = ring[5], b = ring[6]
  const u = b[0] - a[0], v = b[1] - a[1], k = 4096 / TILE / Math.hypot(u, v)
  const map = (x, d) => [a[0] + k * (x * u + d * v), a[1] + k * (x * v - d * u)]
  const frame = (x, d, t, e) => rowFrame(m, map(x, d), map(t, e), -1.56)
  const f = frame(0, 0, 14.17, 0), { box } = f
  const east = frame(0, 2.276, 14.17, 2.276), west = frame(14.17, 11.986, 0, 11.986)
  box(0, -0.349, -11.986, 14.17, 0.598, -2.276, stone)
  wall(east, 14.17, [[1.834], [4.237], [7.12, 2.31, true], [9.937], [12.398]], 0.588, 4.802)
  eastDoor(east)
  wall(west, 14.17, [[2.458], [4.273], [8.031, 0.928, true], [10.962]], 0.588, 4.839)
  westDoor(west, 8.031)
  porch(east)
  porch(west, true)
  const south = frame(0, 11.986, 0, 2.276), north = frame(14.17, 2.276, 14.17, 11.986)
  wall(south, 9.71, [[1.218], [8.306]], 0.588, 4.171)
  clapboard(north, 0, 0.586, 9.71, 4.171)
  gable(south, main, true, 9.71, 2.276)
  gable(north, main, false, 9.71, 2.276)
  for (const x of [1.226, 8.186]) closed(south, x, 4.244, 5.637)
  for (const end of [north, south]) {
    panel(end, 4.473, 6.803, 5.243, 7.769, 0.046, glass)
    panel(end, 4.838, 6.802, 4.878, 7.776, 0.062, trim)
    panel(end, 4.461, 7.364, 5.266, 7.411, 0.063, trim)
    arch(end, 4.861, 7.764, 0.39)
  }
  ramp(south)
  roof(f, -0.167, 14.581, main)
  for (const x of [2.83, 7.12, 11.34]) dormer(frame(0, 1.568, 1, 1.568), x, 6.773)
  for (const x of [2.283, 6.787, 11.073]) dormer(frame(14.17, 12.713, 0, 12.713), 14.17 - x, 6.982)
  for (const x of [0.196, 13.895]) stack(f, x, 7.165, 10.632, 0.261, 0.893)
  kitchen(frame, f)
}
