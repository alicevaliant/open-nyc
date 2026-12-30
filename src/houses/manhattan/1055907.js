import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

// Trinity Lutheran, in the restoration view. Depth is measured back from West 100th.
const brick = 0xa55e40, ox = 0x844933, stone = 0xb7ab99, coping = 0xd6cbb9
const slate = 0x454949, copper = 0x52776d, seam = 0x72988a, shade = 0x343333
const board = 0x9c7f68, glass = 0x384550, iron = 0x332e2d

// Clip the actual return at the back of the church, including the angled center.
function clip(points, axis, limit, sign) {
  const result = []
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length]
    const from = sign * (a[axis] - limit), to = sign * (b[axis] - limit)
    if (from >= 0) result.push(a)
    if (from * to < 0) result.push(a.map((v, j) => v + (b[j] - v) * from / (from - to)))
  }
  return result
}

function nave(f, ring, { axis, ridge, slope, wall }) {
  const [[x, z], [r, s]] = ring, scale = (TILE / 4096) ** 2 / f.length
  const plan = ring.map(([a, b]) => [((a - x) * (r - x) + (b - z) * (s - z)) * scale,
    ((a - x) * (s - z) - (b - z) * (r - x)) * scale])
  const roof = x => ridge - slope * Math.abs(x - axis)
  function section(outline, height, color, side) {
    const p = outline.map(([x, d]) => [x, height(x), -d])
    const ids = earcut(outline.flat())
    for (let i = 0; i < ids.length; i += 3) f.face(ids.slice(i, i + 3).map(j => p[j]), color, 5)
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length]
      if (Math.abs(a[2] + wall) < 1e-6 && Math.abs(b[2] + wall) < 1e-6) continue
      if (Math.abs(a[0] - axis) < 1e-6 && Math.abs(b[0] - axis) < 1e-6) continue
      if (side && Math.abs(a[0] - side) < 1e-6 && Math.abs(b[0] - side) < 1e-6) continue
      f.face([[a[0], -0.6, a[2]], [b[0], -0.6, b[2]], b, a], ox, 0, 0.86)
    }
  }
  const body = clip(plan, 1, wall, 1)
  const left = clip(body, 0, 4.55, -1), right = clip(body, 0, 13.36, 1)
  const main = clip(clip(body, 0, 4.55, 1), 0, 13.36, -1)
  section(clip(main, 0, axis, -1), roof, 0x535959)
  section(clip(main, 0, axis, 1), roof, slate)
  section(clip(left, 1, 10.76, 1), x => 10.26 + 0.13 * x, slate, 4.55)
  section(clip(left, 1, 10.76, -1), () => 5.22, slate, 4.55)
  section(clip(right, 1, 13.73, 1), x => 12.77 - 0.138 * x, slate, 13.36)
  section(clip(right, 1, 13.73, -1), () => 13.25, slate, 13.36)
  f.box(-2.84, -0.6, -wall, 4.55, 5.22, -wall + 0.01, ox)
  f.box(axis - 0.085, ridge - 0.11, -32.37, axis + 0.085, ridge + 0.05, -wall, slate)
}

function panel(f, a, y, b, h, d, color, kind = 0) {
  f.face([[a, y, -d], [b, y, -d], [b, h, -d], [a, h, -d]], color, kind)
}

// Each arch replaces a whole rectangle of the front wall. The pointed head
// has two curved halves with a continuous return into the deep jambs.
function lancet(f, c, r, y, spring, rise, top, d, boarded) {
  const inset = boarded ? 0.24 : 0.19, w = boarded ? 0.22 : 0.115
  const point = (i, a, z) => {
    const u = i / 8 - 1, v = Math.sqrt(1 - u * u * 0.73 - Math.abs(u) * 0.27)
    return [c + (r + a) * u, spring + (rise + a) * v, -z]
  }
  for (let i = 0; i < 16; i++) {
    const a = point(i, 0, d), b = point(i + 1, 0, d)
    f.face([a, b, [b[0], top, -d], [a[0], top, -d]], brick)
    const p = point(i, 0, d + inset), q = point(i + 1, 0, d + inset)
    f.face([a, b, q, p], 0x615248)
    f.face([[c, spring, -d - inset], p, q], boarded ? board : glass, boarded ? 0 : 9.375)
    for (const [l, h, z, color] of [[0, w * 0.6, d - 0.09, stone], [w * 0.6, w, d - 0.15, coping]]) {
      f.face([point(i, l, z), point(i + 1, l, z), point(i + 1, h, z), point(i, h, z)], color)
    }
    f.face([point(i, w, d - 0.15), point(i + 1, w, d - 0.15), point(i + 1, w, d), point(i, w, d)], stone)
  }
  for (const s of [-1, 1]) {
    const x = c + s * r
    f.face([[x, y, -d], [x, spring, -d], [x, spring, -d - inset], [x, y, -d - inset]], 0x806c5b)
    f.box(x + Math.min(0, s * w), y, -d, x + Math.max(0, s * w), spring, -d + 0.095, stone)
    f.box(x - w, spring - 0.12, -d, x + w, spring, -d + 0.2, coping)
  }
  f.box(c - r - w, y - 0.12, -d - inset, c + r + w, y, -d + 0.18, stone)
  panel(f, c - r, y, c + r, spring, d + inset, boarded ? board : glass, boarded ? 0 : 9.375)
  if (boarded) {
    for (const x of [c - 1.01, c, c + 1.01]) panel(f, x, y, x + 0.022, spring + 2.4, d + 0.219, 0x745947)
    for (const h of [8.12, 9.56, 11.08, 12.64]) panel(f, c - r + 0.02, h, c + r - 0.02, h + 0.025, d + 0.216, 0x69564a)
  } else {
    panel(f, c - 0.025, y, c + 0.025, spring + 0.48, d + 0.17, iron)
    panel(f, c - r, y + 0.93, c + r, y + 1.01, d + 0.17, stone)
  }
}

function gable(f, l, c, r, y, h, d) {
  f.face([[l, y, -d], [r, y, -d], [c, h, -d]], brick)
  for (const x of [l, r]) {
    f.face([[x, y, -d], [c, h, -d], [c, h, -d - 0.34], [x, y, -d - 0.34]], ox)
    f.face([[x, y, -d + 0.07], [c, h, -d + 0.07], [c, h + 0.14, -d + 0.07], [x, y + 0.14, -d + 0.07]], stone)
    f.face([[x, y + 0.14, -d + 0.07], [c, h + 0.14, -d + 0.07], [c, h + 0.14, -d - 0.4], [x, y + 0.14, -d - 0.4]], coping)
  }
}

function pinnacle(f, c, top) {
  const d = 2.69
  f.box(c - 0.42, 13.7, -d - 0.4, c + 0.42, 14.75, -d + 0.38, stone)
  f.box(c - 0.54, 14.75, -d - 0.47, c + 0.54, 14.91, -d + 0.5, coping)
  f.box(c - 0.32, 14.91, -d - 0.3, c + 0.32, top - 2.09, -d + 0.32, stone)
  for (const x of [c - 0.26, c + 0.26]) f.box(x - 0.04, 14.91, -d + 0.32, x + 0.04, top - 2.09, -d + 0.4, coping)
  const point = (i, r, y) => [c + r * Math.cos(i * Math.PI / 4), y, -d + r * Math.sin(i * Math.PI / 4)]
  for (let j = 0; j < 8; j++) {
    const a = point(j, 0.5, top - 2.09), b = point(j + 1, 0.5, top - 2.09)
    f.face([a, b, [c, top - 0.24, -d]], j % 2 ? stone : 0x938678)
    if (j % 2) f.face([a, b, point(j + 0.5, 0.4, top - 1.5)], coping)
  }
  f.box(c - 0.074, top - 0.51, -d - 0.074, c + 0.074, top, -d + 0.074, stone)
  f.box(c - 0.17, top - 0.36, -d - 0.15, c + 0.17, top - 0.22, -d + 0.15, stone)
}

function front(f, d) {
  const l = 4.55, r = 13.36, end = f.length - 0.01
  panel(f, l, -0.6, r, 6.82, d, brick)
  panel(f, l, 6.82, 7.09, 14.58, d, brick)
  panel(f, 11.13, 6.82, r, 14.58, d, brick)
  lancet(f, 9.11, 2.02, 6.82, 10.62, 3.83, 14.58, d, true)
  gable(f, l, 9.11, r, 14.58, 19.34, d)
  f.box(8.96, 19.24, -d - 0.34, 9.26, 19.91, -d + 0.1, stone)
  for (const x of [7.56, 9.11, 10.66]) {
    f.box(x - 0.09, 5.03, -d, x + 0.09, 5.87, -d + 0.16, stone)
    f.box(x - 0.16, 5.24, -d, x + 0.16, 5.4, -d + 0.24, shade)
  }
  panel(f, r, -0.6, end, 8.83, d, brick)
  for (const [a, b] of [[r, 13.76], [14.86, 15.56], [16.66, end]]) panel(f, a, 8.83, b, 12.2, d, brick)
  for (const c of [14.31, 16.11]) lancet(f, c, 0.55, 8.83, 10.4, 0.88, 12.2, d, false)
  panel(f, r, 12.2, end, 14.46, d, brick)
  panel(f, 14.02, 5.28, 16.4, 7.62, d - 0.036, board)
  panel(f, 14.1, 5.28, 16.32, 6.83, d - 0.06, glass, 9.375)
  for (const x of [14.1, 14.78, 15.66, 16.29]) f.box(x - 0.038, 5.28, -d, x + 0.038, 6.86, -d + 0.12, iron)
  f.box(14.06, 6, -d + 0.08, 16.34, 6.07, -d + 0.13, stone)
  f.box(13.84, 7.54, -d, 16.6, 7.85, -d + 0.17, stone)
  for (const x of [13.11, 17.73]) f.box(x - 0.27, -0.6, -d - 0.18, x + 0.27, 14.62, -d + 0.16, brick)
  for (const h of [5.11, 12.42, 13.8]) f.box(12.7, h, -d, end, h + 0.15, -d + 0.31, stone)
  f.box(12.91, 13.95, -d - 0.48, end, 14.46, -d + 0.05, brick)
  gable(f, 13.71, 15.25, 16.86, 14.46, 16.11, d - 0.05)
  pinnacle(f, 13.13, 19.33)
  pinnacle(f, 17.75, 19.95)
}

function shed(f) {
  // The shelter is present in both the photograph and the laser section.
  // The dark area below the shed is not evidence for any specific door layout.
  panel(f, -2.8, -0.3, 17.96, 4.02, 2.34, 0x422d27)
  f.box(-2.79, 4.01, -2.79, 17.94, 4.26, 1.31, 0x393537)
  f.box(-2.79, 4.16, 1.26, 17.94, 5.03, 1.35, 0x792a2f)
  f.box(17.88, 4.16, -2.79, 17.97, 5.03, 1.35, 0x63272b)
  for (let j = 0; j < 9; j++) {
    const x = -2.57 + j * 2.51
    for (const z of [0.74, -2.29]) {
      f.box(x - 0.047, -0.28, z, x + 0.047, 4.02, z + 0.09, iron)
      f.box(x - 0.19, 3.83, z - 0.05, x + 0.19, 4.01, z + 0.14, slate)
    }
    f.box(x - 0.08, 3.88, -2.66, x + 0.08, 4.02, 1.19, shade)
    if (j % 2 === 0 && j < 8) {
      for (const [y, h] of [[0.32, 3.57], [3.57, 0.32]]) {
        f.face([[x, y, 0.77], [x + 0.062, y, 0.77], [x + 2.55, h, 0.77], [x + 2.49, h, 0.77]], 0x787570)
      }
    }
  }
  f.box(-2.74, 3.57, 0.75, 17.73, 3.62, 0.81, slate)
}

function tower(f, [c, d, tip]) {
  const left = -0.21, right = 4.91, a = 2.57, b = 8.63
  f.box(left, -0.63, -b, right, 22.16, -a, ox)
  for (const x of [left, right - 0.4]) f.box(x, 3.7, -a - 0.1, x + 0.4, 21.64, -a + 0.16, brick)
  for (const [h, height, w, color] of [[13.7, 0.14, 0.14, stone], [19.86, 0.19, 0.12, slate],
    [21.08, 0.21, 0.18, stone], [21.94, 0.22, 0.27, slate]]) {
    f.box(left - w, h, -b - w, right + w, h + height, -a + w, color)
  }
  // The side of the square stage peeks out above the nave gable.
  const side = ([x, y, z]) => [right + z, y, -d - x]
  for (let i = 0; i < 12; i++) {
    const point = (j, r) => [r * Math.cos(j * Math.PI / 12), 17.43 + r * 1.27 * Math.sin(j * Math.PI / 12), 0.06]
    f.face([[0, 17.43, 0.06], point(i, 1), point(i + 1, 1)].map(side), shade)
    f.face([point(i, 1), point(i + 1, 1), point(i + 1, 1.14), point(i, 1.14)].map(side), stone)
  }
  f.box(right, 14.9, -d - 1, right + 0.055, 17.43, -d + 1, shade)
  for (let j = 0; j < 8; j++) f.box(right + 0.05, 15.19 + j * 0.27, -d - 1, right + 0.15, 15.27 + j * 0.27, -d + 1, stone)
  f.box(right + 0.04, 15, -d - 0.06, right + 0.16, 18.61, -d + 0.06, stone)

  const p = (i, r, h) => [c + r * Math.cos(i * Math.PI / 4), h, -d + r * Math.sin(i * Math.PI / 4)]
  const radius = h => 2.15 - (h - 27.4) * 0.096
  for (let i = 0; i < 8; i++) {
    const skin = (h, r, top, R, color) => f.face([p(i, r, h), p(i + 1, r, h), p(i + 1, R, top), p(i, R, top)], color, 0,
      0.89 + 0.15 * Math.sin((i + 1) * Math.PI / 4))
    skin(22.16, 2.15, 27.4, 2.15, copper)
    skin(27.4, 2.15, 44.4, radius(44.4), slate)
    skin(44.4, 0.54, 46.44, 0.39, seam)
    f.face([p(i, 0.39, 46.44), p(i + 1, 0.39, 46.44), [c, tip, -d]], copper)
    for (let h = 29; h < 44.3; h += 0.43) skin(h, radius(h) + 0.017, h + 0.045, radius(h) + 0.014, 0x2b3536)
    // Set the louver slots into a slightly proud frame on each octagonal face.
    function q(t, h, z) {
      const a = p(i, 2.15 + z, h), b = p(i + 1, 2.15 + z, h)
      return a.map((v, j) => v + t * (b[j] - v))
    }
    f.face([q(0, 27.38, 0.04), q(1, 27.38, 0.04), q(0.5, 29.15, 0.07)], copper)
    f.face([q(0.22, 23.85, 0.07), q(0.78, 23.85, 0.07), q(0.78, 27.1, 0.07), q(0.22, 27.1, 0.07)], shade)
    f.face([q(0.22, 27.1, 0.07), q(0.78, 27.1, 0.07), q(0.5, 27.84, 0.08)], shade)
    for (const t of [0.05, 0.95]) {
      const s = t < 0.5 ? 0.1 : -0.1
      f.face([q(t, 22.16, 0.1), q(t + s, 22.16, 0.1), q(t + s, 27.31, 0.1), q(t, 27.31, 0.1)], seam)
      f.face([q(t, 27.31, 0.1), q(t + s, 27.27, 0.1), q(0.5, 28.78, 0.1), q(0.5, 29.1, 0.1)], seam)
    }
    for (let h = 24.11; h < 27.1; h += 0.39) {
      f.face([q(0.21, h, 0.15), q(0.79, h, 0.15), q(0.79, h + 0.14, 0.09), q(0.21, h + 0.14, 0.09)], stone)
    }
    // Raised seams and the row of little projections along each arris.
    for (const j of [i - 0.045, i + 0.045]) f.face([p(j, 2.15, 27.4), p(i, 2.24, 27.4), p(i, 0.57, 44.4), p(j, 0.52, 44.4)], seam)
    for (let h = 28.4; h < 44; h += 0.94) {
      const r = radius(h)
      for (const j of [i - 0.06, i + 0.06]) f.face([p(j, r, h), p(i, r + 0.19, h + 0.03), p(i, r + 0.04, h + 0.23)], copper)
    }
  }
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  nave(f, ring, fit)
  front(f, fit.wall)
  tower(f, fit.spire)
  shed(f)
}
