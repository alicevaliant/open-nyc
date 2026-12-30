import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const brick = 0xb99a83, recess = 0x735950, light = 0xd4bca7, stone = 0xb4a497,
  coping = 0x88796e, sash = 0xede4d2, trim = 0x6c5851, slate = 0x89817c

function slab({ face }, plan, y, h, skip = 0) {
  const at = (i, height) => [plan[i][0], height, -plan[i][1]]
  const ids = earcut(plan.flat())
  for (let j = 0; j < ids.length; j += 3)
    face(ids.slice(j, j + 3).map(i => at(i, h)), slate, 5)
  for (let i = skip; i < plan.length; i++) {
    const j = (i + 1) % plan.length
    face([at(i, y), at(j, y), at(j, h), at(i, h)], brick, 0, 0.85)
  }
}

function roof(f, ring) {
  const { box, face, length: w } = f
  const [a, b] = ring, t = (TILE / 4096) ** 2 / w
  const u = t * (b[0] - a[0]), v = t * (b[1] - a[1])
  const plan = ring.map(([x, z]) => [u * (x - a[0]) + v * (z - a[1]), v * (x - a[0]) - u * (z - a[1])])
  slab(f, plan, -0.65, 27.97, 1)
  slab(f, [[1, 2.55], [13.84, 2.55], [13.84, 8.5], [13.35, 8.5], [13.35, 11.35],
    [13.84, 11.35], [13.84, 20.8], [1.96, 20.8], [1.96, 15.55], [4.95, 15.55],
    [4.95, 8.3], [1, 8.3]], 27.97, 31.14)
  for (const [l, r, d, end, h] of [[10.55, 13.56, 6.55, 8.9, 34.14], [10.28, 12.86, 10.1, 12.8, 34.06]]) {
    box(l, 31.14, -end, r, h - 0.12, -d, coping)
    box(l - 0.05, h - 0.12, -end - 0.05, r + 0.05, h, -d + 0.05, slate, 5)
  }
  // Radial fall in the highest cluster; tank body and support inferred.
  const p = (i, r, h) => [11.33 + r * Math.cos(i * Math.PI / 10), h, -15.23 + r * Math.sin(i * Math.PI / 10)]
  for (let i = 0; i < 20; i++) {
    const side = (r, y, h, c) => face([p(i, r, y), p(i + 1, r, y), p(i + 1, r, h), p(i, r, h)], c)
    side(1.35, 31.14, 32.75, trim)
    side(1.87, 32.75, 37.04, i % 2 ? 0x987765 : 0x94735e)
    for (const y of [32.78, 33.48, 34.44, 35.64, 36.91]) side(1.89, y, y + 0.05, trim)
    face([p(i, 1.98, 37.04), p(i + 1, 1.98, 37.04), p(0, 0, 38.28)], coping, 5)
  }
}

function wall({ face, box, length: w }, { bays, levels }) {
  const rectangle = (l, y, r, h) => [[l, y], [r, y], [r, h], [l, h]]
  const panel = (l, y, r, h, z, color, kind = 0) => face(rectangle(l, y, r, h).map(p => [...p, z]), color, kind)
  const field = rectangle(0, -0.65, w, 29.08), holes = []
  function cut(l, y, r, h, depth) {
    const rim = rectangle(l, y, r, h)
    holes.push(field.length)
    field.push(...rim)
    for (let i = 0; i < 4; i++) {
      const a = rim[i], b = rim[(i + 1) % 4]
      face([[...a, 0], [...b, 0], [...b, -depth], [...a, -depth]], recess)
    }
  }
  levels.forEach(([y, h], j) => bays.forEach(([l, r], i) => {
    if (!j && i === 3) return
    cut(l, y, r, h, 0.21)
    panel(l, y, r, h, -0.21, (i + j) % 4 ? 0x657688 : 0x526476, 9.25 + 0.125 * (i % 2))
    for (const x of [l, r - 0.055]) panel(x, y, x + 0.055, h, -0.156, sash)
    for (const t of [y, (y + h) / 2, h - 0.057]) panel(l, t, r, t + 0.057, -0.145, sash)
    box(l - 0.103, y - 0.112, -0.21, r + 0.103, y, 0.146, light)
    box(l - 0.04, h, -0.02, r + 0.04, h + 0.058, 0.046, trim)
    if (j === 0) {
      const n = i === 0 || i === 6 ? 7 : 5
      for (let k = 0; k < n; k++) {
        const x = l + (k + 0.5) * (r - l) / n
        box(x - 0.018, y, -0.022, x + 0.018, h, 0.018, sash)
      }
      for (const t of [y + 0.18, y + 0.94, h - 0.13]) box(l, t, 0.015, r, t + 0.037, 0.05, sash)
    }
    if (j === 2 && (i === 2 || i === 4)) {
      box(l + 0.04, y, -0.15, r - 0.04, y + 0.37, 0.335, stone)
      for (let k = 0; k < 6; k++) panel(l + 0.11 + k * 0.09, y + 0.07, l + 0.169 + k * 0.09, y + 0.31, 0.35, trim)
    }
  }))
  cut(7.99, 0.048, 9.21, 2.32, 0.94)
  panel(7.99, 0.048, 9.21, 2.32, -0.94, 0x281f24)
  for (const x of [7.79, 9.21]) box(x, 0, -0.02, x + 0.2, 2.32, 0.09, light)
  box(7.76, 2.32, -0.1, 9.44, 2.54, 0.12, light)
  box(7.79, -0.12, -0.93, 9.41, 0.048, 0.21, stone)
  const ids = earcut(field.flat(), holes)
  for (let j = 0; j < ids.length; j += 3) face(ids.slice(j, j + 3).map(i => [...field[i], 0]), brick)

  // Dressed plinth and horizontal grooves interrupted by the grilles and passage.
  for (let i = 0; i <= bays.length; i++) {
    const l = i === 4 ? 9.41 : i ? bays[i - 1][1] : 0
    const r = i === 3 ? 7.79 : i === bays.length ? w : bays[i][0]
    box(l, -0.43, -0.02, r, 0.69, 0.045, stone)
    box(l, 0.69, -0.03, r, 0.76, 0.095, light)
    for (let j = 0; j < 9; j++) {
      const y = 0.91 + 0.414 * j
      panel(l, y, r, y + 0.04, 0.013, recess)
    }
  }
  for (const y of [2.62, 4.87]) box(0, y, -0.02, w, y + 0.07, 0.064, trim)
  for (let j = 0; j < 44; j++) {
    const y = 5.86 + j * 0.428, width = j % 2 ? 0.64 : 0.94
    for (const l of [0, w - width]) box(l, y, -0.03, l + width, y + 0.363, 0.056, 0xb59883)
  }
}

function cornice({ length: w, box }) {
  box(0, 27.97, -0.29, w, 29.08, -0.002, brick)
  for (const [y, h, d, c] of [[5.27, 5.4, 0.184, trim], [5.4, 5.54, 0.32, coping],
    [5.54, 5.66, 0.37, light], [24.78, 24.9, 0.11, trim], [24.9, 25.06, 0.21, coping],
    [25.06, 25.28, 0.35, trim], [25.28, 25.36, 0.38, light], [27.87, 28, 0.19, trim],
    [28, 28.13, 0.24, light], [29.08, 29.14, 0.115, coping]])
    box(-0.032, y, -0.34, w + 0.032, h, d, c)
  for (const [y, n, width, height] of [[5.27, 42, 0.128, 0.14], [27.87, 22, 0.21, 0.204]]) {
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * w / n
      box(x - width / 2, y - height, -0.02, x + width / 2, y, 0.154, stone)
    }
  }
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  roof(f, ring)
  wall(f, fit)
  cornice(f)
  const { box, length: end } = rowFrame(batch, ring.at(-1), ring[0], -0.68)
  for (const [y, h] of [[5.4, 5.59], [25, 25.3], [27.97, 28.1]]) box(0, y, -0.14, end, h, 0.24, coping)
  for (const [y, h] of fit.levels.slice(-2)) {
    box(end - 4.28, y, -0.01, end - 3.21, h, 0.04, light)
    box(end - 4.21, y + 0.06, 0.025, end - 3.28, h - 0.06, 0.065, 0x627587, 9.25)
    box(end - 4.22, y + 0.71, 0.057, end - 3.27, y + 0.77, 0.08, sash)
  }
}
