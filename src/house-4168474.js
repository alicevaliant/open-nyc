import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

// Allen-Beville House. The southwest veranda lies inside the mapped
// outline. Coordinates measure from its left corner, across the lawn face.
const paint = 0xece8df, trim = 0xfffaf0, joint = 0xb8b2a7, shade = 0x958d80
const shutter = 0x333732, inset = 0x464a40, iron = 0x342f2b, pane = 0x465461
const stone = 0x968f82, slate = 0x666769

function rect(f, l, y, r, h, z, color, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function boards(f, l, r, y, h) {
  if (l >= r) return
  rect(f, l, y, r, h, 0, paint)
  for (let i = Math.ceil(y / 0.221); i * 0.221 + 0.013 < h; i++) {
    rect(f, l, i * 0.221, r, i * 0.221 + 0.013, 0.012, joint)
  }
}

function leaf(f, l, r, y, h) {
  f.box(l, y, 0.022, r, h, 0.097, shutter)
  const mid = (y + h) / 2
  for (const [a, b] of [[y, mid], [mid, h]]) {
    rect(f, l + 0.044, a + 0.042, r - 0.044, b - 0.042, 0.109, inset)
    for (let i = 1; i < 9; i++) {
      const v = a + i * (b - a) / 9
      rect(f, l + 0.047, v, r - 0.047, v + 0.014, 0.125, shutter)
    }
  }
}

function sash(f, x, y, h, w, type) {
  const { box } = f, l = x - w / 2, r = x + w / 2
  const attic = type === 'attic', low = type === 'low'
  rect(f, l, y, r, h, -0.14, low ? 0x37414a : pane, 9.375)
  for (const u of [l - 0.061, r - 0.015]) box(u, y, -0.156, u + 0.076, h, 0.059, trim)
  for (const v of [y - 0.049, h - 0.014]) box(l - 0.066, v, -0.147, r + 0.066, v + 0.065, 0.071, trim)
  box(x - 0.016, y, -0.143, x + 0.016, h, -0.088, paint)
  if (attic) return
  const bar = low ? h - 0.52 : (h + y) / 2
  box(l, bar - 0.03, -0.143, r, bar + 0.027, -0.068, trim)
  box(l - 0.107, h + 0.049, -0.026, r + 0.107, h + 0.15, 0.097, paint)
  box(l - 0.159, h + 0.15, -0.023, r + 0.159, h + 0.207, 0.164, trim)
  if (low) {
    box(l, y + 0.81, -0.13, r, y + 0.855, -0.07, paint)
  } else {
    leaf(f, l - 0.53, l - 0.092, y, h)
    leaf(f, r + 0.092, r + 0.53, y, h)
  }
}

function entry(f, x, y, h, w) {
  const { box } = f, l = x - w / 2, r = x + w / 2
  rect(f, l, y, r, h, -0.254, 0x2d3539, 9.25)
  for (const u of [l - 0.073, r - 0.034]) box(u, y, -0.27, u + 0.107, h + 0.08, 0.09, paint)
  box(l - 0.14, h, -0.28, r + 0.14, h + 0.126, 0.131, trim)
  box(l, y - 0.025, -0.26, r, y + 0.043, 0, stone)
  box(l, h - 0.495, -0.255, r, h - 0.426, -0.072, paint)
  for (const u of [x - 0.26, x + 0.26]) box(u, h - 0.461, -0.25, u + 0.032, h, -0.18, joint)
  for (const u of [x - 0.454, x + 0.418]) box(u, y, -0.26, u + 0.036, h - 0.46, -0.134, paint)
  box(x - 0.417, y, -0.259, x + 0.417, y + 0.71, -0.203, iron)
  box(x + 0.312, y + 0.86, -0.25, x + 0.363, y + 1.05, -0.113, 0xab8459)
}

function band(f, y, h, centers, width, type) {
  let l = 0
  for (const x of centers) {
    const door = type === 'low' && x === 7.39
    const w = door ? 1.39 : width
    boards(f, l, x - w / 2, y, h)
    if (door) entry(f, x, y, h, w)
    else sash(f, x, y, h, w, type)
    l = x + w / 2
  }
  boards(f, l, f.length, y, h)
}

function bracket({ box }, x, y) {
  box(x - 0.056, y - 0.434, 0.012, x + 0.056, y, 0.106, paint)
  box(x - 0.058, y - 0.246, 0.055, x + 0.058, y, 0.228, trim)
  box(x - 0.071, y - 0.086, 0.096, x + 0.071, y + 0.021, 0.338, paint)
}

// Hidden backs and tops of the small dentils lie in the cornice.
function tooth({ face }, x, y, z, w, h, t) {
  const l = [x, y, t], r = [x + w, y, t]
  face([l, r, [x + w, h, t], [x, h, t]], trim)
  face([l, r, [x + w, y, z], [x, y, z]], joint)
  for (const a of [x, x + w]) face([[a, y, z], [a, h, z], [a, h, t], [a, y, t]], paint)
}

function wall(f, centers, porch = false) {
  const { box, length: w } = f
  box(0, -0.61, -0.158, w, 1.36, 0, shade)
  band(f, 1.36, 3.99, porch ? [1.21, 4.27, 7.39, 10.21, 13.01] : [], 0.637, 'low')
  boards(f, 0, w, 3.99, 5.846)
  band(f, 5.846, 7.606, centers, 0.892, 'high')
  boards(f, 0, w, 7.606, 9.42)
  band(f, 9.42, 9.765, centers, 0.804, 'attic')
  for (const [y, h, z, color] of [[9.31, 9.4, 0.064, trim], [9.765, 9.95, 0.104, joint],
    [9.95, 10.045, 0.327, paint], [10.045, 10.27, 0.353, trim], [10.27, 10.305, 0.371, shade],
    [10.305, 10.382, 0.402, trim]]) box(-z, y, -0.043, w + z, h, z, color)
  if (!centers.length) return
  for (let i = 0.088; i < w; i += 0.196) tooth(f, i, 9.815, 0.093, 0.087, 9.95, 0.196)
  for (const x of [0.08, ...centers.flatMap(x => [x - 0.593, x + 0.593]), w - 0.08]) bracket(f, x, 9.96)
}

function column({ face, box }, x, d) {
  const point = (i, y, r) => [x + r * Math.cos(i * Math.PI / 8), y, -d + r * Math.sin(i * Math.PI / 8)]
  for (let i = 0; i < 16; i++) {
    face([point(i, 1.46, 0.137), point(i + 1, 1.46, 0.137), point(i + 1, 4.13, 0.109), point(i, 4.13, 0.109)],
      i % 2 ? paint : trim, 0, 0.88 + 0.17 * Math.sin(i * Math.PI / 8))
  }
  for (const [y, h, r] of [[1.335, 1.436, 0.187], [1.436, 1.478, 0.158],
    [4.112, 4.158, 0.134], [4.158, 4.246, 0.186], [4.246, 4.318, 0.214]]) {
    box(x - r, y, -d - r, x + r, h, -d + r, trim)
  }
}

function lattice(f, l, r) {
  rect(f, l, -0.64, r, 1.039, -0.141, iron)
  for (const sign of [1, -1]) {
    for (let t = l - 1.07; t < r; t += 0.154) {
      const a = Math.max(t, l), b = Math.min(t + 1.07, r)
      if (b - a < 0.02) continue
      const z = -0.106 + sign * 0.012
      const y = (x) => sign > 0 ? x - t - 0.049 : 1.02 - x + t
      f.face([[a, y(a), z], [b, y(b), z], [b, y(b) + 0.034, z], [a, y(a) + 0.034, z]], joint)
    }
  }
}

function porch(f) {
  const { box } = f
  // The last two spans continue past the main house and turn the corner.
  const posts = [0.43, 3.34, 6.19, 8.77, 11.48, 14.27, 16.01]
  for (const [i, x] of posts.entries()) {
    column(f, x, 0.19)
    box(x - 0.144, -0.61, -0.31, x + 0.144, 1.09, -0.066, joint)
    for (const u of [x - 0.085, x + 0.085]) bracket(f, u, 4.69)
    if (i === posts.length - 1) continue
    const r = posts[i + 1]
    lattice(f, x, r)
    if (i === 2) continue
    for (const y of [1.425, 2.118]) box(x, y, -0.225, r, y + 0.064, -0.086, trim)
    const count = Math.round((r - x) / 0.157)
    for (let j = 1; j < count; j++) {
      const u = x + (r - x) * j / count
      box(u - 0.021, 1.482, -0.178, u + 0.021, 2.138, -0.133, paint)
    }
  }
  column(f, 16.01, 3.19)
  column(f, 16.01, 5.96)
  box(0.18, 1.002, -2.286, 16.2, 1.354, -0.012, paint)
  box(14.42, 1.002, -6.185, 16.2, 1.352, -2.26, paint)
  box(0.18, 1.324, -2.25, 16.2, 1.366, 0.017, stone)
  box(0.18, 4.305, -2.33, 16.22, 4.713, 0.018, paint)
  box(14.44, 4.308, -6.21, 16.22, 4.713, -2.3, paint)
  for (const [y, h, z] of [[4.618, 4.692, 0.064], [4.69, 4.752, 0.102], [4.753, 4.814, 0.157]]) {
    box(0.13, y, -0.05, 16.25, h, z, trim)
  }
  for (let i = 0; i < 132; i++) {
    const x = 0.19 + 0.121 * i
    tooth(f, x, 4.529, 0.003, 0.057, 4.627, 0.074)
  }
  box(0.115, 4.712, -2.296, 16.275, 4.85, 0.138, slate, 5)
  box(14.51, 4.712, -6.235, 16.275, 4.85, -2.296, slate, 5)
  box(0.148, -0.6, -2.245, 0.325, 1.014, -0.062, shade)
  for (const y of [1.422, 2.113]) box(0.371, y, -2.229, 0.47, y + 0.072, -0.177, trim)
  for (let j = 1; j <= 12; j++) {
    const d = 0.25 + j * 0.154
    box(0.393, 1.43, -d, 0.441, 2.121, 0.047 - d, paint)
  }
}

function stairs({ box, face }) {
  // Eight rises, open between the third and fourth porch columns.
  const rise = 1.366 / 8, run = 0.28
  for (let i = 0; i < 7; i++) {
    const h = (7 - i) * rise, z = i * run
    box(6.23, -0.57, z, 8.72, h, z + run, stone)
    box(6.21, h - 0.06, z - 0.009, 8.74, h + 0.008, z + run + 0.029, 0x534f49)
  }
  for (const x of [6.252, 8.696]) {
    box(x - 0.13, 0, 1.756, x + 0.13, 1.019, 2.026, paint)
    box(x - 0.149, 1.019, 1.734, x + 0.149, 1.084, 2.043, trim)
    for (const t of [0, 0.77]) {
      const l = x - 0.053, r = x + 0.053
      const ring = (z, y) => [[l, y + t, z], [r, y + t, z], [r, y + t + 0.086, z], [l, y + t + 0.086, z]]
      const p = ring(-0.15, 1.337), q = ring(1.925, 0.198)
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4
        face([p[i], q[i], q[j], p[j]], trim)
      }
    }
    for (let j = 0; j < 11; j++) {
      const z = 0.025 + j * 0.156, y = 1.26 - 0.5489 * z
      box(x - 0.024, y, z, x + 0.024, y + 0.81, z + 0.045, paint)
    }
  }
}

function chimney({ box, face }, x, d, h) {
  const brick = 0x765146, cap = 0x4d433e
  box(x - 0.251, 10.19, -d - 0.545, x + 0.251, h - 0.36, -d + 0.545, brick)
  for (let i = 0; i < 15; i++) {
    const y = h - 0.437 - i * 0.092
    rect({ face }, x - 0.256, y, x + 0.256, y + 0.014, -d + 0.56, cap)
    const u = x + (x > 7 ? 0.265 : -0.265)
    face([[u, y, -d - 0.546], [u, y, -d + 0.546], [u, y + 0.014, -d + 0.546], [u, y + 0.014, -d - 0.546]], cap)
  }
  for (const [y, t, w, color] of [[0.46, 0.31, 0.314, brick], [0.31, 0.23, 0.355, cap],
    [0.23, 0.061, 0.228, brick], [0.061, 0, 0.274, cap]]) {
    box(x - w, h - y, -d - w - 0.27, x + w, h - t, -d + w + 0.27, color)
  }
}

function roofs(f) {
  const { box, face } = f
  const outside = [[-0.34, 1.88], [14.93, 1.88], [14.93, 14.06], [-0.34, 14.06]]
  const mid = [7.295, 11.219, -7.97]
  for (let i = 0; i < 4; i++) {
    const [x, d] = outside[i], [u, v] = outside[(i + 1) % 4]
    face([[x, 10.38, -d], [u, 10.38, -v], mid], slate, 5, [1, 0.87, 0.78, 0.92][i])
  }
  // A distinct central rise, not a full third floor. Only its narrow
  // curved crest is visible above the street cornice in the photograph.
  box(5.53, 10.77, -10.08, 9.061, 12.694, -6.011, joint)
  for (let i = 0; i < 12; i++) {
    const profile = (j, z) => {
      const t = (j - 6) / 6
      return [7.295 + 1.826 * t, 13.044 - 0.326 * t * t, z]
    }
    const a = profile(i, -5.935), b = profile(i + 1, -5.935)
    face([a, b, profile(i + 1, -10.15), profile(i, -10.15)], 0x9a9890, 5)
    for (const z of [-5.935, -10.15]) {
      face([profile(i, z), profile(i + 1, z), [b[0], 12.655, z], [a[0], 12.655, z]], paint)
    }
  }
  for (const x of [5.469, 9.121]) box(x - 0.035, 12.62, -10.15, x + 0.035, 12.737, -5.935, trim)
  for (const [x, d, y] of [[0.22, 5.2, 12.51], [0.24, 11.27, 12.48], [14.26, 5.48, 12.32], [14.31, 11.22, 12.58]]) {
    chimney(f, x, d, y)
  }
  box(0.36, 4.642, -15.94, 14.41, 4.85, -13.61, slate, 5)
  box(0.417, -0.612, -15.82, 14.346, 1.34, -13.59, joint)
  for (let j = 0; j < 6; j++) column(f, 0.62 + j * 2.694, 15.613)
  box(0.402, 4.303, -15.85, 14.378, 4.652, -13.61, paint)
}

// This lawn is visible in front of and beside the veranda. Keep the
// transition down to the generic terrain clear of both streets.
function lawn({ face }) {
  const turf = 0x82925a
  const edge = [[-0.24, 0, 2.45], [16.44, 0, 2.45], [16.44, 0, -16.28], [-0.24, 0, -16.28]]
  const toe = [[-4.7, -1.35, 10.04], [19.45, -1.35, 10.04], [19.45, -1.35, -19.55], [-4.7, -1.35, -19.55]]
  face(edge, turf, 8)
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    face([edge[i], toe[i], toe[j], edge[j]], turf, 8)
  }
}

// The tall evergreen against the west corner obscures the lower return.
function evergreen({ face }) {
  const profile = [[-0.56, 0.66], [0.47, 1.108], [2.2, 1.19], [4.32, 1.009], [5.94, 0.706], [6.76, 0.223]]
  const point = (i, j) => {
    const [y, r] = profile[j], a = i * Math.PI / 6
    const radius = r * (1 + 0.118 * Math.sin(3 * a + j))
    return [-1.31 + radius * Math.cos(a), y + 0.175 * Math.sin(5 * a + j), -1.58 + radius * Math.sin(a)]
  }
  for (let i = 0; i < 12; i++) {
    for (let j = 1; j < profile.length; j++) {
      face([point(i, j - 1), point(i + 1, j - 1), point(i + 1, j), point(i, j)],
        [0x35462f, 0x3e5335, 0x415838][(i + j) % 3], 0, 0.87 + 0.13 * Math.sin(i * 0.524))
    }
    face([point(i, 5), point(i + 1, 5), [-1.31, 7, -1.58]], 0x495e3d)
  }
}

export function draw(m, { ring: [a, b] }) {
  const dx = b[0] - a[0], dz = b[1] - a[1]
  const k = 4096 / (TILE * Math.hypot(dx, dz))
  const point = (x, d) => [a[0] + (dx * x + dz * d) * k, a[1] + (dz * x - dx * d) * k]
  const frame = (x, d, u, v) => rowFrame(m, point(x, d), point(u, v), -0.68)
  const f = rowFrame(m, a, b, -0.68)
  wall(frame(0.062, 2.282, 14.528, 2.282), [1.427, 4.369, 7.324, 10.181, 13.038], true)
  wall(frame(0.062, 13.658, 0.062, 2.282), [0.763, 4.859, 9.483])
  wall(frame(14.528, 2.282, 14.528, 13.658), [])
  wall(frame(14.528, 13.658, 0.062, 13.658), [])
  porch(f)
  stairs(f)
  roofs(f)
  lawn(f)
  evergreen(f)
}
