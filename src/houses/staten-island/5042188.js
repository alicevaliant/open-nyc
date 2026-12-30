import { rowFrame } from '../../row-frame.js'
import { sashFrame } from '../../kit/sash.js'
import { trimBands } from '../../kit/trim.js'

// Alice Austen House. Plan is [x, d] from the left end of the harbor porch,
// d positive inland. Wall details use distance along the wall and outward relief.
const clap = 0xe9e6da,
  trim = 0xfffcef,
  shadow = 0xacaea6,
  shutter = 0x33463f
const slate = 0x6c6660,
  edge = 0x494744,
  joint = 0xbcbdb2

function frame(face, [a, b], [c, e]) {
  const width = Math.hypot(c - a, e - b),
    u = (c - a) / width,
    v = (e - b) / width
  function patch(points, color, kind = 0, light = 1) {
    face(
      points.map(([x, y, z]) => [a + u * x + v * z, y, b + v * x - u * z]),
      color,
      kind,
      light,
    )
  }
  function rect(l, y, r, h, z, color, kind = 0) {
    patch(
      [
        [l, y, z],
        [r, y, z],
        [r, h, z],
        [l, h, z],
      ],
      color,
      kind,
    )
  }
  function box(l, y, z, r, h, t, color, kind = 0) {
    const at = (q) => [
      [l, y, q],
      [r, y, q],
      [r, h, q],
      [l, h, q],
    ]
    const p = at(z),
      q = at(t)
    patch(p, color, kind, 0.75)
    patch(q, color, kind)
    for (let j = 0; j < 4; j++) {
      const k = (j + 1) % 4
      patch([p[j], p[k], q[k], q[j]], color, kind, [0.55, 0.76, 1.05, 0.85][j])
    }
  }
  return { width, patch, rect, box }
}

// Clip both diagonals of the leadwork to the sash, including the short
// corner fragments. All marks stop at the frame, not at the wall plane.
function diamonds({ patch }, l, y, r, h, z) {
  const step = (r - l) / 3,
    rise = step * 1.55
  for (const sign of [-1, 1]) {
    for (let i = -3; i < 3 + (h - y) / rise; i++) {
      const v = y + i * rise
      const a = Math.max(l, l + (sign > 0 ? y - v : v - h) / 1.55)
      const b = Math.min(r, l + (sign > 0 ? h - v : v - y) / 1.55)
      if (b - a < 0.015) continue
      const p = (x, o) => [x, v + sign * 1.55 * (x - l) + o, z]
      patch([p(a, -0.014), p(b, -0.014), p(b, 0.014), p(a, 0.014)], trim)
    }
  }
}

function sash(f, l, y, r, h, type) {
  const { patch, box, rect } = f,
    mid = (l + r) / 2
  const door = type === 'door' || type === 'board',
    z = door ? -0.165 : -0.103
  const rim = [
    [l, y],
    [r, y],
    [r, h],
    [l, h],
  ]
  for (let i = 0; i < 4; i++) {
    const a = rim[i],
      b = rim[(i + 1) % 4]
    patch(
      [
        [...a, z],
        [...b, z],
        [...b, 0.039],
        [...a, 0.039],
      ],
      i === 0 ? trim : shadow,
    )
  }
  sashFrame(f, l - 0.068, y - 0.036, r + 0.068, h + 0.036, {
    stiles: [0.068, -0.01, 0.046, trim],
  })
  trimBands(f, l, r, [
    [h, h + 0.078, 0.092, -0.011, 0.063, trim],
    [y - 0.06, y, 0.09, -0.02, 0.105, door ? 0xb7aea0 : trim],
  ])
  const bottom = door ? y + 0.57 : y
  if (door) {
    rect(l, y, r, h, z - 0.01, 0xd4cfc0)
    for (let j = 0; j < 4; j++) {
      const w = (r - l) / 4,
        a = l + j * w
      rect(a + 0.008, y + 0.06, a + w - 0.008, type === 'board' ? h - 0.03 : bottom - 0.04, z, clap)
    }
    box(mid - 0.025, y, z - 0.02, mid + 0.025, h, z + 0.048, trim)
    box(mid + 0.05, y + 0.91, z, mid + 0.102, y + 1, z + 0.106, 0x987239)
    if (type === 'board') return
  }
  const lit = type === 'door' || type === 'return'
  rect(l, bottom, r, h, z, lit ? 0xb7a579 : 0x51656a, lit ? 9.25 : 9.375)
  const lead = door || type === 'lead'
  if (lead) diamonds(f, l, bottom, r, h, z + 0.012)
  if (!door) {
    const cols = type === 'sash' || type === 'unit' ? 3 : 2
    for (let j = 1; j < cols; j++) {
      const a = l + ((r - l) * j) / cols,
        t = cols === 3 ? 0.012 : 0.022
      rect(a - t, y, a + t, h, z + 0.025, trim)
    }
    const divide = y + (h - y) * (type === 'bay' ? 0.79 : lead ? 0.67 : 0.5)
    rect(l, divide - 0.03, r, divide + 0.03, z + 0.034, trim)
    if (!lead) {
      const rows = type === 'bay' ? 3 : 2
      for (let j = 1; j < rows; j++) {
        const a = y + ((divide - y) * j) / rows
        rect(l, a - 0.011, r, a + 0.011, z + 0.02, clap)
      }
      if (type !== 'bay')
        rect(l, (divide + h) / 2 - 0.011, r, (divide + h) / 2 + 0.011, z + 0.02, clap)
    }
    if (type === 'unit') {
      box(l + 0.008, y, z, r - 0.008, divide - 0.04, 0.132, 0xe5e2d6)
      rect(l + 0.04, y + 0.04, r - 0.04, divide - 0.07, 0.136, 0x585956)
      for (let a = y + 0.068; a < divide - 0.075; a += 0.04)
        rect(l + 0.042, a, r - 0.042, a + 0.011, 0.142, joint)
    }
  }
}

// Each aperture is a gap in the wall itself. Stop the clapboard laps at
// the jambs; there is no opaque backing across the glass.
function wall(f, base, top, openings = [], siding = true, color = clap) {
  const { width, rect } = f
  function fill(l, y, r, h) {
    if (h <= y || r <= l) return
    rect(l, y, r, h, 0, color)
    if (!siding) return
    for (let i = Math.ceil(y / 0.124); i * 0.124 < h - 0.012; i++)
      rect(l, i * 0.124, r, i * 0.124 + 0.011, 0.007, joint)
  }
  let last = 0
  for (const [x, w, y, h, type] of openings) {
    const l = x - w / 2,
      r = x + w / 2
    fill(last, base, l, top)
    fill(l, base, r, y)
    fill(l, h, r, top)
    sash(f, l, y, r, h, type)
    last = r
  }
  fill(last, base, width, top)
}

function blinds({ box, rect }, x, w, y, h) {
  for (const a of [x - w - 0.08, x + w / 2 + 0.08]) {
    box(a, y, -0.008, a + w / 2, h, 0.068, shutter)
    for (let u = y + 0.065; u < h - 0.045; u += 0.056)
      rect(a + 0.024, u, a + w / 2 - 0.024, u + 0.013, 0.072, 0x53655c)
  }
}

function mix(a, b, t) {
  return a.map((v, i) => v + (b[i] - v) * t)
}

// Course shadows are part of the roof plane. Broad changes of value pick
// out weathered groups of shingles without tessellating each shake.
function pitch(face, a, b, c, d) {
  // Give course shadows the same seams as the shakes. Long unbroken
  // edges leave pinholes after rounding to city-space float positions.
  const count = Math.ceil(Math.hypot(...a.map((v, i) => v - b[i])) / 3.3)
  const n = Math.ceil(Math.hypot(...a.map((v, i) => v - c[i])) / 0.148)
  const at = (t) => [mix(a, c, t), mix(b, d, t)]
  for (let i = 0; i < n; i++) {
    const low = at(i / n),
      high = at((i + 0.9) / n),
      next = at((i + 1) / n)
    for (let j = 0; j < count; j++) {
      const p = j / count,
        q = (j + 1) / count
      face(
        [mix(...low, p), mix(...low, q), mix(...high, q), mix(...high, p)],
        [0x7a746f, 0x736e6b, 0x696562, 0x76706b, 0x847d77, slate, 0x716b66][
          (i * 13 + j * 17 + i * j) % 7
        ],
        5,
      )
      face([mix(...high, p), mix(...high, q), mix(...next, q), mix(...next, p)], edge, 5)
    }
  }
}

// A scallop and its dark bore, used at two scales. The teeth sit free
// below the porch beam and along the raking faces of the dormers.
function lace({ patch }, x, y, r, h, z) {
  patch(
    [
      [x - r, y, z],
      [x + r, y, z],
      [x + 0.55 * r, y - h * 0.8, z],
      [x - 0.55 * r, y - h * 0.8, z],
    ],
    trim,
  )
  patch(
    [
      [x - 0.55 * r, y - h * 0.8, z],
      [x + 0.55 * r, y - h * 0.8, z],
      [x, y - h, z],
    ],
    trim,
  )
  const v = y - h * 0.41,
    t = h * 0.15
  patch(
    [
      [x - t, v, z + 0.006],
      [x, v + t, z + 0.006],
      [x + t, v, z + 0.006],
      [x, v - t, z + 0.006],
    ],
    0x78756b,
  )
}

function dormer(face, [x, d], type) {
  const porch = type === 'lead',
    wing = type === 'return'
  const dir = porch ? 1 : -1
  const at = (s) => (wing ? [x, d - s] : [x + dir * s, d])
  const f = frame(face, at(-0.52), at(0.52)),
    { box, patch } = f
  const foot = wing ? 3.23 : porch ? 3.62 : 3.32,
    peak = wing ? 4.89 : porch ? 5.97 : 5.36
  const eave = peak - (porch ? 0.89 : 0.53),
    back = wing ? 2.21 : porch ? 2.7 : 2.25
  wall(f, foot, eave, [[0.52, 0.61, foot + 0.145, eave - 0.085, wing ? 'sash' : type]], false)
  patch(
    [
      [0, eave, 0],
      [1.04, eave, 0],
      [0.52, peak, 0],
    ],
    clap,
  )
  for (const s of [-1, 1]) {
    const l = 0.52 + s * 0.52,
      r = 0.52 + s * 0.73
    patch(
      [
        [l, foot, 0],
        [l, eave + 0.06, 0],
        [l, eave + 0.06, -back],
        [l, foot, -back],
      ],
      clap,
      0,
      0.83,
    )
    for (let y = foot + 0.11; y < eave; y += 0.12) {
      const a = l + s * 0.006
      patch(
        [
          [a, y, 0],
          [a, y, -back],
          [a, y + 0.011, -back],
          [a, y + 0.011, 0],
        ],
        joint,
      )
    }
    const slope = (a, z) => [0.52 + (r - 0.52) * a, peak + 0.08 - (peak - eave + 0.14) * a, z]
    for (let i = 0; i < 9; i++) {
      const p = i / 9,
        q = (i + 1) / 9
      patch(
        [slope(p, 0.14), slope(q, 0.14), slope(q, -back), slope(p, -back)],
        i % 2 ? slate : 0x7b7470,
        5,
      )
    }
    const [, height] = slope(1, 0)
    patch(
      [slope(0, 0.143), slope(1, 0.143), [r, height - 0.105, 0.143], [0.52, peak - 0.025, 0.143]],
      trim,
    )
    patch(
      [
        [r, height, 0.14],
        [r, height - 0.074, 0.14],
        [r, height - 0.074, -back],
        [r, height, -back],
      ],
      edge,
    )
    for (let i = 0; i < 5; i++) {
      const [a, y] = slope((i + 0.5) / 5, 0)
      lace(f, a, y - 0.052, 0.079, 0.16, 0.149)
    }
  }
  box(0.483, peak - 0.43, 0.146, 0.557, peak + 0.31, 0.22, trim)
  for (const y of [peak + 0.24, peak - 0.38]) box(0.459, y, 0.126, 0.581, y + 0.068, 0.242, clap)
  patch(
    [
      [0.462, peak + 0.31, 0.2],
      [0.578, peak + 0.31, 0.2],
      [0.52, peak + 0.405, 0.2],
    ],
    trim,
  )
}

function stack(f, x, d, h) {
  const { box, patch } = f
  box(x - 0.408, h - 1.28, -d - 0.34, x + 0.408, h - 0.79, -d + 0.34, 0x807e78)
  box(x - 0.35, h - 0.9, -d - 0.28, x + 0.35, h - 0.18, -d + 0.28, 0x794e41)
  for (let y = h - 0.765; y < h - 0.27; y += 0.115)
    box(x - 0.358, y, -d - 0.288, x + 0.358, y + 0.015, -d + 0.288, 0xb9947a)
  box(x - 0.39, h - 0.27, -d - 0.315, x + 0.39, h - 0.18, -d + 0.315, 0x644a40)
  for (const a of [x - 0.15, x + 0.15]) {
    function p(j, r, y) {
      return [a + r * Math.cos((j * Math.PI) / 4), h + y, -d + r * Math.sin((j * Math.PI) / 4)]
    }
    for (let i = 0; i < 8; i++) {
      for (const [r, y, t] of [
        [0.123, -0.18, 0.58],
        [0.15, 0.58, 0.69],
      ]) {
        patch(
          [p(i, r, y), p(i + 1, r, y), p(i + 1, r, t), p(i, r, t)],
          0xc89a67,
          0,
          1 - 0.18 * Math.sin((i * Math.PI) / 4),
        )
      }
      patch(
        [p(i, 0.15, 0.69), p(i + 1, 0.15, 0.69), p(i + 1, 0.092, 0.69), p(i, 0.092, 0.69)],
        0xe1bc92,
      )
      patch([p(i, 0.092, 0.69), p(i + 1, 0.092, 0.69), p(0, 0, 0.64)], 0x3d3430)
    }
  }
}

function vine(f, x, seed) {
  // Loosely mark the climbers around individual piers; keep the openings
  // clear. Wider bunches where stems turn under the eave.
  for (let i = 0; i < 24; i++) {
    const a = seed + i * 2.32,
      y = 0.29 + i * 0.103,
      r = (0.143 + 0.043 * Math.sin(a)) * (i > 17 ? 1.53 : 1)
    const spread = i > 17 ? 0.43 : 0.116
    const p = (j, t) => [
      x + spread * Math.sin(a) + t * r * Math.sin((j * Math.PI) / 2 + a),
      y + 0.06 * Math.cos((j * Math.PI) / 2 + a),
      0.13 + t * r * Math.cos((j * Math.PI) / 2 + a),
    ]
    const stem = x + spread * Math.sin(a)
    f.patch(
      [
        [x - 0.018, y - 0.193, 0.018],
        [x + 0.018, y - 0.193, 0.018],
        [stem + 0.02, y, 0.13],
        [stem - 0.02, y, 0.13],
      ],
      0x465935,
    )
    for (let j = 0; j < 4; j++) {
      const tint = [0x48603c, 0x324931, 0x536c40, 0x3e5635][(i + j + seed) % 4]
      const tip = p(0, 0)
      f.patch([p(j, 1), p(j + 1, 1), [tip[0], y + r * 1.55, 0.12]], tint)
      f.patch([p(j, 1), p(j + 1, 1), [tip[0], y - r * 1.35, 0.12]], 0x2b422e)
    }
  }
}

function porch(face, f, height) {
  const front = frame(face, [0, 1.9], [16.55, 1.9])
  wall(
    front,
    -0.52,
    height(1.9),
    [
      [2, 1.07, 0.34, 2.42, 'bay'],
      [8.19, 0.94, 0.24, 2.38, 'door'],
      [10.59, 0.95, 0.34, 2.39, 'lead'],
      [15.28, 0.92, 0.34, 2.4, 'bay'],
    ],
    true,
    0xd1d1c6,
  )
  for (const [x, w] of [
    [2, 1.07],
    [10.59, 0.95],
    [15.28, 0.92],
  ])
    blinds(front, x, w, 0.32, 2.42)
  const end = frame(face, [16.55, 0.32], [f.width, 0.32])
  wall(end, -0.52, height(0.32), [
    [0.59, 0.91, 0.17, 2.28, 'door'],
    [1.65, 0.46, 0.73, 2.17, 'lead'],
  ])
  blinds(end, 1.64, 0.422, 0.71, 2.19)
  const returnWall = frame(face, [16.55, 1.9], [16.55, 0.32])
  wall(returnWall, -0.52, 2.89)
  returnWall.patch(
    [
      [0, 2.89, 0],
      [0, height(1.9), 0],
      [1.58, height(0.32), 0],
      [1.58, 2.89, 0],
    ],
    clap,
  )
  f.box(0.04, -0.37, -1.922, 16.59, 0.217, -0.035, 0x8d8371)
  for (let i = 1; i < 13; i++) {
    const d = i * 0.145
    face(
      [
        [0.05, 0.231, d],
        [16.52, 0.231, d],
        [16.52, 0.231, d + 0.009],
        [0.05, 0.231, d + 0.009],
      ],
      0x968773,
    )
  }
  f.box(0.024, 0.186, -1.906, 16.59, 0.228, -0.02, 0xb3a794)
  f.box(0, 2.514, -1.92, 16.56, 2.65, -0.012, 0xd1cdbf)
  f.box(0.012, 2.386, -0.03, f.width, 2.696, 0.135, clap)
  f.box(0.002, 2.581, -0.08, f.width + 0.015, 2.651, 0.18, shadow)
  f.box(-0.03, 2.654, -0.08, f.width + 0.024, 2.743, 0.187, trim)
  for (let i = 0; i < 86; i++)
    lace(f, ((i + 0.5) * f.width) / 86, 2.403, f.width / 172, 0.12, 0.128)
  for (const [i, x] of [0.2, 5.37, 8.61, 11.22, 14.07, 16.45].entries()) {
    f.box(x - 0.066, 0.228, -0.147, x + 0.066, 2.39, 0.024, clap)
    for (const y of [0.219, 2.265]) f.box(x - 0.097, y, -0.174, x + 0.097, y + 0.126, 0.052, trim)
    if (i)
      f.patch(
        [
          [x - 0.086, 2.06, -0.03],
          [x - 0.396, 2.391, -0.03],
          [x - 0.086, 2.391, -0.03],
        ],
        trim,
      )
    if (i) vine(f, x, i)
  }
  // Low handrail at the left end. The last riser meets the warm floor.
  for (let i = 0; i < 2; i++)
    f.box(-0.42 + i * 0.228, -0.28, -1.85, -0.171 + i * 0.216, 0.07 + 0.079 * i, -0.24, 0xb3aa98)
  for (const d of [0.265, 1.82]) {
    f.patch(
      [
        [-0.425, 0.72, -d],
        [0.24, 0.974, -d],
        [0.24, 1.055, -d],
        [-0.425, 0.801, -d],
      ],
      trim,
    )
    for (let i = 0; i < 4; i++) {
      const a = -0.417 + i * 0.178
      f.box(a, 0.055, -d - 0.023, a + 0.046, 0.791 + i * 0.067, -d + 0.023, clap)
    }
  }
}

function bay(face) {
  // Three distinct walls, not a wraparound texture; each light gets its
  // own deep jamb, transom, moulded sill and supporting pairs of consoles.
  const path = [
    [3.29, 8.63],
    [2.37, 10.21],
    [1.24, 10.21],
    [0.36, 8.63],
  ]
  for (let i = 0; i < 3; i++) {
    const f = frame(face, path[i], path[i + 1]),
      w = f.width
    wall(f, -0.37, 2.86, [[w / 2, w - (i === 1 ? 0.34 : 0.59), 0.36, 2.65, 'bay']], false)
    trimBands(f, 0, w, [
      [0.115, 0.237, 0.015, -0.01, 0.087, shadow],
      [0.21, 0.305, 0.026, -0.014, 0.104, trim],
      [2.838, 2.949, 0.065, -0.028, 0.166, clap],
      [2.944, 2.994, 0.077, -0.036, 0.199, trim],
    ])
    for (const x of [0.064, w - 0.113]) {
      f.box(x, 2.66, -0.02, x + 0.048, 2.845, 0.092, trim)
      f.box(x - 0.019, 2.769, 0, x + 0.064, 2.84, 0.149, trim)
    }
    face(
      [path[i], path[i + 1], [1.8, 8.58]].map(([x, d]) => [x, 2.975, d]),
      0x8b8578,
      5,
    )
  }
}

function court(face, f, height) {
  const rear = frame(face, [f.width, 8.63], [0, 8.63])
  // Only expose the wall intervals outside the splay. The window backs
  // and sill rails close the three projecting facets.
  wall(frame(face, [f.width, 8.63], [3.29, 8.63]), -0.51, height(8.63))
  wall(frame(face, [0.36, 8.63], [0, 8.63]), -0.51, height(8.63))
  rear.rect(f.width - 3.29, 2.96, f.width - 0.36, height(8.63), 0, clap)
  rear.box(8.43, 2.94, 0.12, f.width + 0.028, 3.19, 0.484, trim)
  rear.box(8.44, 3.096, 0.115, f.width + 0.035, 3.174, 0.513, shadow)
  for (let i = 0; i < 51; i++) lace(rear, f.width - 0.1 - i * 0.2, 2.961, 0.102, 0.102, 0.465)
  bay(face)
  const shed = frame(face, [8.72, 11.09], [4.48, 11.09])
  wall(shed, -0.47, 2.74, [
    [0.63, 0.7, 0.12, 2.35, 'door'],
    [3.31, 0.77, 0.19, 2.32, 'board'],
  ])
  shed.box(1.157, 2.022, 0, 1.252, 2.208, 0.136, 0xffdc99, 9)
  shed.box(1.119, 2.201, -0.021, 1.291, 2.248, 0.151, 0x797164)
  shed.box(3.996, -0.07, -0.008, 4.074, 2.62, 0.091, trim)
  shed.box(-0.012, 2.581, -0.018, 4.33, 2.719, 0.147, trim)
  const side = frame(face, [4.48, 11.09], [4.48, 8.63])
  wall(side, -0.47, 2.68, [[0.79, 0.53, 0.68, 2.17, 'sash']])
  side.patch(
    [
      [0, 2.68, 0],
      [2.46, 2.68, 0],
      [2.46, 3.19, 0],
      [0, 2.742, 0],
    ],
    clap,
  )
  face(
    [
      [4.397, 3.19, 8.63],
      [9.06, 3.19, 8.63],
      [9.06, 2.715, 11.22],
      [4.397, 2.715, 11.22],
    ],
    0x968f80,
    5,
  )
}

function stoneWing(face, f) {
  const left = frame(face, [8.68, 17.5], [8.68, 10.98])
  wall(
    left,
    -0.46,
    2.42,
    [
      [1.09, 0.96, 0.89, 1.92, 'return'],
      [4.3, 0.89, 0.69, 1.88, 'return'],
    ],
    false,
    0xdedbd0,
  )
  // Soft-edged, unevenly bedded patches in the painted rubble, not courses
  // on the timberwork. Leave clearance around both openings.
  for (let i = 0; i < 14; i++)
    for (let j = 0; j < 19; j++) {
      const x = 0.14 + j * 0.342 + 0.055 * Math.sin(i * 17 + j),
        y = 0.11 + i * 0.158
      if (y > 0.53 && y < 2.13 && (Math.abs(x - 1.09) < 0.73 || Math.abs(x - 4.3) < 0.71)) continue
      const t = 0.05 + 0.031 * Math.cos(i + j),
        w = 0.096 + 0.034 * Math.sin(i * 31 + j)
      left.patch(
        [
          [x - w, y - t, 0.004],
          [x - w * 0.78, y + t * 0.8, 0.006],
          [x + w * 0.47, y + t, 0.012],
          [x + w, y - t * 0.57, 0.003],
        ],
        (i + j) % 3 ? 0xe4e0d5 : 0xd4d0c6,
      )
    }
  left.box(0, 2.27, -0.11, 6.56, 2.405, 0.142, trim)
  wall(frame(face, [15.3, 10.53], [15.3, 17.5]), -0.48, 2.258, [], false, 0xcccac0)
  const end = frame(face, [15.3, 17.5], [8.68, 17.5])
  wall(end, -0.47, 2.24, [], false, 0xdbd8ce)
  end.patch(
    [
      [0, 2.24, 0],
      [3.3, 5.02, 0],
      [6.62, 2.38, 0],
      [6.62, 2.24, 0],
    ],
    clap,
  )
  end.patch(
    [
      [0, 2.24, 0],
      [0, 2.255, 0],
      [3.3, 5.02, 0],
    ],
    clap,
  )
  // Run the transverse ridge into the long slope to form the valleys.
  for (const [x, h] of [
    [8.54, 2.27],
    [15.39, 2.18],
  ]) {
    pitch(face, [x, h, 7.01], [x, h, 17.59], [12, 5.02, 7.01], [12, 5.02, 17.59])
  }
  // The inner part of the stone wall is higher where it meets the shed.
  face(
    [
      [8.68, 2.38, 8.62],
      [8.68, 2.38, 11.03],
      [8.68, 2.8, 11.03],
      [8.68, 3.18, 8.62],
    ],
    clap,
  )
  for (const d of [12.81, 15.97]) dormer(face, [9.8, d], 'return')
  f.box(11.54, 4.27, -12.98, 12.26, 5.86, -12.28, 0x814e3c)
  f.box(11.48, 5.72, -13.04, 12.32, 5.9, -12.22, 0x64473c)
}

function crossGable(face, f) {
  // Short, much higher perpendicular return at the far end. It has a
  // shallow pitch across x and a distinct valley cut into the main roof.
  const end = frame(face, [18.78, 10.59], [15.25, 10.59])
  wall(end, -0.5, 4.89, [], true, 0xd9d6ca)
  end.patch(
    [
      [0, 4.89, 0],
      [1.8, 6.13, 0],
      [3.53, 4.89, 0],
    ],
    clap,
  )
  end.patch(
    [
      [0, 4.89, 0],
      [0, 4.91, 0],
      [1.8, 6.13, 0],
    ],
    clap,
  )
  end.patch(
    [
      [3.53, 4.89, 0],
      [3.53, 4.95, 0],
      [1.8, 6.13, 0],
    ],
    clap,
  )
  for (const [x, h] of [
    [15.25, 4.95],
    [18.78, 4.91],
  ]) {
    const side = frame(face, [x, 5.71], [x, 10.59])
    wall(side, -0.48, h, [], true, 0xd9d6ca)
    pitch(face, [x, h, 5.71], [x, h, 10.67], [16.98, 6.13, 5.71], [16.98, 6.13, 10.67])
  }
  f.box(18.692, -0.49, -5.79, 18.79, 4.92, -5.692, trim)
  f.box(15.21, 4.82, -10.62, 15.31, 4.97, -8.47, trim)
  f.box(18.71, 4.79, -10.62, 18.83, 4.93, -8.01, trim)
}

function mainRoof(face, f, { profile, porchDormers, courtDormers }) {
  // Near the south rake, the high returns continue past the squared wall.
  const w = f.width,
    verge = -0.39
  for (let i = 1; i < profile.length; i++) {
    const [d, y] = profile[i - 1],
      [D, Y] = profile[i]
    pitch(face, [verge, y, d], [w + 0.053, y, d], [verge, Y, D], [w + 0.053, Y, D])
    for (const x of [verge, w + 0.053]) {
      face(
        [
          [x, y, d],
          [x, Y, D],
          [x, Y - 0.081, D],
          [x, y - 0.081, d],
        ],
        edge,
      )
    }
  }
  const [, , [ridge, peak]] = profile
  f.box(verge, peak - 0.045, -ridge - 0.091, w + 0.053, peak + 0.048, -ridge + 0.091, trim)
  for (let i = 0; i < 50; i++) {
    // Three lobes over a short neck. Preserve the clear sky between them.
    const x = 1.15 + i * 0.33,
      h = peak + 0.047
    const tab = (dx, y) => [x + dx, h + y, -ridge]
    f.patch([tab(-0.059, 0), tab(0.059, 0), tab(0.098, 0.153), tab(-0.098, 0.153)], trim)
    for (const s of [-1, 1])
      f.patch(
        [tab(s * 0.049, 0.126), tab(s * 0.14, 0.165), tab(s * 0.097, 0.236), tab(s * 0.03, 0.196)],
        trim,
      )
    f.patch([tab(0, 0.105), tab(0.071, 0.234), tab(0, 0.337), tab(-0.071, 0.234)], trim)
  }
  for (const x of porchDormers) dormer(face, [x, 1.81], 'lead')
  courtDormers.forEach((x, i) => dormer(face, [x, 8.95], i === 1 ? 'sash' : 'unit'))
  stack(f, 0.55, ridge, 7.71)
  stack(f, 17.91, ridge, 7.6)
}

export function draw(m, { ring, fit }) {
  const main = rowFrame(m, ring[0], ring[1], -0.68)
  function face(points, ...style) {
    main.face(
      points.map(([x, y, d]) => [x, y, -d]),
      ...style,
    )
  }
  const f = frame(face, [0, 0], [main.length, 0])
  const [eave, knee, ridge, rear] = fit.profile
  function height(d) {
    const [a, b] = d < knee[0] ? [eave, knee] : d < ridge[0] ? [knee, ridge] : [ridge, rear]
    return a[1] + ((b[1] - a[1]) * (d - a[0])) / (b[0] - a[0])
  }
  // Close the two ends under the swept eave. The harbor verge is open
  // to the deck on the left but returns to the corner door on the right.
  for (const [x, d] of [
    [0, 1.9],
    [main.length, 0.32],
  ]) {
    const side = x === 0 ? frame(face, [x, 8.63], [x, d]) : frame(face, [x, d], [x, 8.63])
    wall(side, -0.51, 2.84)
    const top = height(d)
    for (const [[u, y], [v, h]] of [
      [[d, top], knee],
      [knee, ridge],
      [ridge, [8.63, height(8.63)]],
    ]) {
      face(
        [
          [x, 2.84, u],
          [x, 2.84, v],
          [x, h, v],
          [x, y, u],
        ],
        clap,
      )
      const a = x + (x === 0 ? -0.007 : 0.007)
      for (let b = 2.852; b < Math.max(h, y) - 0.012; b += 0.124) {
        const cut = u + ((v - u) * (b - y)) / (h - y)
        const lo = y < h ? Math.max(u, cut) : u,
          hi = y < h ? v : Math.min(v, cut)
        face(
          [
            [a, b, lo],
            [a, b, hi],
            [a, b + 0.011, hi],
            [a, b + 0.011, lo],
          ],
          joint,
        )
      }
    }
    f.box(x - 0.043, -0.36, -d - 0.084, x + 0.043, top - 0.03, -d + 0.014, trim)
    f.box(x - 0.044, -0.36, -8.69, x + 0.044, 3.56, -8.57, trim)
  }
  porch(face, f, height)
  court(face, f, height)
  stoneWing(face, f)
  crossGable(face, f)
  mainRoof(face, f, fit)
}
