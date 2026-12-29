import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'
import { lettering } from './lettering.js'

const brick = 0x996449, ash = 0x826655, buff = 0xc6ab83, pale = 0xe3cfaa,
  iron = 0x322f2a, glass = 0x45555b, gold = 0xab8951, canvas = 0x27252b

function mass(f, ring, { base, upper, rim }) {
  const { face, box, length } = f
  const [[a, b], [c, d]] = ring, k = TILE ** 2 / 4096 ** 2 / length
  const plan = ring.map(([x, z]) => [
    ((x - a) * (c - a) + (z - b) * (d - b)) * k,
    ((z - b) * (c - a) - (x - a) * (d - b)) * k,
  ])
  const p = ([x, z], y) => [x, y, z]
  function slab(loop, lo, hi, first) {
    for (let i = first; i < loop.length; i++) {
      const l = loop[i], r = loop[(i + 1) % loop.length]
      face([p(l, lo), p(r, lo), p(r, hi), p(l, hi)], brick, 0, 0.89)
    }
    const ix = earcut(loop.flat())
    for (let i = 0; i < ix.length; i += 3)
      face(ix.slice(i, i + 3).map(j => p(loop[j], hi)), 0x877d74, 5)
  }
  slab(plan, -0.64, base, 1)
  slab([[6.8, -5], [9.3, -5], [9.3, -2.9], [21.8, -2.9], [21.8, -5.2],
    [23.8, -5.2], [23.8, -22.4], [12, -22.4], [12, -21], [6.8, -21]], base, upper, 0)
  box(0, base - 0.03, -0.48, length, rim, 0.015, brick)
  box(0, rim - 0.06, -0.54, length, rim + 0.05, 0.09, buff)
}

function canopy(f, center, [radius, y, h, depth]) {
  const { box, face } = f
  // Shallow barrel roof. Both valances stand clear of the jambs.
  for (let i = 0; i < 16; i++) {
    const s = i / 8 - 1, t = s + 1 / 8
    const arc = (a, z) => [center + radius * a, h - 0.43 * a * a, z]
    const edge = (a) => [center + radius * a, y, depth]
    face([arc(s, 0), arc(t, 0), arc(t, depth), arc(s, depth)], canvas, 0, 1 - s / 4)
    face([edge(s), edge(t), arc(t, depth), arc(s, depth)], canvas)
  }
  box(center - radius, y, 0, center + radius, h - 0.44, depth - 0.012, 0x211e21)
  for (const dx of [-radius, radius]) {
    const x = center + dx
    box(x - 0.021, 0, depth - 0.066, x + 0.021, y, depth - 0.024, gold)
    box(x - 0.044, 0, depth - 0.089, x + 0.044, 0.1, depth - 0.001, iron)
    box(x - 0.018, y, 0, x + 0.018, h - 0.43, depth, canvas)
  }
  for (const z of [1, 2.85]) box(center - 0.075, y - 0.02, z - 0.07, center + 0.075, y, z + 0.07, 0xffebbc, 9.25)
  lettering(f, '210', center, y + 0.058, depth + 0.012, null, 0.127, 0xfff8e5)
}

export function draw(batch, spec) {
  const { ring, fit } = spec, { center: c, base } = fit
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const { length: w, box, face } = f
  const panel = (l, y, r, h, z, color, kind) =>
    face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
  mass(f, ring, fit)
  const wall = [[0, -0.64], [w, -0.64], [w, base], [0, base]], holes = []
  function cut(l, y, r, h, z) {
    holes.push(wall.length)
    const loop = [[l, y], [r, y], [r, h], [l, h]]
    wall.push(...loop)
    for (let i = 0; i < 4; i++) {
      const a = loop[i], b = loop[(i + 1) % 4]
      face([[...a, z], [...b, z], [...b, 0], [...a, 0]], ash)
    }
  }
  function window(x, y, width, height, barred) {
    const l = x - width / 2, r = x + width / 2, h = y + height
    cut(l, y, r, h, -0.145)
    panel(l, y, r, h, -0.145, iron)
    const n = width > 1.5 ? 3 : 1
    for (let j = 0; j < n; j++) {
      const a = l + width * j / n, b = a + width / n
      panel(a + 0.045, y + 0.05, b - 0.045, h - 0.05, -0.132, glass, 9.375)
    }
    panel(l, y + height * 0.51, r, y + height * 0.51 + 0.052, -0.106, iron)
    if (y < 7) box(l - 0.055, y - 0.09, -0.16, r + 0.055, y, 0.068, buff)
    else panel(l - 0.052, y - 0.085, r + 0.052, y, 0.038, buff)
    if (barred) {
      for (let j = 0; j < 8; j++) {
        const p = l + 0.035 + j * (width - 0.07) / 7
        box(p - 0.012, y, 0.038, p + 0.012, h - 0.22, 0.065, iron)
      }
      for (const b of [y, y + 0.86, h - 0.24]) box(l - 0.038, b, 0.03, r + 0.038, b + 0.035, 0.08, iron)
    }
  }
  // Beyond the entrance photograph carry the paired lights and course rhythm
  // as an inferred pattern, stopping below the measured setback.
  for (let j = 0; j < 10; j++) {
    const y = j === 0 ? 0.57 : 3.27 + (j - 1) * 2.76
    if (j) window(c, y, 1.86, 1.64, false)
    for (const side of [-1, 1]) {
      for (const dx of [2.67, 4, 6.35, 7.68, 10.06, 11.39, 13.6])
        window(c + side * dx, y, 0.9, 1.64, !j && dx <= 4)
    }
  }
  for (const y of [5.91, 25.5]) {
    box(0, y, -0.04, w, y + 0.1, 0.095, ash)
    box(0, y + 0.1, -0.045, w, y + 0.16, 0.14, buff)
    for (let x = 0.08; x < w - 0.1; x += 0.166) panel(x, y - 0.09, x + 0.085, y, 0.056, buff)
  }
  for (const side of [-1, 1]) {
    const x = c + side * 1.67, l = x - 0.48, r = x + 0.48
    const a = side < 0 ? 0 : r, b = side < 0 ? l : w
    box(a, -0.33, -0.05, b, 0.38, 0.078, ash)
    box(a, 0.38, -0.05, b, 0.438, 0.11, buff)
    // Alternating quoin lengths leave a strip of brick below each lantern.
    for (let i = 0; i < 18; i++) {
      const b = i / 3, size = i < 10 ? (i % 2 ? 0.24 : 0.35) : 0.485
      for (const q of [l, r - size]) box(q, b, -0.02, q + size - 0.009, b + 0.326, 0.126, (i + side) % 3 ? buff : ash)
    }
    face([[l, 6, 0.13], [x, 6.36, 0.13], [r, 6, 0.13]], ash)
    for (const t of [-1, 1]) face([[x, 6.29, 0.17], [x + t * 0.51, 5.94, 0.17],
      [x + t * 0.51, 6.03, 0.17], [x, 6.38, 0.17]], pale)
    box(x - 0.16, 5.42, 0.1, x + 0.16, 5.98, 0.2, pale)
    box(x - 0.2, 5.31, 0.09, x + 0.2, 5.44, 0.23, buff)
    for (let i = 0; i < 47; i++) {
      const b = 0.052 + i * 0.069
      for (const t of [-0.35, 0, 0.35]) {
        const a = x + t + 0.17 * (i % 2)
        const left = Math.max(l, a - 0.17), right = Math.min(r, a + 0.17)
        if (right > left) panel(left, b, right, b + 0.056, 0.013, i % 3 ? 0x885236 : 0x7b4934)
      }
    }
    box(x - 0.033, 2.91, 0.08, x + 0.033, 4.24, 0.205, iron)
    box(x - 0.056, 2.83, 0, x + 0.056, 2.90, 0.425, iron)
    box(x - 0.15, 2.33, 0.22, x + 0.15, 2.81, 0.52, 0xffdfa0, 9.25)
    for (const y of [2.28, 2.78]) box(x - 0.183, y, 0.19, x + 0.183, y + 0.055, 0.55, iron)
    for (const t of [-0.146, 0, 0.146]) box(x + t - 0.014, 2.33, 0.51, x + t + 0.014, 2.81, 0.535, iron)
    const u = c + side * 1.06
    box(u - 0.13, 2.46, -0.05, u + 0.13, 5.18, 0.094, pale)
    const k = c + side * 3.34
    face([[k - 0.19, 1.88, 0.04], [k + 0.19, 1.88, 0.04], [k + 0.35, 2.22, 0.04], [k - 0.35, 2.22, 0.04]], buff)
  }
  box(c - 1.19, 4.91, -0.04, c + 1.19, 5.18, 0.107, pale)
  cut(c - 1.12, 0, c + 1.12, 2.41, -0.232)
  panel(c - 1.12, 0, c + 1.12, 2.41, -0.232, iron)
  box(c - 1.12, 0, -0.24, c + 1.12, 0.083, 0.052, ash)
  for (const t of [-1, 1]) {
    const x = c + t * 0.435
    panel(x - 0.398, 0.12, x + 0.398, 2.07, -0.214, 0x8d9095, 9.375)
    box(x - 0.4, 0.11, -0.225, x + 0.4, 0.36, -0.179, gold)
    for (let j = -2; j <= 2; j++) {
      const a = x + 0.153 * j
      box(a - 0.01, 0.36, -0.201, a + 0.01, 2.04, -0.166, iron)
      for (const y of [0.48, 1.19, 1.95]) {
        const loop = (k, r) => [a + r * Math.cos(k * Math.PI / 4), y + r * Math.sin(k * Math.PI / 4), -0.156]
        for (let k = 0; k < 8; k++) face([loop(k, 0.061), loop(k + 1, 0.061), loop(k + 1, 0.076), loop(k, 0.076)], iron)
      }
    }
    const a = c + t * 0.102
    box(a - 0.017, 0.76, -0.17, a + 0.017, 1.16, -0.096, gold)
    const u = c + t * 1.015
    box(u - 0.119, 0, -0.237, u + 0.119, 2.007, 0.061, buff)
    const profile = [[0, 0.26], [0.08, 0.34], [0.16, 0.32], [0.29, 0.39], [0.45, 0.35], [0.57, 0.42],
      [0.63, 0.43], [0.67, 0.34], [0.71, 0.4], [0.83, 0.27], [1.13, 0.22], [1.28, 0.12], [1.31, 0]]
    const point = (i, [y, r]) => [c + t * 1.74 + r * Math.cos(i * Math.PI / 6), y, 0.67 + r * Math.sin(i * Math.PI / 6)]
    for (let j = 1; j < profile.length; j++) for (let i = 0; i < 12; i++) {
      const a = profile[j - 1], b = profile[j]
      const pts = [point(i, a), point(i + 1, a), point(i + 1, b)]
      if (b[1]) pts.push(point(i, b))
      face(pts, j < 8 ? (j === 5 ? ash : pale) : 0x485536, 0, 0.84 + 0.21 * Math.cos(i / 2))
    }
  }
  const arch = (i, delta, z) => [c + i * (0.075 + 0.018 * delta), 2.095 + 0.27 * delta - 0.157 * (i / 12) ** 2, z]
  for (let i = -12; i < 12; i++) {
    const p = (k) => [c + k * 0.093, 2.423, 0.048]
    face([arch(i, 0, 0.076), arch(i + 1, 0, 0.076), arch(i + 1, 1, 0.076), arch(i, 1, 0.076)], i % 4 ? buff : ash)
    face([arch(i, 1, 0.076), arch(i + 1, 1, 0.076), p(i + 1), p(i)], ash)
    face([arch(i, 0, 0.076), arch(i + 1, 0, 0.076), arch(i + 1, 0, -0.213), arch(i, 0, -0.213)], ash)
  }
  lettering(f, '210', c + 1.021, 1.72, 0.07, null, 0.08, iron, 1, 0)
  canopy(f, c, fit.canopy)
  const tris = earcut(wall.flat(), holes)
  for (let i = 0; i < tris.length; i += 3)
    face(tris.slice(i, i + 3).map(j => [...wall[j], 0]), brick)
}
