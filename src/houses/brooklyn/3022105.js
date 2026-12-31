import { rowFrame } from '../../row-frame.js'
import { archHead } from '../../kit/arches.js'
import { panel } from '../../kit/panel.js'
import { rectReveal } from '../../kit/sash.js'
import { trimBands } from '../../kit/trim.js'
import { TILE } from '../../geo.js'

// William B. Cronyn House. x right along 9th Street, z toward the fence.
const blue = 0x94c9e0, red = 0xd34e32, ox = 0x913a28, pale = 0xe0e1d9
const trim = 0xb9c2bf, slate = 0x687375, dark = 0x394047, iron = 0x302e2c
const bays = [2.04, 4.97, 8.55]

// Leave real holes in each wall strip. The side lights of the lower bays
// use this same detail in their own oblique frames.
function opening(f, x, span, y, h, z, pairs, bars, columns = 3) {
  const { box } = f, l = x - span / 2, r = l + span
  rectReveal(f, l, y, r, h, { from: z, to: 0.04, color: trim, light: 0.68 })
  for (let j = 0; j < pairs; j++) {
    const a = l + j * span / pairs, b = a + span / pairs
    panel(f, a, y, b, h, z, pairs === 2 ? 0x9a7772 : 0x516970, pairs === 2 ? 9.25 : 9.375)
    for (let i = 1; i < columns; i++) {
      const t = a + i * (b - a) / columns
      panel(f, t - 0.016, y, t + 0.016, h, z + 0.012, pale)
    }
  }
  for (let i = 0; i <= pairs; i++) {
    const t = l + i * span / pairs
    box(t - 0.028, y, z, t + 0.028, h, 0.043, pale)
  }
  for (let i = 0; i <= bars; i++) {
    const t = y + i * (h - y) / bars
    if (i % (bars / 2)) panel(f, l, t - 0.016, r, t + 0.016, z + 0.019, pale)
    else box(l - 0.055, t - 0.029, z, r + 0.055, t + 0.029, 0.058, pale)
  }
}

function shell(f) {
  const { face, box, length: w } = f
  const side = (a, b, y, h, color) => {
    const p = ([x, d], t) => [x, t, -d]
    face([p(a, -0.47), p(b, -0.47), p(b, h), p(a, y)], color, 0, 0.84)
  }
  const main = [[0, 0], [-0.385, 10.94], [11.026, 11.02], [w, 0]]
  for (let i = 1; i < main.length; i++) side(main[i - 1], main[i], 8.7, 8.7, blue)
  const wing = [[0.623, 10.94], [0.623, 11.032], [0.751, 18.563], [10.922, 18.472], [11.026, 11.02]]
  const height = ([x, d]) => 6.0603 + 0.0131 * x - 0.0816 * d
  for (let i = 1; i < wing.length; i++) {
    const a = wing[i - 1], b = wing[i]
    side(a, b, height(a), height(b), 0x9daeb3)
  }
  const roof = ([x, d]) => [x, height([x, d]), -d]
  face(wing.slice(1).map(roof), slate, 5)
  face([wing[0], wing[1], wing[4]].map(roof), slate, 5)
  panel(f, 0, -0.46, w, 1.14, 0, ox)
  for (let i = 0; i < 44; i++) {
    const x = 0.045 + i * w / 44
    box(x, 0.16, -0.01, x + 0.126, 1.14, 0.067, red)
  }
  for (const [l, r] of [[0, 4.29], [5.65, w]]) panel(f, l, 1.14, r, 4.22, 0, blue)
  panel(f, 0, 4.22, w, 5.45, 0, blue)
  let prev = 0
  for (const x of bays) {
    panel(f, prev, 5.45, x - 0.72, 7.21, 0, blue)
    prev = x + 0.72
    opening(f, x, 1.44, 5.45, 7.21, -0.13, 2, 4)
    box(x - 0.84, 5.28, -0.01, x + 0.84, 5.415, 0.146, red)
    for (const sign of [-1, 1]) {
      const p = x + sign * 0.785
      for (let i = 0; i < 3; i++) {
        const y = 6.84 + i * 0.125
        box(p - 0.066, y, -0.01, p + 0.066, y + 0.119, 0.09 + 0.042 * i, i === 1 ? ox : red)
      }
    }
    box(x - 0.87, 7.225, -0.01, x + 0.87, 7.412, 0.167, red)
    box(x - 0.929, 7.393, -0.01, x + 0.929, 7.47, 0.213, ox)
    box(x - 0.436, 7.421, -0.01, x + 0.436, 7.57, 0.233, red)
    panel(f, x - 0.34, 7.462, x + 0.34, 7.502, 0.24, ox)
  }
  panel(f, prev, 5.45, w, 7.21, 0, blue)
  panel(f, 0, 7.21, w, 8.62, 0, blue)
}

function bay(f, frame, x) {
  const points = [[x - 1.26, 0], [x - 0.691, 1.255], [x + 0.691, 1.255], [x + 1.26, 0]]
  const peak = [x, 5.075, 0]
  for (let i = 1; i < 4; i++) {
    const a = points[i - 1], b = points[i]
    const g = frame(a, b), { length: w, box } = g, m = w / 2
    panel(g, 0, -0.46, w, 1.06, 0, ox)
    panel(g, 0, 1.06, w, 1.71, 0, trim)
    for (const l of [0, w - 0.25]) panel(g, l, 1.71, l + 0.25, 4.03, 0, trim)
    opening(g, m, w - 0.5, 1.71, 4.03, -0.12, 1, 6)
    panel(g, 0, 4.03, w, 4.5, 0, trim)
    for (const t of [0.116, w - 0.116]) {
      box(t - 0.068, 1.6, -0.004, t + 0.068, 4.15, 0.044, pale)
      panel(g, t - 0.025, 1.9, t + 0.025, 3.94, 0.055, slate)
    }
    trimBands(g, 0, w, [
      [1.06, 0.12, slate], [1.52, 0.096, pale], [4.18, 0.11, dark], [4.27, 0.147, trim], [4.38, 0.179, slate],
    ].map(([y, d, color]) => [y, y + 0.09, 0.065, -0.02, d, color]))
    const eave = ([u, z]) => [x + (u - x) * 1.15, 4.47, z * 1.15]
    f.face([eave(a), eave(b), peak], 0x958e85, 5, i === 2 ? 1 : 0.76)
    for (const t of [0, 0.5]) {
      const seam = (s) => [eave(a)[0] * (1 - s) + eave(b)[0] * s, 4.49, (a[1] * (1 - s) + b[1] * s) * 1.15]
      f.face([seam(t), seam(t + 0.027), [x, 5.095, 0]], dark)
    }
  }
}

function entry(f) {
  const { face, box } = f
  panel(f, 4.29, 1.14, 5.65, 4.22, -0.29, dark)
  for (const x of [4.29, 5.65]) {
    face([[x, 1.14, 0], [x, 4.22, 0], [x, 4.22, -0.29], [x, 1.14, -0.29]], trim)
    box(x - 0.109, 1.14, -0.01, x + 0.109, 4.22, 0.078, pale)
    const p = x < 4.5 ? 4.08 : 5.86
    box(p - 0.069, 1.14, 1.27, p + 0.069, 4.38, 1.408, trim)
    for (const [y, r, h] of [[1.14, 0.123, 0.31], [1.45, 0.094, 0.111], [4.14, 0.113, 0.12], [4.26, 0.146, 0.134]]) {
      box(p - r, y, 1.34 - r, p + r, y + h, 1.34 + r, pale)
    }
    for (const y of [1.77, 2.52, 3.27]) box(p - 0.08, y, 1.26, p + 0.08, y + 0.061, 1.42, pale)
  }
  panel(f, 4.47, 1.14, 5.47, 3.29, -0.245, trim)
  for (const x of [4.736, 5.204]) {
    panel(f, x - 0.157, 1.42, x + 0.157, 3.08, -0.213, 0x41555f, 9.375)
    for (const y of [1.98, 2.54]) panel(f, x - 0.16, y, x + 0.16, y + 0.032, -0.2, pale)
  }
  // The dark fanlight is behind the outer pair of curved porch knees.
  archHead(f, { x: 4.97, spring: 3.38, radius: 0.555, rise: 0.57, segments: 12 }, head => {
    head.fan(-0.243, 0x26333b, 9.375)
    head.band(0, -0.243, 0, 0, slate)
    head.spandrel(4.22, trim)
    head.band(0, 0, 0.105, 0.043, pale)
  })
  for (const [l, r] of [[4.29, 4.415], [5.525, 5.65]]) panel(f, l, 3.38, r, 4.22, 0, trim)
  box(4.407, 3.26, -0.26, 5.533, 3.38, 0.027, pale)
  box(4.14, 4.257, 1.27, 5.8, 4.39, 1.408, pale)
  for (const sign of [-1, 1]) {
    const corner = 4.97 + sign * 0.436
    const arc = (i, z) => [corner + sign * 0.385 * Math.cos(i * Math.PI / 12),
      3.888 + 0.369 * Math.sin(i * Math.PI / 12), z]
    const tip = z => [corner + sign * 0.385, 4.257, z]
    for (let i = 0; i < 6; i++) {
      face([arc(i, 1.27), arc(i + 1, 1.27), arc(i + 1, 1.408), arc(i, 1.408)], slate)
      for (const z of [1.27, 1.408]) face([tip(z), arc(i, z), arc(i + 1, z)], pale)
    }
  }
  box(3.925, 4.39, -0.02, 6.015, 4.59, 1.49, trim)
  box(3.863, 4.59, -0.02, 6.077, 4.84, 1.548, slate)
  box(3.777, 4.84, -0.028, 6.163, 4.96, 1.641, pale)
  for (let i = 0; i < 8; i++) {
    const x = 3.944 + i * 0.279
    box(x, 4.638, 1.54, x + 0.104, 4.759, 1.611, trim)
  }
  box(3.86, -0.38, -0.29, 6.08, 1.14, 1.68, red)
  for (let i = 0; i < 6; i++) box(4, -0.25, 1.68 + i * 0.31, 5.94, (6 - i) * 0.163, 1.99 + i * 0.31, slate)
  for (const x of [4.08, 5.86]) {
    for (let i = 0; i < 3; i++) {
      const z = 1.69 + i * 0.9
      box(x, 0.93 - i * 0.46, z, x + 0.034, 2 - i * 0.46, z + 0.034, iron)
    }
    for (const t of [x, x + 0.034]) face([[t, 2, 1.69], [t, 1.08, 3.524], [t, 1.125, 3.524], [t, 2.045, 1.69]], iron)
  }
  // Clipped hedge below the left bay; keep the stair landing clear.
  for (let i = 0; i < 9; i++) {
    const x = 0.32 + i * 0.315, h = 1.94 + 0.08 * Math.cos(i * 2.1)
    const leaf = (j, r, y) => [x + 0.46 * r * Math.cos(j * Math.PI / 4), y,
      2.89 + 0.67 * r * Math.sin(j * Math.PI / 4)]
    for (let j = 0; j < 8; j++) {
      face([leaf(j, 0.73, h), leaf(j + 1, 0.73, h), [x, h + 0.08, 2.89]], 0x667340)
      face([leaf(j, 0.73, h), leaf(j + 1, 0.73, h), leaf(j + 1, 1, h - 0.58), leaf(j, 1, h - 0.58)],
        (i + j) % 3 ? 0x526336 : 0x435632)
      face([leaf(j, 1, h - 0.58), leaf(j + 1, 1, h - 0.58), [x, 0.25, 2.89]], 0x34402b)
    }
    box(x - 0.048, -0.14, 2.83, x + 0.048, 0.91, 2.94, iron)
  }
  for (const [l, r] of [[0, 3.95], [5.99, 11.14]]) {
    for (const y of [0.18, 0.98, 1.18]) box(l, y, 4.66, r, y + 0.041, 4.704, iron)
    for (let x = l; x < r; x += 0.174) {
      const h = x < l + 0.1 || x > r - 0.18 ? 1.5 : 1.37
      panel(f, x, -0.16, x + 0.031, h, 4.683, iron)
      face([[x - 0.027, h, 4.683], [x + 0.016, h + 0.107, 4.683], [x + 0.058, h, 4.683]], iron)
    }
  }
}

// Read the light crest against the sky as a row of small pickets.
// The photograph resolves the taller terminal points, not the iron scrolls.
function crest(f, l, r, y, z, n, finials = false) {
  const pitch = (r - l) / n
  f.box(l, y + 0.106, z - 0.042, r, y + 0.147, z, slate)
  for (let i = 0; i <= n; i++) {
    const x = l + i * pitch
    const end = finials && (i === 0 || i === n)
    panel(f, x - 0.023, y, x + 0.023, y + (end ? 0.415 : 0.227), z + 0.01, trim)
    if (end) {
      f.face([[x, y + 0.255, z], [x + 0.105, y + 0.38, z], [x, y + 0.555, z],
        [x - 0.105, y + 0.38, z]], pale)
    }
  }
}

function mansard(f, frame) {
  const { face, box } = f
  trimBands(f, -0.32, f.length, [
    [7.79, 7.88, 0.119, trim], [7.88, 8.04, 0.156, pale], [8.04, 8.47, 0.212, slate],
    [8.47, 8.58, 0.474, trim], [8.58, 8.67, 0.565, dark], [8.67, 8.75, 0.634, pale],
  ].map(([y, h, r, color]) => [y, h, r, -11.02 - r, r, color]))
  for (let i = 0; i < 83; i++) {
    const x = -0.149 + i * 0.139
    box(x, 8.006, 0.14, x + 0.074, 8.132, 0.267, pale)
    if (i % 3) continue
    box(x, 8.15, 0.19, x + 0.144, 8.38, 0.358, trim)
    box(x - 0.017, 8.38, 0.19, x + 0.161, 8.477, 0.461, pale)
  }
  const foot = [[-0.29, 8.75, 0.24], [11.4, 8.75, 0.24], [11.28, 8.75, -11.27], [-0.64, 8.75, -11.27]]
  const rim = [[0.766, 11.54, -0.91], [10.41, 11.54, -0.91], [10.27, 11.54, -10.02], [0.44, 11.54, -10.02]]
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    face([foot[i], foot[j], rim[j], rim[i]], 0xd4cfbd, 0, i === 0 ? 1 : 0.85)
  }
  face(rim, slate, 5)
  const tile = (x, y, lift) => [x, y, 0.24 - (y - 8.75) * 1.15 / 2.79 + lift]
  for (let i = 1; i < 13; i++) {
    const y = 8.75 + i * 0.2
    for (let j = 0; j < 31; j++) {
      const x = 0.07 + j * 0.36 + (i % 2) * 0.18
      if (x < 0.11 * i || x > 11.15 - 0.1 * i) continue
      // One red tile at each centre; stagger the adjacent yellow pairs
      // above and below, with two more petals on the same course.
      const offset = Math.min(Math.abs(x - 3.49), Math.abs(x - 7.81))
      if ((i === 7 && offset < 0.37) || (Math.abs(i - 7) === 1 && offset < 0.19)) {
        const color = offset < 0.01 ? 0xd86c68 : 0xf3da77
        for (const s of [-1, 1]) {
          face([tile(x, y - 0.128, 0.019), tile(x + s * 0.171, y - 0.06, 0.019),
            tile(x + s * 0.171, y + 0.06, 0.019), tile(x, y + 0.128, 0.019)], color)
        }
      } else {
        const base = tile(x, y - 0.127, 0.019)
        for (const s of [-1, 1]) face([base, tile(x + 0.18 * s, y, 0.019), tile(x, y - 0.083, 0.019)], 0xc0b8aa)
      }
    }
  }
  box(0.721, 11.37, -1.11, 10.48, 11.613, -0.707, trim)
  box(0.699, 11.51, -1.11, 10.5, 11.566, -0.664, pale)
  crest(f, 2.69, 8.7, 11.61, -0.78, 31)
  for (const x of [1.81, 5.44, 9.58]) {
    const middle = x === 5.44, w = middle ? 1.304 : 0.747, top = middle ? 10.84 : 11.313
    const g = frame([x - w, 0.363], [x + w, 0.363])
    box(x - w, 8.767, -1.43, x + w, top, 0.25, trim)
    const n = middle ? 3 : 1
    for (let i = 0; i < n; i++) {
      const center = w + (i - (n - 1) / 2) * 0.832
      const side = n === 3 && i !== 1
      opening(g, center, side ? 0.45 : 0.916, 8.871, top - 0.717, -0.109, 1, side ? 2 : 4, side ? 1 : 3)
    }
    const spring = top - 0.592
    archHead(f, { x, spring, radius: 0.582, rise: 0.41, segments: 12 }, head => {
      head.band(0, 0.409, 0.109, 0.409, pale)
      head.band(0.109, 0.409, 0.109, 0.25, slate)
      head.band(0, 0.409, 0, 0.25, dark)
      head.band(-0.055, 0.25, -0.055, 0.364, slate)
      head.band(-0.055, 0.364, -0.125, 0.328, trim)
      head.band(-0.125, 0.328, -0.125, 0.25, slate)
      if (middle) head.fan(0.26, dark, 9.375)
    })
    for (const t of [x - w, x + w - 0.142]) box(t, 8.75, 0.18, t + 0.142, top - 0.43, 0.372, pale)
    trimBands(f, x - w, x + w, [
      [spring - 0.114, spring - 0.032, 0.039, 0.182, 0.413, slate],
      [spring - 0.032, spring, 0.072, 0.182, 0.465, pale],
    ])
    if (middle) {
      for (const sign of [-1, 1]) {
        const t = x + sign * 0.531
        box(t - 0.055, 8.75, 0.183, t + 0.055, spring - 0.105, 0.426, pale)
        const c = x + sign * 1.014
        box(c - 0.328, spring, 0.194, c + 0.328, spring + 0.114, 0.383, trim)
        box(c - 0.367, spring + 0.114, 0.194, c + 0.367, spring + 0.188, 0.463, pale)
      }
      continue
    }
    box(x - 0.88, 10.89, -2.691, x + 0.88, 12.56, -0.42, trim)
    box(x - 0.931, 12.41, -2.72, x + 0.931, 12.65, -0.323, pale)
    trimBands(f, x - 0.88, x + 0.88, [
      [12.125, 12.202, 0.024, -0.46, -0.31, pale],
      [12.202, 12.41, 0.01, -0.46, -0.339, dark],
      [12.41, 12.495, 0.106, -0.46, -0.221, trim],
    ])
    for (let i = 0; i < 14; i++) {
      const t = x - 0.817 + i * 0.126
      box(t - 0.032, 12.261, -0.375, t + 0.032, 12.41, -0.263, pale)
    }
    crest(f, x - 0.873, x + 0.873, 12.65, -0.368, 10, true)
  }
  // The scan rises again behind the two crests; don't extend the rear
  // hip across the low deck or invent windows on the unseen raised body.
  box(2.63, 11.49, -8.91, 9.25, 14.651, -4.26, 0x9da8a8)
  const base = [[2.915, -4.47], [8.965, -4.47], [8.965, -8.7], [2.915, -8.7]]
  for (let i = 0; i < 4; i++) {
    const point = (j) => [base[j][0], 14.651, base[j][1]]
    face([point(i), point((i + 1) % 4), [5.944, 16.885, -6.585]], slate, 5, 1 - i * 0.062)
  }
}

export function draw(batch, { ring }) {
  const [a, b] = ring, f = rowFrame(batch, a, b, -0.68)
  const s = (4096 / TILE) / Math.hypot(21, 13)
  const map = ([x, z]) => [a[0] + (21 * x - 13 * z) * s, a[1] + (13 * x + 21 * z) * s]
  const frame = (p, q) => rowFrame(batch, map(p), map(q), -0.68)
  shell(f)
  for (const x of [bays[0], bays[2]]) bay(f, frame, x)
  entry(f)
  mansard(f, frame)
}
