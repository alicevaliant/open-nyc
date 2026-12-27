import { ORIGIN, TILE } from './geo.js'
import { surface } from './greens.js'
import { parkIndex } from './relief.js'

// OpenFreeMap z14: landuse gives us the outline, but the sport is on the
// matching POI. Never infer a sport from a rectangle or a nearby label.
const ground = surface('landuse', { class: 'pitch' }).y
const chalk = 0xfffae1,
  iron = 0x34444a
const length = (a, b) => Math.hypot(b.x - a.x, b.z - a.z)

// Four corners, in ring order. Average opposite sidelines to reduce tile
// quantization error, then inscribe the playing surface in the measured bounds.
function rectangle(points, poi, sport) {
  if (points.length !== 4) return
  if (length(points[0], points[1]) < length(points[1], points[2])) points.push(points.shift())
  const [p, q, r, s] = points
  const x = (p.x + q.x + r.x + s.x) / 4,
    z = (p.z + q.z + r.z + s.z) / 4
  if (Math.hypot(poi.x - x, poi.z - z) > 1.5) return
  const dx = q.x - p.x + r.x - s.x,
    dz = q.z - p.z + r.z - s.z,
    d = Math.hypot(dx, dz)
  if (!d) return
  const c = dx / d,
    t = dz / d
  const along = points.map((p) => (p.x - x) * c + (p.z - z) * t)
  const across = points.map((p) => (p.z - z) * c - (p.x - x) * t)
  if (across[0] * across[1] <= 0 || across[2] * across[3] <= 0 || along[0] * along[3] <= 0) return
  const u = along.map(Math.abs),
    v = across.map(Math.abs),
    a = Math.min(...u),
    b = Math.min(...v)
  if (Math.max(...u) - a > 0.85 || Math.max(...v) - b > 0.85) return
  const ratio = a / b
  if (sport === 'tennis') {
    if (a < 10.5 || a > 19 || b < 4.65 || b > 10 || ratio < 1.7 || ratio > 2.55) return
  } else if (sport === 'basketball') {
    if (a < 10 || a > 16.5 || b < 5.5 || b > 9 || ratio < 1.42 || ratio > 2.15) return
  } else if (sport === 'soccer') {
    if (a < 17 || a > 61 || b < 9 || b > 42 || ratio < 1.24 || ratio > 2.15) return
  } else return
  return { x, z, c, t, a: a - 0.12, b: b - 0.12, sport }
}

// Only decorate a fan with two unmistakable foul lines meeting near a right
// angle. A square, a backstop, or a shared outfield doesn't tell us home plate.
function diamond(points, poi, sport) {
  const n = points.length
  if (n < 6 || n > 32) return
  const sides = points.map((p, i) => length(p, points[(i + 1) % n]))
  const [long, short, next] = [...sides].sort((a, b) => b - a)
  if (short < 34 || long > 130 || short < long * 0.8 || next > short * 0.75) return
  const i = sides.findIndex((d, i) => d >= short && sides[(i + n - 1) % n] >= short)
  if (i < 0) return
  const p = points[i],
    q = points[(i + 1) % n],
    r = points[(i + n - 1) % n]
  const c = (q.x - p.x) / sides[i],
    t = (q.z - p.z) / sides[i]
  if (Math.abs((r.x - p.x) * c + (r.z - p.z) * t) > short * 0.06) return
  for (const f of points) {
    if (f === p || f === q) continue
    const dx = f.x - p.x,
      dz = f.z - p.z
    if (dx * c + dz * t < -0.06 * short || dz * c - dx * t < 0 || length(f, p) < short * 0.88) return
  }
  const a = short / 2,
    x = p.x + a * (c - t),
    z = p.z + a * (t + c)
  if (Math.hypot(poi.x - x, poi.z - z) > 0.5 * a) return
  return { x, z, c, t, a, b: a, sport }
}

// Separating axes of both pitches. Some facilities have overlapping outlines
// (e.g. a soccer field in the outfield); paint only one in that case.
function overlaps(p, q) {
  const dx = q.x - p.x,
    dz = q.z - p.z,
    cos = Math.abs(p.c * q.c + p.t * q.t),
    sin = Math.abs(p.c * q.t - p.t * q.c)
  return (
    Math.abs(dx * p.c + dz * p.t) < p.a + q.a * cos + q.b * sin &&
    Math.abs(dz * p.c - dx * p.t) < p.b + q.b * cos + q.a * sin &&
    Math.abs(dx * q.c + dz * q.t) < q.a + p.a * cos + p.b * sin &&
    Math.abs(dz * q.c - dx * q.t) < q.b + p.b * cos + p.a * sin
  )
}

export function courts(m, layers, tx, ty, skip) {
  const pitches = new Map()
  for (let i = 0; i < (layers.landuse?.length ?? 0); i++) {
    const f = layers.landuse.feature(i)
    if (f.type === 3 && f.properties.class === 'pitch' && Number.isSafeInteger(f.id))
      pitches.set(f.id, f)
  }
  if (!pitches.size) return
  const x0 = (tx - ORIGIN[0]) * TILE,
    z0 = (ty - ORIGIN[1]) * TILE
  const world = (p, extent) => ({ x: x0 + (p.x * TILE) / extent, z: z0 + (p.y * TILE) / extent })
  const plans = []
  for (let i = 0; i < (layers.poi?.length ?? 0); i++) {
    const f = layers.poi.feature(i)
    const outline = pitches.get(f.id)
    if (!outline || f.type !== 1 || f.properties.class !== 'pitch') continue
    const sport = f.properties.subclass
    if (!['basketball', 'soccer', 'tennis', 'baseball', 'softball'].includes(sport)) continue
    const rings = outline.loadGeometry()
    if (rings.length !== 1) continue
    const ring = rings[0]
    if (ring.length < 5 || ring.length > 33) continue
    if (ring[0].x !== ring.at(-1).x || ring[0].y !== ring.at(-1).y) continue
    // Reject clipped fields and copies in neighboring tiles' buffers. Walking
    // collision also belongs to the tile containing the surface being sampled.
    if (ring.some(({ x, y }) => x <= 0 || y <= 0 || x >= outline.extent || y >= outline.extent)) continue
    const points = ring.slice(0, -1).map((p) => world(p, outline.extent))
    const label = f.loadGeometry()
    if (label.length !== 1 || label[0].length !== 1) continue
    const poi = world(label[0][0], f.extent)
    const plan =
      sport === 'baseball' || sport === 'softball'
        ? diamond(points, poi, sport)
        : rectangle(points, poi, sport)
    if (!plan || parkIndex(plan.x, plan.z) >= 0 || plans.some((p) => overlaps(plan, p))) continue
    if (!skip?.(plan.x, plan.z)) plans.push(plan)
    if (plans.length === 125) break // even the cheapest model needs 32 triangles
  }
  // Reserve room for one complete model (at most 204 triangles). On busy
  // tiles simplify curves and fittings before dropping later POIs.
  const dense = plans.length > 18
  const end = m.indices.length + (4000 - (dense ? 128 : 204)) * 3
  for (const plan of plans) {
    if (m.indices.length > end) break
    draw(m, plan, dense)
  }
}

function draw(m, { x, z, c, t, a, b, sport }, dense) {
  // Local u follows the length of the field, v runs across it. Keep every
  // paint layer above the OMT pitch but below the park walkway elevation.
  function vertex(u, v, h, color) {
    return m.vertex(x + u * c - v * t, ground + h, z + u * t + v * c, color)
  }
  function rect(u, v, w, d, color = chalk, h = 0.105) {
    m.quad(
      vertex(u - w / 2, v - d / 2, h, color),
      vertex(u + w / 2, v - d / 2, h, color),
      vertex(u + w / 2, v + d / 2, h, color),
      vertex(u - w / 2, v + d / 2, h, color),
    )
  }
  function panel(u, v, span, base, height, color, slope = 0) {
    m.quad(
      vertex(u, v, base, color),
      vertex(u, v + span, base + slope, color),
      vertex(u, v + span, base + slope + height, color),
      vertex(u, v, base + height, color),
    )
  }
  function post(u, v, h, color) {
    panel(u, v - 0.065, 0.13, 0.04, h, color)
    m.quad(
      vertex(u - 0.065, v, 0.04, color),
      vertex(u + 0.065, v, 0.04, color),
      vertex(u + 0.065, v, h + 0.04, color),
      vertex(u - 0.065, v, h + 0.04, color),
    )
  }
  // A strip with shared pairs of vertices keeps the arcs continuous.
  function arc(u, r, count, half = 0, h = 0.105, color = chalk, width = 0.135) {
    let prev, outer
    for (let i = 0; i <= count; i++) {
      const angle = Math.PI * (half ? i / count - 0.5 : (2 * i) / count)
      const du = Math.cos(angle) * (half || 1),
        dv = Math.sin(angle)
      const inner = vertex(u + du * (r - width), dv * (r - width), h, color),
        edge = vertex(u + du * r, dv * r, h, color)
      if (i) m.quad(prev, outer, edge, inner)
      prev = inner
      outer = edge
    }
  }
  const ends = [-1, 1]
  function border(l, w, stripe) {
    for (const s of ends) {
      rect(s * (l - stripe / 2), 0, stripe, w * 2)
      rect(0, s * (w - stripe / 2), l * 2, stripe)
    }
  }
  function box(s, depth, width, stripe) {
    rect(s * (a - depth), 0, stripe, width)
    for (const sign of ends) rect(s * (a - depth / 2), (sign * width) / 2, depth, stripe)
  }

  if (sport === 'tennis') {
    // Some polygons include the run-off; don't enlarge the playing lines.
    const l = Math.min(a, 11.885),
      w = Math.min(b, 5.485),
      service = l * 0.539
    rect(0, 0, 2 * l, 2 * w, 0x457eab, 0.04)
    border(l, w, 0.115)
    rect(0, 0, 2 * service, 0.102)
    for (const s of ends) {
      rect(0, s * w * 0.75, 2 * l, 0.104)
      rect(s * service, 0, 0.104, w * 1.5)
      const edge = Math.min(b - 0.07, w + 0.87)
      if (dense) panel(0, s * edge - 0.065, 0.13, 0.04, 1.11, iron)
      else {
        rect(s * (l - 0.22), 0, 0.24, 0.11)
        post(0, s * edge, 1.11, iron)
      }
      panel(0, 0, s * edge, 0.94, 0.078, chalk, 0.14)
      for (const h of dense ? [0.45] : [0.21, 0.45, 0.69]) panel(0, 0, s * edge, h, 0.055, iron, 0.14)
    }
    if (!dense) panel(0, -0.033, 0.066, 0.1, 0.84, chalk)
  } else if (sport === 'basketball') {
    rect(0, 0, 2 * a, 2 * b, 0x4c8386, 0.04)
    border(a, b, 0.135)
    rect(0, 0, 0.135, b * 2)
    arc(0, 1.68, dense ? 8 : 14)
    for (const s of ends) {
      const depth = Math.min(5.8, 0.46 * a),
        width = Math.min(4.65, 0.63 * b),
        basket = s * (a - 1.57),
        radius = Math.min(6.52, b - 0.54)
      rect(s * (a - depth / 2), 0, depth, width, 0xba694f, 0.071)
      box(s, depth, width, 0.135)
      arc(basket, radius, dense ? 8 : 12, -s)
      for (const sign of ends) rect(s * (a - 0.785), sign * (radius - 0.067), 1.57, 0.135)
      if (!dense) arc(s * (a - depth), 1.68, 8, -s)
      // Cantilevered backboard, target square and regulation-height iron.
      const board = s * (a - 1.2)
      post(s * (a - 0.1), 0, 3.28, iron)
      rect(s * (a - 0.65), 0, 1.1, 0.16, iron, 3.32)
      panel(board, -0.9, 1.8, 2.99, 1.05, chalk)
      if (!dense) {
        panel(board - s * 0.02, -0.33, 0.66, 3.11, 0.52, iron)
        panel(board - s * 0.04, -0.27, 0.54, 3.17, 0.4, chalk)
      }
      rect(board - s * 0.09, 0, 0.18, 0.14, 0xd14924, 3.1)
      arc(basket, 0.27, dense ? 6 : 8, 0, 3.1, 0xd14924, 0.067)
    }
  } else if (sport === 'soccer') {
    const scale = Math.min(1, a / 48, b / 30),
      goal = Math.max(1.7, 3.66 * scale),
      h = Math.max(1.8, 2.44 * scale)
    for (let i = -5; i < 5; i += dense ? 2 : 1)
      rect(((i + 0.5) * a) / 5, 0, a / 5, 2 * b, i % 2 ? 0x59985c : 0x65a55f, 0.04)
    border(a, b, 0.19)
    rect(0, 0, 0.19, 2 * b)
    arc(0, 9.15 * scale, dense ? 10 : 22, 0, 0.105, chalk, 0.19)
    for (const s of ends) {
      box(s, 16.5 * scale, 40.32 * scale, 0.19)
      box(s, 5.5 * scale, 18.32 * scale, 0.19)
      rect(s * (a - 11 * scale), 0, 0.31, 0.31)
      for (const sign of ends) post(s * (a - 0.1), sign * goal, h, chalk)
      panel(s * (a - 0.1), -goal, 2 * goal, h - 0.08, 0.12, chalk)
    }
  } else {
    // A clay infield, grass cutout, rubber and bags. Scale down only for
    // junior diamonds; the two long legs continue to the outfield as chalk.
    const home = -a * 0.86,
      base = Math.min(a * 0.92, sport === 'baseball' && a > 41 ? 27.43 : 18.29),
      center = home + base / 2
    function clay(u, radius, sweep, h) {
      const hub = vertex(u, u, h, 0xc78756)
      let last
      for (let i = 0; i <= 10; i++) {
        const angle = (i * sweep) / 10
        const edge = vertex(u + radius * Math.cos(angle), u + radius * Math.sin(angle), h, 0xc78756)
        if (i) m.indices.push(hub, last, edge)
        last = edge
      }
    }
    clay(home - 1.7, base * 1.57, Math.PI / 2, 0.04)
    rect(center, center, base - 4.2, base - 4.2, 0x6aa65a, 0.07)
    clay(center, 2.6, 2 * Math.PI, 0.087)
    rect(center, center, 0.8, 0.26)
    rect(0, home, -2 * home, 0.19)
    rect(home, 0, 0.19, -2 * home)
    for (const u of [home, home + base]) for (const v of [home, home + base]) rect(u, v, 0.65, 0.65)
  }
}
