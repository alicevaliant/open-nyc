import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

// 5 West 54th Street. Heights above the walk; positive z faces the street.
const cream = 0xe9e1cf, stone = 0xd5ccba, shade = 0x9a8a76, brick = 0xb69884
const bronze = 0x28232a, copper = 0x467669, glass = 0x49515b

function body({ face, box, length: w }, ring, fit) {
  const [a, b] = ring, k = TILE / 4096
  const u = (b[0] - a[0]) * k / w, v = (b[1] - a[1]) * k / w
  const [right, left] = ring.slice(2).map(([x, z]) => [
    ((x - a[0]) * u + (z - a[1]) * v) * k,
    ((x - a[0]) * v - (z - a[1]) * u) * k,
  ])
  const L = d => left[0] * d / left[1], R = d => w + (right[0] - w) * d / right[1]
  const wall = (p, q, base = -1.4) => face([p, q, [q[0], base, q[2]], [p[0], base, p[2]]], 0x91796b, 0, 0.83)
  let l = [0, 17.31, 0], r = [w, 17.31, 0]
  function roof(d, y, slope = false) {
    if (!slope && l[1] !== y) {
      wall(l, r, y)
      l[1] = r[1] = y
    }
    const p = [L(d), y, -d], q = [R(d), y, -d]
    wall(l, p)
    wall(r, q)
    face([l, r, q, p], slope ? 0x665c5a : 0x918783, 5)
    l = p
    r = q
  }
  roof(1.8, 20.19, true)
  roof(2.85, 20.3, true)
  roof(4, fit.deck, true)
  roof(9.36, fit.deck)
  roof(17.28, fit.rise)
  box(0.32, fit.rise - 0.02, -16.95, 2.62, fit.cap, -13.38, 0x756c69, 5)
  roof(23.73, fit.rear)
  // A tall narrow wing to the west and very low returns in the eastern court.
  const cut = 3.14, mid = [cut, fit.rear, r[2]]
  const depth = left[1] + (right[1] - left[1]) * (cut - left[0]) / (right[0] - left[0])
  for (const [a, b, d, e, y] of [[l, mid, left[1], depth, fit.wing], [mid, r, depth, right[1], fit.court]]) {
    wall(a, b, y)
    const p = [a === l ? left[0] : cut, y, -d], q = [b === r ? right[0] : cut, y, -e]
    const i = [a[0], y, a[2]], j = [b[0], y, b[2]]
    face([i, j, q, p], 0x948b84, 5)
    if (a === l) wall(i, p)
    wall(j, q, b === mid ? fit.court : -1.4)
    wall(p, q)
  }
}

function panel({ face }, a, y, b, h, z, tint, kind = 0) {
  face([[a, y, z], [b, y, z], [b, h, z], [a, h, z]], tint, kind)
}

// From the rectified wall. Inner edges of clear openings, not the outer trim.
const door = [0.68, 2.55]
const rows = [
  [0.52, 3.68, [door]],
  [1.61, 3.68, [[3.18, 4.42], [5.55, 6.78]]],
  [5.42, 8.19, [[0.61, 2.06], [5.44, 6.79]]],
  [9.94, 12.05, [[0.71, 1.99], [3.08, 4.43], [5.55, 6.86]]],
  [13.88, 15.72, [[0.81, 2.09], [3.18, 4.49], [5.64, 6.88]]],
]

function frontage(f) {
  const { box, face, length: w } = f
  const levels = [...new Set([-1.4, 0.52, 1.08, 1.61, 2, 2.42, 2.84, 3.26, 3.68, 4.36, 5.42,
    8.19, 9.94, 12.05, 13.88, 15.72, 17.31])]
  for (let i = 1; i < levels.length; i++) {
    const y = levels[i - 1], h = levels[i], edges = [0, w]
    for (const [sill, top, pairs] of rows) if (sill <= y && h <= top) edges.push(...pairs.flat())
    edges.sort((a, b) => a - b)
    for (let j = 0; j < edges.length; j += 2) {
      const a = edges[j], b = edges[j + 1]
      if (y < 4.36) {
        panel(f, a, y, b, h, -0.04, shade)
        box(a, y, -0.038, b, h - 0.025, 0, cream)
      } else panel(f, a, y, b, h, 0, y < 5.42 || y >= 15.72 ? stone : brick)
    }
  }
  for (const [y, h, pairs] of rows) for (const pair of pairs) {
    const [a, b] = pair, gate = pair === door, z = gate ? -0.55 : -0.23
    for (const x of pair) face([[x, y, 0], [x, y, z], [x, h, z], [x, h, 0]], shade)
    for (const t of [y, h]) face([[a, t, 0], [a, t, z], [b, t, z], [b, t, 0]], stone, 0, t === y ? 1 : 0.68)
    panel(f, a, y, b, h, z, gate ? 0x221b1a : glass, gate ? 0 : 9.375)
    for (const x of [a + 0.04, b - 0.04]) box(x - 0.04, y, z, x + 0.04, h, z + 0.09, bronze)
    for (const t of [y, (y + h) / 2, h - 0.065]) box(a, t, z, b, t + 0.065, z + 0.1, bronze)
    for (const p of [0.32, 0.68]) {
      const x = a + (b - a) * p, t = y + (h - y) * p
      panel(f, x - 0.017, y, x + 0.017, h, z + 0.037, bronze)
      panel(f, a, t, b, t + 0.035, z + 0.04, bronze)
    }
    if (y === 9.94) {
      for (const x of [a - 0.156, b]) box(x, y, -0.012, x + 0.156, h, 0.085, cream)
      box(a - 0.156, h, -0.012, b + 0.156, h + 0.15, 0.085, cream)
      box(a - 0.22, y - 0.13, -0.012, b + 0.22, y, 0.19, stone)
    } else if (y === 1.61) {
      for (let i = 0; i <= 5; i++) {
        const t = a + (b - a) * i / 5
        face([[t, h, 0.015], [t + 0.025, h, 0.015], [t + 0.08 * i - 0.175, 4.29, 0.015], [t + 0.08 * i - 0.2, 4.29, 0.015]], shade)
      }
    }
  }
}

function oval({ face }, x, y, z, rx, ry, weight, color) {
  const point = (i, k) => [x + (rx - k) * Math.cos(i * Math.PI / 8), y + (ry - k) * Math.sin(i * Math.PI / 8), z]
  for (let i = 0; i < 16; i++) face([point(i, 0), point(i + 1, 0), point(i + 1, weight), point(i, weight)], color)
}

function hood(f, a, b, y, h) {
  const { box } = f
  for (const x of [a - 0.206, b + 0.206]) {
    box(x - 0.195, y, -0.03, x + 0.195, h, 0.114, stone)
    box(x - 0.152, y, 0.105, x + 0.152, h, 0.18, cream)
    for (let i = -2; i <= 2; i++) panel(f, x + i * 0.055 - 0.012, y, x + i * 0.055 + 0.012, h, 0.185, stone)
    for (const t of [y, h - 0.121]) box(x - 0.23, t, 0, x + 0.23, t + 0.121, 0.24, cream)
    for (const s of [-1, 1]) {
      oval(f, x + s * 0.154, h - 0.13, 0.26, 0.093, 0.101, 0.073, shade)
      oval(f, x + s * 0.154, h - 0.13, 0.27, 0.072, 0.08, 0.033, cream)
    }
  }
  for (const [dy, t, z, tint] of [[0, 0.09, 0.27, cream], [0.09, 0.18, 0.206, shade],
    [0.18, 0.36, 0.16, stone], [0.36, 0.53, 0.26, cream], [0.53, 0.62, 0.41, shade]]) {
    box(a - 0.32 - z * 0.45, h + dy, -0.02, b + 0.32 + z * 0.45, h + t, z, tint)
  }
}

function entry(f) {
  const { box, length: w } = f
  hood(f, ...door, 0.52, 3.68)
  for (let i = 0; i < 7; i++) box(0.32 + i * 0.407, 4.29, 0.14, 0.48 + i * 0.407, 4.415, 0.386, cream)
  box(0.71, 2.8, -0.55, 2.54, 2.91, -0.395, bronze)
  box(1.585, 0.53, -0.55, 1.64, 2.81, -0.43, bronze)
  for (const x of [1.52, 1.709]) box(x, 1.39, -0.44, x + 0.034, 1.67, -0.37, 0x9b7845)
  box(4.61, 1.95, 0, 5.34, 2.114, 0.039, 0x977153)
  for (let i = 0; i < 4; i++) box(0.25, -0.38, i ? 0.41 + 0.27 * (i - 1) : 0, 2.96, 0.52 - 0.13 * i, 0.41 + i * 0.27, stone)
  box(2.98, 1.51, -0.02, w, 1.61, 0.167, stone)
  box(2.96, -0.42, 0, w, 0.4, 1.25, stone)
  box(3.02, 0.4, 0.03, w - 0.04, 0.428, 1.2, bronze)
  for (let i = 0; i <= 37; i++) {
    const x = 3.02 + i * 0.124, r = i % 6 ? 0.014 : 0.03
    box(x - r, 0.42, 1.18 - r, x + r, 1.34 + r * 5, 1.18 + r, bronze)
  }
  for (const y of [0.52, 0.99, 1.313]) box(3, y, 1.14, w - 0.06, y + 0.042, 1.222, bronze)
  for (const x of [0.193, 3.024]) {
    for (let i = 0; i < 9; i++) box(x - 0.02, i ? 0.28 : 0.5, i * 0.144, x + 0.02, 1.59 - 0.028 * i, i * 0.144 + 0.04, bronze)
    for (const s of [-0.024, 0.024]) f.face([[x + s, 1.55, 0], [x + s, 1.33, 1.2], [x + s, 1.391, 1.2], [x + s, 1.611, 0]], bronze)
  }
}

function ornament(f) {
  const { box } = f
  for (const [a, b] of rows[2][2]) {
    hood(f, a, b, 5.42, 8.19)
    box(a - 0.372, 4.66, 0, b + 0.372, 5.415, 0.12, stone)
    panel(f, a - 0.073, 4.78, b + 0.073, 5.225, 0.126, shade)
    for (let i = 0; i < 6; i++) {
      const x = a + (b - a) * (i + 0.5) / 6
      for (const y of [4.912, 5.09]) oval(f, x, y, 0.152, 0.139, 0.126, 0.036, cream)
    }
    box(a - 0.44, 5.295, 0, b + 0.44, 5.42, 0.24, cream)
  }
  // Raised oval cartouche with a broken wreath around the centre.
  oval(f, 3.767, 7.14, 0.14, 0.397, 0.518, 0.38, stone)
  oval(f, 3.767, 7.14, 0.183, 0.312, 0.41, 0.087, cream)
  oval(f, 3.767, 7.14, 0.179, 0.22, 0.31, 0.2, shade)
  for (let i = 0; i < 14; i++) {
    const x = 3.767 + 0.429 * Math.cos(i * Math.PI / 7), y = 7.14 + 0.579 * Math.sin(i * Math.PI / 7)
    oval(f, x, y, 0.156, 0.132, 0.157, 0.113, shade)
    oval(f, x, y, 0.203, 0.121, 0.137, 0.066, cream)
  }
}

// Loose folds below the outboard portions of the two poles. The emblems on
// the blue flag and stars in the canton are too small to read in this view.
function cloth({ face }, x, striped) {
  function point(u, v) {
    return [x + 0.094 * Math.sin(u * 11 + v * 2) + 0.29 * v,
      12.19 - 1.46 * u - (2.17 - 0.42 * u) * v,
      2.63 - 1.09 * u + 0.22 * v]
  }
  for (let i = 0; i < 13; i++) {
    const a = i / 13, b = (i + 1) / 13
    for (const [p, q] of [[0, 0.41], [0.41, 1]]) {
      const tint = !striped ? 0x293f70 : i < 7 && p === 0 ? 0x25375d : i % 2 ? cream : 0xb52b3e
      face([point(a, p), point(a, q), point(b, q), point(b, p)], tint, 0, 0.94 + 0.12 * Math.sin(i))
    }
  }
}

function trim(f) {
  const { box, length: w, face } = f
  for (const [y, h, extent, color] of [[4.41, 4.54, 0.33, shade], [4.54, 4.66, 0.385, cream],
    [5.28, 5.388, 0.108, stone], [13.611, 13.724, 0.12, shade], [13.724, 13.88, 0.23, stone],
    [16.31, 16.42, 0.207, cream], [16.874, 17.016, 0.59, shade], [17.016, 17.21, 0.73, cream],
    [17.21, 17.31, 0.767, copper]]) box(0, y, -0.014, w, h, extent, color)
  for (let i = 0; i < 13; i++) {
    const x = (i + 0.5) * w / 13
    box(x - 0.118, 16.44, 0, x + 0.118, 16.704, 0.35, cream)
    box(x - 0.157, 16.704, 0, x + 0.157, 16.874, 0.51, stone)
  }
  for (let i = 0; i < 49; i++) {
    const x = (i + 0.5) * w / 49
    box(x - 0.046, 16.214, 0, x + 0.046, 16.31, 0.164, stone)
  }
  for (const x of [1.44, 3.82, 6.22]) {
    box(x - 0.693, 17.31, -0.98, x + 0.693, 18.145, -0.148, copper)
    panel(f, x - 0.53, 17.362, x + 0.53, 18.052, -0.121, glass, 9.375)
    for (const s of [-1, 1]) {
      face([[x, 18.515, -0.07], [x, 18.127, -0.07], [x + s * 0.768, 18.127, -0.07]], copper)
      face([[x, 18.515, -0.07], [x, 18.515, -1.049], [x + s * 0.768, 18.127, -1.049], [x + s * 0.768, 18.127, -0.07]], 0x426259)
    }
    box(x - 0.76, 18.103, -0.94, x + 0.76, 18.174, -0.061, copper)
  }
  for (const x of [1.435, 6.227]) panel(f, x - 0.22, 13.019, x + 0.22, 13.103, 0.019, bronze)
  // The two flagstaffs in the 2010 view project over the walk.
  for (const x of [2.56, 5.04]) {
    cloth(f, x, x < 3)
    for (const s of [-0.028, 0.028]) face([[x + s, 8.8, 0.132], [x + s, 12.216, 2.68], [x + s, 12.29, 2.68], [x + s, 8.874, 0.132]], shade)
    face([[x - 0.028, 8.874, 0.132], [x - 0.028, 12.29, 2.68], [x + 0.028, 12.29, 2.68], [x + 0.028, 8.874, 0.132]], cream)
  }
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  body(f, ring, fit)
  frontage(f)
  entry(f)
  ornament(f)
  trim(f)
}
