import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { rectReveal } from '../../kit/sash.js'
import { TILE } from '../../geo.js'

const stone = 0x998774, buff = 0xb29e89, cap = 0xe2d1af, bronze = 0x393536
const glass = 0x37464c, screen = 0x79908a, roof = 0x746e68

// Cut down the rear arc behind the long upper deck, retaining the mapped facets.
function shell(f, outline) {
  function prism(points, top) {
    const ix = earcut(points.flat())
    const at = (i, h) => [points[i][0], h, points[i][1]]
    for (let i = 0; i < ix.length; i += 3)
      f.face(ix.slice(i, i + 3).map(k => at(k, top)), roof, 5)
    for (let i = 0; i < points.length; i++) {
      const j = (i + 1) % points.length
      f.face([at(i, -0.7), at(j, -0.7), at(j, top), at(i, top)], stone, 0, 0.9)
    }
  }
  const rear = outline.slice(16, 24)
  const a = [-14, -54], b = [24, -54]
  prism([...outline.slice(0, 16), rear[0], b, a, rear.at(-1), ...outline.slice(24)], 18.88)
  prism([...rear, a, b], 14.77)
}

function pier(f, l, r, h, depth) {
  f.box(l, -0.55, -0.24, r, h, depth, buff)
  f.box(l - 0.04, h - 0.16, -0.25, r + 0.04, h, depth + 0.07, cap)
  f.box(l, h - 1.33, -0.25, r, h - 1.12, depth + 0.04, cap)
  // Sparse irregular ashlar faces between continuous joints.
  for (let i = 1; i * 0.32 < h - 1.42; i++) {
    const y = i * 0.32, w = (r - l) / 4
    panel(f, l, y, r, y + 0.018, depth + 0.012, stone)
    panel(f, l + (i * 7 % 13) * w / 5, y + 0.02, l + ((i * 7 % 13) / 5 + 1.4) * w,
      y + 0.31, depth + 0.012, i % 3 ? 0xa5927d : 0x90816f)
  }
}

function curtain(f, l, r, cols, center = false) {
  const width = (r - l) / cols
  for (const [bottom, top, rails] of [[0, 13.54, [3.18, 4.01, 4.97, 6.43, 7.83, 9.05, 10.27, 11.46, 12.6]],
    [15.23, 17.76, [16.89]]]) {
    panel(f, l, bottom, r, top, 0.035, bottom > 0 && !center ? 0x889293 : glass, 9.375)
    if (!bottom) panel(f, l, 9.05, r, 10.27, 0.059, screen)
    else panel(f, l, 16.89, r, top, 0.059, 0x8d9486)
    for (let i = 0; i <= cols; i++) {
      const x = l + i * width
      f.box(x - 0.04, bottom, 0.03, x + 0.04, top, 0.134, bronze)
    }
    for (const y of rails) panel(f, l, y - 0.042, r, y + 0.042, 0.15, bronze)
  }
  if (center) {
    for (const i of [1, 6]) panel(f, l + (i + 0.22) * width, 6.8, l + (i + 0.72) * width, 7.94, 0.08, 0xca995e, 9.25)
  }
  f.box(l - 0.12, 13.54, 0, r + 0.12, 13.85, 0.47, cap)
  f.box(l - 0.26, 14.97, 0, r + 0.26, 15.23, 0.46, cap)
  f.box(l, 17.76, -0.32, r, 19.16, 0.26, 0x534e4e)
  f.box(l, 19.09, -0.33, r, 19.22, 0.32, bronze)
}

function stacked(f, l, r) {
  for (const y of [0, 4.61, 9.22, 13.83]) {
    panel(f, l, y, r, y + 4.61, 0.03, glass, 9.375)
    f.box(l, y + 3.43, 0.02, r, y + 4.61, 0.17, bronze)
    const x = (l + r) / 2
    panel(f, x - 0.062, y, x + 0.062, y + 3.43, 0.124, bronze)
    panel(f, l, y + 2.5, r, y + 2.6, 0.146, bronze)
  }
}

// The lantern fronts have continuous glass, but the long wings have pairs
// punched into the stone below a shared high window band.
function wing(f, first, count) {
  const pitch = 7.1, end = first + count * pitch, face = 0.33
  const reveal = { from: 0.035, to: face, color: stone, light: [1.1, 0.72, 0.5, 0.8] }
  const wall = (l, y, r, h) => panel(f, l, y, r, h, face, stone, 0, 0.94)
  // Broad terminal parapets and the narrow posts between them follow
  // the high returns along each edge, not the shorter corner bay rhythm.
  for (const [l, r] of [[0, first + 0.38], [end - 0.38, f.length]]) {
    f.box(l, -0.5, -0.1, r, 20.4, face, stone)
    f.box(l, 19.18, -0.14, r, 19.39, 0.39, cap)
  }
  for (let j = 1; j < count; j++) {
    const x = first + j * pitch
    f.box(x - 0.38, -0.5, -0.14, x + 0.38, 20.4, face, stone)
  }
  for (let j = 0; j < count; j++) {
    const x = first + (j + 0.5) * pitch
    const l = x - pitch / 2 + 0.38, r = x + pitch / 2 - 0.38
    let bottom = -0.5
    for (const y of [0.81, 5.28, 9.75]) {
      const h = y + 2.7
      wall(l, bottom, r, y)
      wall(l, y, x - 2.4, h)
      wall(x + 2.4, y, r, h)
      rectReveal(f, x - 2.4, y, x + 2.4, h, reveal)
      panel(f, x - 2.4, y, x + 2.4, h, 0.035, glass, 9.375)
      f.box(x - 0.21, y, 0.03, x + 0.21, h, 0.29, buff)
      f.box(x - 2.55, h, 0.27, x + 2.55, h + 0.23, 0.43, cap)
      f.box(x - 2.4, y - 0.13, 0.29, x + 2.4, y, 0.39, buff)
      bottom = h
    }
    wall(l, bottom, r, 14.11)
    f.box(l, 13.91, 0.28, r, 14.11, 0.41, cap)
    panel(f, l, 14.11, r, 17.48, 0.035, 0x57636a, 9.375)
    f.box(x - 0.17, 14.11, 0.02, x + 0.17, 17.48, 0.24, bronze)
    panel(f, l, 16.71, r, 16.82, 0.12, bronze)
    f.box(l, 17.48, -0.17, r, 19.02, 0.31, bronze)
    f.box(x - 0.077, 19.02, 0, x + 0.077, 20.21, 0.15, bronze)
    f.box(l, 20.21, 0, r, 20.32, 0.15, bronze)
  }
}

// Each side uses the same surveyed orientation: a corner toward the junction.
function crown(f) {
  const s = Math.SQRT1_2
  function square(cx, d, radius, bottom, height, color) {
    const at = (x, y, z) => [cx + (x - z) * s, y, -d + (x + z) * s]
    const half = radius * s
    function block(l, y, z, r, h, front, c) {
      const corners = (t) => [at(l, t, front), at(r, t, front), at(r, t, z), at(l, t, z)]
      const top = corners(h), low = corners(y)
      f.face(top, c, 0, 1.06)
      f.face(low, c, 0, 0.64)
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4
        f.face([low[i], low[j], top[j], top[i]], c, 0, i % 2 ? 0.84 : 1)
      }
    }
    block(-half, bottom, -half, half, height, half, color)
    block(-half - 0.05, height - 1.63, -half - 0.05, half + 0.05, height - 1.43, half + 0.05, cap)
    return { block, half }
  }
  for (const [x, d, radius] of [[-8.9, 12.8, 8.2], [19.15, 12.4, 8.5], [-8, 36, 9], [18.7, 37, 10]])
    square(x, d, radius, 18.83, 23.56, stone)
  square(5.8, 24.5, 13, 18.84, 25.22, stone)
  const { block, half: a } = square(5.8, 24.5, 8.35, 25.17, 29.66, bronze)
  for (const side of [-1, 1]) {
    const e = side * (a - 0.89)
    for (const other of [-1, 1]) {
      const k = other * (a - 0.89)
      block(e - 0.98, 24.9, k - 0.98, e + 0.98, 40.95, k + 0.98, stone)
      for (const y of [29.62, 36.97, 39.88, 40.88])
        block(e - 1, y - 0.08, k - 1, e + 1, y + 0.07, k + 1, cap)
    }
    for (const i of [-2.22, 0, 2.22]) {
      const blade = e + 0.19 * side
      block(i - 0.21, 29.62, blade - 0.23, i + 0.21, 40.75, blade + 0.23, buff)
      block(blade - 0.23, 29.62, i - 0.21, blade + 0.23, 40.75, i + 0.21, buff)
      block(i - 0.24, 25.1, e - 0.98, i + 0.24, 29.66, e + 0.98, buff)
      block(e - 0.98, 25.1, i - 0.24, e + 0.98, 29.66, i + 0.24, buff)
    }
    for (const y of [29.27, 36.83, 39.27]) {
      block(-a, y, e - 0.27, a, y + 0.56, e + 0.27, bronze)
      block(e - 0.27, y, -a, e + 0.27, y + 0.56, a, bronze)
    }
  }
}

export function draw(batch, spec) {
  const ring = spec.ring
  const at = (i) => rowFrame(batch, ring[i], ring[(i + 1) % ring.length], -0.68)
  const f = at(0), [x, z] = ring[0], dx = ring[1][0] - x, dz = ring[1][1] - z
  const unit = TILE / 4096 / Math.hypot(dx, dz)
  shell(f, ring.map(([a, b]) => [((a - x) * dx + (b - z) * dz) * unit, ((b - z) * dx - (a - x) * dz) * unit]))
  crown(f)
  pier(f, -0.53, 2.01, 20.45, 0.62)
  pier(f, 7.96, f.length + 0.53, 20.45, 0.62)
  curtain(f, 2.01, 7.96, 8, true)
  for (const i of [1, 37]) {
    const g = at(i), w = g.length
    const l = i === 1 ? 0.43 : w - 3.32
    curtain(g, l, l + 2.89, 2)
    if (i === 1) pier(g, l + 2.89, w, 20.15, 0.34)
    else pier(g, 0, l, 20.15, 0.34)
  }
  for (const i of [2, 36]) {
    const g = at(i)
    stacked(g, 0.04, g.length - 0.04)
  }
  for (const i of [3, 35]) {
    const g = at(i), w = g.length
    pier(g, 0, (w - 6.12) / 2, 20.24, 0.33)
    pier(g, (w + 6.12) / 2, w, 20.24, 0.33)
    curtain(g, (w - 6.12) / 2, (w + 6.12) / 2, 7)
  }
  wing(at(5), 3.65, 4)
  const left = at(33)
  wing(left, left.length - 17.32, 2)
}
