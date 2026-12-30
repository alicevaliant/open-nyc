import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { wallPlan } from '../../facades.js'
import { rowFrame } from '../../row-frame.js'

// West podium only. Keep the map's mixed-use shop bands on their exact
// walls. The other towers, court and service roofs are separate map parts.
const grade = -0.68, shoulder = 29 - grade, shopTop = 3.3
const brick = 0xdc8d70, red = 0x8d4836, liner = 0xd6bb88, dark = 0x373b3a, bronze = 0x5c503f

function shell(m, spec) {
  const { ring, fit } = spec
  const front = rowFrame(m, ring[0], ring[1], grade)
  const unit = TILE / 4096
  const u = (ring[1][0] - ring[0][0]) * unit ** 2 / front.length
  const v = (ring[1][1] - ring[0][1]) * unit ** 2 / front.length
  const plan = ring.map(([x, z]) => {
    const a = x - ring[0][0], b = z - ring[0][1]
    return [u * a + v * b, u * b - v * a]
  })
  const floor = fit.terrace
  const point = ([x, z], y) => [x, y, z]
  function roof(points, y) {
    const triangles = earcut(points.flat())
    for (let i = 0; i < triangles.length; i += 3) {
      front.face(triangles.slice(i, i + 3).map(k => point(points[k], y)), 0xb0a392, 5)
    }
  }
  function step(a, b) {
    front.face([point(a, floor), point(b, floor), point(b, shoulder), point(a, shoulder)], red)
  }
  // The 29 m support datum must continue under all four generated stacks.
  // Stop the lower roof at the western toe of the nearest tower.
  const [a, b] = plan, end = plan[28]
  const c = [51.05, -10], d = [0, -10]
  roof([end, a, b, c, d], floor)
  roof([...plan.slice(1), d, c], shoulder)
  step(b, c)
  step(c, d)
  step(d, end)
  for (let i = 0; i < ring.length; i++) {
    const [x, z] = ring[(i + 1) % ring.length], [X, Z] = ring[i]
    const dx = X - x, dz = Z - z, size = Math.hypot(dx, dz)
    const len = size * unit, street = i <= 2 || i >= 26
    const side = i === 3 || i === 13 || i === 25
    const style = street ? 'shop' : side ? 'side' : 'blank'
    const layout = wallPlan(Math.max(len, 4), 29, 1, 1, 27, 1988, style)
    const sun = (-dz * 0.86 - dx * 0.51) / size
    const light = 0.74 + 0.25 * Math.max(0, sun) + 0.09 * sun
    const h = i === 0 || i === 28 ? shopTop : shoulder
    const vertex = (x, z, y, t) => m.vertex(x * unit, y + grade, z * unit, 0xcca77d,
      light * (0.75 + 0.25 * (y + 1.32) / 31), layout.code, layout.left + t * layout.bays)
    m.quad(vertex(x, z, -1.32, 0), vertex(X, Z, -1.32, 1), vertex(X, Z, h, 1), vertex(x, z, h, 0))
  }
  return front
}

function pane(face, l, b, r, t, z, color, kind = 0) {
  face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], color, kind)
}

function crown({ face, box }, x, y) {
  const p = (x, y) => [x, y, 0.026]
  face([p(x - 1.88, y), p(x + 1.88, y), p(x + 0.69, y + 1.01), p(x - 0.69, y + 1.01)], 0x465656, 9.375)
  for (const d of [-1, 1]) {
    const a = x + d * 1.88, b = x + d * 0.69
    face([[a, y, 0.06], [b, y + 1.01, 0.06], [b + d * 0.131, y + 1.01, 0.06], [a + d * 0.131, y, 0.06]], liner)
    box(b - 0.044, y + 1, 0, b + 0.044, y + 1.19, 0.094, liner)
  }
  box(x - 0.8, y + 0.98, 0, x + 0.8, y + 1.06, 0.078, liner)
  pane(face, x - 1.3, y + 0.39, x + 1.3, y + 0.47, 0.051, bronze)
}

function opening(f, x, b, t, w, row, bay) {
  const { face, box } = f, l = x - w, r = x + w
  const high = row >= 4, depth = high ? -0.27 : -0.21
  const rim = [[l, b], [r, b], [r, t], [l, t]]
  rim.forEach(([x, y], i) => {
    const [a, h] = rim[(i + 1) % 4]
    face([[x, y, 0], [a, h, 0], [a, h, depth], [x, y, depth]], red, 0, [1, 0.84, 0.52, 0.78][i])
  })
  const color = [0x647277, 0x717e80, 0x536265, 0x859194][(bay + row) % 4]
  pane(face, l, b, r, t, depth, color, 9.375)
  const mullion = (x, w) => box(x - w, b, depth, x + w, t, depth + 0.086, bronze)
  for (const a of [l + 0.056, r - 0.056]) mullion(a, 0.056)
  for (const y of [b, t - 0.094]) pane(face, l, y, r, y + 0.094, depth + 0.09, dark)
  if (high) {
    for (const a of [x - 0.55, x + 0.55]) mullion(a, 0.042)
    pane(face, l, b + 0.47, r, b + 0.59, depth + 0.094, dark)
    pane(face, x - 0.5, b + 0.08, x + 0.5, b + 0.5, depth + 0.065, dark)
    for (let i = 0; i < 4; i++) pane(face, x - 0.46, b + 0.12 + 0.085 * i, x + 0.46, b + 0.145 + 0.085 * i, depth + 0.077, 0x717575)
  } else {
    const divisions = row === 3 ? 5 : 4
    for (let j = 1; j < divisions; j++) {
      const u = l + 2 * w * j / divisions
      mullion(u, 0.045)
    }
    if (row === 3) crown(f, x, t)
    else pane(face, l, b + 0.55, r, b + 0.63, depth + 0.097, bronze)
    pane(face, l - 0.085, t, r + 0.085, t + 0.082, 0.046, liner)
    for (const a of [l - 0.08, r]) pane(face, a, b, a + 0.08, t, 0.053, liner)
  }
  box(l - 0.072, b - 0.093, -0.02, r + 0.072, b, 0.12, high ? red : liner)
}

function elevation(m, f, edge, fit, chamfer = false) {
  const { box, length } = f
  const [[x, z], [X, Z]] = edge, unit = TILE / 4096
  const bond = wallPlan(length, 29, 1, length, 27, 1988, 'blank').code
  // The blank brick finish supplies bond only; openings below are cut out.
  function pier(l, b, r, t) {
    const vertex = (s, y) => m.vertex((x + (X - x) * s / length) * unit, y + grade,
      (z + (Z - z) * s / length) * unit, brick, 3.1, bond, s / 2.41)
    m.quad(vertex(l, b), vertex(r, b), vertex(r, t), vertex(l, t))
  }
  const centers = chamfer ? [length / 2 - 1.8465, length / 2 + 1.8465] :
    Array.from({ length: 18 }, (_, i) => fit.first + i * fit.pitch)
  const wide = centers.filter((_, i) => !(i % 2)).map(x => x + fit.pitch / 2)
  let y = shopTop
  fit.rows.forEach(([b, t, w], row) => {
    pier(0, y, length, b)
    const axes = row < 4 ? wide : centers
    let last = 0
    axes.forEach((x, i) => {
      pier(last, b, x - w, t)
      opening(f, x, b, t, w, row, i)
      last = x + w
    })
    pier(last, b, length, t)
    y = t
  })
  pier(0, y, length, fit.terrace)
  // The low silhouette of the terrace guard is clearest on the north half.
  const end = chamfer ? length : 53.3
  box(0, fit.terrace - 0.1, -0.2, length, fit.terrace + 0.05, 0.085, red)
  box(0, fit.terrace + 0.91, -0.24, end, fit.terrace + 0.98, -0.18, dark)
  const n = Math.ceil(end / 1.92)
  for (let i = 0; i <= n; i++) {
    const x = 0.045 + i * (end - 0.09) / n
    box(x - 0.033, fit.terrace, -0.24, x + 0.033, fit.terrace + 0.93, -0.18, dark)
  }
}

export function draw(batch, spec) {
  const front = shell(batch, spec)
  elevation(batch, front, spec.ring, spec.fit)
  const returnWall = [spec.ring[28], spec.ring[0]]
  elevation(batch, rowFrame(batch, ...returnWall, grade), returnWall, spec.fit, true)
}
