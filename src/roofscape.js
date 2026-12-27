import { Batch } from './tiles.js'
import { TILE } from './geo.js'
import { starrFront } from './front-masks.js'
import { reserved } from './uptown.js'

const budget = 18000
const iron = 0x42454a,
  zinc = 0xcbcac0,
  stone = 0xe4d7bd

function distance(x, z, e) {
  const dx = x - e.x,
    dz = z - e.z
  const t = Math.max(0, Math.min(e.length, dx * e.u + dz * e.v))
  return Math.hypot(dx - t * e.u, dz - t * e.v)
}

// A straight cut at the vector tile's 64-unit buffer is not a roof edge.
// Only detail the intact copy on the other side, even if neither has a BIN.
function clipped(value) {
  const grid = (value * 4096) / TILE
  return Math.abs(Math.abs(grid - 4096 * Math.round(grid / 4096)) - 64) < 0.01
}

// tiles.polygon writes an earcut roof followed by ground-to-eave wall quads.
// Use the live index (surveys zero the entire range). Cancel internal diagonals
// so a party wall, setback or courtyard, but not a triangulation seam, gets a rim.
function outline(g, start, end) {
  const idx = g.index.array,
    pos = g.attributes.position.array,
    info = g.attributes.detail.array
  const y = pos[idx[start] * 3 + 1]
  if (!(y >= 2.8 && y < 45) || end - start > 180) return
  const edges = new Map()
  function edge(a, b) {
    if (!edges.delete(b * pos.length + a)) edges.set(a * pos.length + b, [a, b])
  }
  let k = start
  for (; k < end && info[idx[k] * 3 + 2] % 10 === 5; k += 3) {
    const a = idx[k],
      b = idx[k + 1],
      c = idx[k + 2]
    if (
      // Earcut winds every roof with the solid on the left of its rim.
      (pos[3 * b] - pos[3 * a]) * (pos[3 * c + 2] - pos[3 * a + 2]) <=
        (pos[3 * b + 2] - pos[3 * a + 2]) * (pos[3 * c] - pos[3 * a]) ||
      pos[a * 3 + 1] !== y ||
      pos[b * 3 + 1] !== y ||
      pos[c * 3 + 1] !== y ||
      info[b * 3 + 2] % 10 !== 5 ||
      info[c * 3 + 2] % 10 !== 5
    )
      return
    edge(a, b)
    edge(b, c)
    edge(c, a)
  }
  if (edges.size < 3 || edges.size > 16 || end - k !== 6 * edges.size) return
  for (; k < end; k += 6) {
    const a = idx[k] * 3,
      code = info[a + 2] % 10
    if (pos[a + 1] >= 0 || pos[3 * idx[k + 2] + 1] !== y || code < 1 || code >= 2.5) return
  }
  const corners = new Map()
  for (const [a, b] of edges.values()) {
    const x = pos[a * 3],
      z = pos[a * 3 + 2],
      dx = pos[b * 3] - x,
      dz = pos[b * 3 + 2] - z,
      length = Math.hypot(dx, dz)
    if (
      length < 0.38 ||
      (!dx && clipped(x)) ||
      (!dz && clipped(z)) ||
      corners.has(a) ||
      reserved(x + dx / 2, z + dz / 2) ||
      starrFront(x + dx / 2, z + dz / 2)
    )
      return
    corners.set(a, { x, z, b, u: dx / length, v: dz / length, length })
  }
  const rim = [...corners.values()]
  let width = 0.24,
    axis = rim[0]
  for (const a of rim) {
    const b = corners.get(a.b)
    if (!b) return
    a.next = b
    if (a.length > axis.length) axis = a
    // At most two widths of travel per miter. Limit the width to a
    // quarter of the tightest gap to prevent folds or crossing a light well.
    const dot = 1 + a.u * b.u + a.v * b.v
    if (dot < 0.5) return
    b.mx = -(a.v + b.v) / dot
    b.mz = (a.u + b.u) / dot
    for (const e of rim) if (e !== a && e !== b) width = Math.min(width, 0.24 * distance(b.x, b.z, e))
  }
  if (width < 0.09) return
  for (const e of rim) {
    e.ix = e.x + width * e.mx
    e.iz = e.z + width * e.mz
  }
  return { rim, y, axis }
}

// The circumscribed disk must fit, not just the four corners. Even a hole
// entirely surrounded by the proposed box would otherwise pass the test.
function fits(rim, x, z, radius) {
  let inside = false
  for (const e of rim) {
    if (distance(x, z, e) < radius + 0.45) return false
    const b = e.next
    if (e.z > z !== b.z > z && x < e.x + ((b.x - e.x) * (z - e.z)) / (b.z - e.z)) inside = !inside
  }
  return inside
}

function parapet(m, { rim, y }, seed) {
  const top = y + 0.29 + (seed % 5) * 0.062
  const cap = [stone, 0xa9b3b4, 0xcaa78a, 0xb3a693][seed % 4]
  const brick = [0xb27559, 0xd5ac8c, 0x99786a][seed % 3]
  for (const a of rim) {
    const b = a.next
    const light = 0.76 - 0.24 * (0.86 * a.v + 0.51 * a.u)
    m.quad(
      m.vertex(a.x, y, a.z, brick, light),
      m.vertex(b.x, y, b.z, brick, light),
      m.vertex(b.x, top, b.z, brick, light),
      m.vertex(a.x, top, a.z, brick, light),
    )
    m.quad(
      m.vertex(a.ix, y, a.iz, 0x71675f),
      m.vertex(b.ix, y, b.iz, 0x71675f),
      m.vertex(b.ix, top, b.iz, 0x9c8e81),
      m.vertex(a.ix, top, a.iz, 0x9c8e81),
    )
    m.flat(
      [
        [a.x, a.z],
        [b.x, b.z],
        [b.ix, b.iz],
        [a.ix, a.iz],
      ],
      top,
      cap,
    )
  }
}

function fixture(m, { u, v }, x, y, z, kind, seed) {
  const point = (a, h, b, color, light) =>
    m.vertex(x + a * u - b * v, y + h, z + a * v + b * u, color, light)
  function face(a, b, c, d, color, light = 1) {
    m.quad(
      point(a[0], a[1], a[2], color, light),
      point(b[0], b[1], b[2], color, light),
      point(c[0], c[1], c[2], color, light),
      point(d[0], d[1], d[2], color, light),
    )
  }
  function lid(l, r, s, t, h, color) {
    face([l, h, s], [r, h, s], [r, h, t], [l, h, t], color)
  }
  function box(l, r, s, t, lo, hi, color, cap) {
    for (const b of [s, t])
      face([l, lo, b], [r, lo, b], [r, hi, b], [l, hi, b], color, b === s ? 0.72 : 0.9)
    for (const a of [l, r])
      face([a, lo, s], [a, lo, t], [a, hi, t], [a, hi, s], color, a === l ? 0.93 : 0.68)
    if (cap) lid(l, r, s, t, hi, cap)
  }
  if (kind === 'stack') {
    const h = 0.92 + 0.09 * (seed % 6)
    box(-0.55, 0.55, -0.29, 0.29, 0, h, seed % 2 ? 0xa35842 : 0xbe805f)
    box(-0.61, 0.61, -0.35, 0.35, h, h + 0.14, stone, stone)
    for (const a of [-0.25, 0.25])
      box(a - 0.14, a + 0.14, -0.14, 0.14, h + 0.14, h + 0.35, 0xca8054, iron)
  } else if (kind === 'glass') {
    // A low, pitched stair light with standing ribs and a contrasting curb.
    box(-1.2, 1.2, -0.71, 0.71, 0, 0.32, iron, zinc)
    for (const a of [-1.1, 1.1])
      m.indices.push(point(a, 0.32, -0.63, iron), point(a, 0.74, 0, iron), point(a, 0.32, 0.63, iron))
    for (const b of [-0.63, 0.63]) {
      face([-1.1, 0.32, b], [1.1, 0.32, b], [1.1, 0.74, 0], [-1.1, 0.74, 0], b < 0 ? 0x67909d : 0xa9cdd5)
      for (const a of [-0.63, 0, 0.63])
        face([a - 0.04, 0.34, b], [a + 0.04, 0.34, b], [a + 0.04, 0.76, 0], [a - 0.04, 0.76, 0], iron)
    }
  } else {
    // Twin fan cabinet on a tarred plinth. One louvred bank per long side.
    box(-1.48, 1.48, -0.86, 0.86, 0, 0.21, iron, iron)
    box(-1.38, 1.38, -0.78, 0.78, 0.21, 1.18, zinc, 0xe7e7dd)
    for (const b of [-0.79, 0.79]) {
      face([-0.9, 0.35, b], [1.24, 0.35, b], [1.24, 1.05, b], [-0.9, 1.05, b], iron)
      for (const h of [0.48, 0.66, 0.84])
        face(
          [-0.9, h, b * 1.02],
          [1.24, h, b * 1.02],
          [1.24, h + 0.07, b * 1.02],
          [-0.9, h + 0.07, b * 1.02],
          0x89908e,
        )
    }
    for (const a of [-0.68, 0.68]) {
      const first = m.pos.length / 3
      for (let j = 0; j < 10; j++) {
        const t = (j * Math.PI) / 5
        point(a + 0.56 * Math.cos(t), 1.2, 0.56 * Math.sin(t), iron)
        if (j >= 2) m.indices.push(first, first + j - 1, first + j)
      }
      lid(a - 0.54, a + 0.54, -0.04, 0.04, 1.22, zinc)
      lid(a - 0.04, a + 0.04, -0.54, 0.54, 1.23, zinc)
    }
  }
}

function equip(m, { rim, y, axis }, seed) {
  const { x, z, u, v } = axis
  let l = 0,
    r = 0,
    s = 0,
    t = 0
  for (const e of rim) {
    const a = (e.x - x) * u + (e.z - z) * v,
      b = (e.z - z) * u - (e.x - x) * v
    l = Math.min(l, a)
    r = Math.max(r, a)
    s = Math.min(s, b)
    t = Math.max(t, b)
  }
  const length = r - l,
    width = t - s
  if (length < 6 || width < 3 || length > 85 || width > 65) return
  const wide = width > 11 || (length > 20 && y < 6)
  const occupied = []
  function place(kind, along, across) {
    const radius = kind === 'stack' ? 0.71 : kind === 'glass' ? 1.4 : 1.72
    const a = l + length * along,
      b = s + width * across
    const X = x + u * a - v * b,
      Z = z + v * a + u * b
    if (
      occupied.some((o) => Math.hypot(X - o.x, Z - o.z) < radius + o.radius + 0.7) ||
      !fits(rim, X, Z, radius)
    )
      return false
    occupied.push({ x: X, z: Z, radius })
    fixture(m, axis, X, y, Z, kind, seed)
    return true
  }
  parapet(m, { rim, y }, seed)
  if (y < 3.5) return // Small yard garages only get an edge cap.
  // Keep the flues on a side lane. Offset the two runs independently so
  // neighboring walk-ups don't all line up their roof lights in a grid.
  const lane = 0.27 + ((seed >>> 8) % 11) * 0.01
  const side = seed % 2 ? lane : 1 - lane
  if (wide) {
    if (!place('fan', side, 0.42)) place('fan', 0.5, 0.5)
    if (length > 14) place(seed % 3 ? 'glass' : 'fan', 1 - side, 0.58)
    if (length > 24 && width > 19) place('fan', side, 0.71)
  } else {
    if (seed % 4) place('stack', side, seed % 3 ? 1.28 / width : 1 - 1.28 / width)
    const across = 0.4 + ((seed >>> 4) % 9) * 0.025
    if ((seed % 5 || !occupied.length) && !place('glass', 1 - side, across)) place('glass', 0.5, 0.5)
  }
}

export function roofscape(geometries, p) {
  const nearby = []
  for (const g of geometries) {
    const b = g.userData.buildings
    for (let i = 0; i < b.length; i += 5) {
      const x = b[i],
        z = b[i + 1],
        d = (x - p.x) ** 2 + (z - p.z) ** 2
      if (d > 185 ** 2) continue
      // NYC Resistor and the Starr bakery have their own fitted rooftops.
      if (b[i + 4] === 3329450 || b[i + 4] === 3072636 || Math.hypot(x - 1884, z - 3385) < 5) continue
      nearby.push({ g, x, z, d, start: b[i + 2], end: b[i + 3] })
    }
  }
  const m = new Batch()
  // Buffered neighbors can both contain the very same triangle. Don't
  // emit two coplanar caps or spend the triangle budget twice on a seam.
  const fitted = new Set()
  for (const { g, x, z, start, end } of nearby.sort((a, b) => a.d - b.d)) {
    // Leave room for a whole roof (16 edges and at most three cabinets).
    if (m.indices.length / 3 > budget - 300) break
    const key = `${x},${z}`
    if (fitted.has(key)) continue
    const roof = outline(g, start, end)
    if (!roof) continue
    fitted.add(key)
    const seed =
      (Math.imul(Math.round(x * 10), 73856093) ^ Math.imul(Math.round(z * 10), 19349663)) >>> 0
    equip(m, roof, seed)
  }
  return m.pack()
}
