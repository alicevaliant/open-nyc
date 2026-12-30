import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

// x east along West 86th Street, z south toward the sidewalk.
function shell({ face, box }, ring) {
  const [a, b] = ring, dx = b[0] - a[0], dz = b[1] - a[1]
  const k = TILE / (4096 * Math.hypot(dx, dz))
  const plan = ring.map(([x, z]) => [
    k * (dx * (x - a[0]) + dz * (z - a[1])),
    k * (dx * (z - a[1]) - dz * (x - a[0])),
  ])
  function block(points, y, h) {
    const top = points.map(([x, z]) => [x, h, z])
    const ix = earcut(points.flat())
    for (let i = 0; i < ix.length; i += 3) face(ix.slice(i, i + 3).map(j => top[j]), slate, 5)
    points.forEach(([x, z], i) => {
      const j = (i + 1) % points.length, [r, d] = points[j]
      face([[x, y, z], [r, y, d], top[j], top[i]], wall, 0, 0.94 + 0.06 * Math.sign(r - x))
    })
  }
  block(plan, -1.32, 11.68)
  block([plan[1], ...plan.slice(2, 4), [30.48, -4], [22.34, -4]], 11.68, 12.46)
  block([...plan.slice(4, 9), [22.45, -4], [30.48, -4]], 11.68, 15.68)
  box(-7.077, 11.68, -21.8, -2, 12.94, -2, wall)
  box(22.46, 15.68, -24.36, 24.52, 24.42, -22.37, wall)

  // Main ridge breaks into a short hip above the east wing.
  const peak = [32.9, 24.66, -12.02], tip = [-3.65, 24.66, -12.02]
  const eave = 24.66 - 0.75 * 10.97
  for (const sign of [-1, 1]) {
    const z = -12.02 + sign * 10.97
    const a = [-3.65, eave, z], b = [39, eave, z], c = [39, 20.08, -12.02]
    face([a, b, peak, tip], slate, 5, sign > 0 ? 1 : 0.75)
    face([peak, b, c], slate, 5, 0.87)
    face([a, tip, [-3.65, 11.68, -12.02], [-3.65, 11.68, z]], wall)
    face([c, b, [39, 15.68, z], [39, 15.68, -12.02]], wall)
    face([a, b, [39, 11.68, z], [-3.65, 11.68, z]], wall)
    box(-3.71, eave - 0.26, z - 0.19, 39, eave, z + 0.19, trim)
  }
}

const wall = 0xbdb5a7, trim = 0xd8cebc, shade = 0x8d8275, slate = 0x544f4c
const dark = 0x282731, bronze = 0x4c403b, stone = 0xaa9c8a

function panel({ face }, x, y, r, h, z, color) {
  face([[x, y, z], [r, y, z], [r, h, z], [x, h, z]], color)
}

// Ring, round light or arch head, with an optional fan in the tympanum.
function arc({ face }, x, y, r, z, weight, center, round = false, fan = false) {
  const steps = round ? 20 : 12
  const p = (i, rad, d = 0) => {
    const a = i * Math.PI / (round ? 10 : 12)
    return [x + rad * Math.cos(a), y + rad * Math.sin(a), z + d]
  }
  for (let i = 0; i < steps; i++) {
    if (center) face([p(i, 0), p(i, r), p(i + 1, r)], center)
    for (const [l, h, d, c] of [[0, 0.27, 0.02, shade], [0.27, 0.83, 0.06, i % 3 ? trim : stone], [0.83, 1, 0.04, shade]]) {
      const a = r + l * weight, b = r + h * weight
      face([p(i, a, d), p(i, b, d), p(i + 1, b, d), p(i + 1, a, d)], c)
    }
    if (fan && i % 2 === 1) face([p(i, 0, 0.01), p(i - 0.12, r, 0.01), p(i + 0.12, r, 0.01)], stone)
  }
}

function arch(f, x, y, spring, r, w, fill = dark, fan = false) {
  panel(f, x - r, y, x + r, spring, 0.047, fill)
  arc(f, x, spring, r, 0.05, w, fill, false, fan)
  for (const a of [x - r - w, x + r]) {
    f.box(a, y, -0.04, a + w, spring, 0.11, stone)
    f.box(a - 0.04, spring - 0.1, 0, a + w + 0.04, spring + 0.05, 0.16, trim)
  }
  f.box(x - r - w, y - 0.11, -0.06, x + r + w, y, 0.14, shade)
}

function tower(f, cx, cz, tall) {
  const step = Math.PI / 4, apothem = tall ? 3.52 : 3.28
  const eave = tall ? 37.38 : 26.78, sill = tall ? 30.16 : 21.42
  const end = (i, h, inset) => {
    const a = (i - 0.5) * step, r = (apothem + inset) / Math.cos(step / 2)
    return [cx + r * Math.sin(a), h, cz + r * Math.cos(a)]
  }
  for (let i = 0; i < 8; i++) {
    const light = 0.85 + 0.15 * Math.cos(step * i + 0.46)
    const course = (h, y, r, c) => {
      const a = end(i, y, r), b = end(i + 1, y, r)
      f.face([end(i, h, r), end(i + 1, h, r), b, a], c, 0, light)
      if (r > 0) {
        f.face([a, b, end(i + 1, y, 0), end(i, y, 0)], c)
        f.face([end(i, h, r), end(i + 1, h, r), end(i + 1, h, 0), end(i, h, 0)], shade)
      }
    }
    course(-1.32, sill, 0, wall)
    for (const [y, h, r, c] of [[sill - 3.12, 0.22, 0.17, slate], [sill - 2.96, 0.55, 0.24, trim], [sill - 1.1, 0.21, 0.26, shade], [sill - 0.8, 0.67, 0.32, stone], [sill - 0.13, 0.22, 0.48, slate], [eave - 1.04, 1.02, 0.13, stone], [eave - 0.18, 0.25, 0.31, slate]]) {
      course(y, y + h, r, c)
    }
    f.face([[cx, sill, cz], end(i, sill, 0), end(i + 1, sill, 0)], slate)
    f.face([end(i, eave, 0.31), end(i + 1, eave, 0.31), [cx, tall ? 41.21 : 30.06, cz]], slate, 5, light)
    // Open belfry: build both faces and the curved soffit, not painted glass.
    const [x, , z] = end(i, 0, 0), [r, , d] = end(i + 1, 0, 0)
    const frame = f.bay(x, z, r, d), m = frame.length / 2
    const top = eave - 1, y = top - 1.57, rad = m * 0.55
    frame.box(0, sill, -0.63, m - rad, y, 0, wall)
    frame.box(m + rad, sill, -0.63, 2 * m, y, 0, wall)
    const rim = (j, z) => [m + rad * Math.cos(j * Math.PI / 12), y + rad * Math.sin(j * Math.PI / 12), z]
    for (let j = 0; j < 12; j++) {
      const a = rim(j, 0), b = rim(j + 1, 0)
      frame.face([a, b, [b[0], top, 0], [a[0], top, 0]], wall, 0, light)
      frame.face([a, b, rim(j + 1, -0.63), rim(j, -0.63)], shade)
    }
    arc(frame, m, y, rad, 0.02, 0.3, null)
    for (let j = 0; j < 4; j++) frame.box(j * m / 2, top + 0.03, 0, j * m / 2 + 0.22, top + 0.78, 0.31, trim)
    if (!tall) continue
    arc(frame, m, 25.11, 0.77, 0.07, 0.49, dark, true)
    if (i === 0) arc(frame, m, 10.04, 0.68, 0.08, 0.29, dark, true, true)
    for (const h of [7.83, 12.87, 16.89, 23.42]) course(h - 0.16, h + 0.14, 0.051, shade)
    if (i === 0 || i >= 5) {
      for (const h of [15.53, 21.96]) arch(frame, m, h - 0.66, h + 0.27, 0.32, 0.16)
    }
    if (i === 7 || i === 6) {
      // West lower drum meets the straight side of the mapped porch.
      const base = i === 6 ? f.bay(-7.077, z, -7.077, d) : frame
      arch(base, m, 8.05, 10, 0.65, 0.25, i === 7 ? trim : dark, true)
      for (const dir of i === 6 ? [-1, 1] : [-1]) {
        const step = i === 6 ? 0.46 * (1 - dir) : -0.4
        arch(base, m + dir * 0.77, 4.14 - step, 5.23 - step, 0.27, 0.12)
      }
    }
  }
}

function avenue(f) {
  const porch = f.bay(-7.077, -12, -7.077, 0)
  const gable = f.bay(-3.65, -12, -3.65, 0)
  const lintels = [[7.33, 7.54, 0.19, shade], [7.54, 7.76, 0.24, trim], [11.6, 11.86, 0.3, shade], [11.86, 12.4, 0.42, stone], [12.4, 12.97, 0.56, trim]]
  for (const [y, h, z, c] of lintels) porch.box(-7, y, -0.15, 7.3, h, z, c)
  for (let i = -16; i <= 16; i++) porch.box(i * 0.42, 11.43, 0, i * 0.42 + 0.15, 11.88, 0.31, trim)
  for (const x of [-4.95, 0, 4.95]) {
    arch(porch, x, 0, 4.99, 1.17, 0.41, dark, true)
    porch.box(x - 1.16, 4.86, 0, x + 1.16, 5.01, 0.13, trim)
    for (const s of [-1, 1]) {
      const a = x + 0.57 * s
      panel(porch, a - 0.54, 0.1, a + 0.54, 4.38, 0.09, bronze)
      panel(porch, a - 0.44, 0.99, a + 0.44, 4.2, 0.1, dark)
    }
    arc(porch, x - 0.23, 9.76, 1.03, 0.06, 0.48, dark, true)
  }
  for (const x of [-7.25, -2.47, 2.47, 7.25]) {
    porch.box(x - 0.37, 0, -0.1, x + 0.37, 11.4, 0.36, stone)
    porch.box(x - 0.54, 11, 0, x + 0.54, 11.47, 0.52, trim)
  }
  gable.box(-7, 18.24, -0.17, 7, 18.6, 0.35, trim)
  for (const x of [-3.8, 0, 3.8]) arch(gable, x, 15.42, 16.8, 0.87, 0.21)
  arc(gable, -0.5, 22.12, 0.94, 0.06, 0.41, dark, true)
  for (const s of [-1, 1]) {
    const p = (x, h) => [s * x, 24.66 - 0.75 * x + h, 0.2]
    gable.face([p(0, 0), p(9, 0), p(9, 0.5), p(0, 0.5)], slate)
  }
}

function south(f) {
  const door = f.bay(-3.64, 2.025, 0, 2.025)
  door.box(-1.54, -0.14, -0.5, 1.54, 6.79, 0.24, dark)
  for (const x of [-1.45, 1.45]) {
    door.box(x - 0.27, -0.2, -0.51, x + 0.27, 6.02, 0.91, stone)
    door.box(x - 0.39, 5.81, 0.02, x + 0.39, 6.25, 1.06, trim)
  }
  door.box(-1.92, 6.23, -0.4, 1.92, 6.86, 1.18, shade)
  door.box(-2, 6.75, -0.4, 2, 7.29, 1.26, trim)
  arc(door, 0, 7.29, 1.62, 1.06, 0.43, wall, false, true)
  for (let j = 0; j < 12; j++) {
    const p = (i, z) => [2.05 * Math.cos(i * Math.PI / 12), 7.29 + 2.05 * Math.sin(i * Math.PI / 12), z]
    door.face([p(j, 1.07), p(j + 1, 1.07), p(j + 1, -0.29), p(j, -0.29)], stone)
  }
  f.box(0, 10.96, -0.4, 22.25, 11.7, 1.29, trim)
  for (let i = 0; i <= 6; i++) {
    const x = 0.56 + 3.5 * i
    if (i < 6) {
      panel(f, x + 0.68, 2.61, x + 2.82, 9.06, 0.07, shade)
      for (const dx of [0.8, 1.8]) panel(f, x + dx, 2.79, x + dx + 0.84, 8.91, 0.09, dark)
    }
    f.box(x - 0.57, 0, -0.06, x + 0.57, 11.51, 1.04, stone)
    f.box(x - 0.36, 11.55, -1.25, x + 0.36, 14.97, 0.86, wall)
    f.box(x - 0.45, 14.94, -1.25, x + 0.45, 15.26, 0.98, shade)
  }
}

export function draw(batch, spec) {
  const [a, b] = spec.ring, dx = b[0] - a[0], dz = b[1] - a[1]
  const scale = 4096 / (TILE * Math.hypot(dx, dz))
  const point = (x, z) => [a[0] + (dx * x - dz * z) * scale, a[1] + (dz * x + dx * z) * scale]
  const f = rowFrame(batch, a, b, -0.68)
  f.bay = (x, z, r, d) => rowFrame(batch, point(x, z), point(r, d), -0.68)
  shell(f, spec.ring)
  tower(f, -3.45, -1.495, true)
  tower(f, -2.94, -21.77, false)
  avenue(f)
  south(f)
}
