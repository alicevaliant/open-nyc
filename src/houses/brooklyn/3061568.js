import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const gold = 0xc8a765, stone = 0xdec293, white = 0xf1dfbb, shade = 0x927651
const iron = 0x413837, metal = 0x63514a, glass = 0x526775, wood = 0x834c32
const grade = -0.68

export function draw(batch, spec) {
  const [a, b] = spec.ring, unit = TILE / 4096
  const frame = rowFrame(batch, a, b, grade)
  const { face, box } = frame
  const u = (b[0] - a[0]) * unit / frame.length, v = (b[1] - a[1]) * unit / frame.length
  const plan = spec.ring.map(([i, j]) => [((i - a[0]) * u + (j - a[1]) * v) * unit,
    ((j - a[1]) * u - (i - a[0]) * v) * unit])
  const wall = (i) => rowFrame(batch, spec.ring[i], spec.ring[(i + 1) % plan.length], grade)
  for (let i = 0; i < plan.length; i++) {
    const { box, length } = wall(i)
    box(0, -0.45, -0.5, length, 14.35, i === 0 ? -0.33 : 0, gold)
    if (i !== 0) {
      box(0, -0.25, -0.18, length, 1.62, 0.09, shade)
      box(0, 1.62, -0.15, length, 1.77, 0.15, stone)
      for (const [y, h, z, color] of [[12.53, 12.7, 0.09, stone], [13.84, 14.04, 0.16, shade],
        [14.04, 14.27, 0.23, stone], [14.27, 14.39, 0.36, white]]) box(0, y, -0.28, length, h, z, color)
    }
  }
  const triangles = earcut(plan.flat())
  for (let i = 0; i < triangles.length; i += 3) {
    face(triangles.slice(i, i + 3).map(j => [plan[j][0], 14.328, plan[j][1]]), metal)
  }
  // Lower crossing only. Stop exactly at the generated ten-sided part’s world y=20.
  const crossing = [[0.134, 13.502], [0.888, 17.606], [4.054, 20.169], [6.382, 20.889],
    [10.068, 19.214], [12.279, 15.763], [12.362, 13.502], [10.051, 9.883], [6.03, 8.376], [1.993, 9.766]]
  for (let i = 0; i < crossing.length; i++) {
    function p(j, h, scale) {
      const [x, d] = crossing[j % 10]
      return [6.2 + (x - 6.2) * scale, h, -14.5 - (d - 14.5) * scale]
    }
    for (const [y, t, scale, color] of [[14.31, 17.87, 1.02, gold], [17.87, 18.15, 1.07, stone],
      [18.15, 20.39, 1, gold], [20.39, 20.68, 1.01, white]]) {
      face([p(i, y, scale), p(i + 1, y, scale), p(i + 1, t, scale), p(i, t, scale)], color)
      if (scale > 1) for (const h of [y, t]) face([p(i, h, scale), p(i + 1, h, scale), p(i + 1, h, 1), p(i, h, 1)], color)
    }
    face([p(i, 20.68, 1), p(i + 1, 20.68, 1), [6.2, 20.68, -14.5]], metal)
  }
  // Longitudinal and transverse ridges. The end plane follows each arm.
  function gable(f, axis, ridge, slope, depth) {
    const { face, length } = f
    const r = [axis, ridge, 0], back = [axis, ridge, -depth]
    for (const x of [0, length]) {
      const y = ridge - Math.abs(x - axis) * slope
      face([[x, y, 0], r, back, [x, y, -depth]], metal)
      if (f === frame) face([[x, 14.25, -depth], [axis, 14.25, -depth], back, [x, y, -depth]], gold)
      face([[x, 13.88, 0], [axis, 13.88, 0], r, [x, y, 0]], gold)
      for (const [dy, h, z, color] of [[-0.39, -0.22, 0.13, stone], [-0.22, -0.14, 0.19, shade],
        [-0.14, 0, 0.26, white], [0, 0.1, 0.31, metal]]) {
        face([[x, y + dy, z], [axis, ridge + dy, z], [axis, ridge + h, z], [x, y + h, z]], color)
        face([[x, y + h, z], [axis, ridge + h, z], [axis, ridge + h, -0.08], [x, y + h, -0.08]], color)
      }
    }
  }
  gable(frame, 6.38, 17.2, 0.456, 24.3)
  gable(wall(5), 6.6, 17.15, 0.377, 11)
  gable(wall(15), 6.92, 17.15, 0.377, 11)
  box(6.31, 17.17, -0.11, 6.45, 19.12, 0.04, 0x69897e)
  box(5.95, 18.47, -0.13, 6.81, 18.61, 0.07, 0x69897e)
  function panel(f, l, y, r, h, z, c, kind = 0) {
    f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], c, kind)
  }
  function roundhead(f, x, y, top, r, z, w, c, trim, deep, n = 10) {
    const spring = top - r
    const d = z - deep, kind = c === glass ? 9.375 : 0
    panel(f, x - r, y, x + r, spring, d, c, kind)
    const arc = (i, radius, depth) => [x + radius * Math.cos(Math.PI * i / n),
      spring + radius * Math.sin(Math.PI * i / n), depth]
    for (let i = 0; i < n; i++) {
      f.face([[x, spring, d], arc(i, r, d), arc(i + 1, r, d)], c, kind)
      f.face([arc(i, r, d), arc(i, r, z), arc(i + 1, r, z), arc(i + 1, r, d)], shade)
      f.face([arc(i, r, z), arc(i, r + w, z), arc(i + 1, r + w, z), arc(i + 1, r, z)], trim)
    }
    for (const l of [x - r - w, x + r]) f.box(l, y, d, l + w, spring, z, trim)
  }
  function greatWindow(f, x, base, top, r, z) {
    const spring = top - r
    roundhead(f, x, base, top + 0.46, r + 0.46, z + 0.17, 0.11, stone, white, 0.12, 24)
    roundhead(f, x, base, top, r, z + 0.21, 0.14, glass, shade, 0.13, 24)
    for (let i = -2; i <= 2; i++) {
      const dx = i * r / 3
      const h = spring + Math.sqrt(r * r - dx * dx)
      panel(f, x + dx - 0.036, base, x + dx + 0.036, h, z + 0.125, iron)
    }
    for (let i = 1; i <= 5; i++) {
      const y = base + i * 1.07, dx = Math.sqrt(r * r - Math.max(0, y - spring) ** 2)
      panel(f, x - dx, y, x + dx, y + 0.063, z + 0.11, iron)
    }
    f.box(x - r - 0.38, base - 0.17, z - 0.1, x + r + 0.38, base, z + 0.29, white)
  }
  for (const i of [0, 5, 15]) {
    const f = wall(i), x = i ? f.length / 2 : spec.fit.windowAxis
    if (!i) {
      for (const [l, r] of [[0, x - 3.21], [x + 3.21, f.length]]) box(l, -0.32, -0.35, r, 14.29, 0, gold)
      panel(f, x - 3.21, 5.85, x + 3.21, 14.28, 0.007, gold)
      panel(f, x - 3.21, -0.32, x + 3.21, 5.85, -0.29, stone)
    }
    greatWindow(f, x, i ? 7.1 : 7.4, 13.85, i ? 2.97 : 2.88, 0)
    for (const p of [0.1, f.length - 1.14]) {
      f.box(p, 0, -0.12, p + 1.04, 14.24, 0.13, 0xc1a064)
      f.box(p + 0.09, 11.29, 0.12, p + 0.95, 12.34, 0.15, stone)
      panel(f, p + 0.18, 11.39, p + 0.86, 12.24, 0.18, gold)
      for (const [y, t] of [[0, 1.25], [1.57, 1.74], [10.83, 11.04], [12.55, 12.72], [13.5, 13.94]]) {
        f.box(p - 0.09, y, 0.09, p + 1.13, t, 0.25, stone)
      }
    }
  }
  // Seven shallow blind arches, then three deep portals in the Driggs wall.
  const mid = spec.fit.windowAxis
  for (let i = -3; i <= 3; i++) roundhead(frame, mid + i * 0.799, 5.91, 6.97, 0.323, 0.13, 0.055, stone, white, 0.095, 8)
  for (let i = -1; i <= 1; i++) {
    const x = mid + 2.05 * i, t = i ? 5.01 : 5.15
    roundhead(frame, x, 1.68, t + 0.41, 1, 0.16, 0.12, stone, white, 0.385)
    roundhead(frame, x, 1.68, t, 0.77, 0.12, 0.12, wood, shade, 0.3)
    for (const s of [-1, 1]) {
      const l = x + 0.37 * s
      box(l - 0.34, 1.72, -0.17, l + 0.34, 4.03, -0.1, 0x75432d)
      panel(frame, l - 0.28, 2.08, l + 0.28, 3.87, -0.09, wood)
      box(x + 0.12 * s - 0.03, 2.58, -0.08, x + 0.12 * s + 0.03, 2.98, 0.009, white)
    }
    box(x - 0.76, 4, -0.16, x + 0.76, 4.12, 0.01, iron)
  }
  for (let i = 0; i < 10; i++) box(mid - 3.56, -0.2, -0.32, mid + 3.56, 0.168 * (i + 1), 3.38 - 0.29 * i, stone)
  for (const dx of [-3.45, -1.02, 1.02, 3.45]) {
    const x = mid + dx
    for (let i = 0; i <= 3; i++) {
      const y = 1.6 - i * 0.49, z = 0.65 + i * 0.85
      box(x - 0.026, y - 0.18, z - 0.025, x + 0.026, y + 0.97, z + 0.025, iron)
    }
    for (const d of [-0.032, 0.032]) face([[x + d, 2.51, 0.6], [x + d, 0.95, 3.33],
      [x + d, 1.04, 3.33], [x + d, 2.6, 0.6]], iron)
  }
  for (const i of [1, 2, 3, 7, 8, 12, 13, 17, 18, 19]) {
    const f = wall(i), x = f.length / 2
    if (x < 1.45) continue
    for (const [y, h] of [[2.98, 6.14], [7.46, 11.56]]) {
      panel(f, x - 1.12, y - 0.21, x + 1.12, h + 0.37, 0.027, stone)
      roundhead(f, x, y, h, 0.67, 0.23, 0.085, glass, white, 0.156)
      panel(f, x - 0.026, y, x + 0.026, h, 0.13, iron)
      for (let j = 1; j <= 3; j++) panel(f, x - 0.66, y + j * 0.76, x + 0.66, y + j * 0.76 + 0.06, 0.11, iron)
      f.box(x - 0.91, y - 0.17, 0.07, x + 0.91, y, 0.25, white)
    }
  }
  // Eight-sided corner drums and their copper caps, not the central dome.
  function turret(x, d) {
    function p(i, r, y) {
      const t = (i + 0.5) * Math.PI / 4
      return [x + r * Math.cos(t), y, -d + r * Math.sin(t)]
    }
    const profile = [[14.25, 1.89], [16.72, 1.89], [16.72, 2.06], [17, 2.06], [17, 1.66],
      [19.58, 1.66], [19.58, 1.82], [19.84, 1.82], [20.08, 1.36], [20.72, 1.63],
      [21.28, 1.56], [21.94, 1.24], [22.78, 0.48], [23.35, 0.09]]
    for (let i = 0; i < 8; i++) {
      for (let j = 1; j < profile.length; j++) {
        const [y, r] = profile[j - 1], [t, s] = profile[j]
        const c = j < 6 ? (j === 1 || j === 5 ? gold : stone) : metal
        face([p(i, r, y), p(i + 1, r, y), p(i + 1, s, t), p(i, s, t)], c, 0, 0.81 + (i % 4) * 0.058)
      }
      function slit(t, h) {
        const a = p(i, 1.69, h), b = p(i + 1, 1.69, h)
        return a.map((l, j) => l + t * (b[j] - l))
      }
      face([slit(0.21, 17.39), slit(0.79, 17.39), slit(0.79, 18.71), slit(0.21, 18.71)], iron)
      function arc(j) {
        return slit(0.5 + 0.29 * Math.cos(j * Math.PI / 6), 18.71 + 0.38 * Math.sin(j * Math.PI / 6))
      }
      for (let j = 0; j < 6; j++) face([slit(0.5, 18.71), arc(j), arc(j + 1)], iron)
    }
    box(x - 0.08, 23.29, -d - 0.08, x + 0.08, 26.33, -d + 0.08, iron)
    for (const [y, r] of [[24, 0.39], [24.99, 0.62], [25.82, 0.37]]) box(x - r, y, -d - 0.07, x + r, y + 0.14, -d + 0.07, iron)
  }
  for (const x of [-1.38, 14.03]) for (const d of [6.67, 21.97]) turret(x, d)
}
