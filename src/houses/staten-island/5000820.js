import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

// Schoverling house. x follows the SOUTH porch; d runs north. The east
// front, seen from Westervelt, reads from small to large d. The map includes
// the veranda on the south half but crops the open end beyond the jog.
const brick = 0xa64f3b,
  shade = 0x78392f,
  trim = 0xeee7d5,
  gray = 0x9c9b90,
  dark = 0x555655,
  red = 0x893d3a,
  slate = 0x705953
const walls = [
  [0.06, 1.77],
  [5.42, 1.77],
  [7.38, 3.58],
  [10.64, 3.58],
  [12.12, 1.96],
  [13.49, 1.96],
  [14.04, 2.87],
  [14.04, 4.36],
  [13.17, 5.14],
  [13.17, 8.15],
  [12.35, 8.15],
  [12.35, 14.4],
  [3.85, 14.4],
  [3.85, 11.82],
  [0.06, 11.82],
]
// Centers from the start of each wall; unseen returns approximate. The
// two tall lights under the north end are inset in red door-height panels.
const bays = [
  [2.28, 4.26],
  [1.33],
  [1.63],
  [1.08],
  [0.68],
  [],
  [0.75],
  [],
  [],
  [],
  [1.15, 4.86],
  [2.15, 6.12],
  [],
  [],
  [],
]

function panel({ face }, l, b, r, t, z, color, kind = 0, light = 1) {
  face(
    [
      [l, b, z],
      [r, b, z],
      [r, t, z],
      [l, t, z],
    ],
    color,
    kind,
    light,
  )
}

function sash(f, x, y, top, w, type) {
  const { face, box } = f
  const low = type === 'bars',
    door = type === 'panel',
    entry = type === 'entry'
  const l = x - w / 2,
    r = x + w / 2,
    z = entry ? -0.28 : -0.145
  const h = door ? y + 1.01 : entry ? y + 0.74 : y
  const mid = (h + top) / 2
  for (const a of [l, r])
    face(
      [
        [a, y, z],
        [a, top, z],
        [a, top, 0],
        [a, y, 0],
      ],
      shade,
      0,
      0.68,
    )
  for (const a of [y, top])
    face(
      [
        [l, a, z],
        [r, a, z],
        [r, a, 0],
        [l, a, 0],
      ],
      gray,
    )
  if (door || entry) {
    panel(f, l, y, r, h, z, red)
    for (const a of [l + 0.065, x + 0.035]) {
      panel(f, a, y + 0.085, a + w / 2 - 0.1, h - 0.07, z + 0.019, shade)
      panel(f, a + 0.035, y + 0.12, a + w / 2 - 0.135, h - 0.105, z + 0.031, red)
    }
  }
  panel(f, l, h, r, top, z, low ? 0x454648 : entry ? 0xc79d71 : 0x67747c, entry ? 9.25 : 9.375)
  const paint = low ? 0xb4aea0 : trim
  for (const a of [l, r - 0.056]) panel(f, a, h, a + 0.056, top, z + 0.047, paint)
  for (const a of [h, mid - 0.026, top - 0.056]) panel(f, l, a, r, a + 0.056, z + 0.055, paint)
  if (door || entry || type === 'tall') {
    panel(f, x - 0.015, entry ? h : mid, x + 0.015, top, z + 0.025, trim)
    const bar = (mid + top) / 2
    panel(f, l, bar - 0.014, r, bar + 0.014, z + 0.026, trim)
  }
  box(l - 0.073, y - 0.082, -0.02, r + 0.073, y, 0.107, low ? red : gray)
  if (low) {
    for (let i = 1; i < 8; i++) {
      const a = l + (i * w) / 8
      panel(f, a - 0.014, y, a + 0.014, top, 0.033, 0x29272b)
    }
    for (const a of [y + 0.11, mid, top - 0.11])
      panel(f, l, a - 0.021, r, a + 0.021, 0.044, 0x302f32)
  } else if (!door && type !== 'dormer') {
    box(l - 0.11, top, -0.025, r + 0.11, top + 0.13, 0.114, gray)
    box(l - 0.16, top + 0.13, -0.028, r + 0.16, top + 0.2, 0.172, trim)
    if (type === 'upper') {
      const span = Math.min(1.09, x - 0.04, f.length - x - 0.04)
      panel(f, x - span, top + 0.21, x + span, top + 0.53, 0.021, 0xb39780)
      for (const s of [-1, 1])
        box(
          x + s * (w / 2 + 0.02) - 0.025,
          y,
          -0.023,
          x + s * (w / 2 + 0.02) + 0.025,
          top,
          0.03,
          trim,
        )
    }
  }
}

function elevation(f, side) {
  const w = f.length
  const holes = []
  for (const x of bays[side]) {
    const east = side === 10
    // Left upper sash is closer to the inside corner than the door below.
    const offset = east && x < 2
    holes.push([offset ? 0.59 : x, 7.53, 9.59, w < 1.6 || offset ? 0.76 : 0.95, 'upper'])
    holes.push([
      x,
      east || side === 2 ? 2.89 : 3.64,
      east ? 5.47 : 5.97,
      east ? 0.8 : side === 2 ? 1.42 : 0.9,
      east ? 'panel' : side === 2 ? 'entry' : 'tall',
    ])
    if (w > 2.8) holes.push([x, 1.03, 2.29, 0.79, 'bars'])
  }
  const outline = [
      [0, -0.42],
      [w, -0.42],
      [w, 10.66],
      [0, 10.66],
    ],
    starts = []
  for (const [x, y, h, width, type] of holes) {
    starts.push(outline.length)
    const l = x - width / 2,
      r = x + width / 2
    outline.push([l, y], [l, h], [r, h], [r, y])
    sash(f, x, y, h, width, type)
  }
  const tris = earcut(outline.flat(), starts)
  for (let j = 0; j < tris.length; j += 3) {
    f.face(
      tris.slice(j, j + 3).map((i) => [...outline[i], 0]),
      brick,
      0,
      side === 11 ? 0.83 : 1,
    )
  }
  // Fine bed joints on the two photographed elevations, interrupted by
  // reveals, lintels and the bands of edge-set brick.
  const course = 0.079
  for (let i = 1; side >= 8 && side <= 11 && i * course < 10.56; i++) {
    const y = i * course
    if ((y > 6 && y < 6.27) || (y > 9.32 && y < 9.6)) continue
    let a = 0
    const run = (b) => {
      if (b > a) panel(f, a, y, b, y + 0.009, 0.009, side === 11 ? 0x9b4e3d : 0xad5541)
    }
    for (const [x, l, h, width] of holes)
      if (y < h && y + 0.01 > l) {
        run(x - width / 2)
        a = x + width / 2
      }
    run(w)
  }
  // Dark soldier courses stop at the openings rather than crossing glass.
  for (const y of [6.04, 9.35]) {
    let a = 0
    const band = (b) => {
      if (b <= a) return
      panel(f, a, y, b, y + 0.22, 0.011, 0x813c32)
      for (const v of [y, y + 0.196]) panel(f, a, v, b, v + 0.024, 0.024, 0x643730)
      if (side === 10 || side === 11)
        for (let u = a + 0.09; u < b - 0.015; u += 0.105)
          panel(f, u, y + 0.032, u + 0.011, y + 0.186, 0.017, 0xb67960)
    }
    for (const [x, l, h, width] of holes)
      if (y < h && y + 0.22 > l) {
        band(x - width / 2)
        a = x + width / 2
      }
    band(w)
  }
}

// Offset both incident edges; each moulding turns the same corner, including
// the recess in the middle of the south side and the splayed east bay.
function rim(offset) {
  const normals = walls.map(([a, b], i) => {
    const [x, d] = walls[(i + 1) % walls.length],
      w = Math.hypot(x - a, d - b)
    return [(d - b) / w, (a - x) / w]
  })
  return walls.map(([x, d], i) => {
    const [u, v] = normals[i],
      [a, b] = normals.at(i - 1)
    const t = offset / (1 + u * a + v * b)
    return [x + t * (u + a), d + t * (v + b)]
  })
}

function dormer(f) {
  const { face, box } = f
  const y = 11.38,
    h = 12.91
  for (const s of [-1, 1]) {
    const x = s * 0.58,
      u = s * 0.46
    face(
      [
        [x, y, 0],
        [x, h, 0],
        [x, h, -1.03],
        [x, y, -1.03],
      ],
      gray,
    )
    box(Math.min(x, u), y, -0.08, Math.max(x, u), h, 0.056, trim)
    face(
      [
        [0, 13.43, -1.16],
        [s * 0.78, 12.91, -1.16],
        [s * 0.78, 12.91, 0.19],
        [0, 13.43, 0.19],
      ],
      slate,
      5,
    )
    face(
      [
        [0, 13.43, 0.19],
        [s * 0.78, 12.91, 0.19],
        [s * 0.78, 12.78, 0.19],
        [0, 13.3, 0.19],
      ],
      trim,
    )
    face(
      [
        [0, 13.3, 0.19],
        [s * 0.78, 12.78, 0.19],
        [s * 0.78, 12.78, 0],
        [0, 13.3, 0],
      ],
      gray,
    )
  }
  face(
    [
      [-0.72, 12.83, 0],
      [0, 13.35, 0],
      [0.72, 12.83, 0],
    ],
    0xd0cab8,
  )
  for (let j = -4; j <= 4; j++)
    panel(f, j * 0.105 - 0.022, 12.91, j * 0.105 + 0.022, 13.02, 0.047, trim)
  box(-0.58, 12.8, -0.055, 0.58, 12.92, 0.082, trim)
  sash(f, 0, y, 12.8, 0.92, 'dormer')
}

function crown(plan, patch) {
  let base = walls,
    bottom = 10.55
  for (const [t, y, color] of [
    [0.09, 10.61, dark],
    [0.09, 10.68, gray],
    [0.44, 10.94, 0x787774],
    [0.47, 11.07, gray],
    [0.68, 11.18, dark],
    [0.68, 11.29, gray],
    [0.72, 11.31, trim],
    [0.72, 11.38, gray],
    [0, 11.38, 0x656465],
    [-0.92, 14.17, slate],
    [-0.88, 14.2, dark],
    [-0.88, 14.25, gray],
  ]) {
    const top = rim(t)
    for (let i = 0; i < top.length; i++) {
      const j = (i + 1) % top.length
      patch([base[i], base[j], top[j], top[i]], [bottom, bottom, y, y], color, t < 0 ? 5 : 0)
    }
    base = top
    bottom = y
  }
  const roof = earcut(base.flat())
  for (let j = 0; j < roof.length; j += 3) {
    patch(
      roof.slice(j, j + 3).map((k) => base[k]),
      [14.25, 14.25, 14.25],
      0x716c67,
      5,
    )
  }
  // Clusters on the roof, not a regular array wrapped around every side.
  for (const [side, centers] of [
    [0, [2.33]],
    [1, [1.34]],
    [2, [2.18]],
    [6, [0.72]],
    [10, [1.01, 4.74]],
    [11, [2.58, 6.15]],
    [14, [4.51, 8.42]],
  ]) {
    const [a, b] = walls[side],
      [c, e] = walls[(side + 1) % walls.length]
    const w = Math.hypot(c - a, e - b),
      u = (c - a) / w,
      v = (e - b) / w
    for (const x of centers) {
      const p = [a + x * u + 0.22 * v, b + x * v - 0.22 * u]
      dormer(plan(p, [p[0] + u, p[1] + v]))
    }
  }
  const { box } = plan([0, 0], [1, 0])
  for (const [x, d, w, h] of [
    [12.19, 11, 1.64, 15.27],
    [13.07, 6.45, 1.39, 15.42],
    [-0.12, 5.58, 1.88, 15.25],
  ]) {
    const l = x - 0.28,
      r = x + 0.28,
      b = -d - w / 2,
      t = -d + w / 2
    box(l, 11.33, b, r, h - 0.18, t, brick)
    const a = x > 0 ? r + 0.009 : l - 0.009
    const stack = plan([a, -t], [a, -b])
    for (let y = 11.48; y < h - 0.43; y += 0.084) panel(stack, 0, y, w, y + 0.012, 0, 0xb06049)
    box(l - 0.032, h - 0.38, b - 0.04, r + 0.032, h - 0.31, t + 0.04, shade)
    box(l - 0.09, h - 0.18, b - 0.09, r + 0.09, h - 0.06, t + 0.09, brick)
    box(l - 0.12, h - 0.06, b - 0.12, r + 0.12, h, t + 0.12, gray)
    for (const off of [-0.22, 0.22]) {
      const m = -d + off * w
      box(l + 0.085, h, m - 0.21, r - 0.085, h + 0.036, m + 0.21, dark)
    }
  }
  box(6.1, 14.24, -8.21, 8.56, 14.76, -7.06, dark, 5)
  box(6.03, 14.76, -8.28, 8.63, 14.91, -6.99, gray, 5)
}

function cornice(f) {
  const n = Math.max(1, Math.round(f.length / 0.57))
  for (let i = 0; i < n; i++) {
    const a = (f.length * (i + 0.5)) / n
    panel(f, a - 0.074, 10.58, a + 0.074, 11.14, 0.23, gray)
    f.box(a - 0.096, 11.04, 0.21, a + 0.096, 11.17, 0.61, 0xbebcae)
    for (const x of [a - 0.074, a + 0.074]) {
      f.face(
        [
          [x, 10.58, 0],
          [x, 11.13, 0],
          [x, 11.13, 0.23],
          [x, 10.58, 0.23],
        ],
        gray,
        0,
        0.75,
      )
      f.face(
        [
          [x, 10.59, 0.2],
          [x, 10.97, 0.2],
          [x, 11.05, 0.58],
          [x, 10.94, 0.52],
        ],
        gray,
      )
    }
  }
}

// Each board leaves two small opposing notches. The space between boards
// reads as the paired perforations; no dark backing behind the lace.
function fretwork(f) {
  const w = f.length
  f.box(0, 6.31, -0.079, w, 6.44, 0.109, trim)
  f.box(0, 6.41, -0.11, w, 6.49, 0.153, gray)
  f.box(0, 5.92, -0.056, w, 5.976, 0.065, trim)
  const n = Math.round(w / 0.202),
    step = (w - 0.1) / n
  for (let i = 0; i < n; i++) {
    const a = 0.05 + (i + 0.5) * step
    let last
    for (const [y, k] of [
      [5.95, 0.26],
      [6.006, 0.49],
      [6.078, 0.49],
      [6.116, 0.29],
      [6.18, 0.49],
      [6.244, 0.33],
      [6.281, 0.49],
      [6.34, 0.49],
    ]) {
      const l = [a - step * k, y, 0.024],
        r = [a + step * k, y, 0.024]
      if (last) f.face([...last, r, l], trim)
      last = [l, r]
    }
  }
  // Quarter arcs, narrowed slightly at the neck.
  for (const s of [-1, 1]) {
    const radius = Math.min(0.54, w * 0.48)
    let prev
    for (let j = 0; j <= 6; j++) {
      const a = (j * Math.PI) / 12
      const at = (r) => [
        (s > 0 ? 0 : w) + s * (radius + 0.06 - r * Math.cos(a)),
        5.94 - radius + r * Math.sin(a),
        0.013,
      ]
      const l = at(radius - 0.06),
        r = at(radius + (j === 3 ? 0.018 : 0.04))
      if (prev) f.face([...prev, r, l], trim)
      prev = [l, r]
    }
  }
}

function balustrade(f) {
  const w = f.length
  f.box(0, 2.885, -0.056, w, 2.958, 0.056, red)
  f.box(0, 3.519, -0.068, w, 3.597, 0.068, red)
  f.box(0, 3.597, -0.081, w, 3.629, 0.081, 0xb68272)
  const n = Math.round(w / 0.156)
  for (let i = 1; i < n; i++) {
    const x = (i * w) / n
    let prev
    for (const [y, r] of [
      [2.94, 0.051],
      [3.12, 0.027],
      [3.34, 0.034],
      [3.54, 0.046],
    ]) {
      const a = [x - r, y, 0.033],
        b = [x + r, y, 0.033]
      if (prev) f.face([...prev, b, a], red)
      prev = [a, b]
    }
    f.face(
      [
        [x, 2.95, -0.034],
        [x, 2.95, 0.032],
        [x, 3.54, 0.032],
        [x, 3.54, -0.034],
      ],
      shade,
    )
  }
}

function pier(f) {
  const { box, face } = f
  box(-0.286, -0.42, -0.286, 0.286, 0.94, 0.286, shade)
  box(-0.22, 0.94, -0.22, 0.22, 2.52, 0.22, brick)
  box(-0.276, 2.48, -0.276, 0.276, 2.61, 0.276, 0xad7360)
  const corners = (r, h) => [
    [-r, h, -r],
    [r, h, -r],
    [r, h, r],
    [-r, h, r],
  ]
  const a = corners(0.342, 0.92),
    b = corners(0.223, 1.1)
  for (let j = 0; j < 4; j++) {
    const k = (j + 1) % 4
    face([a[j], a[k], b[k], b[j]], 0xc25b4b)
  }
  for (let i = 0; i < 14; i++)
    panel(f, -0.22, 1.14 + i * 0.092, 0.22, 1.149 + i * 0.092, 0.227, 0xc37f68)
}

function veranda(plan, patch) {
  // Outer edge first; the return is tucked into the walls. Level deck,
  // shallow fall to the eaves on both arms of the canopy.
  function slab(outline, y, heights, body, top, kind) {
    const tris = earcut(outline.flat())
    for (let i = 0; i < tris.length; i += 3) {
      const idx = tris.slice(i, i + 3),
        p = idx.map((j) => outline[j])
      patch(
        p,
        idx.map((j) => heights[j]),
        top,
        kind,
      )
      patch(p, [y, y, y], body)
    }
    for (let i = 0; i < outline.length; i++) {
      const j = (i + 1) % outline.length,
        a = outline[i],
        b = outline[j]
      patch([a, b, b, a], [y, y, heights[j], heights[i]], body)
    }
  }
  const back = [
    [12.22, 14.44],
    [12.22, 3.8],
    [4.94, 3.8],
    [4.94, 1.85],
    [0.12, 1.85],
  ]
  const deck = [
    [0.06, -0.04],
    [15.87, -0.04],
    [15.87, 8.24],
    [15.09, 8.24],
    [15.09, 14.44],
    ...back,
  ]
  slab(
    deck,
    2.6,
    deck.map(() => 2.87),
    0x6b4537,
    0x987766,
    0,
  )
  const roof = [
    [-0.09, -0.25],
    [16.17, -0.25],
    [16.17, 8.47],
    [15.27, 8.47],
    [15.27, 14.59],
    ...back,
  ]
  slab(
    roof,
    6.47,
    [6.66, 6.58, 6.53, 6.56, 6.51, 6.72, 7.05, 7.02, 6.98, 6.94],
    0x77685a,
    0x6c6159,
    5,
  )
  const posts = [
    [0.22, 0.11],
    [2.87, 0.11],
    [5.45, 0.11],
    [8.05, 0.11],
    [10.64, 0.11],
    [13.16, 0.11],
    [15.74, 0.11],
    [15.74, 2.82],
    [15.74, 5.44],
    [15.74, 8.13],
    [14.97, 8.13],
    [14.97, 10.68],
    [14.97, 12],
    [14.97, 14.32],
    [12.42, 14.32],
  ]
  for (let j = 0; j < posts.length; j++) {
    const a = posts[j],
      b = posts[j + 1] || [a[0] - 1, a[1]]
    const f = plan(a, b),
      { box } = f
    if (j !== 10 && j !== posts.length - 1) pier(f)
    box(-0.073, 2.85, -0.073, 0.073, 6.36, 0.073, trim)
    box(-0.092, 5.72, -0.092, 0.092, 5.83, 0.092, 0xd5cbb6)
    box(-0.098, 2.855, -0.098, 0.098, 3.62, 0.098, j === 13 ? red : 0xd5cbb6)
    if (j === posts.length - 1) break
    fretwork(f)
    if (j !== posts.length - 2) balustrade(f)
    box(0, 2.56, -0.14, f.length, 2.81, 0.151, j === 13 ? red : 0x6b483e)
  }
  // Lighter joists are visible through the open bays below the deck.
  const front = plan([14.97, 8.13], [14.97, 14.32])
  for (let i = 0; i < 12; i++)
    front.box(i * 0.51, 2.51, -2.63, i * 0.51 + 0.063, 2.606, -0.15, 0x815842)
  // The north end has bare props under the exposed header, not stairs or
  // a solid infill wall. White leader at the corner and a dark one outside.
  const end = plan([14.97, 14.32], [12.35, 14.32])
  for (const a of [0.58, 2.39]) end.box(a - 0.056, -0.42, -0.055, a + 0.056, 2.58, 0.055, 0xc3a374)
  end.box(-0.129, 0.12, 0.112, -0.063, 6.44, 0.179, 0x615044)
  end.box(2.554, 0.24, 0.13, 2.628, 6.56, 0.213, trim)
  end.box(0.5, 2.46, -0.085, 2.5, 2.58, 0.083, 0xb49065)
  // Separate lower roof in the northwest reentrant.
  slab(
    [
      [0.08, 11.81],
      [3.86, 11.81],
      [3.86, 14.84],
      [0.08, 14.84],
    ],
    6.55,
    [6.96, 6.96, 6.68, 6.68],
    shade,
    slate,
    5,
  )
  const rear = plan([3.85, 14.7], [0, 14.7])
  for (const a of [0.18, 3.59]) {
    rear.box(a - 0.18, -0.42, -0.18, a + 0.18, 2.87, 0.18, brick)
    rear.box(a - 0.075, 2.87, -0.075, a + 0.075, 6.56, 0.075, trim)
  }
  rear.box(0, 2.61, -2.91, 3.79, 2.87, 0.14, shade)
}

export function draw(m, spec) {
  const [a, b] = spec.ring,
    w = (Math.hypot(b[0] - a[0], b[1] - a[1]) * TILE) / 4096
  const u = (b[0] - a[0]) / w,
    v = (b[1] - a[1]) / w
  const grid = ([x, d]) => [a[0] + u * x + v * d, a[1] + v * x - u * d]
  const plan = (l, r) => rowFrame(m, grid(l), grid(r), -0.68)
  const base = plan([0, 0], [1, 0])
  const patch = (points, levels, color, kind = 0) =>
    base.face(
      points.map(([x, d], i) => [x, levels[i], -d]),
      color,
      kind,
    )
  walls.forEach((p, i) => {
    const f = plan(p, walls[(i + 1) % walls.length])
    elevation(f, i)
    // Keep the continuous mouldings but omit conjectural rear brackets.
    if (i >= 4 && i <= 11) cornice(f)
  })
  crown(plan, patch)
  veranda(plan, patch)
  // The lawn meets the east veranda in the broad view. Keep the open
  // undercroft and the paved north end; stop short of the street walks.
  const turf = [[15.74, 0], [26, 0], [26, 13.98], [14.97, 13.98], [14.97, 8.13], [15.74, 8.13]]
  const levels = [0, -0.12, -0.12, 0, 0, 0]
  for (const ids of [[0, 1, 2, 5], [5, 2, 3, 4]])
    patch(ids.map((i) => turf[i]), ids.map((i) => levels[i]), 0x818f50, -1)
}
