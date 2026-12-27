import { classifyRings } from '@mapbox/vector-tile'
import { clamp, ORIGIN, TILE } from './geo.js'
import { surface } from './greens.js'

// OMT supplies playground boundaries, not an inventory of equipment. These
// illustrative sets follow the longest edge, with colors keyed to the site.
const grade = surface('landuse', { class: 'playground' }).y
const palettes = [
  [0x087b82, 0xffbb36, 0xe55a3d],
  [0x395b90, 0xe8643d, 0xffcc48],
  [0x456848, 0xeeb839, 0x32a2a1],
  [0x664b87, 0x49b4a2, 0xf8ac39],
]

// A disk must fit entirely inside the outer ring and miss every hole. Test
// distance to the segments too: even a notch between two posts matters.
function fits(rings, x, z, radius) {
  let inside = false
  for (const ring of rings) {
    for (let i = 1; i < ring.length; i++) {
      const a = ring[i - 1],
        b = ring[i]
      const dx = b.x - a.x,
        dz = b.z - a.z
      if (a.z > z !== b.z > z && x < a.x + ((z - a.z) * dx) / dz) inside = !inside
      const t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1)
      if ((x - a.x - t * dx) ** 2 + (z - a.z - t * dz) ** 2 < radius ** 2) return false
    }
  }
  return inside
}

function yard(group, scale, x0, z0, seed) {
  const rings = group.map((ring) => ring.map(({ x, y }) => ({ x: x0 + x * scale, z: z0 + y * scale })))
  let left = Infinity,
    right = -Infinity,
    top = Infinity,
    bottom = -Infinity
  let c,
    s,
    longest = 0
  for (const ring of rings) {
    if (ring.length < 4 || ring[0].x !== ring.at(-1).x || ring[0].z !== ring.at(-1).z) return
    if (ring !== rings[0]) continue
    for (let i = 1; i < ring.length; i++) {
      const { x, z } = ring[i]
      // Leave clipped features and copies in a neighbor's tile buffer alone.
      if (x <= x0 || z <= z0 || x >= x0 + TILE || z >= z0 + TILE) return
      left = Math.min(left, x)
      right = Math.max(right, x)
      top = Math.min(top, z)
      bottom = Math.max(bottom, z)
      const dx = x - ring[i - 1].x,
        dz = z - ring[i - 1].z
      const length = Math.hypot(dx, dz)
      if (length > longest) {
        longest = length
        c = dx / length
        s = dz / length
      }
    }
  }
  if (!longest) return
  const x = (left + right) / 2,
    z = (top + bottom) / 2
  const points = [{ x, z }]
  for (const u of [-1, 0, 1])
    for (const v of [-1, 0, 1])
      if (u || v) points.push({ x: x + (u * (right - left)) / 4, z: z + (v * (bottom - top)) / 4 })
  const direction = seed & 8 ? -1 : 1
  return { rings, c: c * direction, s: s * direction, points, seed }
}

// Center plus a sub-meter grid under each model. Reject walkways, water,
// courts, buildings and the higher decks of locally modeled sites.
function clear({ x, z }, { c, s }, { width, depth }, skip, ground) {
  function good(x, z) {
    return !skip?.(x, z) && Math.abs(ground(x, z) - grade) < 0.001
  }
  if (!good(x, z)) return false
  const a = Math.ceil(width / 0.8),
    b = Math.ceil(depth / 0.8)
  for (let i = -a; i <= a; i++)
    for (let j = -b; j <= b; j++) {
      if (!i && !j) continue
      const u = (width * i) / a,
        v = (depth * j) / b
      if (!good(x + u * c - v * s, z + u * s + v * c)) return false
    }
  return true
}

const tower = { draw: slide, width: 3, depth: 1, radius: 3.3 }
const swing = { draw: swings, width: 2.4, depth: 1.5, radius: 3 }
const tube = { draw: tunnel, width: 1.6, depth: 0.8, radius: 2 }

export function playYards(m, layers, tx, ty, skip, ground) {
  const x0 = (tx - ORIGIN[0]) * TILE,
    z0 = (ty - ORIGIN[1]) * TILE
  const sites = []
  const seen = new Set()
  for (let i = 0; i < (layers.landuse?.length ?? 0); i++) {
    const f = layers.landuse.feature(i)
    if (f.type !== 3 || f.properties.class !== 'playground') continue
    if (f.id != null) {
      if (seen.has(f.id)) continue
      seen.add(f.id)
    }
    const seed = Math.imul(f.id ?? i, 2654435761) >>> 8
    for (const group of classifyRings(f.loadGeometry())) {
      if (!group.length) continue
      const site = yard(group, TILE / f.extent, x0, z0, seed)
      if (site) sites.push(site)
    }
  }
  // Give every yard a turn before adding companion pieces. Hash order keeps
  // dense tiles from favoring one end of the tile or a single OSM edit.
  sites.sort((a, b) => a.seed - b.seed)
  const placed = []
  // Reserve a complete piece: 96 triangles for the slide, 58 for the
  // swings, 120 for the hollow tube. Never cut a model at the budget.
  const end = m.indices.length + (5000 - 120) * 3
  for (let pass = 0; pass < 3; pass++) {
    for (const site of sites) {
      if (m.indices.length > end) return
      const { c, s, seed } = site
      const model = pass === 2 ? tube : (seed & 4 ? [swing, tower] : [tower, swing])[pass]
      const point = site.points.find(
        ({ x, z }) =>
          !placed.some((p) => (x - p.x) ** 2 + (z - p.z) ** 2 < (p.radius + model.radius + 1) ** 2) &&
          fits(site.rings, x, z, model.radius) &&
          clear({ x, z }, site, model, skip, ground),
      )
      if (!point) continue
      const { x, z } = point
      placed.push({ x, z, radius: model.radius })
      const vertex = (u, h, v, color, light) =>
        m.vertex(x + c * u - s * v, grade + h, z + s * u + c * v, color, light)
      model.draw(m, vertex, ...palettes[seed % palettes.length])
    }
  }
}

// Two intersecting strips keep the thin uprights visible from either axis.
function post(m, p, u, v, h, top, w, color, lean = 0) {
  m.quad(
    p(u - w, h, v, color, 0.66),
    p(u + w, h, v, color, 0.66),
    p(u + w, top, v + lean, color),
    p(u - w, top, v + lean, color),
  )
  m.quad(
    p(u, h, v - w, color, 0.59),
    p(u, h, v + w, color, 0.59),
    p(u, top, v + lean + w, color, 0.86),
    p(u, top, v + lean - w, color, 0.86),
  )
}

function slide(m, p, frame, chute, cap) {
  // Flat landing, six open steel treads and a peaked sunshade.
  function tread(a, b, h, w, color) {
    m.quad(p(a, h, -w, color), p(b, h, -w, color), p(b, h, w, color), p(a, h, w, color))
    m.quad(
      p(a, h, -w, color, 0.76),
      p(a, h, w, color, 0.76),
      p(a, h - 0.08, w, color, 0.6),
      p(a, h - 0.08, -w, color, 0.6),
    )
  }
  tread(-1.2, 0.1, 1.54, 0.64, frame)
  for (let i = 0; i < 6; i++) tread(-2.7 + i * 0.25, -2.45 + i * 0.25, 0.22 * (i + 1), 0.52, frame)
  const peak = p(-0.55, 3.72, 0, cap, 1.15)
  for (const sign of [-1, 1]) {
    const v = sign * 0.58
    for (const u of [-1.15, 0.05]) post(m, p, u, v, 0, 3.15, 0.07, frame)
    const corner = p(-0.55 + sign * 0.86, 3.15, sign * 0.86, cap, 0.89)
    m.indices.push(corner, peak, p(-0.55 - sign * 0.86, 3.15, sign * 0.86, cap, 0.73))
    m.indices.push(corner, peak, p(-0.55 + sign * 0.86, 3.15, -sign * 0.86, cap))
    for (const h of [1.82, 2.24])
      m.quad(
        p(-1.15, h, v, chute),
        p(0.05, h, v, chute),
        p(0.05, h + 0.13, v, chute),
        p(-1.15, h + 0.13, v, chute),
      )
    post(m, p, -2.7, v, 0, 1, 0.05, frame)
    for (const h of [0, 0.9])
      m.quad(
        p(-2.7, h, v, frame),
        p(-1.15, h + 1.37, v, frame),
        p(-1.15, h + 1.49, v, frame),
        p(-2.7, h + 0.12, v, frame),
      )
  }
  // Flared lips share a profile with the chute's curved run-out.
  let prev
  for (const [u, h, w] of [
    [0.1, 1.54, 0.46],
    [0.56, 1.44, 0.43],
    [2.1, 0.48, 0.43],
    [2.5, 0.33, 0.45],
    [2.94, 0.31, 0.49],
  ]) {
    const row = [
      p(u, h + 0.2, -w, chute),
      p(u, h, -w, chute, 0.84),
      p(u, h, w, chute),
      p(u, h + 0.2, w, chute, 0.88),
    ]
    if (prev) for (let i = 0; i < 3; i++) m.quad(prev[i], row[i], row[i + 1], prev[i + 1])
    prev = row
  }
}

function swings(m, p, frame, beam, seat) {
  for (const side of [-1, 1]) {
    for (const sign of [-1, 1]) {
      post(m, p, side * 2, sign * 1.1, 0, 2.74, 0.08, frame, -sign * 1.1)
      post(m, p, side * 0.92 + sign * 0.32, 0, 0.49, 2.72, 0.021, 0x526068)
    }
    const x = side * 2
    m.quad(
      p(x, 1.23, -0.61, beam),
      p(x, 1.23, 0.61, beam),
      p(x, 1.36, 0.56, beam),
      p(x, 1.36, -0.56, beam),
    )
    const end = side * 2.23
    m.quad(
      p(end, 2.64, -0.09, frame),
      p(end, 2.64, 0.09, frame),
      p(end, 2.82, 0.09, frame),
      p(end, 2.82, -0.09, frame),
    )
    const a = side * 0.92 - 0.34,
      b = a + 0.68
    m.quad(p(a, 0.5, -0.18, seat), p(b, 0.5, -0.18, seat), p(b, 0.5, 0.18, seat), p(a, 0.5, 0.18, seat))
    for (const v of [-0.18, 0.18])
      m.quad(
        p(a, 0.5, v, seat),
        p(b, 0.5, v, seat),
        p(b, 0.41, v, seat, 0.64),
        p(a, 0.41, v, seat, 0.64),
      )
    const v = side * 0.09
    m.quad(
      p(-2.23, 2.64, v, beam, 0.74),
      p(2.23, 2.64, v, beam, 0.74),
      p(2.23, 2.82, v, beam),
      p(-2.23, 2.82, v, beam),
    )
  }
  m.quad(
    p(-2.23, 2.82, -0.09, beam),
    p(2.23, 2.82, -0.09, beam),
    p(2.23, 2.82, 0.09, beam),
    p(-2.23, 2.82, 0.09, beam),
  )
}

function tunnel(m, p, frame, rim, shell) {
  // Hollow ring with contrasting rolled edges and a darker lining.
  let prev
  for (let i = 0; i <= 10; i++) {
    const a = (i * Math.PI) / 5,
      c = Math.cos(a),
      s = Math.sin(a)
    const edge = (u, r, color, light) => p(u, 0.69 + c * r, s * r, color, light)
    const row = [
      edge(-1.44, 0.57, frame, 0.65),
      edge(-1.44, 0.69, rim),
      edge(-1.31, 0.67, shell, 0.85 + c * 0.22),
      edge(1.31, 0.67, shell, 0.85 + c * 0.22),
      edge(1.44, 0.69, rim),
      edge(1.44, 0.57, frame, 0.65),
    ]
    if (prev)
      for (let j = 0; j < row.length; j++) {
        const k = (j + 1) % row.length
        m.quad(prev[j], row[j], row[k], prev[k])
      }
    prev = row
  }
}
