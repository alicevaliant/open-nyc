import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { wallPlan } from '../../facades.js'

const wall = 0x978985, stone = 0xc5b6a5, pale = 0xeadbc3, shade = 0x665957
const slate = 0x59626b, glass = 0x343740, timber = 0x845031

export function draw(m, spec) {
  const [a, b] = spec.ring
  const { face, box, length } = rowFrame(m, a, b, -0.68)
  const u = (b[0] - a[0]) * TILE / 4096 / length, v = (b[1] - a[1]) * TILE / 4096 / length
  const code = wallPlan(length, 17, 1, length, 4, 1910, 'blank').code
  function brick(l, y, r, h, z) {
    const p = (x, t) => m.vertex(a[0] * TILE / 4096 + u * x - v * z, t - 0.68,
      a[1] * TILE / 4096 + v * x + u * z, wall, 3, code, x / 2.36)
    m.quad(p(l, y), p(r, y), p(r, h), p(l, h))
  }
  function panel(l, y, r, h, z, c, kind = 0) {
    face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], c, kind)
  }
  // The offset nave rises from a pair of low aisle decks; neither small
  // map part behind the west or east end belongs to this roof mesh.
  const rear = [[-0.137, -30.596], [23.555, -30.99]]
  // Stop the aisle shell behind the recessed bays, not across their lights.
  const recess = -1.8
  const plan = [[0, recess], [length, recess], rear[1], rear[0]]
  face(plan.map(([x, z]) => [x, 10.36, z]), slate)
  for (let i = 1; i < 4; i++) {
    const [x, z] = plan[i], [r, d] = plan[(i + 1) % 4]
    face([[x, -0.5, z], [r, -0.5, d], [r, 10.36, d], [x, 10.36, z]], wall)
  }
  panel(0, -0.5, length, 8.58, -0.55, wall)
  for (const x of [0, length]) {
    face([[x, -0.5, 0], [x, -0.5, recess], [x, 8.58, recess], [x, 8.58, 0]], wall)
  }
  box(0, 10.3, -26, 8.55, 11.62, -5, wall)
  box(12.4, 8.56, recess, 18.88, 10.36, -0.55, wall)
  box(23.78, 8.56, recess, length, 10.36, -0.55, wall)
  box(11.9, 10.3, -30.8, 19.1, 11.18, -26, wall)
  const { ridge, axis, drift, slope } = spec.fit.nave
  const eave = ridge - slope * 3.25
  function section(d) {
    const x = axis - d * drift
    return [[x - 3.25, 10.3], [x + 3.25, 10.3], [x + 3.25, eave], [x, ridge], [x - 3.25, eave]]
      .map(([u, y]) => [u, y, -d])
  }
  const start = section(0.32), end = section(28.35)
  for (let i = 1; i <= 4; i++) {
    const j = (i + 1) % 5
    face([start[i], end[i], end[j], start[j]], i === 2 || i === 3 ? slate : wall)
  }
  for (const p of [start, end]) {
    face([p[0], p[1], p[2], p[4]], wall)
    face([p[4], p[2], p[3]], wall)
  }
  // A pointed opening and its returning archivolt. Radius here means half-span.
  function arch(x, y, spring, peak, radius, z, c, width = 0.1, rim = stone, back = z - 0.17) {
    panel(x - radius, y, x + radius, spring, back, c, c === glass ? 9.375 : 0)
    for (const side of [-1, 1]) {
      const l = x + side * radius
      box(Math.min(l, l + side * width), y, back, Math.max(l, l + side * width), spring, z, rim)
      function pt(i, w, d) {
        const t = i / 8
        return [x + side * (radius + w) * (1 - t * t), spring + (peak + w - spring) * t * (1.3 - 0.3 * t), d]
      }
      for (let i = 0; i < 8; i++) {
        const p = pt(i, 0, back), q = pt(i + 1, 0, back)
        face([[x, spring, back], p, q], c, c === glass ? 9.375 : 0)
        face([p, q, pt(i + 1, 0, z), pt(i, 0, z)], shade)
        face([pt(i, 0, z), pt(i + 1, 0, z), pt(i + 1, width, z), pt(i, width, z)], rim)
      }
    }
  }
  function circle(x, y, r, z, w, rim = pale, fill = false) {
    const n = r > 0.45 ? 32 : 16
    const pt = (i, t) => [x + t * Math.cos(i * 2 * Math.PI / n), y + t * Math.sin(i * 2 * Math.PI / n), z]
    for (let i = 0; i < n; i++) {
      face([pt(i, r), pt(i, r + w), pt(i + 1, r + w), pt(i + 1, r)], rim)
      if (fill) face([[x, y, z], pt(i, r), pt(i + 1, r)], glass, 9.375)
    }
  }
  function trefoil(x, y, r, z) {
    circle(x, y, r, z, r * 0.1, pale, true)
    for (let i = 0; i < 3; i++) {
      const t = i * 2 * Math.PI / 3
      circle(x + 0.53 * r * Math.sin(t), y + 0.53 * r * Math.cos(t), r * 0.403, z + 0.025, r * 0.084)
    }
  }
  const x = axis
  // The centre bay is left open at the foot, with a recessed door, soffit and steps.
  brick(0, -0.5, x - 2.06, 8.58, 0)
  brick(x + 2.06, -0.5, length, 8.58, 0)
  brick(x - 2.06, 5.15, x + 2.06, 8.58, -0.39)
  brick(x - 2.74, 8.58, x + 2.74, 17.65, -0.08)
  for (const [l, r] of [[0, x - 2.06], [x + 2.06, length]]) {
    box(l, -0.35, -0.3, r, 1.58, 0.045, stone)
    box(l, 8.32, recess, r, 8.63, 0.077, stone)
  }
  arch(x, 0.78, 5.15, 7.72, 2.06, 0.17, shade, 0.22, stone, -0.32)
  arch(x, 0.78, 5.04, 7.43, 1.91, 0.04, glass, 0.15, pale, -0.3)
  arch(x, 0.78, 4.96, 7.18, 1.74, -0.05, shade, 0.17, stone, -0.26)
  for (const off of [-1.05, 0, 1.05]) trefoil(x + off, off ? 5.27 : 5.93, off ? 0.39 : 0.62, -0.21)
  arch(x, 0.8, 4.24, 4.99, 1.56, -0.09, 0x392925, 0.15, stone, -0.19)
  box(x - 1.6, 3.88, -0.19, x + 1.6, 4.03, -0.06, 0x291d18)
  for (const s of [-1, 1]) {
    const cx = x + s * 0.77
    box(cx - 0.75, 0.84, -0.185, cx + 0.75, 3.87, -0.15, timber)
    for (const y of [1.06, 2.32]) panel(cx - 0.56, y, cx + 0.56, y + 1.1, -0.13, 0x653726)
    box(x + s * 0.18 - 0.035, 1.88, -0.13, x + s * 0.18 + 0.035, 2.5, -0.035, 0xd0a054)
    panel(cx - 0.57, 4.09, cx + 0.57, 4.41, -0.14, 0x736654, 9.375)
    // Return the gablet to the recessed wall. Seat each ornament on the
    // slope itself: a fixed horizontal pitch left the upper ones floating.
    const outer = x + s * 2.3, inner = x + s * 2.13
    face([[x, 9.56, 0.39], [outer, 5.2, 0.39], [inner, 5.2, 0.39], [x, 9.21, 0.39]], stone)
    face([[x, 9.56, -0.39], [outer, 5.2, -0.39], [outer, 5.2, 0.39], [x, 9.56, 0.39]], stone)
    face([[x, 9.21, -0.39], [inner, 5.2, -0.39], [inner, 5.2, 0.39], [x, 9.21, 0.39]], shade)
    for (let i = 0; i < 7; i++) {
      const y = 5.46 + 0.59 * i, cx = x + (outer - x) * (9.56 - y) / (9.56 - 5.2)
      box(cx - 0.09, y, 0.18, cx + 0.09, y + 0.22, 0.54, pale)
    }
  }
  for (let i = 0; i < 5; i++) box(x - 2, -0.26, -0.4, x + 2, 0.17 * (i + 1), 1.32 - i * 0.29, stone)
  trefoil(x, 8.32, 0.51, 0.21)
  // Five lancets beneath the rose, itself built from three trefoils.
  arch(x, 8.64, 13.63, 15.96, 2.01, 0.18, shade, 0.15, stone, -0.03)
  arch(x, 8.72, 13.51, 15.69, 1.81, 0.22, glass, 0.12, pale, 0.02)
  for (let i = -2; i <= 2; i++) arch(x + 0.7 * i, 8.77, 10.52, 10.95, 0.28, 0.19, glass, 0.063, stone, 0.06)
  box(x - 1.92, 10.96, 0, x + 1.92, 11.13, 0.31, pale)
  circle(x, 13.06, 1.7, 0.11, 0.08)
  for (const [dx, dy] of [[0, 0.88], [-0.82, -0.51], [0.82, -0.51]]) trefoil(x + dx, 13.06 + dy, 0.74, 0.15)
  for (const [dx, dy] of [[0, -1.4], [0, 1.98], [-1.31, 0.69], [1.31, 0.69]]) circle(x + dx, 13.06 + dy, 0.22, 0.17, 0.058)
  // Openwork parapet, small wheel and flanking pinnacles.
  for (const h of [16.18, 17.51]) box(x - 2.69, h, -0.16, x + 2.69, h + 0.17, 0.22, stone)
  for (let i = -4; i <= 4; i++) arch(x + 0.48 * i, 16.35, 17.05, 17.36, 0.19, 0.15, shade, 0.048)
  face([[x - 2.24, 17.62, 0], [x + 2.24, 17.62, 0], [x, 20, 0]], stone)
  trefoil(x, 18.39, 0.62, 0.04)
  box(x - 0.08, 19.73, -0.21, x + 0.08, 22, 0.11, shade)
  box(x - 0.49, 21.36, -0.2, x + 0.49, 21.51, 0.1, shade)
  for (const s of [-1, 1]) {
    const cx = x + 2.72 * s
    box(cx - 0.53, -0.28, -0.48, cx + 0.53, 1.69, 0.39, stone)
    box(cx - 0.49, 1.69, -0.48, cx + 0.49, 4.11, 0.32, wall)
    box(cx - 0.59, 4.1, -0.58, cx + 0.59, 16.85, 0.37, wall)
    for (const h of [13.36, 16.85]) box(cx - 0.71, h, -0.6, cx + 0.71, h + 0.24, 0.48, stone)
    box(cx - 0.41, 17.09, -0.43, cx + 0.41, 19.09, 0.37, stone)
    arch(cx, 17.26, 18.6, 19, 0.25, 0.48, shade, 0.08, pale, 0.395)
    for (let i = 0; i < 4; i++) {
      const p = (j) => [cx + 0.72 * Math.sin((j + 0.5) * Math.PI / 2), 19.09, 0.72 * Math.cos((j + 0.5) * Math.PI / 2)]
      face([p(i), p(i + 1), [cx, 20.92, 0]], i % 2 ? shade : stone)
    }
    for (const y of [14, 14.22, 14.44]) box(cx - 0.46, y, 0.37, cx + 0.46, y + 0.065, 0.405, stone)
  }
  // Lower flanking windows, each with a pair of lancets; separate side doors.
  for (const [cx, peak] of [[10.48, 3.82], [19.96, 4.31]]) {
    arch(cx, 0.45, 2.79, peak, 1.04, 0.25, stone, 0.12, pale, 0.07)
    for (const s of [-1, 1]) {
      const mid = cx + s * 0.41
      arch(mid, 1.05, 2.75, 3.25, 0.31, 0.22, glass, 0.08, pale, 0.11)
      for (let j = 1; j < 6; j++) panel(mid - 0.31, 1 + j * 0.29, mid + 0.31, 1.02 + j * 0.29, 0.16, shade)
    }
  }
  for (const [cx, r, peak] of [[0.93, 0.71, 3.89], [5.7, 0.79, 3.91], [8.09, 1.05, 5.01], [22.46, 1.17, 5.85]]) {
    arch(cx, 0.05, 2.94, peak, r, 0.29, shade, 0.13, pale, 0.07)
    for (const s of [-1, 1]) {
      const mid = cx + s * r * 0.48
      panel(mid - r * 0.45, 0.08, mid + r * 0.45, 2.72, 0.12, cx < 6 ? glass : timber)
      box(mid - 0.028, 1.01, 0.12, mid + 0.028, 1.44, 0.19, stone)
    }
    if (cx > 6) trefoil(cx, 3.75, 0.41, 0.13)
  }
  // The smaller hood left of the paired lights has three upright finials.
  for (const dx of [-1.04, 0, 1.04]) {
    const cx = 8.09 + dx
    box(cx - 0.08, 5.23, -0.1, cx + 0.08, dx ? 5.91 : 6.3, 0.19, stone)
    box(cx - 0.15, 5.54, 0.14, cx + 0.15, 5.67, 0.26, pale)
  }
  box(6.92, 5.16, -0.1, 9.26, 5.34, 0.29, stone)
  for (let j = 0; j < 9; j++) box(7 + 0.25 * j, 5.32, 0.05, 7.11 + 0.25 * j, 5.51, 0.18, stone)
  // Front attic roofs above the recessed flanks. The two retained inner
  // map polygons intersect these at the back, not the opening planes.
  for (const [l, r, z, y] of [[0, 7.65, -0.08, 11.55], [7.65, 12.4, recess, 11.6], [18.88, 23.78, recess, 11.6]]) {
    box(l, 8.56, -5, r, y, z, wall)
    box(l, y - 0.13, z - 0.3, r, y + 0.07, z + 0.2, stone)
    face([[l, y, z], [r, y, z], [r, 13.56, -3.43], [l, 13.56, -3.43]], slate)
    face([[l, 13.56, -3.43], [r, 13.56, -3.43], [r, y, -5.1], [l, y, -5.1]], slate)
    for (const t of [l, r]) face([[t, y, z], [t, 13.56, -3.43], [t, y, -5.1]], wall)
    for (let j = -1; j <= 1; j++) arch((l + r) / 2 + j * 0.77, 8.81, 10.28, 10.79, 0.3, z + 0.21, glass, 0.071)
  }
}
