import { TILE } from './geo.js'
import { Batch } from './tiles.js'

// Ground-floor overlay only. The shell remains feature 36229520 in 14/4825/6154.
// Stand at (3069,2064) and follow each wall left to right from the street.
const scale = TILE / 4096
const x0 = (4096 + 3069) * scale,
  z0 = (-6 * 4096 + 2064) * scale
const broadway = Math.atan2(59, -32),
  west112 = Math.atan2(31, 55)
const left = -9.2,
  right = 5.85
const ivory = 0xe8e3d3,
  enamel = 0xd2d0c4,
  shadow = 0x898a87,
  steel = 0xb8b9b4,
  bronze = 0x483e39
const glow = 9

// u runs along the wall, h up from the sidewalk, d out toward the curb.
function front(m, angle) {
  const c = Math.cos(angle),
    s = Math.sin(angle)
  const shade = 0.9 + (0.1 * (angle - west112)) / (broadway - west112)
  function point(u, h, d) {
    return [x0 + c * u - s * d, h - 0.68, z0 + s * u + c * d]
  }
  function face(points, color, light = 1, kind = 0) {
    m.quad(...points.map((p) => m.vertex(...point(...p), color, light * shade, kind)))
  }
  function panel(a, b, y, t, d, color, back) {
    face(
      [
        [a, y, d],
        [b, y, d],
        [b, t, d],
        [a, t, d],
      ],
      color,
    )
    if (back === undefined) return
    face(
      [
        [a, y, d],
        [a, t, d],
        [a, t, back],
        [a, y, back],
      ],
      color,
      0.76,
    )
    face(
      [
        [b, t, d],
        [b, y, d],
        [b, y, back],
        [b, t, back],
      ],
      color,
      0.68,
    )
    face(
      [
        [a, y, d],
        [b, y, d],
        [b, y, back],
        [a, y, back],
      ],
      color,
      0.58,
    )
    face(
      [
        [a, t, d],
        [b, t, d],
        [b, t, back],
        [a, t, back],
      ],
      color,
      1.06,
    )
  }
  return { face, panel, point, shade }
}

// Sweep continuous bands around the corner, including the soffit and top.
function fascia(m, avenue, street) {
  const stations = [[avenue, left]]
  for (let i = 0; i <= 10; i++) stations.push([front(m, broadway + ((west112 - broadway) * i) / 10), 0])
  stations.push([street, right])
  function band(y, t, d, color, corner = false) {
    let prev
    for (const [wall, u] of stations) {
      if (corner && u !== 0) continue
      const v = (h, r) => m.vertex(...wall.point(u, h, r), color, wall.shade)
      const a = v(y, d),
        b = v(t, d),
        l = v(y, 0),
        k = v(t, 0)
      if (prev) {
        const [A, B, L, K, lastU] = prev
        m.quad(A, a, b, B)
        if (u === 0 && lastU === 0) {
          m.indices.push(A, a, l, B, b, k)
        } else {
          m.quad(A, a, l, L)
          m.quad(B, b, k, K)
        }
      }
      if (u === left || u === right) m.quad(a, b, k, l)
      prev = [a, b, l, k, u]
    }
  }
  band(-0.23, 2.84, 0.047, shadow)
  band(-0.18, 0.15, 0.252, steel, true)
  band(0.15, 2.84, 0.252, enamel, true)
  band(2.84, 3.08, 0.26, enamel)
  band(3.08, 3.14, 0.31, shadow)
  band(3.14, 3.2, 0.455, ivory)
  band(3.2, 4.04, 0.425, 0x335595)
  band(4.04, 4.1, 0.455, ivory)
  sign(avenue, "TOM'S RESTAURANT", left, 0)
  sign(street, 'RESTAURANT', 0, right)
}

// Bent tube centerlines on a 6 by 10 grid. Each stroke gets its own
// channel, a broad coral band and a narrower hot core.
const tubes = {
  A: [
    [0, 0, 0, 9, 1, 10, 5, 10, 6, 9, 6, 0],
    [0, 4, 6, 4],
  ],
  E: [
    [6, 10, 0, 10, 0, 0, 6, 0],
    [0, 5, 5, 5],
  ],
  M: [
    [0, 0, 0, 10],
    [0, 9.5, 3, 4, 6, 9.5],
    [6, 10, 6, 0],
  ],
  N: [
    [0, 0, 0, 10],
    [0, 9.5, 6, 0.5],
    [6, 0, 6, 10],
  ],
  O: [[3, 0, 1, 0, 0, 1, 0, 9, 1, 10, 5, 10, 6, 9, 6, 1, 5, 0, 3, 0]],
  R: [
    [0, 0, 0, 10, 5, 10, 6, 9, 6, 6, 5, 5, 2, 5],
    [2.1, 5, 0, 5],
    [3, 5, 6, 0],
  ],
  S: [[6, 10, 1, 10, 0, 9, 0, 6, 1, 5, 5, 5, 6, 4, 6, 1, 5, 0, 0, 0]],
  T: [
    [0, 10, 6, 10],
    [3, 10, 3, 0],
  ],
  U: [[0, 10, 0, 1, 1, 0, 5, 0, 6, 1, 6, 10]],
  "'": [[0, 8, 1, 10]],
  2: [[0, 9, 1, 10, 5, 10, 6, 9, 6, 7, 0, 1, 0, 0, 6, 0]],
  8: [
    [3, 0, 1, 0, 0, 1, 0, 9, 1, 10, 5, 10, 6, 9, 6, 1, 5, 0, 3, 0],
    [0, 5, 6, 5],
  ],
}

function channel(face, path, closed) {
  // Miter successive strokes so neither the metal nor the light breaks at a bend.
  const normals = path.slice(1).map(([u, v], i) => {
    const dx = u - path[i][0],
      dy = v - path[i][1],
      r = Math.hypot(dx, dy)
    return [-dy / r, dx / r]
  })
  const joins = path.map((_, i) => {
    const [a, b] = normals[Math.max(i - 1, 0)],
      [c, d] = normals[Math.min(i, normals.length - 1)]
    const f = 1 / (1 + a * c + b * d)
    return [(a + c) * f, (b + d) * f]
  })
  return function stroke(width, depth, color, kind, back) {
    const edge = (i, side, d = depth) => [
      path[i][0] + side * joins[i][0] * width,
      path[i][1] + side * joins[i][1] * width,
      d,
    ]
    for (let i = 1; i < path.length; i++) {
      face([edge(i - 1, -1), edge(i, -1), edge(i, 1), edge(i - 1, 1)], color, 1, kind)
      if (!back) continue
      for (const s of [-1, 1])
        face([edge(i - 1, s), edge(i, s), edge(i, s, back), edge(i - 1, s, back)], color, 0.7)
    }
    if (back && !closed)
      for (const i of [0, path.length - 1])
        face([edge(i, -1), edge(i, 1), edge(i, 1, back), edge(i, -1, back)], color, 0.83)
  }
}

function sign({ face }, text, start, end, number = false) {
  const advance = (ch) => (ch === "'" ? 4 : ch === ' ' ? 5 : 9.5)
  const pitch = (end - start) / [...text].reduce((n, ch) => n + advance(ch), 0)
  const unit = number ? 0.009 : 0.05
  let x = start + 1.75 * pitch
  for (const ch of text) {
    const strokes = tubes[ch === '0' ? 'O' : ch] || []
    strokes.forEach((line, k) => {
      const path = []
      for (let i = 0; i < line.length; i += 2)
        path.push([x + pitch * line[i], (number ? 2.56 : 3.37) + unit * line[i + 1]])
      const stroke = channel(face, path, ch === 'O')
      if (number) stroke(0.006, 0.122, ivory, 0)
      else {
        const d = 0.476 + k * 0.006
        stroke(0.062, d, 0xb33d54, 0, 0.425)
        stroke(0.049, d + 0.014, 0xff6760, glow, d)
        stroke(0.019, d + 0.028, 0xffdcc0, glow, d + 0.014)
      }
    })
    x += pitch * advance(ch)
  }
}

// Modular enamel piers, with a recessed seam at the level of the booth backs.
function pier({ panel }, a, b) {
  panel(a, b, -0.19, 2.84, 0.252, steel, 0.047)
  panel(a + 0.025, b - 0.025, 0.15, 1.48, 0.273, enamel, 0.252)
  panel(a + 0.025, b - 0.025, 1.505, 2.81, 0.273, ivory, 0.252)
}

// A shallow window display against the opaque shell, not an enterable interior.
// Cool reflected highlights cross the warmer light of the booths.
function diningRoom({ face, panel }, a, b, count, menu = false) {
  panel(a, b, -0.19, 2.84, 0.112, bronze, 0.03)
  panel(a, b, -0.18, 0.87, 0.228, steel, 0.112)
  panel(a, b, 0.84, 0.89, 0.281, ivory, 0.228)
  panel(a, b, 2.77, 2.84, 0.247, shadow, 0.112)
  const pitch = (b - a) / count
  for (let i = 0; i <= count; i++) {
    const x = a + pitch * i
    panel(x - 0.031, x + 0.031, 0.89, 2.81, 0.226, enamel, 0.108)
    panel(x - 0.023, x - 0.008, 0.9, 2.8, 0.232, ivory)
    if (i === count) break
    const u = x + 0.029,
      v = x + pitch - 0.029,
      mid = (u + v) / 2
    panel(x + 0.015, x + pitch - 0.015, 0.14, 0.84, 0.248, enamel, 0.228)
    panel(u, v, 0.89, 2.78, 0.124, i % 2 ? 0x252f36 : 0x25272e)
    panel(u, v, 1.99, 2.74, 0.132, i % 3 ? 0x344049 : 0x30343c)
    panel(u, v, 2.65, 2.77, 0.147, 0x252933)
    // Reflections on the plate glass.
    for (const w of [0.08, 0.23]) {
      const l = u + (w + 0.095 * (i % 3)) * (v - u),
        r = l + (w === 0.08 ? 0.108 : 0.039) * (v - u)
      face(
        [
          [l, 1.4, 0.15],
          [r, 1.4, 0.15],
          [r + 0.26, 2.65, 0.15],
          [l + 0.26, 2.65, 0.15],
        ],
        0x424f56,
      )
    }
    // Burgundy vinyl, laminate and a small pair of tabletop cruets.
    panel(u, v, 0.89, 1.12, 0.155, i % 2 ? 0x653337 : 0x542f31)
    panel(u, v, 1.12, 1.16, 0.156, 0x945149)
    panel(mid - 0.29, mid + 0.29, 0.958, 0.994, 0.161, 0xc39870)
    if (i % 2) {
      // An off-white mug, saucer and loop handle on alternate tables.
      panel(mid - 0.112, mid + 0.073, 0.994, 1.011, 0.169, steel)
      panel(mid - 0.066, mid + 0.027, 1.011, 1.102, 0.17, ivory)
      panel(mid + 0.027, mid + 0.069, 1.03, 1.087, 0.17, ivory)
      panel(mid + 0.027, mid + 0.052, 1.043, 1.073, 0.18, bronze)
    } else {
      for (const q of [-0.064, 0]) {
        panel(mid + q, mid + q + 0.042, 0.994, 1.078, 0.17, q ? 0xb14c35 : 0xd09f4e)
        panel(mid + q + 0.012, mid + q + 0.03, 1.078, 1.113, 0.17, steel)
      }
    }
    // Suspended opaline shades: a segmented dome with a lit lower rim.
    panel(mid - 0.01, mid + 0.01, 2.03, 2.74, 0.16, bronze)
    panel(mid - 0.042, mid + 0.042, 2, 2.073, 0.168, 0x966d42)
    for (let j = 0; j < 8; j++) {
      const rim = (i, r) => [
        mid + 0.14 * r * Math.cos((i * Math.PI) / 8),
        1.92 + 0.098 * r * Math.sin((i * Math.PI) / 8),
        0.172,
      ]
      face([rim(j, 1), rim(j + 1, 1), rim(j + 1, 0.55), rim(j, 0.55)], 0xf6ad50, 1, glow)
    }
    face(
      [
        [mid - 0.118, 1.9, 0.178],
        [mid + 0.118, 1.9, 0.178],
        [mid + 0.054, 1.98, 0.178],
        [mid - 0.054, 1.98, 0.178],
      ],
      0xffe3a0,
      1,
      glow,
    )
    if (menu && i === 0) {
      panel(u + 0.06, u + 0.45, 0.965, 1.422, 0.186, 0xf2e3c5)
      panel(u + 0.11, u + 0.4, 1.34, 1.38, 0.194, 0x994232)
      for (let line = 0; line < 7; line++) {
        const y = 1.017 + 0.044 * line
        panel(u + 0.1, u + 0.28 + 0.039 * (line % 3), y, y + 0.012, 0.194, bronze)
        panel(u + 0.37, u + 0.41, y, y + 0.012, 0.194, bronze)
      }
    }
  }
}

function entry(wall) {
  const { panel } = wall
  const a = -3.95,
    b = -2.61
  panel(a, b, -0.17, 2.84, 0.074, bronze, 0.047)
  panel(a + 0.08, b - 0.08, 2.36, 2.76, 0.096, 0x34393d)
  sign(wall, '2880', -3.46, -3.1, true)
  panel(a + 0.068, b - 0.068, 0.035, 2.3, 0.112, 0x8a755d, 0.074)
  panel(a + 0.142, b - 0.142, 0.386, 2.209, 0.124, 0x222d33)
  panel(a + 0.158, b - 0.158, 0.4, 2.193, 0.131, 0x3b4649)
  panel(a + 0.18, b - 0.18, 0.43, 0.93, 0.139, 0x2b3437)
  panel(a + 0.088, b - 0.088, 0.085, 0.32, 0.135, steel, 0.112)
  panel(a - 0.02, b + 0.02, -0.16, 0.048, 0.336, shadow, 0.025)
  panel(a + 0.11, b - 0.11, 0.96, 1.03, 0.159, bronze, 0.115)
  // Bronze D pull, hinges and blue inspection placard.
  for (const y of [0.825, 1.22]) panel(b - 0.222, b - 0.178, y, y + 0.046, 0.214, 0xb78c51, 0.13)
  panel(b - 0.222, b - 0.178, 0.821, 1.27, 0.241, 0xf2cc93, 0.211)
  panel(b - 0.222, b - 0.178, 0.821, 1.27, 0.211, 0xb78c51)
  for (const y of [0.16, 1.12, 2.1]) panel(a + 0.04, a + 0.088, y, y + 0.11, 0.14, steel, 0.074)
  panel(a + 0.204, a + 0.47, 1.32, 1.639, 0.147, ivory)
  panel(a + 0.23, a + 0.445, 1.344, 1.369, 0.154, 0x305494)
  for (const side of [-1, 1]) {
    const x = a + 0.337
    wall.face(
      [
        [x + 0.081 * side, 1.396, 0.154],
        [x + 0.049 * side, 1.396, 0.154],
        [x, 1.59, 0.154],
        [x + 0.023 * side, 1.59, 0.154],
      ],
      0x265696,
    )
  }
  panel(a + 0.291, a + 0.383, 1.447, 1.474, 0.164, 0x265696)
}

export function toms() {
  const m = new Batch()
  const avenue = front(m, broadway),
    street = front(m, west112)
  fascia(m, avenue, street)
  pier(avenue, left, -8.75)
  diningRoom(avenue, -8.75, -5.6, 4)
  pier(avenue, -5.6, -5.03)
  diningRoom(avenue, -5.03, -4.075, 1)
  for (let i = 0; i < 6; i++)
    avenue.panel(-4.84, -4.26, 2.89 + 0.035 * i, 2.911 + 0.035 * i, 0.278, bronze, 0.259)
  pier(avenue, -4.075, -3.95)
  entry(avenue)
  pier(avenue, -2.61, -2.465)
  diningRoom(avenue, -2.465, -0.46, 2, true)
  pier(avenue, -0.46, 0)
  pier(street, 0, 0.48)
  diningRoom(street, 0.48, 5.42, 4, true)
  pier(street, 5.42, right)
  return m.pack()
}
