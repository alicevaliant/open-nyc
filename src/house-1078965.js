import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'
import { wallPlan } from './facades.js'

const grade = -0.68
const red = 0xb36350, buff = 0xe1c284, trim = 0xe4cf9f, chalk = 0xf4e8cc
const iron = 0x383234, shade = 0x795746, shingle = 0x9d594e

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function sash(f, x, y, w, h) {
  const mid = (y + h) / 2, l = x - w / 2, r = x + w / 2
  for (const side of [l, r - 0.06]) f.box(side, y, -0.23, side + 0.06, h, -0.06, trim)
  for (const bottom of [y, h - 0.06]) f.box(l, bottom, -0.21, r, bottom + 0.06, -0.07, trim)
  for (const [low, high, z] of [[y, mid, -0.2], [mid, h, -0.16]]) {
    panel(f, l + 0.05, low, r - 0.05, high, z, 0x47505a, 9.375)
    for (let i = 1; i < 4; i++) {
      const u = l + 0.05 + (w - 0.1) * i / 4
      panel(f, u - 0.014, low, u + 0.014, high, z + 0.021, trim)
    }
    for (let i = 1; i < 3; i++) {
      const v = low + (high - low) * i / 3
      panel(f, l + 0.05, v - 0.014, r - 0.05, v + 0.014, z + 0.031, trim)
    }
  }
  f.box(l + 0.04, mid - 0.031, -0.21, r - 0.04, mid + 0.031, -0.091, chalk)
  f.box(l - 0.09, y - 0.105, -0.226, r + 0.09, y, 0.094, chalk)
}

function elevation(m, a, b, fit, side) {
  const f = rowFrame(m, a, b, grade)
  const { face, box, length } = f
  const { axes, width, cellar } = side ? fit.broad : fit.pearl
  const color = side ? buff : 0xc87059
  const holes = []
  const code = wallPlan(length, fit.cornice, 1, length, 3, 0, 'blank').code
  function brick(x, y) {
    const at = i => (a[i] + (b[i] - a[i]) * x / length) * TILE / 4096
    return m.vertex(at(0), y + grade, at(1), color, 3, code, x / 2.39)
  }
  for (const x of axes) {
    const l = x - width / 2, r = x + width / 2
    for (const [y, h] of fit.rows) {
      if (!side && x === axes[2] && y < 3) {
        holes.push([x - 1.02, 1.18, x + 1.02, fit.head])
        continue
      }
      holes.push([l, y, r, h])
      sash(f, x, y, width, h)
      if (side) face([[l, h, 0.018], [r, h, 0.018], [r + 0.1, h + 0.32, 0.018], [l - 0.1, h + 0.32, 0.018]], red)
    }
  }
  // Open each strip only at a mapped aperture, using the blank brick shader elsewhere.
  const cuts = [...new Set([-0.5, fit.cornice, ...holes.flatMap(([, y, , h]) => [y, h])])].sort((u, v) => u - v)
  for (let i = 1; i < cuts.length; i++) {
    const y = cuts[i - 1], h = cuts[i], edges = [0, length]
    for (const [l, low, r, high] of holes) if (low <= y && h <= high) edges.push(l, r)
    edges.sort((u, v) => u - v)
    for (let j = 0; j < edges.length; j += 2) {
      const l = edges[j], r = edges[j + 1]
      m.quad(brick(l, y), brick(r, y), brick(r, h), brick(l, h))
    }
  }
  for (const [l, y, r, h] of holes) {
    const outline = [[l, y], [r, y], [r, h], [l, h]]
    for (let i = 0; i < 4; i++) {
      const p = outline[i], q = outline[(i + 1) % 4]
      face([[...p, 0], [...q, 0], [...q, -0.34], [...p, -0.34]], shade, 0, i === 2 ? 0.63 : 1)
    }
  }
  box(0, -0.2, -0.01, length, 1, 0.035, buff)
  box(0, 1, -0.01, length, 1.06, 0.072, trim)
  box(0, fit.belt, -0.045, length, fit.belt + 0.2, 0.082, chalk)
  for (const i of cellar) {
    const x = axes[i], l = x - width / 2, r = x + width / 2
    panel(f, l, 0.12, r, 0.66, 0.05, 0x292830)
    face([[l, 0.66, 0.05], [r, 0.66, 0.05], [r + 0.09, 0.99, 0.05], [l - 0.09, 0.99, 0.05]], side ? red : shade)
    box(l - 0.04, 0.06, 0.026, r + 0.04, 0.14, 0.114, chalk)
    for (let n = 1; n < 7; n++) {
      const p = l + width * n / 7
      panel(f, p - 0.015, 0.13, p + 0.015, 0.66, 0.065, iron)
    }
  }
  const top = fit.cornice, e = fit.eave
  box(0, top - 0.04, -0.02, length, top + 0.07, 0.118, trim)
  box(0, top + 0.07, -0.06, length, e, 0.091, 0xc7ae7d)
  box(0, e - 0.21, -0.06, length, e - 0.08, 0.248, trim)
  box(0, e - 0.08, -0.06, length, e, 0.34, chalk)
  for (let x = 0.16; x < length - 0.16; x += 0.49) box(x - 0.062, top + 0.088, 0.09, x + 0.062, e - 0.21, 0.179, trim)
  const pipe = side ? length - 0.53 : length - 0.62
  box(pipe - 0.059, 0.12, 0.084, pipe + 0.059, e - 0.14, 0.212, iron)
  return f
}

function entrance(f, fit) {
  const { box, face } = f
  const x = fit.pearl.axes[2], h = fit.head, top = fit.belt + 0.2
  const l = x - 1.55, r = x + 1.55
  box(l, -0.16, -0.34, r, 1.18, 1.07, trim)
  for (let i = 1; i <= 5; i++) {
    const z = 1.07 + 0.265 * i, y = (6 - i) * 1.18 / 6
    box(l, -0.12, z - 0.265, r, y, z, trim)
    box(l - 0.035, y - 0.056, z - 0.26, r + 0.035, y + 0.003, z + 0.035, chalk)
  }
  panel(f, x - 1.02, 1.18, x + 1.02, h, -0.33, trim)
  panel(f, x - 0.78, 1.19, x + 0.78, h - 0.69, -0.26, 0x372a24)
  for (let i = 0; i < 16; i++) {
    const arc = n => [x + 0.78 * Math.cos(Math.PI * n / 16), h - 0.69 + 0.6 * Math.sin(Math.PI * n / 16), -0.26]
    face([[x, h - 0.69, -0.26], arc(i), arc(i + 1)], 0x665039)
  }
  for (const p of [l + 0.22, r - 0.22]) {
    for (const z of [0.14, 0.82]) {
      const ring = (n, y, radius) => [p + radius * Math.cos(n * Math.PI / 6), y, z + radius * Math.sin(n * Math.PI / 6)]
      for (let i = 0; i < 12; i++) {
        face([ring(i, 1.36, 0.226), ring(i + 1, 1.36, 0.226), ring(i + 1, h - 0.1, 0.18), ring(i, h - 0.1, 0.18)], chalk, 0, 0.85 + 0.16 * Math.sin(i * Math.PI / 6))
      }
      box(p - 0.25, 1.18, z - 0.25, p + 0.25, 1.36, z + 0.25, chalk)
      box(p - 0.25, h - 0.12, z - 0.25, p + 0.25, h, z + 0.25, trim)
    }
    for (let i = 0; i <= 5; i++) {
      const z = 1.09 + i * 0.265, y = 1.18 - i * 1.18 / 6
      box(p - 0.022, y - 0.27, z - 0.022, p + 0.022, y + 0.9, z + 0.022, iron)
    }
    const rail = (a, y, z) => [[p - 0.035, y + a, z], [p + 0.035, y + a, z]]
    for (const a of [0.845, 0.9]) face([...rail(a, 1.18, 1.09), ...rail(a, 1.18 / 6, 2.415).reverse()], iron)
    for (const side of [-0.035, 0.035]) {
      const u = p + side
      face([[u, 2.025, 1.09], [u, 2.08, 1.09], [u, 1.097, 2.415], [u, 1.042, 2.415]], iron)
    }
  }
  box(l - 0.06, h, -0.02, r + 0.06, top, 1.13, chalk)
  box(l - 0.16, top - 0.13, -0.02, r + 0.16, top + 0.03, 1.22, trim)
  for (const y of [top + 0.16, top + 1]) {
    box(l, y, 1.05, r, y + 0.07, 1.12, iron)
    for (const u of [l, r - 0.07]) box(u, y, 0, u + 0.07, y + 0.07, 1.05, iron)
  }
  for (let i = 0; i <= 18; i++) {
    const u = l + (r - l) * i / 18, t = i % 18 === 0 ? 0.07 : 0.019
    box(u - t, top, 1.085 - t, u + t, top + 1.08, 1.085 + t, iron)
  }
}

function dormer(f, x, h, air) {
  const { box, face } = f
  const w = air ? 0.57 : 0.68, z = -0.49
  for (const side of [-1, 1]) {
    const p = x + side * w
    face([[p, h + 0.27, z], [p, h + 1.89, z], [p, h + 1.89, -1.83]], trim)
  }
  box(x - w, h + 0.27, z - 0.34, x + w, h + 1.89, z, trim)
  panel(f, x - w + 0.14, h + 0.49, x + w - 0.14, h + 1.73, z + 0.023, 0x4e5155, 9.375)
  for (let j = 1; j < 4; j++) {
    const p = x + (w - 0.14) * (j - 2) / 2
    panel(f, p - 0.02, h + 0.49, p + 0.02, h + 1.73, z + 0.053, trim)
    const y = h + 0.49 + j * 0.31
    panel(f, x - w + 0.14, y - 0.021, x + w - 0.14, y + 0.021, z + 0.067, trim)
  }
  box(x - w - 0.08, h + 1.89, -1.92, x + w + 0.08, h + 1.98, z + 0.16, shingle)
  if (air) {
    box(x - 0.37, h + 0.53, z, x + 0.37, h + 1.03, z + 0.47, 0xdad8c7)
    panel(f, x - 0.31, h + 0.59, x + 0.31, h + 0.98, z + 0.49, 0x565155)
  }
}

function roofRail({ box }, l, r, d, y) {
  box(l, y - 0.23, -d - 0.12, r, y + 0.14, -d + 0.12, trim)
  box(l, y + 0.81, -d - 0.1, r, y + 0.89, -d + 0.1, chalk)
  const count = 10 * Math.round((r - l) / 3.15)
  for (let i = 0; i <= count; i++) {
    const p = l + i * (r - l) / count, post = i % 10 === 0, w = post ? 0.128 : 0.037
    box(p - w, y + 0.14, -d - w, p + w, y + (post ? 0.96 : 0.81), -d + w, trim)
    if (post) box(p - 0.089, y + 0.96, -d - 0.089, p + 0.089, y + 1.12, -d + 0.089, chalk)
  }
}

function roof(f, side, fit) {
  const { face, box, length } = f
  const { eave, cap, court, tail } = fit
  // Local Pearl frame: x toward Broad, d positive into the lot. Split the
  // two skews where the eaves meet, and the rear edge at the low court.
  const left = d => [1.41874 * d / 22.24251, -d]
  const rear = x => [x, -12.40515 + (x - 2.74367) * 0.86766 / 17.21244]
  const corner = [length, 0], back = rear(19.95611)
  const knee = d => length + 2.48572 * d / 11.53749 - 3.04 / 0.97757
  const hip = [knee(3.45), -3.45], end = rear(knee(11.685))
  const a = left(3.45), b = left(6.25), c = [10.6, -6.25], e = rear(10.6)
  const g = rear(2.74367), j = left(12.40515), k = left(22.24251), t = [3.28303, -22.16043]
  const at = ([x, z], y) => [x, y, z]
  const level = (shape, y) => face(shape.map(p => at(p, y)), 0x776e68, 5)
  function wall(p, q, y, h = y, low = -0.5) {
    face([at(p, low), at(q, low), at(q, h), at(p, y)], red)
  }
  face([at(left(0), eave), at(corner, eave), at(hip, cap), at(a, cap)], shingle)
  face([at(corner, eave), at(back, eave), at(end, cap), at(hip, cap)], shingle)
  level([a, hip, [knee(6.25), -6.25], b], cap)
  level([[knee(6.25), -6.25], end, e, c], cap)
  level([b, c, e, j], court)
  level([j, g, t, k], tail)
  wall(left(0), a, eave, cap)
  wall(a, b, cap)
  wall(b, j, court)
  wall(j, k, tail)
  wall(k, t, tail)
  wall(t, g, tail)
  wall(g, j, tail, tail, court)
  wall(g, e, court)
  wall(b, c, cap, cap, court)
  wall(c, e, cap, cap, court)
  wall(e, end, cap)
  wall(end, back, cap, eave)
  roofRail(f, 0.51, hip[0], 3.45, cap)
  roofRail(side, 2.88, 11.21, 3.04, cap)
  for (const x of [5.98, 11.86]) dormer(f, x, eave, false)
  for (const x of [3.34, 7.86]) dormer(side, x, eave, true)
  for (const [x, d, h, w] of [[16.2, 0.78, 16, 0.51], [15.28, 11.2, 18.02, 0.49], [5.61, 6.94, 16.43, 0.52]]) {
    box(x - w, d > 6 ? court : eave, -d - 0.43, x + w, h - 0.12, -d + 0.43, red)
    box(x - w - 0.05, h - 0.12, -d - 0.49, x + w + 0.05, h, -d + 0.49, shade)
  }
}

export function draw(m, { ring: [a, b, c], fit }) {
  const f = elevation(m, a, b, fit, false)
  const side = elevation(m, b, c, fit, true)
  entrance(f, fit)
  side.box(0.44, 1.53, 0, 1.36, 3.45, 0.076, iron)
  panel(side, 0.52, 1.61, 1.28, 3.38, 0.081, 0x51493d)
  roof(f, side, fit)
}
