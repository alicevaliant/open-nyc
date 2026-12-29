import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

const white = 0xfff9ed,
  clapboard = 0xf1eee5,
  shadow = 0xada69e,
  iron = 0x28262a,
  slate = 0x514947,
  edge = 0x423c3b,
  stone = 0x958374

// The two eaves follow the taper of the map part. The scan profile runs
// perpendicular to the street, not along the slightly skewed party walls.
function shell(f, { ring, fit }) {
  const { face, box, length: w } = f
  const [a, b, c, d] = ring,
    scale = TILE / 4096
  const u = ((b[0] - a[0]) * scale) / w,
    v = ((b[1] - a[1]) * scale) / w
  function project(p) {
    const x = (p[0] - a[0]) * scale,
      z = (p[1] - a[1]) * scale
    return [u * x + v * z, u * z - v * x]
  }
  const [l, L] = project(d),
    [r, R] = project(c)
  const { profile } = fit
  const end = profile.at(-1)[0]
  let prev
  for (const [t, h] of profile) {
    const s = t / end,
      left = [l * s, h, L * s],
      right = [w + (r - w) * s, h, R * s]
    const foot = ([x, , z]) => [x, -0.62, z]
    if (prev) {
      const [p, q] = prev
      face([p, q, right, left], slate, 5)
      face([foot(left), foot(p), p, left], 0x98705d, 0, 0.82)
      face([foot(q), foot(right), right, q], 0x98705d, 0, 0.86)
    }
    prev = [left, right]
  }
  const [p, q] = prev
  face([[r, -0.62, R], [l, -0.62, L], p, q], 0xc3b7a5)
  // Shared line of the flues against the party wall.
  box(w - 0.58, 10.4, -5.9, w - 0.09, 12.76, -4.9, 0x864738)
  box(w - 0.63, 12.72, -5.96, w - 0.05, 12.87, -4.84, 0x734737)
  for (const x of fit.dormers) dormer(f, x)
}

function sash(f, x, y, width, h, z, lit = false) {
  const { box } = f,
    l = x - width / 2,
    r = x + width / 2,
    top = y + h
  box(l, y, z - 0.18, r, top, z - 0.14, lit ? 0xc5a270 : 0x415366, lit ? 9.25 : 9.375)
  for (const side of [l - 0.066, r - 0.006])
    box(side, y - 0.05, z - 0.19, side + 0.072, top + 0.05, z + 0.034, white)
  for (const level of [y, top])
    box(l - 0.103, level - 0.062, z - 0.16, r + 0.103, level + 0.027, z + 0.096, white)
  for (const j of [1, 2])
    box(
      l + (j * width) / 3 - 0.014,
      y,
      z - 0.139,
      l + (j * width) / 3 + 0.014,
      top,
      z - 0.103,
      white,
    )
  for (const j of [1, 2, 3, 4, 5]) {
    const a = y + (h * j) / 6,
      b = j === 3 ? 0.033 : 0.012
    box(l, a - b, z - 0.123, r, a + b, z - 0.088, white)
  }
}

function dormer(f, x) {
  const { box, face } = f
  for (const s of [-1, 1]) {
    const a = x + s * 0.69,
      b = x + s * 0.82
    face(
      [
        [a, 8.62, 0.26],
        [a, 10.37, 0.26],
        [a, 10.37, -2.3],
      ],
      clapboard,
      0,
      0.77,
    )
    face(
      [
        [b, 10.49, 0.4],
        [x, 10.67, 0.4],
        [x, 10.67, -2.38],
        [b, 10.49, -2.38],
      ],
      edge,
      5,
    )
    face(
      [
        [b, 10.49, 0.4],
        [x, 10.67, 0.4],
        [x, 10.59, 0.4],
        [b, 10.41, 0.4],
      ],
      white,
    )
    box(Math.min(x + s * 0.44, a), 8.63, 0.085, Math.max(x + s * 0.44, a), 10.29, 0.268, clapboard)
    box(a - 0.055, 8.65, 0.23, a + 0.055, 10.3, 0.32, white)
  }
  face(
    [
      [x - 0.82, 10.41, 0.39],
      [x, 10.59, 0.39],
      [x + 0.82, 10.41, 0.39],
    ],
    white,
  )
  box(x - 0.78, 10.19, 0.12, x + 0.78, 10.42, 0.37, white)
  sash(f, x, 8.79, 0.83, 1.42, 0.287)
}

function front(f) {
  const { box, face, length: w } = f
  function siding(l, r, y, h) {
    face(
      [
        [l, y, 0],
        [r, y, 0],
        [r, h, 0],
        [l, h, 0],
      ],
      clapboard,
    )
    for (let i = Math.ceil(y / 0.146); i * 0.146 < h - 0.01; i++) {
      const a = i * 0.146
      face(
        [
          [l, a, 0.006],
          [r, a, 0.006],
          [r, a + 0.021, 0.006],
          [l, a + 0.021, 0.006],
        ],
        0xd6d2ca,
      )
    }
  }
  box(0, -0.64, -0.32, w, 1.23, 0, 0x654f43)
  for (const upper of [false, true]) {
    const y = upper ? 5.44 : 1.41,
      h = upper ? 7.15 : 3.96
    siding(0, w, upper ? 4.44 : 1.23, y)
    siding(0, w, h, upper ? 8.78 : 4.44)
    let start = 0
    const centers = upper ? [1.06, 3.43, 5.72] : [1.13, 3.56, 6.06]
    for (const [i, x] of centers.entries()) {
      const door = !upper && i === 2,
        width = door ? 1.32 : upper ? 0.825 : 1.07
      const l = x - width / 2,
        r = x + width / 2
      siding(start, l, y, h)
      start = r
      if (!door) {
        sash(f, x, y, width, h - y, 0, i === (upper ? 1 : 0))
        continue
      }
      box(l, y, -0.3, r, h, -0.23, 0xc6bdac)
      box(l + 0.19, y, -0.24, r - 0.19, h - 0.38, -0.205, white)
      box(l + 0.32, y + 0.84, -0.2, r - 0.32, h - 0.65, -0.183, 0x2f3840, 9.375)
      for (const a of [l, r]) box(a - 0.09, y, -0.27, a + 0.09, h, 0.12, white)
      for (let j = 0; j < 4; j++)
        box(
          l + 0.04 + j * 0.32,
          h - 0.31,
          -0.23,
          l + 0.308 + j * 0.32,
          h - 0.055,
          -0.18,
          0x383533,
          9.25,
        )
      box(l - 0.12, h, -0.24, r + 0.12, h + 0.12, 0.15, white)
      box(l + 0.245, y + 0.86, -0.19, l + 0.308, y + 0.92, -0.12, 0xb98b49)
    }
    siding(start, w, y, h)
  }
  for (const [y, z] of [
    [7.94, 0.14],
    [8.18, 0.24],
    [8.35, 0.39],
    [8.5, 0.55],
  ])
    box(0, y, -0.01, w, 8.78, z, white)
  for (let j = 0; j < 23; j++)
    box(0.11 + j * 0.317, 8.21, 0.23, 0.24 + j * 0.317, 8.38, 0.37, clapboard)
  box(0, 8.735, 0.54, w, 8.8, 0.574, slate)
}

// Fine cast iron reads as a lace silhouette against the clapboards.
// Cut out the spaces between uprights rather than painting on a band.
function porch(f, canopy) {
  const { box, face, length: w } = f
  const z = 2.04,
    deck = 1.405,
    step = 0.27,
    rail = deck + 0.88
  box(0, deck - 0.23, 0, w, deck, z, edge)
  box(0, deck - 0.08, z, w, deck, z + 0.04, stone)
  box(0, canopy - 0.19, 0, w, canopy, z + 0.19, white)
  box(0, canopy - 0.225, z + 0.11, w, canopy - 0.17, z + 0.21, shadow)
  box(0, canopy - 0.38, 0, w, canopy - 0.225, z + 0.09, white)
  for (let i = 0; i < 51; i++)
    box(
      0.04 + i * 0.144,
      canopy - 0.33,
      z + 0.087,
      0.098 + i * 0.144,
      canopy - 0.23,
      z + 0.116,
      0x716961,
    )
  // Thin flat stock in the front plane. A scroll grows out of each post.
  function bar(x, y, X, Y, b, d = z + 0.016) {
    const t = b / Math.hypot(X - x, Y - y),
      u = (Y - y) * t,
      v = (x - X) * t
    face(
      [
        [x + u, y + v, d],
        [X + u, Y + v, d],
        [X - u, Y - v, d],
        [x - u, y - v, d],
      ],
      iron,
    )
  }
  function arch(x, y, r, depth) {
    let a = x - r,
      h = y
    for (let i = 1; i <= 6; i++) {
      const angle = (Math.PI * i) / 6,
        b = x - Math.cos(angle) * r,
        k = y + Math.sin(angle) * r
      bar(a, h, b, k, 0.014, depth)
      a = b
      h = k
    }
  }
  const posts = [0.125, 2.34, 4.88, w - 0.135],
    high = canopy - 0.38
  for (const [i, x] of posts.entries()) {
    box(x - 0.068, -0.08, z - 0.097, x + 0.068, deck, z, edge)
    box(x - 0.13, deck, z - 0.134, x + 0.13, deck + 0.18, z + 0.05, iron)
    for (const a of [x - 0.106, x + 0.106])
      box(a - 0.019, deck, z - 0.095, a + 0.019, high, z + 0.047, iron)
    for (let j = 0; j < 14; j++) {
      const y = deck + 0.16 + j * 0.21
      bar(x - 0.095, y, x + 0.095, y + 0.21, 0.016)
      bar(x + 0.095, y, x - 0.095, y + 0.21, 0.016)
    }
    if (!i) continue
    const prev = posts[i - 1],
      width = x - prev
    box(prev, high - 0.071, z - 0.13, x, high, z + 0.067, iron)
    for (let j = 0; j < 12; j++)
      arch(prev + ((j + 0.5) * width) / 12, high - 0.163, width / 24, z + 0.04)
    bar(prev, high - 0.16, x, high - 0.16, 0.022)
    for (const [a, dir] of [
      [prev + 0.1, 1],
      [x - 0.1, -1],
    ]) {
      for (let j = 1; j <= 9; j++) {
        const t = j / 9,
          b = a + dir * 0.61 * t * t,
          y = high - 0.16 - 0.69 * (1 - t) ** 2
        bar(b, y, b, high - 0.15, 0.012)
        bar(
          a + dir * 0.61 * (t - 1 / 9) ** 2,
          high - 0.16 - 0.69 * (1 - t + 1 / 9) ** 2,
          b,
          y,
          0.029,
        )
      }
    }
    if (i === 3) continue
    for (const h of [deck + 0.1, rail]) box(prev, h, z - 0.069, x, h + 0.05, z + 0.033, iron)
    for (let j = 0; j < 10; j++) {
      const a = prev + (j * width) / 10
      box(a - 0.014, deck + 0.1, z - 0.041, a + 0.014, rail, z + 0.03, iron)
      arch(a + width / 20, rail - 0.111, width / 20, z + 0.012)
      bar(a - 0.061, deck + 0.244, a, deck + 0.103, 0.016)
      bar(a + 0.061, deck + 0.244, a, deck + 0.103, 0.016)
    }
  }
  const l = 5.15,
    r = w - 0.25
  for (let i = 0; i < 8; i++) {
    const y = deck * (1 - i / 8),
      d = z + i * step
    box(l, -0.06, d, r, y, d + step, 0x785344)
    box(l - 0.047, y - 0.054, d, r + 0.047, y, d + step + 0.03, 0xb39681)
    for (const a of [l, r]) {
      box(a - 0.025, y, d, a + 0.025, y + 0.84, d + 0.047, iron)
      for (const side of [-0.026, 0.026]) {
        const p = a + side,
          h = y + 0.87,
          t = h - deck / 8
        face(
          [
            [p, h, d],
            [p, t, d + step],
            [p, t - 0.065, d + step],
            [p, h - 0.065, d],
          ],
          iron,
        )
      }
    }
  }
}

function garden({ box, face, length: w }) {
  const fence = 5.22,
    green = 0x435b34
  box(0.02, 0, 2.11, 4.9, 0.103, fence, 0x72583f)
  box(4.9, 0, 4.21, w, 0.04, fence, stone)
  for (const h of [0.12, 0.83]) box(0, h, fence, w, h + 0.038, fence + 0.048, iron)
  for (let i = 0; i <= 44; i++) {
    const x = (i * (w - 0.06)) / 44
    box(x, 0, fence, x + 0.028, i % 10 === 0 ? 1.12 : 0.966, fence + 0.039, iron)
  }
  for (const x of [0.032, w - 0.065]) {
    box(x, 0.82, 2.2, x + 0.04, 0.87, fence, iron)
    for (let j = 0; j < 17; j++)
      box(x, 0.021, 2.24 + j * 0.174, x + 0.026, 0.96, 2.27 + j * 0.174, iron)
  }
  for (const x of [4.96, w - 0.17]) box(x, 0, fence - 0.1, x + 0.114, 1.21, fence + 0.12, iron)
  // Diagonals in the narrow gate at the foot of the stairs.
  for (const dir of [-1, 1]) {
    const a = 6.06 + 0.17 * dir,
      b = 6.06 + 0.57 * dir
    face(
      [
        [a, 0.128, fence + 0.052],
        [a + 0.039, 0.128, fence + 0.052],
        [b + 0.04, 0.69, fence + 0.052],
        [b, 0.69, fence + 0.052],
      ],
      iron,
    )
  }
  for (const [x, z, r, h] of [
    [1.4, 3.22, 0.94, 1.28],
    [2.62, 3.45, 0.89, 1.54],
    [3.79, 3.69, 0.85, 1.15],
    [0.7, 4.29, 0.52, 0.78],
    [2, 4.3, 0.67, 0.96],
    [3.52, 4.51, 0.59, 0.69],
    [1.53, 3.97, 0.67, 1.2],
    [2.68, 4.27, 0.76, 1.08],
    [4.27, 4.34, 0.55, 0.86],
  ]) {
    function at(j, s, y) {
      const t = (j * Math.PI) / 5
      return [x + s * r * Math.cos(t), y * h, z + s * r * 0.86 * Math.sin(t)]
    }
    for (let j = 0; j < 10; j++) {
      const a = at(j, 1, 0.62),
        b = at(j + 1, 1, 0.62),
        c = at(j, 0.69, 0.91),
        d = at(j + 1, 0.69, 0.91)
      face([at(j, 0.82, 0.06), a, b, at(j + 1, 0.82, 0.06)], green, 0, 0.78)
      face([a, c, d, b], green, 0, 0.99 + 0.08 * Math.sin(j))
      face([c, at(j, 0, 1), d], 0x5a7240)
    }
  }
}

export function draw(m, spec) {
  const f = rowFrame(m, spec.ring[0], spec.ring[1], -0.68)
  shell(f, spec)
  front(f)
  porch(f, spec.fit.canopy)
  garden(f)
}
