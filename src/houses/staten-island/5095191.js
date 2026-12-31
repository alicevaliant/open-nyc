import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { curtainGrid } from '../../kit/curtain.js'
import { rakeBands } from '../../kit/rake.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'

const brick = 0x92604e, shadow = 0x563b35, stone = 0xd5cebd
const cap = 0x443f41, slate = 0x424753, metal = 0x27282d, glass = 0x425566

// Clip courses with their wall patches so no joint spans an opening.
function masonry(f, l, r, y, h, color = brick) {
  panel(f, l, y, r, h, 0, color)
  for (let a = 0.084; a + 0.009 < Math.min(3.5, h); a += 0.084) {
    if (a >= y) panel(f, l, a, r, a + 0.009, 0.008, 0x9d7160)
  }
}

const reveal = { to: -0.18, color: shadow, light: [1, 0.87, 0.6, 0.77] }

function narrowLights(f) {
  masonry(f, 0, 9.03, -0.72, 0.83)
  masonry(f, 0, 9.03, 2.54, 3.42)
  let start = 0
  for (const x of [2.33, 4.57, 6.78]) {
    const l = x - 0.29, r = x + 0.29
    masonry(f, start, l, 0.83, 2.54)
    rectReveal(f, l, 0.83, r, 2.54, reveal)
    panel(f, l, 0.83, r, 2.54, reveal.to, 0x25282d, 9.375)
    sashFrame(f, l, 0.83, r, 2.54, {
      stiles: [0.05, -0.14, metal], rails: [0.06, -0.14, metal], at: [2.48], inset: 0.05,
    })
    f.box(l - 0.03, 0.79, -0.19, r + 0.03, 0.9, 0.1, cap)
    start = r
  }
  masonry(f, start, 9.03, 0.83, 2.54)
}

function foldedLights(f) {
  const l = 5.5, r = 8.88
  masonry(f, 0, l, -0.72, 4.03)
  masonry(f, r, f.length, -0.72, 4.03)
  masonry(f, l, r, -0.72, -0.34)
  masonry(f, l, r, 0.85, 1.3)
  masonry(f, l, r, 3.56, 4.03)
  // The return has a broad middle light, not equal thirds. Below the
  // brick spandrel only the left mullion is clear; assume alignment.
  for (const [bottom, levels, color] of [[1.3, [2.08, 2.81, 3.56], glass], [-0.34, [0.85], 0x303238]]) {
    rectReveal(f, l, bottom, r, levels.at(-1), reveal)
    curtainGrid(f, {
      bays: [l, 6.2, 7.99, r], bottom, levels, z: reveal.to, glass: () => color,
      mullion: { half: 0.04, back: -0.01, front: 0.09, color: metal },
      rail: y => f.box(l, y - 0.065, -0.19, r, y, -0.075, metal),
    })
  }
  f.box(l - 0.07, 1.23, -0.19, r + 0.08, 1.36, 0.15, cap)
  f.box(l, 0.84, -0.19, r, 0.94, 0.11, cap)
}

function plinth(batch, ring, f) {
  const dx = ring[1][0] - ring[0][0], dz = ring[1][1] - ring[0][1]
  const scale = f.length / (dx * dx + dz * dz)
  const plan = ring.map(([x, z]) => {
    x -= ring[0][0]
    z -= ring[0][1]
    return [(dx * x + dz * z) * scale, (dx * z - dz * x) * scale]
  })
  const triangles = earcut(plan.flat())
  const point = (i) => [plan[i][0], 4.03, plan[i][1]]
  for (let i = 0; i < triangles.length; i += 3) {
    f.face(triangles.slice(i, i + 3).map(point), slate)
  }
  for (let i = 0; i < ring.length; i++) {
    const wall = rowFrame(batch, ring[i], ring[(i + 1) % ring.length], -0.68)
    const { box, length: w } = wall
    if (i === 0) {
      narrowLights(f)
      masonry(f, 13.49, w, -0.72, 3.42)
      panel(f, 0, 3.42, w, 4.04, 0, brick)
    } else if (i === 1) {
      masonry(wall, 0, w, -0.72, 4.03, 0x805143)
    } else if (i === 2) {
      foldedLights(wall)
    } else {
      panel(wall, 0, -0.72, w, 4.03, 0, brick)
    }
    const h = i === 0 ? 3.91 : 4.06
    box(-0.026, h - 0.46, -0.04, w + 0.026, h, 0.074, stone)
    box(-0.02, h - 0.5, -0.02, w + 0.02, h - 0.46, 0.058, shadow)
  }
}

// Two gabled spans meet beneath the lantern. Each long plane rises
// slightly at the crossing, independent of the steeper slope across it.
function span(f, point, length, width, eave, peak, visible) {
  const { face } = f
  if (visible) glazedGable(f, width, eave, peak)
  for (const end of visible ? [length] : [0, length]) {
    const p = (x, h) => point(x, h, end)
    face([p(-width, 4), p(width, 4), p(width, eave), p(-width, eave)], brick)
    face([p(-width, eave), p(width, eave), p(0, peak)], brick)
  }
  for (const sign of [-1, 1]) {
    const x = width * sign
    face([point(x, 4, 0), point(x, 4, length), point(x, eave, length), point(x, eave, 0)], 0x805547)
    const slope = (d) => [point(x, eave, d), point(0, d === length / 2 ? 10.24 : peak, d)]
    for (const [a, b] of [[0, length / 2], [length / 2, length]]) {
      const [l, r] = slope(a), [s, t] = slope(b)
      face([l, r, t], slate, 0, sign < 0 ? 0.88 : 1.15)
      face([l, t, s], slate, 0, sign < 0 ? 0.88 : 1.15)
    }
    if (visible) {
      face([point(x, eave, -0.13), point(0, peak, -0.13), point(0, peak - 0.19, -0.13),
        point(x, eave - 0.19, -0.13)], metal)
      face([point(x, eave, -0.13), point(0, peak, -0.13), point(0, peak, 0), point(x, eave, 0)], slate)
    }
  }
}

function lantern({ face }) {
  // The four roof corners point along the two ridges, not along the valleys.
  for (let i = 0; i < 4; i++) {
    const p = (t, h, r = 2.98) => {
      const a = i * Math.PI / 2, u = r * (1 - t), v = r * t
      return [10.76 + u * Math.cos(a) - v * Math.sin(a), h, -14.25 + u * Math.sin(a) + v * Math.cos(a)]
    }
    const strip = (l, r, y, h, width, color, kind = 0) =>
      face([p(l, y, width), p(r, y, width), p(r, h, width), p(l, h, width)], color, kind)
    strip(0, 1, 7.2, 10.23, 4.32, 0x544849)
    face([p(0, 10.23, 4.32), p(1, 10.23, 4.32), p(1, 10.23), p(0, 10.23)], slate)
    strip(0, 1, 10.23, 14.08, 2.98, 0x544849)
    strip(0.12, 0.88, 12.7, 14, 3.02, 0x556c85, 9.375)
    for (let j = 0; j <= 8; j++) {
      const t = 0.12 + 0.095 * j
      strip(t - 0.009, t + 0.009, 12.69, 14.04, 3.06, metal)
    }
    strip(0.1, 0.9, 13.49, 13.36, 3.06, metal)
    strip(0, 1, 14.06, 14.34, 3.3, metal)
    face([p(0, 14.06, 3.3), p(1, 14.06, 3.3), p(1, 14.06), p(0, 14.06)], cap)
    face([p(0, 14.34, 3.3), p(1, 14.34, 3.3), [10.76, 18.02, -14.25]], 0x495161, 0, i % 2 ? 0.85 : 1.15)
  }
}

// The front glass follows the roof under a deep dark rake. Return both
// jambs to the glazing; only the middle light has the upper cross bar.
function glazedGable(f, width, eave, peak) {
  const { face, box } = f
  const center = 11.06, half = 2.32, slope = (peak - eave) / width
  const roof = x => peak - Math.abs(x - center) * slope
  const z = reveal.to
  for (const sign of [-1, 1]) {
    const end = center + sign * width, jamb = center + sign * half
    const head = roof(jamb)
    face([[end, 4, 0], [jamb, 4, 0], [jamb, head, 0], [end, eave, 0]], brick)
    for (let y = 4.124; y + 0.009 < head; y += 0.084) {
      const edge = end - sign * Math.max(0, y + 0.009 - eave) / slope
      panel(f, edge, y, jamb, y + 0.009, 0.009, 0x9d7160)
    }
    face([[jamb, 4.04, 0], [jamb, head, 0], [jamb, head, z], [jamb, 4.04, z]], shadow)
    rakeBands(f, [jamb, head], [center, peak], [[-0.71, 0, 0, slate]])
    face([[jamb, head - 0.71, 0], [center, peak - 0.71, 0],
      [center, peak - 0.71, z], [jamb, head - 0.71, z]], cap)
    face([[jamb, 4.04, z], [center, 4.04, z], [center, peak - 0.71, z], [jamb, head - 0.71, z]], 0x607793, 9.375)
  }
  box(8.74, 3.91, -0.19, 13.38, 4.06, 0.035, metal)
  for (const x of [8.78, 10.31, 11.83, 13.34]) box(x - 0.04, 4.05, -0.19, x + 0.04, roof(x) - 0.68, -0.078, metal)
  box(8.74, 5.06, -0.19, 13.38, 5.18, -0.045, metal)
  box(10.31, 6.87, -0.19, 11.83, 6.96, -0.058, metal)
}

function entry(f) {
  const { box, face } = f
  const left = 9.03, right = 13.49
  for (const x of [left, right]) {
    face([[x, -0.38, 0], [x, 3.44, 0], [x, 3.44, -0.34], [x, -0.38, -0.34]], shadow)
  }
  box(left, 3.36, -0.39, right, 3.45, 0.05, metal)
  box(left - 0.05, -0.61, -0.39, right + 0.05, 0.06, 0.22, 0x766a62)
  panel(f, left, 0.05, right, 3.4, -0.34, metal)
  // Four leaves between narrow glazed side strips. The outer door seams
  // continue up through the transom; the middle pair share one light.
  const posts = [9.46, 10.38, 11.3, 12.22, 13.14]
  for (const [l, r] of [[left, posts[0]], [posts[4], right]]) {
    panel(f, l + 0.04, 0.12, r - 0.04, 2.33, -0.31, glass, 9.375)
  }
  for (let j = 0; j < 4; j++) {
    const l = posts[j], r = posts[j + 1]
    panel(f, l, 0.24, r, 2.33, -0.31, 0x343d47, 9.375)
    sashFrame(f, l, 0.08, r, 2.33, {
      stiles: [0.07, -0.33, -0.24, metal], rails: [0.055, -0.32, -0.255, metal], at: [0.85, 2.275], inset: 0.07,
    })
    const latch = j < 2 ? r - 0.05 : l + 0.05
    box(latch - 0.027, 0.98, -0.25, latch + 0.027, 1.22, -0.17, stone)
  }
  curtainGrid(f, {
    bays: [left, posts[1], posts[3], right], bottom: 2.38, levels: [3.31], z: -0.296, glass: () => glass,
    mullion: { half: 0.034, back: -0.02, front: 0.065, color: metal },
  })
  for (const x of [8.32, 13.73]) {
    box(x - 0.12, 0.83, 0, x + 0.12, 1.14, 0.086, metal)
    box(x - 0.072, 0.9, 0.08, x + 0.072, 1.06, 0.126, 0xffd79a, 9)
  }
  box(14.08, 0.77, 0, 14.75, 1.18, 0.04, 0x84796b)
  box(11.005, 9.68, -0.17, 11.115, 11.14, 0.01, metal)
  box(10.64, 10.69, -0.16, 11.48, 10.8, -0.007, metal)
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  plinth(batch, spec.ring, f)
  span(f, (x, y, d) => [11.06 + x, y, -d], 27.96, 7.24, 5.46, 9.83, true)
  span(f, (x, y, d) => [25.03 - d, y, -14.25 - x], 28.04, 7.13, 5.79, 9.96, false)
  lantern(f)
  entry(f)
}
