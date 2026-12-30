import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { cappedSteps } from '../../kit/entrances.js'
import { corniceBands } from '../../kit/cornice.js'
import { trimBands } from '../../kit/trim.js'

const stone = 0xddd2c3, bright = 0xf1e6d4, seam = 0xb8a898, shadow = 0x897d73,
  iron = 0x373435, gold = 0xc79440, wood = 0x704331, inset = 0x4c3022
const landing = 2.05, porch = 5.24, ceiling = 13.42

// The front plane looks onto Barclay. Offset the two long walls separately
// to meet the slightly skewed back corners in the map ring.
function frames(batch, ring) {
  const root = rowFrame(batch, ring[0], ring[1], -0.68)
  const w = root.length
  const skew = ([x, y, z]) => {
    const t = x / w
    return [x + (0.183 * (1 - t) - 0.061 * t) * Math.max(0, -z) / 36.85, y, z]
  }
  const front = { ...root, face: (pts, ...args) => root.face(pts.map(skew), ...args) }
  function sidePoint([t, y, z]) { return [w + z, y, -t - porch] }
  const side = {
    face: (pts, ...args) => front.face(pts.map(sidePoint), ...args),
    box: (a, y, s, b, h, t, color) => root.box(w + s - 0.00165 * (porch + a), y, -b - porch,
      w + t - 0.00165 * (porch + a), h, -a - porch, color),
  }
  return { front, side }
}

function roof(f, [ridge, slope, fall]) {
  const { length: w, face, box } = f
  const p = (x, rear) => {
    const d = rear ? 36.6569 + 0.3812 * x / w : 0
    return [x, ridge + slope * Math.abs(x - w / 2) + fall * d, -d]
  }
  const low = ([x, , z]) => [x, -0.72, z]
  for (const x of [0, w / 2]) {
    const r = x + w / 2, a = p(x, true), b = p(r, true)
    face([p(x, false), p(r, false), b, a], 0x898884, 5)
    face([low(a), low(b), b, a], seam)
  }
  // Opaque inner wall, cornice on both long sides; open ends to portico.
  face([[0, -0.72, -porch], [0, -0.72, -36.6569], [0, 15.4, -36.6569], [0, 15.65, -porch]], stone)
  for (const x of [0, w]) {
    const d = x === 0 ? 36.6569 : 37.0381
    trimBands(f, x, x, [
      [ceiling, 13.65, 0.17, -d, -0.02, bright],
      [13.65, 13.8, 0.24, -d, -0.02, seam],
      [13.8, 15.21, 0.14, -d, -0.02, stone],
      [15.21, 15.43, 0.33, -d, -0.02, seam],
      [15.43, 16.07, 0.43, -d, -0.02, bright],
    ])
  }
  face([[0, ceiling, 0], [w, ceiling, 0], [w, ceiling, -porch], [0, ceiling, -porch]], shadow)
  for (const x of [4, 8, 12, 16, 20, 24]) box(x, ceiling - 0.048, -porch, x + 0.07, ceiling, -0.35, seam)
  for (const z of [-3.5, -1.99]) box(0, ceiling - 0.057, z, w, ceiling, z + 0.07, seam)
  corniceBands(f, 0, w, ceiling, [
    [13.98, -0.41, 0.09, bright],
    [14.14, -0.41, 0.17, seam],
    [15.21, -0.41, 0.07, stone],
    [15.47, -0.41, 0.24, seam],
    [15.93, -0.41, 0.39, bright],
  ])
  const x = w / 2
  face([[0, 15.6, 0], [x, ridge, 0], [w, 15.6, 0]], 0xc8bbad)
  for (const s of [-1, 1]) {
    for (const [lo, hi, z, color] of [[-0.24, 0.02, 0.33, seam], [0.02, 0.5, 0.46, bright], [0.5, 0.64, 0.5, stone]]) {
      const a = (t, d) => [x + s * x, 15.68 + t, d], b = (t, d) => [x, ridge + t, d]
      face([a(lo, z), b(lo, z), b(hi, z), a(hi, z)], color)
      face([a(lo, z), b(lo, z), b(lo, -0.3), a(lo, -0.3)], color, 0, 0.58)
      face([a(hi, z), b(hi, z), b(hi, -0.3), a(hi, -0.3)], color, 0, 1.05)
      face([a(lo, z), a(hi, z), a(hi, -0.3), a(lo, -0.3)], color, 0, 0.74)
    }
    face([[x, ridge, -0.3], [x, ridge + 0.64, -0.3], [x + s * x, 16.32, -0.3], [x + s * x, 15.68, -0.3]], stone)
  }
  // Narrow dark niche and small relief in the tympanum.
  box(x - 0.63, 15.91, -0.01, x + 0.63, 18.43, 0.04, shadow)
  face([[x - 0.41, 16, 0.09], [x + 0.37, 16, 0.09], [x + 0.26, 17.61, 0.17], [x - 0.29, 17.57, 0.17]], seam)
  box(x - 0.19, 17.59, 0.04, x + 0.19, 18, 0.2, seam)
  box(x - 0.29, 19.26, -2.05, x + 0.29, 20.26, -1.18, seam)
  box(x - 0.13, 20.21, -1.73, x + 0.13, 24.79, -1.47, gold)
  box(x - 1.31, 23.47, -1.75, x + 1.31, 23.76, -1.45, gold)
}

function column({ face, box }, x) {
  const z = -1.53
  box(x - 0.91, landing, z - 0.91, x + 0.91, 2.18, z + 0.91, stone)
  const profile = [[2.18, 0.9], [2.25, 0.93], [2.33, 0.92], [2.39, 0.78],
    [2.46, 0.83], [2.56, 0.75], [5.92, 0.73], [5.96, 0.73], [9.36, 0.68],
    [9.4, 0.68], [12.68, 0.63], [12.75, 0.72], [13.02, 0.75]]
  for (let i = 0; i < 16; i++) {
    const point = (j, [y, radius]) => [x + radius * Math.cos(j * Math.PI / 8), y, z + radius * Math.sin(j * Math.PI / 8)]
    for (let k = 1; k < profile.length; k++) {
      const a = profile[k - 1], b = profile[k]
      face([point(i, a), point(i, b), point(i + 1, b), point(i + 1, a)],
        [7, 9].includes(k) ? seam : bright, 0, (k === 3 || k === 6 || k === 8 || k === 10 ? 1 : 0.93) * (0.89 + 0.15 * Math.cos(i * Math.PI / 8)))
    }
  }
  box(x - 0.98, 12.97, z - 0.73, x + 0.98, 13.32, z + 0.73, seam)
  box(x - 1.02, 13.32, z - 0.77, x + 1.02, ceiling, z + 0.77, bright)
  for (const s of [-1, 1]) {
    const spiral = (j, r, d) => [x + s * (0.79 + r * Math.sin(j * Math.PI / 8)), 13.055 + r * Math.cos(j * Math.PI / 8), z + d]
    for (let j = 0; j < 16; j++) {
      face([spiral(j, 0.34, 0.79), spiral(j + 1, 0.34, 0.79), spiral(j + 1, 0.34, -0.79), spiral(j, 0.34, -0.79)], stone, 0, 0.88 + 0.18 * Math.cos(j * Math.PI / 8))
      for (const d of [-0.79, 0.79]) face([spiral(j, 0, d), spiral(j, 0.34, d), spiral(j + 1, 0.34, d)], bright)
    }
    for (let j = 0; j < 26; j++) {
      const r = 0.31 - 0.009 * j
      face([spiral(j, r, 0.8), spiral(j, r - 0.042, 0.8), spiral(j + 1, r - 0.051, 0.8), spiral(j + 1, r - 0.009, 0.8)], shadow)
    }
  }
}

function steps(f) {
  const { face, box, length: w } = f
  box(0, -0.72, -porch, w, landing, -0.39, stone)
  // Keep the two end sections of the platform beneath the short iron guards.
  for (const l of [0, w - 2.52]) {
    box(l, -0.72, -0.39, l + 2.52, landing, 0.15, stone)
    for (let i = 0; i <= 16; i++) {
      const x = l + i * 0.154
      box(x, landing, 0.05, x + 0.028, 3.13, 0.079, iron)
      face([[x - 0.02, 3.13, 0.08], [x + 0.046, 3.13, 0.08], [x + 0.014, 3.23, 0.08]], iron)
    }
    for (const y of [2.19, 2.92]) box(l, y, 0.033, l + 2.5, y + 0.046, 0.1, iron)
  }
  cappedSteps(f, {
    start: -0.39, height: landing, risers: 12, run: 0.263,
    bottom: -0.65, thickness: 0.043, nosing: 0.02,
    body: [2.52, w - 2.52, seam], tread: [2.52, w - 2.52, stone],
  })
  for (const x of [2.61, 10.94, 15.93, w - 2.61]) {
    for (const [z, y] of [[-0.73, landing], [1, 1.04], [2.48, 0.14]]) box(x, y - 0.14, z - 0.03, x + 0.046, y + 0.88, z + 0.03, iron)
    box(x, landing + 0.85, -0.76, x + 0.046, landing + 0.9, -0.39, iron)
    for (const t of [0, 0.046])
      face([[x + t, 2.9, -0.39], [x + t, 2.95, -0.39], [x + t, 1.04, 2.51], [x + t, 0.99, 2.51]], iron)
    face([[x, 2.95, -0.39], [x + 0.046, 2.95, -0.39], [x + 0.046, 1.04, 2.51], [x, 1.04, 2.51]], iron)
  }
}

// The three masonry walls are made in strips so door leaves and windows
// can sit behind the wall plane, rather than on top of a solid extrusion.
function jambs({ face }, l, y, r, h, z, back) {
  for (const x of [l, r]) face([[x, y, z], [x, h, z], [x, h, back], [x, y, back]], shadow)
  for (const t of [y, h]) face([[l, t, z], [r, t, z], [r, t, back], [l, t, back]], seam, 0, t === h ? 0.62 : 1)
}

function portals(f, doors) {
  const { box, length: w } = f
  const wall = -porch, z = wall - 0.38
  let prev = 0
  for (const [i, [l, r, h]] of doors.entries()) {
    panel(f, prev, landing, l, ceiling, wall, seam)
    panel(f, l, h, r, ceiling, wall, seam)
    prev = r
    jambs(f, l, landing, r, h, wall, z)
    panel(f, l, landing, r, h, z, inset)
    const cx = (l + r) / 2
    for (const x of [l, cx]) {
      const L = x + 0.045, R = x + cx - l - 0.045
      panel(f, L, landing + 0.04, R, h - 0.04, z + 0.025, wood)
      for (const [b, top] of [[2.21, 2.73], [2.96, 5.03], [5.31, h - 0.23]]) {
        panel(f, L + 0.13, b, R - 0.13, top, z + 0.047, inset)
        panel(f, L + 0.19, b + 0.072, R - 0.19, top - 0.07, z + 0.063, wood)
      }
      const u = x === l ? cx - 0.16 : cx + 0.16
      box(u, 3.11, z + 0.025, u + 0.044, 3.51, z + 0.13, gold)
    }
    box(l, 5.11, z, r, 5.22, z + 0.16, i === 1 ? shadow : inset)
    if (i === 1) {
      panel(f, l + 0.17, 2.12, r - 0.17, 5.11, z + 0.086, iron, 9.375)
      box(cx - 0.04, 2.12, z + 0.08, cx + 0.04, 5.11, z + 0.15, inset)
    }
  }
  panel(f, prev, landing, w, ceiling, wall, seam)
  for (const x of [2.15, w - 3.46]) {
    box(x, 3.48, wall - 0.01, x + 1.2, 4.93, wall + 0.06, iron)
    box(x, 2.72, wall - 0.01, x + 1.2, 3.28, wall + 0.06, shadow)
  }
  for (let y = 9; y < ceiling; y += 0.54) panel(f, 0, y, w, y + 0.017, wall + 0.012, 0xaa9b89)
}

function returnWall(f, centers) {
  const { box } = f, length = 31.7981
  const bottom = 3.4, head = 9.08, sill = 1.7
  const piers = (l, r) => {
    panel(f, l, -0.72, r, ceiling, 0, stone)
    for (let y = 2.2; y < 13.4; y += 0.53) panel(f, l, y, r, y + 0.015, 0.011, 0xcabbac)
  }
  let prev = 0
  for (const x of centers) {
    const l = x - 0.72, r = x + 0.72
    piers(prev, l)
    prev = r
    panel(f, l, -0.72, r, 0.04, 0, seam)
    panel(f, l, sill, r, bottom, 0, stone)
    panel(f, l, head, r, ceiling, 0, stone)
    jambs(f, l, 0.04, r, sill, 0, -0.13)
    panel(f, l, 0.04, r, sill, -0.13, iron)
    for (let j = 1; j <= 7; j++) panel(f, l + j * 0.18, 0.04, l + j * 0.18 + 0.039, sill, 0.026, shadow)
    jambs(f, l, bottom, r, head, 0, -0.25)
    panel(f, l, bottom, r, head, -0.25, 0x80939a, 9.375)
    for (let j = 0; j <= 5; j++) {
      const y = bottom + (head - bottom - 0.067) * j / 5
      box(l, y, -0.25, r, y + 0.067, -0.17, seam)
    }
    box(l - 0.08, bottom - 0.13, -0.17, r + 0.08, bottom, 0.093, seam)
    box(l, 10.36, -0.01, r, 11.77, 0.05, seam)
    box(l + 0.09, 10.45, 0.044, r - 0.09, 11.67, 0.072, bright)
  }
  piers(prev, length)
  box(0, sill - 0.085, -0.12, length, sill + 0.074, 0.105, seam)
  for (const t of [1.38, 30.45]) box(t, -0.1, -0.012, t + 0.12, ceiling, 0.17, shadow)
}

export function draw(batch, { ring, fit }) {
  const { front, side } = frames(batch, ring)
  roof(front, fit.roof)
  steps(front)
  for (const x of fit.columns) column(front, x)
  portals(front, fit.doors)
  returnWall(side, fit.sideBays)
}
