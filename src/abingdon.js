import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'
import { wallPlan } from './facades.js'
import { lettering } from './lettering.js'

// Hudson faces out along local +z. All dimensions are metres above the sidewalk.
const unit = TILE / 4096,
  grade = -0.68
const stone = 0xd9cbb4,
  trim = 0xeee2cd,
  shade = 0xa1988b,
  sash = 0xf1ede1,
  iron = 0x27292d

function panel(f, l, y, r, h, z, color, kind = 0) {
  f.face(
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

// One blank masonry profile for all strips, including short returns. Its
// 3.3 m pitch controls the brick bond; the mesh supplies every aperture.
const bond = wallPlan(15.49, 22.42, 1, 15.49, 7, 1900, 'blank')
function wall(m, a, b, light) {
  const f = rowFrame(m, a, b, grade)
  function brick(l, y, r, h) {
    const at = (x, t) =>
      m.vertex(
        unit * (a[0] + ((b[0] - a[0]) * x) / f.length),
        t + grade,
        unit * (a[1] + ((b[1] - a[1]) * x) / f.length),
        0xeb9c81,
        2 + light,
        bond.code,
        x / 2.45,
      )
    m.quad(at(l, y), at(r, y), at(r, h), at(l, h))
  }
  return { ...f, brick }
}

// Fill the wall between openings, not behind them. The half-round cutouts
// are completed within the rectangular heads by arch().
function course(f, centers, radius, y, h, draw) {
  let from = 0
  for (let i = 0; i <= centers.length; i++) {
    const x = centers[i],
      end = i === centers.length ? f.length : x - radius
    f.brick(from, y, end, h)
    if (i === centers.length) break
    draw(x, i)
    from = x + radius
  }
}

function jambs(f, x, radius, y, h, z, open = false) {
  const l = x - radius,
    r = x + radius
  for (const side of [l, r])
    f.face(
      [
        [side, y, 0],
        [side, h, 0],
        [side, h, z],
        [side, y, z],
      ],
      shade,
      0,
      0.72,
    )
  f.face(
    [
      [l, y, 0],
      [r, y, 0],
      [r, y, z],
      [l, y, z],
    ],
    stone,
  )
  if (!open)
    f.face(
      [
        [l, h, 0],
        [r, h, 0],
        [r, h, z],
        [l, h, z],
      ],
      shade,
      0,
      0.56,
    )
}

function window(f, x, y, h, lit, front, archTop = false, attic = false) {
  const l = x - 0.53,
    r = x + 0.53,
    mid = (y + h) / 2,
    z = -0.17
  jambs(f, x, 0.53, y, h, z, archTop)
  panel(f, l, y, r, h, z, sash)
  panel(
    f,
    l + 0.07,
    y + 0.07,
    r - 0.07,
    mid - 0.035,
    z + 0.01,
    lit ? 0x927553 : 0x44515a,
    lit ? 9.25 : 9.375,
  )
  panel(
    f,
    l + 0.07,
    mid + 0.035,
    r - 0.07,
    h - 0.07,
    z + 0.01,
    lit ? 0xc4a477 : 0x778b95,
    lit ? 9.25 : 9.375,
  )
  if (!front) {
    for (const u of [x - 0.154, x + 0.154])
      panel(f, u - 0.014, y + 0.04, u + 0.014, h - 0.04, -0.14, sash)
    panel(f, l - 0.09, y - 0.11, r + 0.09, y, 0.04, stone)
    panel(f, l - 0.11, h, r + 0.11, h + 0.2, 0.04, stone)
    return
  }
  for (const u of [x - 0.154, x + 0.154])
    panel(f, u - 0.013, y + 0.04, u + 0.013, h - 0.04, -0.138, sash)
  for (const t of [(y + mid) / 2, (mid + h) / 2])
    panel(f, l + 0.04, t - 0.013, r - 0.04, t + 0.013, -0.13, sash)
  f.box(l - 0.1, y - 0.14, -0.02, r + 0.1, y, 0.16, trim)
  if (archTop) {
    arch(f, x, h, 0.53, z, false)
    for (const u of [l + 0.09, r - 0.09])
      f.box(u - 0.07, y - 0.28, 0, u + 0.07, y - 0.14, 0.09, stone)
  } else if (attic) f.box(l - 0.14, h, -0.01, r + 0.14, h + 0.25, 0.1, stone)
  else {
    // Five stones fan out around a taller keystone.
    for (let i = -2; i <= 2; i++) {
      const at = (j, top) => [
        x + j * (top ? 0.285 : 0.213),
        h + (top ? (i ? 0.36 : 0.46) : 0),
        i ? 0.075 : 0.11,
      ]
      f.face(
        [at(i - 0.5, false), at(i + 0.5, false), at(i + 0.5, true), at(i - 0.5, true)],
        i % 2 ? stone : trim,
      )
    }
  }
}

function arch(f, x, spring, radius, z, entry) {
  const at = (i, r, d) => [
    x + Math.cos((i * Math.PI) / 12) * r,
    spring + Math.sin((i * Math.PI) / 12) * r,
    d,
  ]
  const frame = entry ? iron : sash,
    outer = radius + 0.19
  for (let i = 0; i < 12; i++) {
    const band = (a, b, near, far, color) =>
      f.face([at(i, a, near), at(i + 1, a, near), at(i + 1, b, far), at(i, b, far)], color)
    const corner = [x + (i < 6 ? radius : -radius), spring + radius, 0]
    f.face([corner, at(i, radius, 0), at(i + 1, radius, 0)], entry ? stone : 0x995441)
    band(radius, radius, z, 0.065, shade)
    band(radius, outer, 0.065, 0.13, i % 2 ? stone : trim)
    band(outer, outer, 0.13, 0, shade)
    band(radius - 0.07, radius, z, z, frame)
    f.face([[x, spring, z], at(i, radius - 0.07, z), at(i + 1, radius - 0.07, z)], 0x3e4951, 9.375)
    if (entry || i === 3 || i === 8) {
      const spoke = entry ? i : i === 3 ? 3.4 : 8.4
      f.face(
        [
          at(spoke, 0.13, z + 0.02),
          at(spoke, radius, z + 0.02),
          at(spoke + 0.22, radius, z + 0.02),
          at(spoke + 0.65, 0.13, z + 0.02),
        ],
        frame,
      )
    }
    band(0.122, 0.149, z + 0.025, z + 0.025, frame)
  }
  panel(f, x - radius, spring - 0.04, x + radius, spring + 0.04, z + 0.03, frame)
  if (!entry) {
    f.face(
      [
        [x - 0.09, spring + 0.48, 0.15],
        [x + 0.09, spring + 0.48, 0.15],
        [x + 0.14, spring + 0.88, 0.15],
        [x - 0.14, spring + 0.88, 0.15],
      ],
      trim,
    )
  }
}

// Each consecutive pair in the profile is a frustum; use the same section
// for the shafts, the small turned rail and the lantern.
function turned(f, x, z, profile, n, color, kind = 0) {
  const at = (i, [y, r]) => [
    x + r * Math.cos((i * 2 * Math.PI) / n),
    y,
    z + r * Math.sin((i * 2 * Math.PI) / n),
  ]
  for (let i = 0; i < n; i++) {
    const light = 0.84 + 0.16 * Math.sin(((i + 1.5) * 2 * Math.PI) / n)
    for (let j = 1; j < profile.length; j++) {
      const lo = profile[j - 1],
        hi = profile[j]
      f.face([at(i, lo), at(i + 1, lo), at(i + 1, hi), at(i, hi)], color, kind, light)
    }
  }
}

function portico(f, x) {
  const { box } = f
  const slab = (r, y, h, d, c) => box(x - r, y, -0.015, x + r, h, d, c)
  slab(2.13, -0.12, 0.14, 1.91, shade)
  slab(1.59, 0.14, 0.28, 1.36, stone)
  slab(1.59, 0.28, 0.42, 1.03, stone)
  const spring = 3.06,
    back = -0.48
  jambs(f, x, 1.18, 0.42, spring, back, true)
  arch(f, x, spring, 1.18, back, true)
  panel(f, x - 1.79, 4.24, x + 1.79, 4.57, 0.017, stone)
  panel(f, x - 1.79, 0.42, x - 1.18, 4.24, 0.017, stone)
  panel(f, x + 1.18, 0.42, x + 1.79, 4.24, 0.017, stone)
  panel(f, x - 1.18, 0.42, x + 1.18, spring, back, iron)
  for (const side of [-1, 1]) {
    const u = x + side * 1.79
    box(u - 0.36, 0.14, 1.08, u + 0.36, 0.55, 1.8, stone)
    turned(
      f,
      u,
      1.44,
      [
        [0.55, 0.33],
        [0.64, 0.35],
        [0.7, 0.27],
        [0.76, 0.29],
        [0.81, 0.265],
        [4.23, 0.235],
        [4.31, 0.3],
        [4.42, 0.32],
      ],
      12,
      0xd4cabd,
    )
    box(u - 0.39, 4.42, 1.05, u + 0.39, 4.54, 1.83, trim)
    for (const offset of [-0.25, 0.25]) {
      const pt = (i, r, d) => [
        u + offset + Math.cos((i * Math.PI) / 5) * r,
        4.34 + Math.sin((i * Math.PI) / 5) * r,
        d,
      ]
      for (let i = 0; i < 10; i++) {
        f.face([pt(i, 0, 1.81), pt(i, 0.125, 1.81), pt(i + 1, 0.125, 1.81)], shade)
        f.face(
          [pt(i, 0.075, 1.83), pt(i, 0.13, 1.83), pt(i + 1, 0.13, 1.83), pt(i + 1, 0.075, 1.83)],
          trim,
        )
      }
    }
    const rim = x + side * 1.275
    box(rim - 0.095, 0.42, -0.01, rim + 0.095, spring, 0.13, stone)
    box(rim - 0.14, spring - 0.11, -0.01, rim + 0.14, spring + 0.07, 0.16, trim)
    // Narrow sidelights flanking a central glazed grille.
    for (const [a, b] of [
      [0.02, 0.47],
      [0.68, 1.07],
    ]) {
      const t = x + (side * (a + b)) / 2
      panel(f, t - (b - a) / 2, 0.7, t + (b - a) / 2, 2.84, -0.45, 0x786d59, 9.25)
      for (const j of [-1, 0, 1]) {
        const q = t + j * 0.127
        panel(f, q - 0.014, 0.67, q + 0.014, 2.9, -0.43, iron)
        for (const y of [0.78, 1.76, 2.76])
          f.face(
            [
              [q, y - 0.13, -0.41],
              [q + 0.058, y, -0.41],
              [q, y + 0.13, -0.41],
              [q - 0.058, y, -0.41],
            ],
            iron,
          )
      }
    }
    const pot = x + side * 1.24
    box(pot - 0.24, 0.14, 1.04, pot + 0.24, 0.81, 1.53, iron)
    box(pot - 0.28, 0.76, 1, pot + 0.28, 0.84, 1.57, 0x424039)
    for (const i of [-1, 0, 1])
      turned(
        f,
        pot + i * 0.15,
        1.32 - Math.abs(i) * 0.09,
        [
          [0.84, 0.09],
          [1.04, 0.22],
          [1.26 - 0.09 * Math.abs(i), 0.01],
        ],
        6,
        i ? 0x376048 : 0x507358,
      )
    box(u - 0.24, 5.32, 1.19, u + 0.24, 6.26, 1.67, stone)
    box(u - 0.28, 6.22, 1.15, u + 0.28, 6.32, 1.71, trim)
    box(u - 0.12, 6.07, 0, u + 0.12, 6.22, 1.2, stone)
    for (let i = 0; i < 5; i++)
      box(u - 0.05, 5.36, 0.1 + i * 0.24, u + 0.05, 6.08, 0.2 + i * 0.24, stone)
  }
  slab(2.12, 4.54, 4.66, 1.82, trim)
  slab(2.06, 4.66, 5.06, 1.74, 0xb9ac98)
  slab(2.19, 5.06, 5.19, 1.84, stone)
  slab(2.3, 5.19, 5.36, 1.94, trim)
  panel(f, x - 1.45, 4.7, x + 1.45, 5.02, 1.76, stone)
  lettering(f, 'LAURA SPELMAN HALL', x, 4.765, 1.78, 2.74, 0.19, 0x655c4e, 0.72, 0)
  for (let i = -2.5; i <= 2.5; i++)
    box(x + i * 0.69 - 0.12, 4.99, 1.74, x + i * 0.69 + 0.12, 5.19, 1.92, trim)
  slab(1.56, 5.36, 5.51, 1.59, stone)
  box(x - 1.56, 6.07, 1.29, x + 1.56, 6.23, 1.59, trim)
  for (let i = -5; i <= 5; i++)
    turned(
      f,
      x + i * 0.272,
      1.44,
      [
        [5.51, 0.11],
        [5.6, 0.063],
        [5.76, 0.105],
        [5.99, 0.047],
        [6.07, 0.1],
      ],
      5,
      trim,
    )
  box(x - 0.021, 4.14, 0.81, x + 0.021, 4.55, 0.852, iron)
  turned(
    f,
    x,
    0.83,
    [
      [3.4, 0.18],
      [3.96, 0.225],
    ],
    6,
    0xffdb97,
    9,
  )
  turned(
    f,
    x,
    0.83,
    [
      [3.29, 0.015],
      [3.41, 0.21],
    ],
    6,
    iron,
  )
  turned(
    f,
    x,
    0.83,
    [
      [3.94, 0.26],
      [4.16, 0.026],
    ],
    6,
    iron,
  )
  for (let i = 0; i < 6; i++) {
    const u = x + Math.cos((i * Math.PI) / 3) * 0.205,
      d = 0.83 + Math.sin((i * Math.PI) / 3) * 0.205
    box(u - 0.018, 3.39, d - 0.018, u + 0.018, 3.98, d + 0.018, iron)
  }
}

function hudson(f, centers) {
  const mid = f.length / 2
  // Ground storey: four tall lights; the two inner bays give way to the hall.
  const a = mid - 1.18,
    b = mid + 1.18
  panel(f, a, -0.65, b, 0.42, 0, stone)
  f.brick(a, 4.24, b, 5.28)
  for (const [l, r, start] of [
    [0, a, 0],
    [b, f.length, 4],
  ]) {
    let prev = l
    for (const x of centers.slice(start, start + 2)) {
      panel(f, prev, -0.65, x - 0.53, 1.56, 0, stone)
      panel(f, x - 0.53, -0.65, x + 0.53, 0.34, 0, stone)
      panel(f, x - 0.53, 1.09, x + 0.53, 1.56, 0, stone)
      jambs(f, x, 0.53, 0.34, 1.09, -0.2)
      panel(f, x - 0.53, 0.34, x + 0.53, 1.09, -0.2, 0x354148, 9.375)
      for (let i = -4; i <= 4; i++) {
        const u = x + i * 0.11
        panel(f, u - 0.014, 0.32, u + 0.014, 1.11, 0.02, iron)
      }
      for (const t of [0.48, 0.96]) panel(f, x - 0.55, t, x + 0.55, t + 0.033, 0.04, iron)
      f.brick(prev, 1.56, x - 0.53, 5.28)
      f.brick(x - 0.53, 1.56, x + 0.53, 2.34)
      f.brick(x - 0.53, 5.14, x + 0.53, 5.28)
      window(f, x, 2.34, 4.61, start === 4 && x === centers[4], true, true)
      prev = x + 0.53
    }
    panel(f, prev, -0.65, r, 1.56, 0, stone)
    f.brick(prev, 1.56, r, 5.28)
    const [one, two] = centers.slice(start, start + 2)
    for (const [left, right] of [
      [l, one - 0.53],
      [one + 0.53, two - 0.53],
      [two + 0.53, r],
    ])
      f.box(left, 4.54, -0.01, right, 4.65, 0.045, stone)
  }
  portico(f, mid)
}

function cornice(f, front) {
  const { length: w, box } = f
  for (const [y, h, d, c] of [
    [5.96, 6.05, 0.1, shade],
    [6.05, 6.21, 0.21, trim],
    [19.03, 19.24, 0.26, stone],
    [19.24, 19.38, 0.34, trim],
    [22.1, 22.24, 0.11, stone],
    [22.24, 22.42, 0.25, trim],
    [22.42, 23.27, 0.18, shade],
    [23.27, 23.49, 0.69, trim],
    [23.49, 23.85, 0.47, stone],
    [23.85, 24.05, 0.62, trim],
    [24.88, 24.96, 0.08, shade],
  ]) {
    box(0, y, -0.02, w, h, d, c)
    if (front) {
      // Join the projecting ends at the skew corner. The outside point
      // follows the angle bisector of the Hudson and 12th Street normals.
      const corner = (t) => [
        [w, t, 0],
        [w, t, d],
        [w + 1.11 * d, t, d],
        [w + 0.994 * d, t, -0.107 * d],
      ]
      const top = corner(h),
        low = corner(y)
      f.face(low, c, 0, 0.58)
      f.face(top, c)
      for (const i of [1, 2]) f.face([low[i], low[i + 1], top[i + 1], top[i]], c)
    }
  }
  const count = Math.round(w / 0.75)
  for (let i = 0; i < count; i++) {
    const x = ((i + 0.5) * w) / count
    box(x - 0.19, 22.76, 0.18, x + 0.19, 23.27, 0.57, trim)
    if (front) {
      box(x - 0.1, 18.84, 0, x + 0.1, 19.03, 0.16, stone)
      for (const dx of [-0.24, 0, 0.24])
        panel(f, x + dx - 0.065, 22.45, x + dx + 0.065, 22.61, 0.22, trim)
    }
  }
  for (let i = 0; i < 56; i++) {
    const y = 1.56 + i * 0.366,
      size = i % 2 ? 0.49 : 0.72
    for (const l of [0, w - size]) panel(f, l, y, l + size, y + 0.345, 0.06, stone)
  }
}

function elevation(f, index, profile) {
  const front = index === 0,
    w = f.length,
    count = index === 1 ? 18 : 7
  const centers = front
    ? profile.centers
    : Array.from({ length: count }, (_, i) => ((i + 0.5) * w) / count)
  if (front) hudson(f, centers)
  else {
    panel(f, 0, -0.65, w, 1.56, 0, stone)
    for (const x of centers) {
      panel(f, x - 0.51, 0.38, x + 0.51, 1.08, 0.02, 0x363d42)
      for (let i = -3; i <= 3; i++) {
        const u = x + i * 0.13
        panel(f, u - 0.015, 0.38, u + 0.015, 1.08, 0.04, iron)
      }
    }
    f.brick(0, 1.56, w, 2.34)
    course(f, centers, 0.53, 2.34, 4.98, (x, j) => window(f, x, 2.34, 4.98, j % 5 === 2, false))
  }
  let prev = front ? 5.28 : 4.98
  for (const [i, [y, h]] of profile.upper.entries()) {
    f.brick(0, prev, w, y)
    course(f, centers, 0.53, y, h, (x, j) => {
      const lit = (j * 5 + i * 3 + index) % 11 < 3
      window(f, x, y, h, lit, front, false, i === 4)
    })
    prev = h
  }
  f.brick(0, prev, w, 24.96)
  // Inside parapet rises above both low deck levels.
  panel(f, 0, 22.6, w, 24.96, -0.25, shade)
  f.face(
    [
      [0, 24.96, 0],
      [w, 24.96, 0],
      [w, 24.96, -0.25],
      [0, 24.96, -0.25],
    ],
    stone,
  )
  if (front || index === 2) {
    const x = front ? 0 : w
    f.face(
      [
        [x, 22.65, 0],
        [x, 22.65, -0.25],
        [x, 24.96, -0.25],
        [x, 24.96, 0],
      ],
      shade,
    )
  }
  if (index < 2) cornice(f, front)
}

function returns(f, index, upper) {
  const w = f.length
  f.brick(0, -0.65, w, 23.75)
  // Court-facing runs only; don't put windows on a common wall.
  if (![4, 5, 6, 10, 11, 12, 18, 19, 20].includes(index)) return
  const bays = Math.floor(w / 2.3)
  for (let i = 0; i < bays; i++) {
    const x = ((i + 0.5) * w) / bays
    for (const [y, h] of upper) {
      panel(f, x - 0.49, y, x + 0.49, h, 0.021, shade)
      panel(f, x - 0.43, y + 0.06, x + 0.43, h - 0.06, 0.034, 0x46525c, 9.375)
      panel(f, x - 0.45, (y + h) / 2, x + 0.45, (y + h) / 2 + 0.05, 0.05, stone)
    }
  }
}

function roof(m, ring) {
  const [a, b, c, d] = ring
  function cap(points, h) {
    const ids = points.map(([x, z]) => m.vertex(x * unit, grade + h, z * unit, 0x938979, 1, 5))
    for (const i of earcut(points.flat())) m.indices.push(ids[i])
  }
  // Split the narrow, lower north deck where it crosses the oblique Hudson edge.
  const z = b[1] + 5.85 / unit
  const east = [b[0] + ((a[0] - b[0]) * (z - b[1])) / (a[1] - b[1]), z],
    west = [d[0], z]
  cap([east, b, c, west], 22.65)
  cap([a, east, west, ...ring.slice(3)], 23.75)
  const rise = rowFrame(m, east, west, grade)
  panel(rise, 0, 22.65, rise.length, 23.75, 0, shade)

  // West and south in metres from the intersection. Follow the two broad
  // fingers of the middle block; keep the mapped light wells open to the sky.
  function tier(path, y, h, penthouse = false) {
    const points = path.map(([x, z]) => [b[0] - x / unit, b[1] + z / unit])
    cap(points, h)
    for (let i = 0; i < points.length; i++) {
      const f = rowFrame(m, points[i], points[(i + 1) % points.length], grade)
      const w = f.length
      panel(f, 0, y, w, h, 0, penthouse ? 0x80786c : 0x746b5e)
      panel(f, 0, h - 0.13, w, h, 0.025, 0xb6b2a9)
      if (!penthouse || i > 2) continue
      const n = Math.floor(w / 1.55)
      for (let j = 0; j < n; j++) {
        const x = ((j + 0.5) * w) / n
        panel(
          f,
          x - 0.64,
          24.25,
          x + 0.64,
          26.33,
          0.04,
          j % 7 === 4 ? 0x99815d : 0x536473,
          j % 7 === 4 ? 9.25 : 9.375,
        )
      }
    }
  }
  tier(
    [
      [8.35, 7.42],
      [8.35, 1.66],
      [39.7, 1.66],
      [39.7, 7.42],
      [32.85, 7.42],
      [32.85, 16.35],
      [25.68, 16.35],
      [25.68, 11.48],
      [21.34, 11.48],
      [21.34, 15.5],
      [14.04, 15.5],
      [14.04, 7.42],
    ],
    22.65,
    26.81,
    true,
  )
  tier(
    [
      [21.25, 11.31],
      [21.25, 7.72],
      [28.68, 7.72],
      [28.68, 11.31],
    ],
    26.81,
    29.73,
  )
  tier(
    [
      [30, 12.86],
      [30, 8],
      [32, 8],
      [32, 12.86],
    ],
    26.81,
    29.75,
  )
  tier(
    [
      [22.32, 7.72],
      [22.32, 4.25],
      [25.94, 4.25],
      [25.94, 7.72],
    ],
    26.81,
    29.23,
  )
}

export function draw(m, { ring, front }) {
  for (let i = 0; i < ring.length; i++) {
    const f = wall(m, ring[i], ring[(i + 1) % ring.length], i === 0 ? 1 : i === 1 ? 0.89 : 0.78)
    if (i < 3) elevation(f, i, front)
    else returns(f, i, front.upper)
  }
  roof(m, ring)
}
