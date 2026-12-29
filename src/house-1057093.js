import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const stone = 0xb2a594, cream = 0xd2c9b7, trim = 0xe4d8bf, reveal = 0x786e63
const sash = 0x726861, iron = 0x36393a, bronze = 0x535244

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function shell(f, ring, fit) {
  const { face, box, length: w } = f, [a, b] = ring
  const scale = TILE / 4096, u = (b[0] - a[0]) * scale / w, v = (b[1] - a[1]) * scale / w
  const plan = ring.map(([x, z]) => [((x - a[0]) * u + (z - a[1]) * v) * scale,
    ((z - a[1]) * u - (x - a[0]) * v) * scale])
  const top = plan.map(([x, z]) => [x, fit.roof, z]), ix = earcut(plan.flat())
  for (let i = 0; i < ix.length; i += 3) face(ix.slice(i, i + 3).map(j => top[j]), 0x79726b, 5)
  for (let i = 1; i < top.length; i++) {
    const p = top[i], q = top[(i + 1) % top.length]
    face([[p[0], -0.5, p[2]], [q[0], -0.5, q[2]], q, p], 0x988275)
  }
  // Keep the side courts open. The higher scan returns are in the connecting neck.
  box(7.26, 27.45, -16.52, 10.18, 35.39, -13.45, 0x837568)
  box(7.19, 35.33, -16.59, 10.25, 35.58, -13.38, bronze)
  box(12.22, 27.45, -20.4, 17.3, 30.18, -16.9, stone)
  box(14.48, 30.16, -20.03, 16.75, 33.82, -18.15, reveal)
}

function jambs({ face }, l, y, r, h, z, arched) {
  for (const x of [l, r]) face([[x, y, z], [x, h, z], [x, h, 0], [x, y, 0]], reveal)
  for (const t of arched ? [y] : [y, h])
    face([[l, t, z], [r, t, z], [r, t, 0], [l, t, 0]], reveal)
}

function crown(f, x, r, y, top, glass) {
  const p = (i, d, z) => [x + (r + d) * Math.cos(i * Math.PI / 10),
    y + (0.53 + d) * Math.sin(i * Math.PI / 10), z]
  for (let i = 0; i < 10; i++) {
    const a = p(i, 0, 0), b = p(i + 1, 0, 0)
    f.face([a, b, [b[0], top, 0], [a[0], top, 0]], cream)
    f.face([a, b, p(i + 1, 0, -0.22), p(i, 0, -0.22)], reveal)
    f.face([[x, y, -0.22], p(i, 0, -0.22), p(i + 1, 0, -0.22)], glass, 9.375)
    f.face([p(i, 0, 0.06), p(i, 0.16, 0.06), p(i + 1, 0.16, 0.06), p(i + 1, 0, 0.06)], trim)
  }
}

function windowBay(f, x, r, y, h, row, outer, warm) {
  const l = x - r, right = x + r, arch = row === 7
  const spring = arch ? h - 0.66 : h, glass = warm ? 0x97765a : 0x46525a
  const paint = row < 2 ? sash : cream
  jambs(f, l, y, right, spring, -0.22, arch)
  panel(f, l, y, right, spring, -0.22, glass, 9.375)
  if (arch) crown(f, x, r, spring, h, glass)
  const line = (a, b, c, d) => panel(f, a, b, c, d, -0.145, paint)
  for (const a of [l, x - 0.04, right - 0.08]) line(a, y, a + 0.08, spring)
  if (outer) for (const a of [x - r / 2, x + r / 2]) line(a, y, a + 0.044, spring)
  for (const t of [y, y + (spring - y) * 0.64, spring - 0.08]) line(l, t, right, t + 0.08)
  f.box(l - 0.11, y - 0.105, -0.215, right + 0.11, y + 0.035, 0.12, row < 2 ? stone : trim)
  if (row < 2) {
    for (let j = 0; j <= 11; j++) {
      const p = l + 2 * r * j / 11
      panel(f, p - 0.016, y, p + 0.016, y + 0.94, 0.086, iron)
    }
    for (const q of [0.22, 0.76, 0.94]) panel(f, l, y + q, right, y + q + 0.046, 0.092, iron)
  } else if (row < 6) {
    panel(f, l, h, right, h + 0.52, 0.026, stone)
    for (let i = 1; i <= 4; i++) {
      const u = l + 2 * r * i / 5
      panel(f, u - 0.077, h + 0.16, u + 0.077, h + 0.31, 0.036, reveal)
    }
    if (row === 5) f.box(l - 0.19, h + 0.43, 0.01, right + 0.19, h + 0.62, 0.26, trim)
  }
}

function balcony(f, l, r, y) {
  const { box, face } = f
  box(l, y - 0.23, -0.06, r, y, 0.96, stone)
  box(l - 0.06, y - 0.095, 0.04, r + 0.06, y + 0.05, 1.03, trim)
  for (const h of [0.18, 0.88, 1]) box(l, y + h, 0.92, r, y + h + 0.045, 0.98, iron)
  for (const x of [l, r - 0.045]) {
    box(x, y, 0.91, x + 0.045, y + 1, 0.99, iron)
    box(x, y + 1, 0, x + 0.045, y + 1.045, 0.97, iron)
  }
  for (let i = l + 0.155; i < r; i += 0.155) panel(f, i - 0.015, y, i + 0.015, y + 1, 0.95, iron)
  const n = Math.round((r - l) / 1.36)
  for (let i = 0; i < n; i++) {
    const x = l + (i + 0.5) * (r - l) / n
    for (const p of [x - 0.12, x + 0.12])
      face([[p, y - 0.22, 0], [p, y - 0.22, 0.85], [p, y - 0.95, 0]], reveal)
    face([[x - 0.12, y - 0.22, 0.85], [x + 0.12, y - 0.22, 0.85],
      [x + 0.12, y - 0.95, 0], [x - 0.12, y - 0.95, 0]], stone)
  }
}

function entry(f, x) {
  const { box } = f
  jambs(f, x - 1.12, -0.5, x + 1.12, 3.37, -0.56, false)
  panel(f, x - 1.12, -0.5, x + 1.12, 3.37, -0.56, iron)
  for (const sign of [-1, 1]) {
    const a = x + sign * 0.52, p = x + sign * 1.41, post = x + sign * 2.31
    panel(f, a - 0.421, 0.44, a + 0.421, 2.4, -0.49, 0x76563d, 9.25)
    box(a - sign * 0.28 - 0.027, 0.91, -0.5, a - sign * 0.28 + 0.027, 1.44, -0.42, 0xdaad59)
    box(p - 0.25, -0.45, -0.03, p + 0.25, 3.6, 0.28, trim)
    box(post - 0.2, -0.45, -0.06, post + 0.2, 7.28, 0.24, cream)
    for (const h of [0.29, 6.91]) box(post - 0.33, h, 0, post + 0.33, h + 0.25, 0.36, trim)
    // Scrolled shoulders read as angled faces in the raking winter light.
    const q = x + sign * 1.28, t = x + sign * 1.62
    f.face([[q, 3.28, 0.34], [q + sign * 0.23, 3.28, 0.34],
      [t + sign * 0.23, 4.22, 0.45], [t, 4.22, 0.45]], trim)
    for (const y of [0.35, 0.56, 2.75, 3.15]) box(p - 0.28, y, 0.24, p + 0.28, y + 0.09, 0.39, cream)
    const lamp = x + sign * 1.96
    box(lamp - 0.05, 1.86, 0, lamp + 0.05, 2, 0.49, bronze)
    box(lamp - 0.128, 1.81, 0.38, lamp + 0.128, 2.25, 0.64, 0xffcd77, 9.25)
    for (const y of [1.78, 2.25]) box(lamp - 0.17, y, 0.34, lamp + 0.17, y + 0.06, 0.68, bronze)
  }
  panel(f, x - 1, 2.65, x + 1, 3.25, -0.46, 0x967452, 9.25)
  box(x - 1.74, 3.37, -0.21, x + 1.74, 4.24, 0.33, cream)
  box(x - 1.82, 4.19, -0.04, x + 1.82, 4.34, 0.46, trim)
  box(x - 1.21, 3.52, 0.32, x + 1.21, 4.02, 0.38, stone)
  for (let j = -2; j <= 2; j++) {
    const u = x + 0.34 * j
    panel(f, u - 0.018, 2.65, u + 0.018, 3.25, -0.43, bronze)
  }
  box(x - 1.17, -0.49, -0.58, x + 1.17, 0.08, 0.43, reveal)
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const { length: w, box } = f, x = w / 2
  shell(f, ring, fit)
  const wall = (l, y, r, h, color) => panel(f, l, y, r, h, 0, color)
  const heights = [2.32, 2.23, 2.31, 2.38, 2.41, 2.36, 2.31, 2.64]
  let last = -0.5
  for (const [row, y] of fit.levels.entries()) {
    const h = y + heights[row], color = row < 2 ? stone : cream
    let left = 0
    if (row === 0) {
      wall(0, last, x - 1.12, y, color)
      wall(x + 1.12, last, w, y, color)
    } else wall(0, last, w, y, color)
    for (const [i, a] of fit.axes.entries()) {
      const outer = i < 2 || i > 5, r = outer ? 0.92 : 0.61
      if (row === 0 && i === 3) {
        wall(left, y, x - 1.12, h, color)
        left = x + 1.12
        continue
      }
      if (row === 0 && i === 4) continue
      wall(left, y, a - r, h, color)
      windowBay(f, a, r, y, h, row, outer, row > 1 && [1, 4, 5, 6, 7].includes(i) && row < 5)
      left = a + r
    }
    wall(left, y, w, h, color)
    last = h
  }
  wall(0, last, w, fit.parapet, cream)
  entry(f, x)
  for (let j = 1; j <= 11; j++) {
    const y = 0.61 * j
    for (const [l, r] of [[0, x - 2.5], [x + 2.5, w]]) {
      let edge = l
      for (const [i, a] of fit.axes.entries()) {
        const b = i < 2 || i > 5 ? 0.92 : 0.61
        if (a < l || a > r) continue
        panel(f, edge, y, a - b, y + 0.039, 0.016, reveal)
        edge = a + b
      }
      if (edge < r) panel(f, edge, y, r, y + 0.039, 0.016, reveal)
    }
  }
  for (const i of [0, 7]) for (const row of [3, 5])
    balcony(f, fit.axes[i] - 1.18, fit.axes[i] + 1.18, fit.levels[row] - 0.07)
  balcony(f, 7.85, 16.56, 14.82)
  for (const [y, h, z, col] of [[0.89, 1.12, 0.09, reveal], [7.06, 7.46, 0.31, stone],
    [7.46, 7.61, 0.53, trim], [21.35, 21.59, 0.27, stone], [21.56, 21.7, 0.41, trim],
    [27.75, 27.93, 0.34, bronze], [28.27, 28.6, 1.05, iron], [28.6, fit.parapet, 1.14, bronze]]) {
    if (y < 1) {
      box(0, y, -0.04, x - 2.54, h, z, col)
      box(x + 2.54, y, -0.04, w, h, z, col)
    } else box(0, y, -0.2, w, h, z, col)
  }
  for (let j = 0; j < 32; j++) {
    const u = (j + 0.5) * w / 32
    box(u - 0.092, 27.88, 0.04, u + 0.092, 28.33, 0.85, bronze)
    box(u - 0.124, 28.17, 0.34, u + 0.124, 28.26, 0.936, 0x786f5e)
  }
}
