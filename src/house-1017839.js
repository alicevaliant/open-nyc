import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'
import { wallPlan } from './facades.js'

// 44 Union Square. The measured west elevation stops at the shop transom.
const brick = 0x964f40, shade = 0x713e33, trim = 0xefe6d2, stone = 0xd9cebb
const joint = 0x948778, iron = 0x282931, grade = -0.68
const centers = [2.3, 5.17, 8.72, 12.09, 15.45, 19.01, 22]

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function lights(f, y, h, upper) {
  let prev = 0
  for (const [i, x] of centers.entries()) {
    const entry = !upper && i === 3, w = entry ? 0.79 : upper ? 0.667 : 0.686
    const l = x - w, r = x + w
    panel(f, prev, y, l, h, 0, brick, 0.25)
    prev = r
    const corners = [[l, y], [r, y], [r, h], [l, h]]
    for (let j = 0; j < 4; j++) {
      const a = corners[j], b = corners[(j + 1) % 4]
      f.face([[...a, 0], [...b, 0], [...b, -0.2], [...a, -0.2]], j === 0 ? stone : shade)
    }
    panel(f, l, y, r, h, -0.2, entry ? 0x292735 : i % 3 ? 0x42536a : 0x384458, 9.375)
    for (let j = 0; j <= 4; j++) {
      const t = l + 0.03 + j * (w - 0.03) / 2
      panel(f, t - 0.021, y, t + 0.021, h, -0.15, iron)
    }
    for (let j = 0; j <= 6; j++) {
      const t = y + 0.04 + j * (h - y - 0.08) / 6
      panel(f, l, t - 0.022, r, t + (j === 3 ? 0.06 : 0.022), -0.139, iron)
    }
    if (entry) {
      for (const a of [l - 0.22, r]) f.box(a, y, -0.05, a + 0.22, h + 0.16, 0.12, trim)
      f.box(l - 0.28, h, -0.04, r + 0.28, h + 0.21, 0.2, stone)
    } else {
      f.face([[x - 0.104, h, 0.06], [x + 0.104, h, 0.06], [x + 0.166, h + 0.39, 0.1],
        [x - 0.166, h + 0.39, 0.1]], stone)
      for (const s of [-1, 1]) {
        const t = x + s * 0.3
        f.face([[t, h, 0.009], [t + 0.024, h, 0.009], [t + 0.024 + s * 0.16, h + 0.38, 0.009],
          [t + s * 0.16, h + 0.38, 0.009]], shade)
      }
    }
    if (upper) f.box(l - 0.09, y - 0.125, -0.055, r + 0.09, y, 0.154, trim)
  }
  panel(f, prev, y, f.length, h, 0, brick, 0.25)
}

function portico(f) {
  const { length: w, box, face } = f
  for (const [b, h] of [[4.49, 5.72], [8.5, 10.19], [12.82, 14.94]]) panel(f, 0, b, w, h, 0, brick, 0.25)
  lights(f, 5.72, 8.5, false)
  lights(f, 10.19, 12.82, true)
  for (const x of [0, w - 0.88]) {
    for (let i = 0; i < 20; i++) box(x, 4.76 + 0.44 * i, -0.032, x + 0.88, 5.17 + 0.44 * i, 0.1, stone)
  }
  for (const [y, h, z, c] of [[4.4, 4.58, 0.26, joint], [4.58, 4.81, 0.38, trim], [5.54, 5.72, 0.19, stone],
    [13.43, 13.66, 0.54, trim], [13.66, 14.54, 0.4, stone], [14.54, 14.65, 0.54, joint],
    [14.65, 14.84, 0.66, trim], [14.84, 15.03, 0.74, stone]]) box(-0.04, y, -0.06, w + 0.04, h, z, c)
  for (let i = 0; i <= 24; i++) {
    const x = 0.25 + (w - 0.5) * i / 24
    box(x - 0.16, 13.64, 0.393, x + 0.16, 14.54, 0.477, trim)
    for (const dx of [-0.084, 0.084]) panel(f, x + dx - 0.017, 13.72, x + dx + 0.017, 14.51, 0.482, joint)
  }
  for (const [i, x] of [7.14, 10.19, 14.03, 17.02].entries()) {
    box(x - 0.57, 4.76, -0.018, x + 0.57, 5.7, 0.53, stone)
    panel(f, x - 0.41, 4.91, x + 0.41, 5.51, 0.54, joint)
    for (const [y, t, depth] of [[5.65, 0.61, 0.66], [5.83, 0.54, 0.62], [6, 0.5, 0.59],
      [13.04, 0.47, 0.63], [13.21, 0.55, 0.69]]) box(x - t, y, -0.02, x + t, y + 0.18, depth, trim)
    if (i === 0 || i === 3) box(x - 0.45, 6.16, -0.02, x + 0.45, 13.06, 0.46, stone)
    else {
      const at = (n, y, r) => [x + r * Math.cos(n * Math.PI / 10), y, 0.25 + r * Math.sin(n * Math.PI / 10)]
      for (let j = 0; j < 20; j++) face([at(j, 6.16, 0.465), at(j + 1, 6.16, 0.465),
        at(j + 1, 13.06, 0.398), at(j, 13.06, 0.398)], trim, 0, 0.83 + 0.17 * Math.sin(j * Math.PI / 10))
    }
  }
}

function crest(f) {
  const { box, face, length: w } = f, x = 12.09
  box(0, 14.99, -0.36, w, 15.54, 0.28, stone)
  for (const [l, r] of [[0, 7.21], [17.07, w]]) {
    box(l, 15.54, -0.28, r, 15.7, 0.3, trim)
    box(l, 16.42, -0.31, r, 16.58, 0.34, trim)
    for (let j = 0; j <= 7; j++) {
      const t = l + 0.34 + j * (r - l - 0.68) / 7
      if (j % 3 === 0 || j === 7) box(t - 0.31, 15.7, -0.26, t + 0.31, 16.42, 0.27, j === 3 ? brick : stone)
      else for (const dx of [-0.31, -0.1, 0.11, 0.32]) {
        const a = t + dx
        box(a - 0.044, 15.7, -0.08, a + 0.044, 16.42, 0.147, stone)
        box(a - 0.08, 15.92, -0.118, a + 0.08, 16.17, 0.19, trim)
      }
    }
  }
  face([[6.17, 14.97, 0.49], [18.01, 14.97, 0.49], [x, 17.99, 0.49]], stone)
  for (const s of [-1, 1]) {
    const edge = (p, t, z) => [x + s * 5.92 * p, 18.14 - 3.13 * p + t, z]
    for (const [lo, hi, z, c] of [[-0.42, -0.29, 0.59, joint], [-0.29, -0.1, 0.73, trim], [-0.1, 0, 0.79, joint]])
      face([edge(0, lo, z), edge(1, lo, z), edge(1, hi, z), edge(0, hi, z)], c)
    face([edge(0, 0, 0.79), edge(1, 0, 0.79), edge(1, 0, -1.1), edge(0, 0, -1.1)], joint)
    for (let i = 0; i < 12; i++) {
      const u = (i + 0.5) / 12, a = x + s * (0.78 + 1.22 * u), y = 16.39 - 0.25 * Math.sin(Math.PI * u)
      box(a - 0.053, y, 0.475, a + 0.053, y + 0.117, 0.57, joint)
    }
  }
  // Concentric stone mouldings and a small inset; no lettering.
  const p = (i, r, z) => [x + Math.cos(i * Math.PI / 16) * r, 16.24 + Math.sin(i * Math.PI / 16) * r, z]
  for (let i = 0; i < 32; i++) {
    for (const [a, b, z, c] of [[0.58, 0.76, 0.613, trim], [0.49, 0.58, 0.627, joint]])
      face([p(i, a, z), p(i + 1, a, z), p(i + 1, b, z), p(i, b, z)], c)
    face([p(i, 0.49, 0.601), p(i + 1, 0.49, 0.601), [x, 16.24, 0.601]], 0x576d7e)
  }
  panel(f, x - 0.19, 16.02, x + 0.19, 16.47, 0.607, 0xb8734e)
}

function mass(batch, ring, f, fit) {
  const { well, ridge, shoulder, hall, rear, ledge, high, end } = fit
  const [a, b] = ring, unit = TILE / 4096
  const u = (b[0] - a[0]) * unit / f.length, v = (b[1] - a[1]) * unit / f.length
  const plan = ring.map(([x, z]) => [((x - a[0]) * u + (z - a[1]) * v) * unit,
    ((z - a[1]) * u - (x - a[0]) * v) * unit])
  // Preserve fitted ground-floor bays in their original direction and pitch.
  for (const [i, corner] of ring.entries()) {
    const next = ring[(i + 1) % ring.length], dx = (corner[0] - next[0]) * unit, dz = (corner[1] - next[1]) * unit
    const len = Math.hypot(dx, dz), sun = (-dz * 0.86 - dx * 0.51) / len
    const light = 0.74 + 0.25 * Math.max(0, sun) + 0.09 * sun
    const p = wallPlan(len, 19, 1, i === 0 || i === 5 ? 12 : 0, 6, 1929, undefined, 'retail')
    // Three party-wall edges were blind in the original packed tile.
    const code = i >= 1 && i <= 3 ? 1 + (4096 + Math.round(p.code * 65536) % 4096) / 65536 : p.code
    const vertex = ([x, z], y, t) => batch.vertex(x * unit, y, z * unit, 0xc17d5d,
      2 + light * (0.75 + 0.25 * (y + 2) / 21), code, t)
    const h = grade + (i ? well : 4.49)
    batch.quad(vertex(next, -2, p.left), vertex(corner, -2, p.left + p.bays),
      vertex(corner, h, p.left + p.bays), vertex(next, h, p.left))
  }
  const tris = earcut(plan.flat())
  for (let i = 0; i < tris.length; i += 3) f.face(tris.slice(i, i + 3).map(j => [plan[j][0], well, plan[j][1]]), 0x8d8580, 5)
  // Continuous lower plate and separately sampled levels around the light well.
  const slab = (l, r, d, back, h) => f.box(l, well - 0.05, -back, r, h, -d, 0x8a7770)
  slab(0.04, 2.07, 0.1, 44.4, 15.13)
  slab(2.07, 7.95, 7.77, 17.8, 17.81)
  slab(16.03, 23.95, 7.77, 17.8, 17.68)
  slab(18.42, 23.99, 9.68, 17.77, shoulder)
  slab(2.07, 23.95, 17.8, 27.6, hall)
  slab(2.07, 15.85, 27.6, 42.4, rear)
  slab(15.85, 19.7, 27.6, 37.64, ledge)
  slab(19.7, 23.74, 27.6, 37.64, high)
  slab(8.06, 24.9, 38.01, 44.69, end)
  const section = [[0.32, 15.45], [3.2, ridge], [7.77, 16.82]]
  for (let i = 0; i < 2; i++) {
    const [d, h] = section[i], [e, k] = section[i + 1]
    const at = (x) => [[x, well - 0.03, -d], [x, h, -d], [x, k, -e], [x, well - 0.03, -e]]
    const l = at(2.07), r = at(23.97)
    f.face(l, shade)
    f.face(r, shade)
    f.face([l[1], r[1], r[2], l[2]], 0x777b7e, 5)
    if (i) f.face([l[2], r[2], r[3], l[3]], brick)
    else f.face([l[0], r[0], r[1], l[1]], brick)
  }
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], grade)
  mass(batch, ring, f, fit)
  portico(f)
  crest(f)
}
