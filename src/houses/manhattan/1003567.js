import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'
import { wallPlan } from '../../facades.js'

const grade = -0.68, stone = 0x948e83, coping = 0xb1826d, frame = 0xf0e9d5
const dark = 0x373335, trim = 0x98725e, reveal = 0x51443d
const bond = wallPlan(1, 3.3, 1, 0, 1).code

// Keep the bond continuous through the spandrels and off the carved trim.
function masonry(m, a, b) {
  const f = rowFrame(m, a, b, grade)
  function block(points) {
    const v = (u, t) => {
      const point = i => (a[i] + (b[i] - a[i]) * u / f.length) * TILE / 4096
      return m.vertex(point(0), grade + t, point(1), stone, 3, bond, u / 3.38)
    }
    m.quad(...points.map(([x, y]) => v(x, y)))
  }
  const panel = (l, y, r, h) => block([[l, y], [r, y], [r, h], [l, h]])
  return { ...f, block, panel }
}

function plate({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// A pair of pointed shoulders; the same profile bounds the cut, splay and hood.
function lancet(f, x, low, high, width, lights) {
  const { face, box } = f, l = x - width / 2, r = x + width / 2
  const door = !lights, depth = door ? -0.57 : -0.296, rise = width * (door ? 0.48 : 0.794)
  const spring = high - rise
  const apex = t => spring + rise * Math.sqrt(Math.max(0, 1 - 0.55 * Math.abs(t) - 0.45 * t * t))
  const point = (i, z, expand = 0) => {
    const t = Math.sin(Math.PI * (i - 8) / 16)
    return [x + t * (width / 2 + expand), apex(t) + expand * 1.12, z]
  }
  for (let i = 0; i < 16; i++) {
    const j = i + 1, a = point(i, 0), b = point(j, 0)
    f.block([a, b, [b[0], high + 0.28], [a[0], high + 0.28]])
    face([a, b, point(j, depth), point(i, depth)], reveal)
    face([[x, spring, depth], point(i, depth), point(j, depth)], dark, door ? 0 : 9.375)
    for (const [s, t, z, d, color] of [[0, 0, 0, 0.117, trim], [0, 0.15, 0.117, 0.145, coping],
      [0.15, 0.15, 0.145, 0, trim]]) {
      face([point(i, z, s), point(j, z, s), point(j, d, t), point(i, d, t)], color)
    }
    if (!door) face([point(i, -0.159), point(j, -0.159), point(j, -0.159, -0.076), point(i, -0.159, -0.076)], frame)
  }
  for (const u of [l, r]) {
    face([[u, low, 0], [u, spring, 0], [u, spring, depth], [u, low, depth]], reveal)
    box(u - 0.11, spring - 0.085, 0, u + 0.11, spring + 0.156, 0.174, trim)
  }
  face([[l, low, 0], [r, low, 0], [r, low, depth], [l, low, depth]], trim)
  if (door) {
    plate(f, l, low, r, spring, depth, 0x462f26)
    for (const u of [l, x]) {
      for (const [a, b] of [[0.42, 1.34], [1.49, 3.06]]) plate(f, u + 0.09, a, u + width / 2 - 0.09, b, depth + 0.044, 0x302623)
    }
    return
  }
  plate(f, l, low, r, spring, depth, 0x404f58, 9.375)
  box(l - 0.21, low - 0.219, depth, r + 0.21, low, 0.204, coping)
  box(l - 0.03, low, depth, r + 0.03, low + 0.091, -0.06, frame)
  const pitch = width / lights
  for (let i = 0; i <= lights; i++) {
    const u = l + pitch * i
    const h = apex(2 * i / lights - 1)
    box(u - 0.042, low, depth, u + 0.042, h, -0.124, frame)
    if (i === lights) break
    const head = apex(2 * (i + 0.5) / lights - 1) - 0.1
    const middle = u + pitch / 2
    for (const start of [u, u + pitch]) {
      const curve = j => [start + (middle - start) * j * j / 25, spring - 0.41 + (head - spring + 0.41) * j / 5]
      for (let j = 0; j < 5; j++) {
        const [a, y] = curve(j), [b, h] = curve(j + 1)
        face([[a - 0.033, y, -0.104], [a + 0.033, y, -0.104], [b + 0.033, h, -0.104], [b - 0.033, h, -0.104]], frame)
      }
    }
  }
  for (const portion of lights === 6 ? [0.39, 0.65, 0.95] : [0.51]) {
    const t = low + portion * (spring - low)
    box(l, t, depth, r, t + 0.092, -0.115, frame)
  }
}

function bay(f, l, r, y, top, x, holes) {
  let floor = y
  for (const [low, high, width, lights] of holes) {
    f.panel(l, floor, r, low)
    f.panel(l, low, x - width / 2, high + 0.28)
    f.panel(x + width / 2, low, r, high + 0.28)
    lancet(f, x, low, high, width, lights)
    floor = high + 0.28
  }
  f.panel(l, floor, r, top)
}

function clock({ face }, x) {
  const pt = (i, r, z, step = 2) => [x + Math.sin(i * Math.PI / step) * r, 24.92 + Math.cos(i * Math.PI / step) * r, z]
  for (let i = 0; i < 4; i++) {
    const j = i + 1
    for (const [u, v, z, d, color] of [[2.35, 2.35, 0, 0.39, reveal], [2.35, 2.12, 0.39, 0.41, frame],
      [2.12, 2.12, 0.41, 0.19, trim], [2.12, 1.98, 0.19, 0.17, frame]]) {
      face([pt(i, u, z), pt(j, u, z), pt(j, v, d), pt(i, v, d)], color)
    }
    face([pt(i, 1.98, 0.17), pt(j, 1.98, 0.17), [x, 24.92, 0.17]], 0xd0cbb9)
  }
  // The photographed hands point up-left and right on the Rutgers face.
  for (const [dx, dy] of [[-0.35, 0.76], [1.02, 0.19]]) {
    const end = (t, s) => [x + t * dx - s * dy, 24.92 + t * dy + s * dx, 0.233]
    face([end(-0.08, -0.054), end(-0.08, 0.054), end(1, 0.037), end(1, -0.037)], dark)
  }
  for (let i = 0; i < 32; i++) {
    const rim = (t, r) => pt(t, r, 0.204, 16)
    face([rim(i, 1.292), rim(i + 1, 1.292), rim(i + 1, 1.218), rim(i, 1.218)], 0x968875)
  }
}

function tower(wall, lot) {
  const corners = [[23.95, 8.1], [29.69, 8.1], [29.69, 13.74], [23.95, 13.74]]
  for (const [i, p] of corners.entries()) {
    const f = wall(p, corners[(i + 1) % 4]), x = f.length / 2
    const lights = [[27.69, 33.6, 2.61, 3]]
    if (i === 1) lights.unshift([0.29, 5.14, 3.06, 0], [8, 18.5, 3.35, 6])
    const foot = i === 1 ? -0.58 : 18.21
    if (i < 2) {
      bay(f, 0, f.length, foot, 35.705, x, lights)
      clock(f, x)
    } else f.panel(0, foot, f.length, 35.705)
    for (const y of [21.78, 27.47]) f.box(0, y, 0, f.length, y + 0.16, 0.167, trim)
    f.box(-0.09, 35.52, -0.28, f.length + 0.09, 36.24, 0.092, coping)
  }
  const { box, face } = lot
  // The two exposed returns at the tower base meet the nave's gable wall.
  for (const d of [8.1, 13.74]) {
    face([[27.5, -0.58, -d], [29.69, -0.58, -d], [29.69, 18.21, -d], [27.5, 18.21, -d]], stone)
  }
  for (const [x, d] of corners) {
    const base = x < 26 ? 18.16 : -0.58
    for (const [y, h, r, color] of [[base, 21.46, 0.394, stone], [21.46, 21.91, 0.417, trim],
      [21.91, 27.35, 0.354, stone], [27.35, 27.71, 0.389, coping], [27.71, 35.47, 0.306, stone],
      [35.47, 36.92, 0.333, coping], [36.92, 37.085, 0.415, trim]]) {
      box(x - r, y, -d - r, x + r, h, -d + r, color)
    }
    if (x > 26) {
      for (const y of [7.77, 8.11, 19.66, 20]) box(x - 0.46, y, -d - 0.46, x + 0.46, y + 0.221, -d + 0.46, coping)
    }
  }
  face(corners.map(([x, d]) => [x, 35.705, -d]), 0x76675b, 5)
  box(26.48, 35.69, -11.06, 26.79, 43.8, -10.78, dark)
  box(26.52, 42.23, -12.48, 26.76, 42.58, -9.36, dark)
}

function nave(wall, lot, axes) {
  const { face } = lot
  const height = (x, d) => Math.min(13.380829 - 0.008595 * x + 0.752961 * d, 29.508607 + 0.003486 * x - 0.758775 * d)
  const point = (x, d) => [x, height(x, d), -d]
  const ridge = x => point(x, 10.66838 + 0.00799 * x)
  const front = [27.742, 0], far = [27.572, 21.391], back = [0.236, 20.897]
  const a = point(0, 0), b = point(...front), c = point(...far), d = point(...back)
  const u = ridge(0.12), v = ridge(27.655)
  face([a, b, v, u], 0x665f5d, 5)
  face([c, d, u, v], 0x575556, 5)
  face([d, u, a], stone)
  face([d, a, [0, -0.58, 0], [back[0], -0.58, -back[1]]], stone)
  face([d, c, [far[0], -0.58, -far[1]], [back[0], -0.58, -back[1]]], stone)

  const henry = wall([0, 0], front)
  for (const [i, x] of axes.entries()) {
    const left = i ? (x + axes[i - 1]) / 2 : 0
    const right = i + 1 < axes.length ? (x + axes[i + 1]) / 2 : henry.length
    bay(henry, left, right, -0.58, 13.55, x, [[2.33, 11.42, 2.51, 3]])
    if (i > 0) henry.box(left - 0.061, -0.21, 0, left + 0.061, 14.67, 0.172, dark)
  }
  henry.box(0, 13.55, -0.42, henry.length, 14.56, 0.11, coping)
  for (let i = 0; i < 24; i++) {
    const x = 0.12 + i * 1.15
    henry.box(x, 14.56, -0.42, x + 0.64, 14.83, 0.112, trim)
  }
  for (const x of [22.51, 27.5]) {
    henry.box(x - 0.334, -0.56, 0, x + 0.334, 13.59, 0.376, stone)
    henry.box(x - 0.42, 13.59, -0.18, x + 0.42, 14.98, 0.468, coping)
  }

  // Rutgers: one visible entrance below the left shoulder. The opposite
  // threshold is hidden, so carry the stone down without a matching door.
  const end = wall(front, far)
  const gable = t => height(27.742 - 0.17 * t / end.length, t)
  for (const [l, r, x, low] of [[0, 8.1, 4.55, true], [13.74, end.length, 16.87, false]]) {
    const holes = [[7.4, 14.33, 2.14, 3]]
    if (low) holes.unshift([0.22, 5.08, 2.53, 0])
    bay(end, x - 1.54, x + 1.54, -0.58, 14.97, x, holes)
    for (const [s, t, y] of [[l, x - 1.54, -0.58], [x - 1.54, x + 1.54, 14.97], [x + 1.54, r, -0.58]]) {
      end.block([[s, y], [t, y], [t, gable(t)], [s, gable(s)]])
    }
    const band = (q, z, h) => [q, gable(q) + h, z]
    end.face([band(l, 0.13, 0), band(r, 0.13, 0), band(r, 0.13, 1.29), band(l, 0.13, 1.29)], coping)
    end.face([band(l, 0.13, 1.29), band(r, 0.13, 1.29), band(r, -0.33, 1.29), band(l, -0.33, 1.29)], trim)
    end.face([band(l, -0.33, 1.29), band(r, -0.33, 1.29), band(r, -0.33, 0), band(l, -0.33, 0)], trim)
    end.box(l, 7.15, -0.02, r, 7.36, 0.178, trim)
  }
  for (const [center, x, w, y] of [[10.92, 29.69, 3.45, 0.29], [4.55, 27.74, 3.03, 0.22]]) {
    for (let i = 0; i < 2; i++) {
      lot.box(x - 0.05, i ? y / 2 : -0.54, -center - w / 2, x + 0.75 - 0.34 * i, (i + 1) * y / 2, -center + w / 2, stone)
    }
  }
}

export function draw(m, { ring, fit }) {
  const [a, b] = ring, lot = rowFrame(m, a, b, grade)
  const site = ([x, d]) => {
    const u = (b[0] - a[0]) / lot.length, v = (b[1] - a[1]) / lot.length
    return [a[0] + u * x + v * d, a[1] + v * x - u * d]
  }
  const wall = (p, q) => masonry(m, site(p), site(q))
  nave(wall, lot, fit.henryAxes)
  tower(wall, lot)
}
