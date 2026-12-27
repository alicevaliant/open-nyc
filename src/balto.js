import { project, rad } from './geo.js'
import { Batch } from './tiles.js'

// Hand modelled in metres. OpenStreetMap POIs 2727025839 and 3341913861;
// dimensions: NYC Parks monuments 75 and 646. Local +z faces the viewer.
// Patina collects under the chin and in the creases; polished high points
// (especially the saddle, ears, noses and paws) wear through to warm metal.
const bronze = 0x76563e,
  dark = 0x443830,
  green = 0x4c5247,
  recess = 0x281f1d,
  worn = 0xbb8851,
  gleam = 0xe0b978

function casting(m, center, ground, bearing) {
  const angle = (bearing - 180) * rad,
    c = Math.cos(angle),
    s = Math.sin(angle),
    base = ground(center.x, center.z)
  function vertex(x, h, z, color, light = 1) {
    return m.vertex(center.x + c * x - s * z, base + h, center.z + s * x + c * z, color, light)
  }
  // Join successive elliptical sections, either horizontal or transverse.
  // [x, y, z, half width, half depth (or height), optional finish].
  function loft(rows, color, n = 14, along = false, power = 1) {
    const curve = (v) => Math.sign(v) * Math.abs(v) ** power
    let last
    for (const [x, h, z, rx, r = rx, tint = color] of rows) {
      const ring = Array.from({ length: rx ? n : 1 }, (_, i) => {
        const a = (2 * Math.PI * i) / n,
          u = curve(Math.cos(a)),
          v = curve(Math.sin(a)),
          light = rx ? 0.91 - 0.18 * u + (along ? 0.29 : 0.1) * v : 1
        return vertex(x + rx * u, h + (along ? r * v : 0), z + (along ? 0 : r * v), tint, light)
      })
      if (last) {
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n
          if (last.length === 1) m.indices.push(last[0], ring[i], ring[j])
          else if (!rx) m.indices.push(last[i], ring[0], last[j])
          else m.quad(last[i], ring[i], ring[j], last[j])
        }
      }
      last = ring
    }
  }
  function oval(x, y, z, w, h, d, color, n = 10) {
    const rows = []
    for (let i = -3; i <= 3; i++) {
      const a = (i * Math.PI) / 6,
        k = Math.abs(i) === 3 ? 0 : Math.cos(a)
      rows.push([x, y + h * Math.sin(a), z, w * k, d * k])
    }
    loft(rows, color, n)
  }
  // Draw a raised or incised line in a vertical face, optionally raked back.
  function line(x, h, u, y, z, width, color, rake = 0) {
    const scale = width / (2 * Math.hypot(u - x, y - h)),
      a = (y - h) * scale,
      b = (x - u) * scale
    const pt = (x, y, t) => vertex(x + t * a, y + t * b, z - rake * (y + t * b), color)
    m.quad(pt(x, h, 1), pt(u, y, 1), pt(u, y, -1), pt(x, h, -1))
  }
  return { vertex, loft, oval, line }
}

function outcrop(m, { vertex, loft, oval, line }) {
  // Shattered longitudinal seams in the schist; leave the front sheer for
  // the raked slate tablet. The cast base rises under the two forepaws.
  const first = m.indices.length
  let prev
  for (const [y, w, d, offset] of [
    [-0.4, 2.42, 1.87, -0.15],
    [0.21, 2.33, 1.67, -0.12],
    [0.5, 2.04, 1.57, -0.1],
    [0.98, 1.81, 1.36, -0.08],
    [1.19, 1.35, 1.19, -0.05],
    [1.34, 0.68, 0.89, 0],
  ]) {
    const ring = Array.from({ length: 40 }, (_, i) => {
      const a = (i * Math.PI) / 20,
        k = 1 + 0.058 * Math.sin(17 * a + y) + 0.05 * Math.sin(5 * a - y),
        x = w * Math.cos(a) * k + offset,
        z = Math.min(d * Math.sin(a) * k, 1.48 - 0.39 * y),
        h = y + 0.054 * Math.sin(11 * a - y * 3)
      return vertex(x, h, z, i % 3 ? 0x96887a : 0xb1a394, 0.79 + 0.2 * y - 0.16 * Math.cos(a))
    })
    if (prev)
      for (let i = 0; i < 40; i++) {
        const j = (i + 1) % 40
        m.quad(prev[i], ring[i], ring[j], prev[j])
      }
    prev = ring
  }
  const cap = vertex(0, 1.36, 0, 0xa29683)
  for (let i = 0; i < 40; i++) m.indices.push(prev[i], cap, prev[(i + 1) % 40])
  loft(
    [
      [0, 1.22, 0, 0.59, 0.84],
      [0, 1.39, 0, 0.55, 0.8],
      [0, 1.42, 0, 0],
    ],
    0xb8aa94,
    11,
    false,
    0.65,
  )
  loft(
    [
      [0, 1.38, 0, 0.36, 0.69],
      [0, 1.445, 0, 0.35, 0.67],
      [0, 1.5, 0.23, 0.29, 0.37],
      [0, 1.6, 0.36, 0.28, 0.27],
      [0, 1.63, 0.36, 0],
    ],
    bronze,
    13,
    false,
    0.6,
  )
  oval(0, 1.535, 0.19, 0.21, 0.145, 0.22, bronze)
  const walk = m.indices.slice(first)

  // Seven racing dogs in shallow relief, a curved sled runner and traces.
  // Cut seat behind the tablet, packed into the rock at both shoulders.
  for (const [y, h, width] of [
    [0.225, 0.78, 0.69],
    [0.78, 0.943, 0.762],
  ]) {
    const pt = (x, h, d) => vertex(x, h, 1.57 - 0.41 * h - d, dark)
    for (const x of [-width, width]) m.quad(pt(x, y, 0), pt(x, y, 0.33), pt(x, h, 0.33), pt(x, h, 0))
    for (const v of [y, h])
      m.quad(pt(-width, v, 0), pt(width, v, 0), pt(width, v, 0.33), pt(-width, v, 0.33))
  }
  const slate = 0x5d5147,
    edge = 0xa68d73
  function mark(x, y, u, h, width, tint = edge, lift = 0.025) {
    line(x, y, u, h, 1.57 + lift, width, tint, 0.41)
  }
  mark(-0.69, 0.505, 0.69, 0.505, 0.56, slate, 0)
  mark(-0.762, 0.857, 0.762, 0.857, 0.172, slate, 0)
  for (const x of [-0.684, 0.684]) mark(x, 0.225, x, 0.78, 0.015)
  for (const y of [0.78, 0.935]) mark(-0.76, y, 0.76, y, 0.014)
  mark(-0.69, 0.23, 0.69, 0.23, 0.018)
  mark(-0.71, 0.82, -0.46, 0.82, 0.015)
  mark(-0.46, 0.82, -0.406, 0.899, 0.016)
  mark(-0.675, 0.82, -0.69, 0.907, 0.013)
  mark(-0.66, 0.851, 0.66, 0.851, 0.006, dark, 0.012)
  for (let i = 0; i < 7; i++) {
    const x = i * 0.154 - 0.32,
      y = 0.85 + 0.018 * (i % 2)
    mark(x - 0.045, y, x + 0.035, y, 0.027)
    mark(x + 0.018, y, x + 0.064, y + 0.02, 0.019)
    for (const s of [-1, 1]) mark(x + 0.02 * s, y, x + 0.071 * s, y - 0.037, 0.011)
  }
  // The six lines of smaller dedication text are suggested with incisions.
  for (const [j, n] of [8, 3, 11, 12, 9, 3].entries()) {
    const y = 0.693 - j * 0.056
    for (let i = 0; i < n; i++) {
      const x = (i - n / 2) * 0.105
      for (let k = 0; k < 5; k++) {
        const u = x + k * 0.018
        mark(u, y, u + 0.013, y, (i + j + k) % 3 ? 0.019 : 0.024, recess)
      }
    }
  }
  // The larger motto in narrow Roman capitals. Each pair is a point
  // on a 4 by 6 grid, spaces separate pen strokes.
  const letters = {
    A: '002640 1242',
    C: '46060040',
    D: '00062645412000',
    E: '46060040 0333',
    F: '000646 0333',
    G: '460600404323',
    I: '2026 0040 0646',
    L: '060040',
    N: '00064046',
    R: '00063645443303 2340',
    T: '0646 2620',
    U: '060110304146',
    Y: '062346 2320',
  }
  const motto = 'ENDURANCE  FIDELITY  INTELLIGENCE'
  for (let i = 0; i < motto.length; i++) {
    if (motto[i] === ' ') continue
    const x = (i - motto.length / 2) * 0.036
    for (const stroke of letters[motto[i]].split(' ')) {
      for (let j = 2; j < stroke.length; j += 2) {
        mark(
          x + stroke[j - 2] * 0.006,
          0.298 + stroke[j - 1] * 0.006,
          x + stroke[j] * 0.006,
          0.298 + stroke[j + 1] * 0.006,
          0.005,
          recess,
        )
      }
    }
  }
  return walk
}

// Roth's figure: haunches low on the rock, front legs braced on the lip.
function dog({ loft, oval, line }) {
  // Narrow incised capitals on the bevel below the paws.
  const name = [
    [
      [0, 0],
      [0, 1],
      [0.56, 1],
      [0.76, 0.78],
      [0.56, 0.55],
      [0, 0.55],
      [0.56, 0.55],
      [0.81, 0.28],
      [0.56, 0],
      [0, 0],
    ],
    [
      [0, 0],
      [0.43, 1],
      [0.86, 0],
    ],
    [
      [0, 1],
      [0, 0],
      [0.81, 0],
    ],
    [
      [0, 1],
      [0.82, 1],
      [0.41, 1],
      [0.41, 0],
    ],
    [
      [0.22, 0],
      [0, 0.24],
      [0, 0.77],
      [0.22, 1],
      [0.61, 1],
      [0.82, 0.77],
      [0.82, 0.24],
      [0.61, 0],
      [0.22, 0],
    ],
  ]
  function incise(i, [x, y], [u, v]) {
    const left = -0.114 + i * 0.047
    line(
      left + x * 0.043,
      1.516 + y * 0.06,
      left + u * 0.043,
      1.516 + v * 0.06,
      0.886,
      0.005,
      recess,
      0.15,
    )
  }
  name.forEach((letter, i) => {
    for (let j = 1; j < letter.length; j++) incise(i, letter[j - 1], letter[j])
  })
  incise(1, [0.16, 0.35], [0.7, 0.35])
  // Rump, flank, ribcage and brisket. Carry the burnish over the saddle.
  loft(
    [
      [0, 1.98, -0.535, 0],
      [0, 1.98, -0.47, 0.135, 0.15],
      [0, 2, -0.36, 0.162, 0.178],
      [0, 2.015, -0.25, 0.144, 0.163, worn],
      [0, 2.01, -0.11, 0.148, 0.19, worn],
      [0, 2, 0.06, 0.184, 0.226, worn],
      [0, 2.03, 0.19, 0.196, 0.246],
      [0, 2.075, 0.31, 0.193, 0.253],
      [0, 2.082, 0.43, 0.159, 0.222],
      [0, 2.1, 0.515, 0.093, 0.14, dark],
      [0, 2.11, 0.54, 0],
    ],
    bronze,
    24,
    true,
  )
  loft(
    [
      [0, 2.07, 0.285, 0.19, 0.22],
      [0, 2.21, 0.344, 0.184, 0.188],
      [0, 2.32, 0.395, 0.146, 0.154],
      [0, 2.46, 0.454, 0.113, 0.121],
    ],
    dark,
    18,
  )
  // A loop with daylight under it, plus windswept locks crossing the rim.
  loft(
    [
      [0, 2.05, -0.413, 0.054, 0.062],
      [0, 2.119, -0.5, 0.063, 0.07],
      [0, 2.2, -0.516, 0.074, 0.074],
      [0, 2.25, -0.469, 0.083, 0.08],
      [0, 2.257, -0.389, 0.072, 0.068],
      [0, 2.208, -0.328, 0.043, 0.052],
      [0, 2.138, -0.305, 0],
    ],
    worn,
    16,
  )
  for (let i = 0; i < 8; i++) {
    const a = (i - 1) * 0.36
    const lock = (r, t, w) => [0, 2.182 + r * Math.sin(t), -0.417 - r * Math.cos(t), w, w * 0.65]
    loft(
      [lock(0.09, a, 0.067), lock(0.152, a + 0.2, 0.051), lock(0.173, a + 0.47, 0)],
      i % 2 ? worn : 0xbe945c,
      8,
    )
  }
  // Collar, breast strap, girth and the slack trace running to the heel.
  loft(
    [
      [0, 2.245, 0.355, 0.18, 0.187],
      [0, 2.273, 0.36, 0.198, 0.197],
      [0, 2.31, 0.38, 0.194, 0.185],
      [0, 2.334, 0.389, 0.161, 0.16],
    ],
    green,
    24,
  )
  loft(
    [
      [0, 2.02, 0.079, 0.19, 0.235],
      [0, 2.02, 0.09, 0.199, 0.244, worn],
      [0, 2.02, 0.126, 0.203, 0.249],
      [0, 2.02, 0.137, 0.193, 0.24],
    ],
    dark,
    24,
    true,
  )
  loft(
    [
      [0.124, 1.43, -0.49, 0.009],
      [0.17, 1.6, -0.286, 0.009],
      [0.187, 1.85, -0.147, 0.009],
      [0.184, 2.12, -0.067, 0.011],
      [0.12, 2.223, 0.124, 0.012],
    ],
    dark,
    7,
  )
  for (const s of [-1, 1]) {
    loft(
      [
        [s * 0.18, 2.103, 0.116, 0.019, 0.038],
        [s * 0.159, 2.196, 0.185, 0.024, 0.034],
        [s * 0.176, 2.288, 0.323, 0.019, 0.032],
      ],
      dark,
      8,
    )
    oval(s * 0.193, 2.267, 0.317, 0.013, 0.02, 0.021, worn)
    const x = 0.114 * s,
      v = 0.018 * s
    // Bent stifle and hock, long pasterns and slightly staggered paws.
    loft(
      [
        [x, 1.456, -0.523 + v, 0.041, 0.047],
        [x, 1.54, -0.516 + v, 0.036, 0.04],
        [x, 1.657, -0.469 + v, 0.048, 0.068],
        [x, 1.752, -0.432 + v, 0.067, 0.102],
        [x, 1.839, -0.36 + v, 0.089, 0.125],
        [x * 0.91, 1.968, -0.33, 0.099, 0.15],
        [x * 0.6, 2.065, -0.353, 0.085, 0.105],
        [x * 0.4, 2.134, -0.35, 0],
      ],
      bronze,
    )
    loft(
      [
        [x, 1.614, 0.408 - v, 0.05, 0.054],
        [x, 1.668, 0.379 - v, 0.042, 0.051],
        [x, 1.755, 0.358 - v, 0.042, 0.046],
        [x, 1.878, 0.314 - v, 0.068, 0.077],
        [x, 1.99, 0.301, 0.079, 0.089],
        [x, 2.092, 0.325, 0.081, 0.115],
        [x * 0.9, 2.212, 0.303, 0],
      ],
      dark,
    )
    for (const [h, z] of [
      [1.626, 0.434 - v],
      [1.461, -0.493 + v],
    ]) {
      oval(x, h, z, 0.061, 0.047, 0.082, bronze)
      for (const i of [-1.5, -0.5, 0.5, 1.5])
        oval(x + i * 0.025, h - 0.008, z + 0.056 - Math.abs(i) * 0.012, 0.017, 0.029, 0.047, worn, 7)
    }
    for (let j = 0; j < 7; j++) {
      const a = j * 0.47
      const tuft = (r, y, w) => [s * r * Math.sin(a), y, 0.396 + r * Math.cos(a), w, w]
      loft(
        [tuft(0.136, 2.427, 0.039), tuft(0.167, 2.364, 0.05), tuft(0.187, 2.299 + j * 0.005, 0)],
        j % 2 ? bronze : dark,
        7,
      )
    }
  }

  for (let i = -2; i <= 2; i++) {
    const x = i * 0.053,
      z = 0.511 - i * i * 0.008
    loft(
      [
        [x, 2.26, z - 0.044, 0.051],
        [x, 2.19, z, 0.045],
        [x * 0.82, 2.076 + Math.abs(i) * 0.032, z + 0.044, 0],
      ],
      i % 2 ? dark : bronze,
      8,
    )
  }
  // Wedge skull, projecting muzzle, underjaw and hanging tongue.
  loft(
    [
      [0, 2.485, 0.321, 0],
      [0, 2.479, 0.398, 0.115, 0.117],
      [0, 2.49, 0.476, 0.137, 0.14],
      [0, 2.492, 0.551, 0.127, 0.127],
      [0, 2.488, 0.603, 0.086, 0.088],
      [0, 2.475, 0.659, 0.067, 0.057],
      [0, 2.477, 0.731, 0.052, 0.041],
      [0, 2.483, 0.756, 0],
    ],
    bronze,
    22,
    true,
  )
  loft(
    [
      [0, 2.403, 0.525, 0.089, 0.07],
      [0, 2.376, 0.609, 0.063, 0.039],
      [0, 2.372, 0.678, 0.041, 0.027],
      [0, 2.386, 0.701, 0],
    ],
    dark,
    12,
    true,
  )
  oval(0, 2.414, 0.631, 0.054, 0.042, 0.062, recess)
  loft(
    [
      [0.008, 2.319, 0.735, 0],
      [0.009, 2.337, 0.74, 0.028, 0.015],
      [0.006, 2.39, 0.72, 0.031, 0.022],
      [0, 2.412, 0.674, 0.032, 0.04],
    ],
    worn,
  )
  oval(0, 2.493, 0.733, 0.049, 0.032, 0.031, dark)
  for (const s of [-1, 1]) {
    oval(s * 0.023, 2.493, 0.757, 0.011, 0.012, 0.009, recess, 8)
    loft(
      [
        [s * 0.081, 2.55, 0.464, 0.074, 0.057],
        [s * 0.094, 2.625, 0.459, 0.058, 0.04],
        [s * 0.106, 2.697, 0.456, 0.033, 0.023],
        [s * 0.105, 2.743, 0.475, 0],
      ],
      worn,
    )
    loft(
      [
        [s * 0.089, 2.591, 0.498, 0.039, 0.013],
        [s * 0.105, 2.637, 0.493, 0.034, 0.014],
        [s * 0.11, 2.703, 0.483, 0],
      ],
      dark,
      9,
    )
    for (let j = 0; j < 3; j++) {
      const h = 2.435 + j * 0.05
      loft(
        [
          [s * 0.148, h - 0.046, 0.444, 0],
          [s * 0.119, h, 0.503, 0.044, 0.074],
          [s * 0.075, h + 0.033, 0.545, 0.035, 0.042],
        ],
        j === 2 ? bronze : dark,
        8,
      )
    }
    oval(s * 0.072, 2.531, 0.602, 0.024, 0.02, 0.019, recess)
    oval(s * 0.073, 2.534, 0.616, 0.012, 0.01, 0.008, worn)
    oval(s * 0.074, 2.535, 0.622, 0.006, 0.007, 0.006, dark, 7)
    oval(s * 0.073, 2.554, 0.596, 0.035, 0.011, 0.021, worn)
  }
}

function bears(m, center, ground, walk) {
  const { loft, oval, vertex, line } = casting(m, center, ground, 192)
  const start = m.indices.length
  // A one-foot pedestal, twenty feet across. The survey drops more than a
  // metre across this circle; let the lower treads die into the high side.
  const base = ground(center.x, center.z),
    n = 48
  let last
  function step(radius, t, color, sink = 0) {
    const ring = Array.from({ length: n }, (_, i) => {
      const a = (2 * Math.PI * i) / n,
        x = Math.cos(a),
        z = Math.sin(a)
      const foot =
        ground(center.x + 3.048 * Math.cos(a + 12 * rad), center.z + 3.048 * Math.sin(a + 12 * rad)) -
        base
      const y = (1 - t) * Math.min(0.25, foot) + t * 0.305
      return vertex(x * radius, y - sink, z * radius, color, 0.95 - x * 0.1)
    })
    if (last)
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n
        m.quad(last[i], ring[i], ring[j], last[j])
      }
    last = ring
  }
  step(3.048, 0, 0x746d65, 0.48)
  for (let i = 0; i < 5; i++) {
    const r = 3.048 - i * 0.455,
      t = (i + 1) / 5
    step(r, t, 0x9b8e81, 0.013)
    step(r - 0.017, t, 0xd5c8b3)
    step(r - 0.455, t, 0xb2a79a)
  }
  const cap = vertex(0, 0.305, 0, 0xb2a79a)
  for (let i = 0; i < n; i++) m.indices.push(last[i], cap, last[(i + 1) % n])
  // Three interlocking facets of cast bronze; the middle block sits higher.
  for (const s of [-1, 1]) {
    loft(
      [
        [s * 0.52, 0.3, 0, 0.44, 0.64],
        [s * 0.52, 0.393, 0, 0.42, 0.63],
        [s * 0.52, 0.475, 0, 0.4, 0.58],
        [s * 0.52, 0.475, 0, 0],
      ],
      bronze,
      12,
      false,
      0.66,
    )
  }
  loft(
    [
      [0, 0.3, 0, 0.52, 0.72],
      [0, 0.46, 0, 0.496, 0.697],
      [0, 0.46, 0, 0.43, 0.604],
      [0, 0.59, 0, 0.395, 0.561],
      [0, 0.59, 0, 0],
    ],
    bronze,
    12,
    false,
    0.6,
  )
  // Bodies meet the platform through solid feet. Include legs and bellies
  // in collision; leave the snouts and raised forepaws out of the walk mesh.
  loft(
    [
      [0, 0.907, -0.076, 0.18, 0.19],
      [0, 1.046, -0.062, 0.29, 0.29],
      [0, 1.298, -0.052, 0.316, 0.32],
      [0, 1.652, -0.062, 0.297, 0.265],
      [0, 1.907, -0.04, 0.348, 0.283],
      [0, 2.14, 0.022, 0.263, 0.208],
      [0, 2.29, 0.055, 0.209, 0.19],
      [0, 2.44, 0.053, 0],
    ],
    bronze,
    22,
  )
  // Sitting bear on the viewer's left.
  loft(
    [
      [-0.612, 0.458, -0.16, 0.234, 0.285],
      [-0.612, 0.625, -0.149, 0.286, 0.335],
      [-0.612, 0.862, -0.07, 0.274, 0.344],
      [-0.612, 1.08, 0.08, 0.255, 0.33],
      [-0.612, 1.295, 0.17, 0.208, 0.222],
      [-0.612, 1.399, 0.21, 0],
    ],
    bronze,
    18,
  )
  // Striding bear, weight on the outer forefoot.
  loft(
    [
      [0.595, 0.875, -0.584, 0],
      [0.595, 0.893, -0.447, 0.201, 0.212],
      [0.595, 0.912, -0.253, 0.252, 0.255],
      [0.608, 0.928, 0.026, 0.26, 0.265],
      [0.628, 0.971, 0.21, 0.253, 0.227],
      [0.652, 1.066, 0.32, 0.184, 0.172],
      [0.672, 1.13, 0.44, 0],
    ],
    bronze,
    18,
    true,
  )
  const toes = []
  function foot(x, h, z) {
    oval(x, h + 0.036, z, 0.092, 0.06, 0.138, dark)
    toes.push([x, h, z])
  }
  for (const s of [-1, 1]) {
    loft(
      [
        [s * 0.224, 0.625, 0.02, 0.089, 0.117],
        [s * 0.21, 0.749, 0, 0.096, 0.127],
        [s * 0.19, 1.013, -0.039, 0.134, 0.232],
        [s * 0.164, 1.281, -0.044, 0.137, 0.19],
        [s * 0.094, 1.375, -0.086, 0],
      ],
      bronze,
    )
    foot(s * 0.224, 0.59, 0.078)
    const x = -0.612 + s * 0.151
    loft(
      [
        [x, 0.511, 0.331, 0.084, 0.086],
        [x, 0.659, 0.26, 0.098, 0.104],
        [x, 0.849, 0.192, 0.115, 0.136],
        [x, 1.068, 0.16, 0.091, 0.133],
        [x, 1.192, 0.121, 0],
      ],
      bronze,
    )
    foot(x, 0.475, 0.378)
    const u = 0.601 + s * 0.146
    loft(
      [
        [u, 0.504, -0.329, 0.081, 0.089],
        [u, 0.682, -0.369, 0.096, 0.105],
        [u, 0.91, -0.299, 0.105, 0.168],
        [u, 1.096, -0.21, 0],
      ],
      bronze,
    )
    foot(u, 0.475, -0.308)
    const lift = s < 0 ? 0.091 : 0,
      z = s < 0 ? 0.247 : 0.381
    loft(
      [
        [u, 0.506 + lift, z, 0.082, 0.076],
        [u, 0.69, 0.17, 0.094, 0.106],
        [u, 0.897, 0.149, 0.115, 0.14],
        [u, 1.093, 0.164, 0],
      ],
      bronze,
    )
    foot(u, 0.475 + lift, z + 0.046)
  }
  walk.push(...m.indices.slice(start))
  for (const [x, h, z] of toes)
    for (let i = -2; i <= 2; i++)
      oval(x + i * 0.032, h + 0.037, z + 0.115 - 0.005 * i * i, 0.017, 0.031, 0.032, worn, 7)
  for (const s of [-1, 1]) {
    loft(
      [
        [s * 0.246, 1.894, -0.083, 0.1, 0.161],
        [s * 0.302, 1.773, 0.092, 0.126, 0.187],
        [s * 0.264, 1.788, 0.237, 0.112, 0.144],
        [s * 0.199, 1.923, 0.356, 0.115, 0.103],
        [s * 0.129, 1.963, 0.42, 0.103, 0.08],
        [s * 0.061, 1.942, 0.47, 0],
      ],
      bronze,
      16,
      true,
    )
    for (let i = 0; i < 5; i++) oval(s * (0.046 + i * 0.026), 1.939, 0.453, 0.014, 0.032, 0.025, worn, 7)
  }
  function head(x, y, z, turn) {
    loft(
      [
        [x, y, z - 0.203, 0],
        [x, y, z - 0.081, 0.177, 0.157],
        [x, y, z + 0.041, 0.19, 0.17],
        [x + turn * 0.35, y, z + 0.138, 0.145, 0.133],
        [x + turn * 0.61, y - 0.023, z + 0.209, 0.093, 0.082, worn],
        [x + turn, y - 0.012, z + 0.318, 0.068, 0.057],
        [x + turn, y, z + 0.341, 0],
      ],
      bronze,
      18,
      true,
    )
    oval(x + turn * 0.75, y - 0.077, z + 0.23, 0.079, 0.033, 0.076, dark)
    oval(x + turn, y, z + 0.318, 0.062, 0.041, 0.036, worn)
    for (const s of [-1, 1]) {
      oval(x + s * 0.134, y + 0.139, z, 0.06, 0.068, 0.047, worn)
      oval(x + s * 0.134, y + 0.147, z + 0.031, 0.038, 0.04, 0.024, dark)
      const u = x + turn * 0.41 + s * 0.082
      oval(u, y + 0.059, z + 0.159, 0.022, 0.017, 0.023, recess)
      oval(u - 0.003, y + 0.063, z + 0.177, 0.009, 0.008, 0.007, gleam, 7)
      oval(x + turn + s * 0.029, y - 0.004, z + 0.349, 0.012, 0.018, 0.008, recess, 7)
    }
  }
  head(0, 2.33, 0.112, 0)
  head(-0.612, 1.331, 0.297, -0.049)
  head(0.679, 1.105, 0.374, 0.121)
  // Vine draped over the edge of the center block.
  for (let i = 0; i < 7; i++) {
    const x = i * 0.087 - 0.38,
      y = 0.351 + i * 0.033,
      z = [0.606, 0.659, 0.692, 0.704, 0.61, 0.594, 0.558][i]
    loft(
      [
        [x, y, z - 0.12, 0.015],
        [x, y, z, 0.012],
      ],
      dark,
      6,
      true,
    )
    line(x - 0.036, y - 0.024, x + 0.073, y + 0.033, z, 0.014, worn)
    const s = i % 2 ? 1 : -1
    loft(
      [
        [x + 0.017, y - 0.044, z, 0],
        [x, y, z, 0.045, 0.013],
        [x + s * 0.026, y + 0.033, z, 0],
      ],
      green,
      6,
    )
    line(x, y - 0.018, x + s * 0.011, y + 0.017, z + 0.014, 0.006, worn)
  }
}

export function balto(ground) {
  const m = new Batch()
  // Face NE along the line to the sled memorial plaque (POI 3126149298).
  // Bears face away from the playground fence; both headings are estimates.
  const figure = casting(m, project(-73.9710116, 40.769959), ground, 22)
  const walk = outcrop(m, figure)
  dog(figure)
  bears(m, project(-73.9639413, 40.7774948), ground, walk)
  return { ...m.pack(), walkIndex: new Uint32Array(walk) }
}
