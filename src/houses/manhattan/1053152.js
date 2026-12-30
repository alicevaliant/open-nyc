import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

// Manhattan Center: the river side. Local x runs uptown from the SE wing;
// the plan and height sections below use depth into the lot, opposite rowFrame z.
const brick = 0x873e36, stone = 0xe3dac9, shadow = 0x936e60, base = 0x90877f
const roof = 0x656265, metal = 0x787c79, glass = 0x526371, dark = 0x2d2828

function volume(f, plan, b, h, wall, cap) {
  const p = (i, y) => [plan[i][0], y, -plan[i][1]]
  for (let i = 0; i < plan.length; i++) {
    const j = (i + 1) % plan.length
    f.face([p(i, b), p(j, b), p(j, h), p(i, h)], wall)
  }
  const ids = earcut(plan.flat())
  for (let i = 0; i < ids.length; i += 3) f.face(ids.slice(i, i + 3).map(j => p(j, h)), cap)
}

// The end pavilions have raised hipped centers under smaller rectangular caps.
function hip(f, x, d, r, s, h, t) {
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
  const p = (i, a, y) => [x + a * corners[i][0], y, -d + a * corners[i][1]]
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    f.face([p(i, r, h), p(j, r, h), p(j, s, t), p(i, s, t)], roof, 0, 0.9 + 0.04 * i)
  }
}

function mass(f, p) {
  const box = f.box
  for (const end of [p.slice(10, 25), [...p.slice(29), p[0], p[1], p[2]]]) {
    volume(f, end, -1, 16.8, brick, roof)
    volume(f, end, 16.8, 17.21, base, metal)
  }
  for (const [x, d] of [[9.6, 35.8], [115.5, 33.2]]) {
    box(x - 7.55, 16.8, -d - 7.55, x + 7.55, 21.8, -d + 7.55, brick)
    hip(f, x, d, 7.55, 2.25, 21.8, 24.8)
    box(x - 2.38, 23.91, -d - 3.4, x + 2.38, 26.86, -d + 3.4, roof)
  }
  box(7.6, 17, -26.1, 10.56, 19.95, -13.9, metal)
  // The recessed links step from low open terraces to school roofs and then
  // down again toward Pleasant Avenue. The parapet is not the roof deck.
  for (const [l, r, d, y, back] of [[18.3, 53, 25.53, 16.76, 61.6], [71.3, 106.95, 24.65, 16.74, 60.65]]) {
    box(l, -0.86, -d, r, 3.5, -d + 8.44, base)
    box(l, -0.87, -d - 18.95, r, y, -d, brick)
    box(l, -0.88, -back, r, 12.59, -d - 18.87, brick)
    box(l, 12.59, -back, r, 12.78, -d - 18.96, roof)
    curtain(f, l, r, -d)
  }
  // Front and rear cross gables. The front pitch is about 0.386 m per metre.
  for (const [x, a, b] of [[62, 5, 24.9], [63.2, 44.1, 67.2]]) {
    const l = x - 9.9, r = x + 9.9
    box(l, -0.9, -b, r, 17.88, -a - (a === 5 ? 3.3 : 0), brick)
    for (const k of [l, r]) {
      f.face([[k, 17.88, -a], [k, 17.88, -b], [x, 21.72, -b], [x, 21.72, -a]], roof)
      f.face([[k, 17.88, -a], [k, 17.88, -b], [k, 17.1, -b], [k, 17.1, -a]], base)
    }
    for (const d of [a, b]) f.face([[l, 17.88, -d], [x, 21.72, -d], [r, 17.88, -d]], base)
  }
  box(51.99, -1, -44.96, 73.01, 22.52, -23.92, brick)
  hip(f, 62.5, 34.44, 10.51, 4.84, 22.52, 26.14)
  box(57.54, 25.9, -39.39, 67.46, 28.74, -29.49, brick)
  box(57.42, 28.74, -39.51, 67.58, 29.12, -29.37, stone)
}

function panel(f, x, y, z, width, height, color, kind = 0) {
  const l = x - width / 2, r = l + width
  f.face([[l, y, z], [r, y, z], [r, y + height, z], [l, y + height, z]], color, kind)
}

function windowGroup(f, x, y, z, w, h, n) {
  panel(f, x, y, z + 0.036, w, h, dark)
  panel(f, x, y + 0.08, z + 0.05, w - 0.16, h - 0.16, glass, 9.375)
  for (let i = 0; i <= n; i++) {
    const t = x + w * (i / n - 0.5)
    panel(f, t, y, z + 0.081, 0.085, h, stone)
    if (i < n) panel(f, t + w / (2 * n), y, z + 0.075, 0.028, h, stone)
  }
  for (const a of [0.21, 0.49, 0.76, 1]) {
    panel(f, x, y + a * h - 0.027, z + 0.093, w, a === 0.49 ? 0.093 : 0.037, stone)
  }
  f.box(x - w / 2 - 0.1, y - 0.11, z, x + w / 2 + 0.1, y, z + 0.17, stone)
}

function curtain(f, l, r, z) {
  const { box } = f
  box(l, 16.74, z - 0.43, r, 19.56, z, brick)
  for (const [y, width, height] of [[5.03, 0.21, 0.21], [12.71, 0.16, 0.22], [16.1, 0.24, 0.37],
    [16.45, 0.36, 0.24], [19.56, 0.16, 0.12]]) box(l, y, z - 0.46, r, y + height, z + width, stone)
  // The outer bays drift against a uniform pitch in the perspective fit.
  // Continue the visible rhythm only where the portico or frame hides a bay.
  const axes = l < 20
    ? [20.2, 24.6, 28.95, 33.31, 37.49, 42, 46.27, 50.12]
    : [73.94, 78.31, 82.61, 86.97, 91.33, 95.54, 99.51, 103.54]
  for (const [i, x] of axes.entries()) {
    const width = (i === 7 && l < 20) || (i === 0 && l > 70) ? 1.66 : 2.39
    const lights = width < 2 ? 2 : 3
    windowGroup(f, x, 5.26, z, width, 2.46, lights)
    windowGroup(f, x, 8.82, z, width, 2.86, lights)
    panel(f, x, 7.75, z + 0.06, width, 0.94, stone)
    for (let n = 0; n < lights; n++) {
      const u = x + width * ((n + 0.5) / lights - 0.5)
      panel(f, u, 7.88, z + 0.085, width / lights - 0.16, 0.66, 0xb9ab95)
    }
    windowGroup(f, x, 13.15, z, width, 2.45, lights)
    panel(f, x, 17.64, z + 0.02, width + 0.25, 1.41, stone)
    panel(f, x, 17.78, z + 0.035, width, 1.13, 0x97a5b4)
    for (const dx of [-0.36, 0.36]) panel(f, x + dx, 17.78, z + 0.052, 0.037, 1.13, stone)
  }
}

// Faceted cylinders with closed caps for the column orders and stepped drum.
function drum(f, x, d, b, h, radius, color, sides = 16) {
  const p = (i, y) => {
    const a = 2 * Math.PI * i / sides
    return [x + radius * Math.cos(a), y, -d + radius * Math.sin(a)]
  }
  for (let i = 0; i < sides; i++) {
    f.face([p(i, b), p(i + 1, b), p(i + 1, h), p(i, h)], color, 0,
      0.86 + 0.12 * Math.sin((i - 1) * 2 * Math.PI / sides))
    f.face([p(i, h), p(i + 1, h), [x, h, -d]], color)
    f.face([p(i, b), p(i + 1, b), [x, b, -d]], color, 0, 0.58)
  }
}

function lantern(f) {
  const x = 62.4, d = 34.2
  for (const [b, h, radius, color] of [[29.12, 31.5, 2.82, base], [31.5, 32.18, 2.88, stone],
    [32.18, 38.68, 1.9, shadow], [38.68, 39.39, 2.81, stone], [39.39, 39.76, 2.98, base],
    [39.76, 41.93, 1.66, stone], [41.93, 42.21, 1.85, roof]]) {
    drum(f, x, d, b, h, radius, color, 28)
  }
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4
    drum(f, x + 2.31 * Math.sin(a), d + 2.31 * Math.cos(a), 32.18, 38.68, 0.31, stone, 10)
  }
  for (const s of [-1, 1]) {
    for (let i = -8; i <= 8; i++) {
      const a = 0.55 * i
      for (const [u, v] of [[a, 4.6 * s], [4.6 * s, a]]) {
        f.box(x + u - 0.07, 29.12, -d + v - 0.07, x + u + 0.07, 30.03, -d + v + 0.07, stone)
      }
    }
    f.box(x - 4.73, 30.03, -d + s * 4.6 - 0.13, x + 4.73, 30.18, -d + s * 4.6 + 0.13, stone)
    f.box(x + s * 4.6 - 0.13, 30.03, -d - 4.48, x + s * 4.6 + 0.13, 30.18, -d + 4.48, stone)
  }
}

function entrance(f) {
  const { box, face } = f
  box(52.1, -1, -8.35, 71.9, 3.22, -4.52, base)
  box(53.92, -0.85, -4.55, 70.08, 2.12, -2.51, base)
  for (let i = 0; i < 6; i++) box(56.8, 2.06, -4.58, 67.2, 2.3 + i * 0.18, -2.42 - i * 0.34, stone)
  panel(f, 62, 3.22, -8.28, 10.66, 13.47, 0x766d63)
  // The central leaf pair sits beneath a deep opening and a band of upper lights.
  panel(f, 62, 3.23, -8.17, 3.42, 3.09, dark)
  for (const x of [61.2, 62.8]) {
    panel(f, x, 3.36, -8.15, 1.53, 2.79, 0x49382d)
    panel(f, x, 3.73, -8.12, 1.23, 2.12, dark)
  }
  for (const x of [58.55, 62, 65.45]) {
    if (x !== 62) windowGroup(f, x, 4.72, -8.2, 2.46, 1.95, 3)
    windowGroup(f, x, 6.94, -8.2, 2.46, 3.56, 3)
    windowGroup(f, x, 13.35, -8.2, 2.46, 2.61, 3)
  }
  for (const s of [-1, 1]) {
    const x = 62 + s * 7.07
    box(x - 2.63, 3.22, -8.31, x + 2.63, 16.58, -5.75, brick)
    for (const k of [-1, 1]) {
      const u = x + k * 1.8
      box(u - 0.62, 3.22, -5.81, u + 0.62, 16.6, -5.22, stone)
      box(u - 0.75, 3.22, -5.87, u + 0.75, 3.62, -5.15, base)
    }
    box(x - 0.85, 4.86, -5.85, x + 0.85, 7.22, -5.56, dark)
    panel(f, x, 5.08, -5.55, 1.06, 1.94, 0x557e77)
    for (let i = -3; i <= 3; i++) panel(f, x + i * 0.133, 5.08, -5.52, 0.03, 1.94, 0x264844)
    box(x - 1.03, 7.22, -5.85, x + 1.03, 7.38, -5.41, stone)
    box(x - 1.12, 13.16, -5.83, x + 1.12, 13.49, -5.51, base)
    const u = 62 + s * 1.84
    drum(f, u, 5.79, 3.22, 3.62, 0.82, base)
    drum(f, u, 5.79, 3.62, 16.27, 0.61, stone)
    drum(f, u, 5.79, 16.27, 16.6, 0.78, base)
    const e = 62 + s * 10.22
    face([[62, 21.82, -4.74], [e, 17.99, -4.74], [e, 17.56, -4.74], [62, 21.39, -4.74]], stone)
    face([[62, 21.06, -4.9], [e, 17.44, -4.9], [e, 17.22, -4.9], [62, 20.84, -4.9]], shadow)
  }
  box(52.01, 16.58, -8.38, 71.99, 17.22, -4.8, stone)
  box(51.77, 17.22, -8.38, 72.23, 17.51, -4.53, metal)
  box(51.68, 17.51, -8.37, 72.32, 17.91, -4.41, stone)
}

export function draw(batch, spec) {
  const [a, b] = spec.ring
  const f = rowFrame(batch, a, b, -0.68)
  const dx = b[0] - a[0], dy = b[1] - a[1]
  const scale = TILE / (4096 * Math.hypot(dx, dy))
  const plan = spec.ring.map(([x, y]) => [
    ((x - a[0]) * dx + (y - a[1]) * dy) * scale,
    ((x - a[0]) * dy - (y - a[1]) * dx) * scale,
  ])
  mass(f, plan)
  entrance(f)
  lantern(f)
}
