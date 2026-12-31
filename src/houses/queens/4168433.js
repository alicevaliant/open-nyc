import { brickFace, rowFrame } from '../../row-frame.js'
import { sashFrame } from '../../kit/sash.js'
import { trimBands } from '../../kit/trim.js'
import { panel } from '../../kit/panel.js'
import { TILE } from '../../geo.js'

// Cornelius Van Wyck House. From West Drive the frontispiece at left
// and the entry at right are on different axes of the crossed roof.
const paint = 0xefeadd, seam = 0xbcb7ad, trim = 0xf9faf3, shade = 0xd4d8d5
const slate = 0x474447, edge = 0x3d3a3d, brick = 0x724940, red = 0xad433b
const glass = 0x384955, ink = 0x383338, stone = 0xaaa399

function course(f, l, r, y) {
  const joint = 0xcac3b9
  panel(f, l, y, r, y + 0.024, 0.018, joint)
  for (let x = l + 0.151; x < r - 0.016; x += 0.154) {
    f.face([[x - 0.022, y + 0.023, 0.02], [x + 0.022, y + 0.023, 0.02], [x, y + 0.046, 0.02]], joint)
  }
}

function siding(f, l, r, y, h) {
  panel(f, l, y, r, h, 0, paint)
  for (let t = 0.317; t < h - 0.038; t += 0.342) {
    if (t >= y) course(f, l, r, t)
  }
}

function opening(f, l, r, y, h, type) {
  const { box } = f
  const door = type === 'door', attic = type === 'attic', side = type === 'side'
  for (const x of [l - 0.061, r]) box(x, y, -0.139, x + 0.061, h, 0.051, trim)
  trimBands(f, l, r, [
    [y - 0.061, y, 0.095, -0.141, 0.093, door ? stone : shade],
    [h, h + 0.071, 0.089, -0.141, 0.077, shade],
    [h + 0.063, h + 0.092, 0.11, -0.003, 0.103, trim],
  ])
  if (door) {
    // Pale glazing above the deep bottom rail; retain a narrow kick panel below it.
    panel(f, l, y, r, h, -0.112, shade)
    panel(f, l + 0.117, y + 0.541, r - 0.117, h - 0.122, -0.103, 0xa6afb2, 9.375)
    sashFrame(f, l, y, r, h, {
      stiles: [0.117, -0.114, -0.049, trim],
      rails: [0.122, -0.114, -0.049, trim], inset: 0.117, at: [y, y + 0.419, h - 0.122],
    })
    trimBands(f, l, r, [
      [y + 0.235, y + 0.268, -0.117, -0.114, -0.074, paint],
      [y + 0.801, y + 0.839, -0.117, -0.106, -0.068, shade],
    ])
    box(l + 0.036, 1.304, -0.062, l + 0.097, 1.372, -0.011, 0x967741)
    return
  }
  const panes = attic ? 2 : 3, mid = (y + h) / 2
  panel(f, l, y, r, h, -0.126, glass, attic || side ? 9.375 : 9.25)
  if (type === 'shutters') {
    for (let t = y + 0.06; t < h - 0.02; t += 0.052) panel(f, l, t, r, t + 0.021, -0.115, 0x968f82)
    for (const x of [l - 0.502, r + 0.091]) {
      const hinge = x < l ? x + 0.412 : x
      box(x, y - 0.033, -0.01, x + 0.412, h + 0.047, 0.076, red)
      for (const t of [y + 0.077, h - 0.21]) {
        box(x, t, 0.072, x + 0.412, t + 0.129, 0.113, 0x993c34)
        box(hinge - 0.033, t + 0.038, 0.032, hinge + 0.033, t + 0.087, 0.124, 0x55413d)
      }
    }
  }
  // The meeting rail steps out with the lower sash. The short return light
  // is one frame with six panes, not two superposed sashes.
  const sash = (bottom, top, front) => {
    const width = 0.038
    sashFrame(f, l, bottom, r, top, {
      stiles: [width, -0.128, front, shade],
      rails: [width, -0.128, front, shade], at: [bottom, top - width], inset: width,
    })
    for (let i = 1; i < panes; i++) {
      const x = l + (r - l) * i / panes
      panel(f, x - 0.014, bottom + width, x + 0.014, top - width, front - 0.026, trim)
    }
    const t = (bottom + top) / 2
    box(l + width, t - 0.014, -0.109, r - width, t + 0.014, front - 0.017, trim)
  }
  if (side) sash(y, h, -0.032)
  else {
    sash(y, mid, -0.012)
    sash(mid, h, -0.053)
  }
}

function boardedWall(f, l, r, h, windows) {
  let left = l
  for (const [a, b, y, t, type] of windows) {
    siding(f, left, a, 0.22, h)
    siding(f, a, b, 0.22, y)
    siding(f, a, b, t, h)
    opening(f, a, b, y, t, type)
    left = b
  }
  siding(f, left, r, 0.22, h)
  f.box(l, -1.33, -0.173, r, 0.22, 0.031, 0xd6cfbe)
}

// A shingle run between two parallel edges. Taper successive courses
// across the rise so they meet the hips rather than projecting through.
function pitch({ face }, a, b, c, d, light = 1) {
  const n = Math.max(1, Math.round(Math.hypot(c[1] - b[1], c[2] - b[2], c[0] - b[0]) / 0.134))
  const mix = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t)
  // At street distance the separate dark shingle lips alias into arcs.
  // Carry the tonal changes across whole courses instead.
  const tones = [0x434043, slate, 0x454244, 0x494647, slate, 0x444142, 0x464344]
  for (let i = 0; i < n; i++) {
    const u = i / n, v = (i + 1) / n
    face([mix(a, d, u), mix(b, c, u), mix(b, c, v), mix(a, d, v)], tones[i % tones.length], 0, light)
  }
}

const profile = [
  [-0.22, 4.84], [0.67, 5.26], [1.56, 5.88], [2.27, 6.42], [3.1, 7.15],
  [4.28, 5.99], [5.28, 5.06], [6.28, 4.23], [6.97, 3.78], [7.52, 3.45],
]

function gable(f) {
  const { face } = f
  for (let i = 1; i < profile.length; i++) {
    const [x, y] = profile[i - 1], [u, v] = profile[i]
    pitch(f, [x, y, 0.128], [x, y, -12.06], [u, v, -12.06], [u, v, 0.128], i < 5 ? 0.84 : 1)
    face([[x, y, 0.134], [u, v, 0.134], [u, v - 0.137, 0.134], [x, y - 0.137, 0.134]], trim)
    face([[x, y - 0.137, 0.135], [u, v - 0.137, 0.135], [u, v - 0.137, -0.02], [x, y - 0.137, -0.02]], shade)
    face([[x, y, -11.83], [u, v, -11.83], [u, 3.31, -11.83], [x, 3.31, -11.83]], seam)
  }
  // Cut the little high sash out of the tapered clapboard field.
  const l = 1.054, r = 1.674, low = 4.32, high = 5.47
  const breaks = [...new Set([3.34, low, high, ...profile.map(p => p[1])])].sort((a, b) => a - b)
  const bounds = (y) => {
    const side = (points) => {
      const i = points.findIndex(p => p[1] >= y)
      if (!i) return points[0][0]
      const [a, b] = points[i - 1], [c, d] = points[i]
      return a + (c - a) * (y - b) / (d - b)
    }
    return [side(profile), side([...profile].reverse())]
  }
  for (let i = 1; i < breaks.length; i++) {
    const y = breaks[i - 1], h = breaks[i], [a, b] = bounds(y), [c, d] = bounds(h)
    const strip = (left, right, x, u) => face([[left, y, 0], [right, y, 0], [u, h, 0], [x, h, 0]], paint)
    if (y >= low && h <= high) {
      strip(a, l, c, l)
      strip(r, b, r, d)
    } else if (i === breaks.length - 1) face([[a, y, 0], [b, y, 0], [c, h, 0]], paint)
    else strip(a, b, c, d)
  }
  for (let i = 9; i < 20; i++) {
    const t = 0.317 + i * 0.342, [a, b] = bounds(t)
    if (t > low && t < high) {
      course(f, a, l, t)
      course(f, r, b, t)
    } else course(f, a, b, t)
  }
  opening(f, l, r, low, high, 'attic')
  // Short dark fixture below the right rake.
  f.box(4.557, 4.966, -0.008, 4.623, 5.067, 0.215, stone)
  f.box(4.441, 4.869, 0.197, 4.62, 5.033, 0.381, ink)
}

function crossRoof(f) {
  const { face, box } = f
  const a = [3.65, 6.91, -6.66], b = [12.07, 6.91, -6.66]
  const c = [11.03, 8.742, -9.08], d = [4.58, 8.742, -9.08]
  const e = [13.66, 5.39, -4.57], g = [13.66, 5.39, -12.09]
  const j = [11.91, 6.054, -12.09], k = [3.45, 6.054, -12.09]
  pitch(f, [3.65, 3.124, -1.13], [13.66, 3.124, -1.13], e, [3.65, 5.39, -4.57])
  pitch(f, [3.65, 5.39, -4.57], e, b, a)
  pitch(f, a, b, c, d)
  pitch(f, k, j, c, d, 0.86)
  face([e, b, c], slate, 0, 0.8)
  face([e, c, j, g], slate, 0, 0.86)
  face([j, g, [13.66, 5.27, -12.29], [11.91, 5.934, -12.29]], slate)
  face([a, d, k], slate, 0, 0.89)
  face([[3.65, 6.91, -6.66], [3.45, 6.054, -12.09], [3.65, 5.82, -6.66]], slate, 0)
  face([[13.66, 3.124, -1.13], e, g, [13.66, 3.124, -12.09]], paint)
  face([[3.45, 3.26, -11.8], [11.91, 3.26, -11.8], j, k], seam)
  face([[11.91, 3.26, -11.8], [13.66, 3.26, -11.8], g, j], seam)
  box(7.27, 2.988, -1.435, 10.46, 3.075, -1.188, shade)
  box(10.46, 2.988, -1.435, 13.67, 3.124, -1.128, shade)
  box(10.36, 3.087, -1.16, 13.67, 3.138, -1.069, stone)
  // The canopy kicks out to meet the sill of the long slope.
  const skirt = [[0.263, 2.592], [-0.28, 2.652], [-0.75, 2.81], [-1.13, 3.124]]
  for (let i = 1; i < skirt.length; i++) {
    const [z, y] = skirt[i - 1], [t, h] = skirt[i]
    pitch(f, [7.25, y, z], [10.46, y, z], [10.46, h, t], [7.25, h, t])
    for (const x of [7.25, 10.46]) face([[x, y, z], [x, h, t], [x, 2.491, t], [x, 2.491, z]], shade)
  }
}

function chimney({ box, face }, wall, x, d, w, depth, top) {
  const l = x - w / 2, r = x + w / 2, a = -d - depth / 2, b = -d + depth / 2
  // Return the bond around the corner, with separate coordinates on each face.
  const sides = [wall(l, -b, r, -b), wall(r, -b, r, -a), wall(r, -a, l, -a), wall(l, -a, l, -b)]
  for (const side of sides) panel(side, 0, top - 2.12, side.length, top - 0.18, 0, brick, brickFace)
  box(l - 0.023, top - 2.86, a - 0.025, r + 0.023, top - 1.89, b + 0.025, 0x5f6069)
  box(l - 0.015, top - 0.327, a - 0.015, r + 0.015, top - 0.214, b + 0.015, 0x69413b)
  box(l - 0.035, top - 0.206, a - 0.032, r + 0.035, top - 0.148, b + 0.032, stone)
  // Screen set back from the cap, under the turned-down lid.
  box(l + 0.082, top - 0.148, a + 0.073, r - 0.082, top, b - 0.073, 0x5c5e61)
  for (const u of [l + 0.064, r - 0.105]) {
    for (const v of [a + 0.054, b - 0.095]) box(u, top - 0.15, v, u + 0.041, top, v + 0.041, shade)
  }
  const rim = (inset, t) => [[l + inset, t, a + inset], [r - inset, t, a + inset],
    [r - inset, t, b - inset], [l + inset, t, b - inset]]
  const outer = rim(0.01, top - 0.021), inner = rim(0.082, top + 0.044)
  face(inner, 0x68686b)
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    face([outer[i], outer[j], inner[j], inner[i]], 0x52535a)
  }
}

// Keep the walk between the planted groups open. Taper the soil below
// the generated curb instead of continuing it across Alston Place.
function garden({ face }) {
  const grass = 0x859454
  const rim = [[-0.14, -0.033, -0.012], [7.25, -0.033, -0.012], [7.25, -0.033, -1.441],
    [14.68, -0.033, -1.441], [14.17, -0.033, 3.09], [12.14, -0.033, 5.2], [-0.14, -0.033, 5.2]]
  face([rim[0], rim[1], [7.25, -0.033, 5.2], rim[6]], grass, 8)
  face([rim[2], rim[3], rim[4], [7.25, -0.033, 3.09]], grass, 8)
  face([[7.25, -0.033, 3.09], rim[4], rim[5], [7.25, -0.033, 5.2]], grass, 8)
  for (let i = 0; i < rim.length; i++) {
    const p = rim[i], q = rim[(i + 1) % rim.length]
    const low = ([x, , z]) => [x + (x - 7.25) * 0.065, -1.296, z + (z - 2.1) * 0.27]
    face([p, q, low(q), low(p)], grass, 8, 0.81)
  }
  const path = [[7.57, 9.98, 0.114], [7.63, 9.93, 0.92], [7.89, 10.09, 1.74],
    [8.42, 10.44, 2.46], [9.26, 11.08, 3.33], [9.87, 11.72, 4.29], [10.28, 12.04, 5.15]]
  for (let i = 1; i < path.length; i++) {
    const [a, b, c] = path[i - 1], [x, u, z] = path[i]
    face([[a, -0.018, c], [b, -0.018, c], [u, -0.018, z - 0.014], [x, -0.018, z - 0.014]], i % 2 ? 0x84827b : 0x7c7771)
  }
  for (const [x, z, r, h] of [[0.83, 1.12, 0.914, 1.62], [2.05, 1.47, 0.812, 1.78],
    [3.24, 1.21, 0.754, 1.146], [5.238, 1.12, 0.787, 1.861], [11.73, -0.219, 0.707, 1.986],
    [13.97, -0.46, 0.537, 1.284]]) {
    const point = (i, y, radius) => {
      const a = i * Math.PI / 5, s = radius * r * (1 + 0.068 * Math.sin(a * 3 + x))
      return [x + s * Math.cos(a), h * y - 0.065, z + s * Math.sin(a)]
    }
    for (let i = 0; i < 10; i++) {
      const lower = j => point(j, 0, 0.716), mid = j => point(j, 0.37, 1), upper = j => point(j, 0.81, 0.64)
      face([lower(i), lower(i + 1), mid(i + 1), mid(i)], 0x354b2b)
      face([mid(i), mid(i + 1), upper(i + 1), upper(i)], i % 2 ? 0x41582f : 0x4e6434)
      face([upper(i), upper(i + 1), point(i, 1.055, 0)], 0x596f3c)
    }
  }
}

function porch(f, entry) {
  const { box } = f
  // Notch the landing at the corner drain instead of burying its foot.
  box(7.28, -1.15, -1.43, 7.45, 0.321, 0.003, 0x949593)
  box(7.45, -1.15, -1.43, 10.32, 0.321, 0.147, 0x949593)
  box(7.27, 0.321, -1.43, 7.44, 0.374, 0.013, 0x75777a)
  box(7.44, 0.321, -1.43, 10.36, 0.374, 0.178, 0x75777a)
  box(8.797, 0.373, -1.374, 9.823, 0.399, -0.864, 0x967451)
  box(10.213, 0.372, 0.003, 10.351, 2.521, 0.14, trim)
  // Left of the porch the white strip continues past the landing to a dark
  // foot. Bring the downpipe around the rake and strap it to the corner.
  box(7.298, 0.094, 0.035, 7.397, 3.369, 0.143, trim)
  box(7.284, -0.03, 0.029, 7.411, 0.109, 0.158, edge)
  for (const y of [0.608, 2.918, 3.313]) box(7.285, y, 0.029, 7.41, y + 0.052, 0.153, seam)
  box(7.25, 2.474, -1.439, 10.46, 2.549, 0.257, shade)
  box(7.25, 2.523, 0.163, 10.46, 2.596, 0.269, trim)
  box(7.24, 2.586, 0.181, 10.47, 2.628, 0.286, stone)
  // Small black lantern and round-headed dark plaque, no guessed text.
  entry.box(8.588, 1.89, -0.012, 8.742, 2.066, 0.169, ink)
  entry.box(8.572, 2.042, 0.038, 8.762, 2.096, 0.185, edge)
  entry.box(8.638, 2.093, 0.008, 8.691, 2.161, 0.139, ink)
  entry.box(10.094, 0.444, 0.022, 10.676, 0.806, 0.066, ink)
  panel(entry, 10.121, 0.48, 10.649, 0.771, 0.07, 0x54483b)
  for (let i = 0; i < 8; i++) {
    const arc = a => [10.385 + Math.cos(a) * 0.08, 0.805 + Math.sin(a) * 0.085, 0.065]
    entry.face([[10.385, 0.798, 0.065], arc(i * Math.PI / 8), arc((i + 1) * Math.PI / 8)], ink)
  }
  panel(entry, 13.043, 0.026, 13.456, 0.218, 0.049, edge)
  for (let i = 1; i <= 5; i++) {
    const x = 13.043 + 0.067 * i
    panel(entry, x, 0.026, x + 0.014, 0.218, 0.066, stone)
  }
}

export function draw(batch, { ring }) {
  const [a, b] = ring, u = b[0] - a[0], v = b[1] - a[1]
  const unit = 4096 / TILE / Math.hypot(u, v)
  const xy = (x, d) => [a[0] + (x * u + d * v) * unit, a[1] + (x * v - d * u) * unit]
  const wall = (x, d, l, t) => rowFrame(batch, xy(x, d), xy(l, t), -0.68)
  const f = rowFrame(batch, a, b, -0.68), entry = wall(0, 1.43, 1, 1.43)
  boardedWall(f, 0, 7.3, 3.34, [[4.137, 4.929, 1.117, 2.623, 'shutters']])
  boardedWall(wall(7.3, 0, 7.3, 1.43), 0, 1.43, 3.47, [[0.391, 1.072, 1.817, 2.281, 'side']])
  boardedWall(entry, 7.3, 15.396, 3.042, [
    [7.545, 8.215, 1.086, 2.269], [8.861, 9.827, 0.434, 2.331, 'door'],
    [10.944, 11.688, 1.055, 2.449, 'shutters'], [12.926, 13.637, 1.055, 2.449, 'shutters'],
  ])
  f.box(7.239, -0.28, -0.071, 7.353, 3.497, 0.053, shade)
  f.box(7.217, 3.361, -1.75, 7.53, 3.45, 0.119, shade)
  f.box(0, -1.34, -11.83, 0.136, 4.958, -0.004, paint)
  f.box(-0.215, 4.752, -12.064, 0.071, 4.838, 0.128, trim)
  f.box(0, -1.34, -11.836, 13.642, 3.34, -11.684, seam)
  f.box(13.49, -1.34, -11.869, 13.66, 3.139, -1.542, seam)
  // Low return and rear projection. The canopy interrupts the scan here.
  f.box(13.653, -1.34, -8.225, 15.391, 2.886, -1.452, paint)
  f.box(13.62, 2.886, -8.273, 15.472, 3.068, -1.192, slate)
  f.box(13.646, -1.34, -11.825, 17.086, 2.806, -8.063, paint)
  f.box(13.481, 2.806, -11.944, 17.311, 3.019, -8.022, slate)
  gable(f)
  crossRoof(f)
  chimney(f, wall, 2.935, 0.795, 1.091, 0.572, 8.85)
  chimney(f, wall, 5.936, 9.034, 0.778, 1.468, 10.18)
  porch(f, entry)
  garden(f)
}
