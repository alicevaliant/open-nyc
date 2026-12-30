import { Batch } from './tiles.js'
import { TILE } from './geo.js'
import { starrFront } from './front-masks.js'
import { reserved } from './uptown.js'

const budget = 18000
const maxEdges = 24
const flashing = 0.39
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
  if (!(y >= 2.8 && y < 45) || end - start > 240) return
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
  if (edges.size < 3 || edges.size > maxEdges || end - k !== 6 * edges.size) return
  const wall = idx[k] * 3,
    tint = g.attributes.tint.array
  const brick = tint[wall] * 65536 + tint[wall + 1] * 256 + tint[wall + 2]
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
  let width = flashing,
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
    e.ix = e.x + 0.64 * width * e.mx
    e.iz = e.z + 0.64 * width * e.mz
    e.fx = e.x + width * e.mx
    e.fz = e.z + width * e.mz
  }
  return { rim, y, axis, brick }
}

// The circumscribed disk must fit, not just the four corners. Even a hole
// entirely surrounded by the proposed box would otherwise pass the test.
function fits(rim, x, z, radius) {
  let inside = false
  for (const e of rim) {
    if (distance(x, z, e) < radius + 2 * flashing) return false
    const b = e.next
    if (e.z > z !== b.z > z && x < e.x + ((b.x - e.x) * (z - e.z)) / (b.z - e.z)) inside = !inside
  }
  return inside
}

function parapet(m, { rim, y, brick }, seed) {
  const top = y + 0.34 + (seed % 7) * 0.058
  const cap = [stone, 0x98a5a6, 0xc2987d, 0x857f76, zinc][(seed >>> 12) % 5]
  for (const a of rim) {
    const b = a.next
    const light = 0.76 - 0.24 * (0.86 * a.v + 0.51 * a.u)
    m.quad(
      m.vertex(a.x, y, a.z, brick, light * 0.72),
      m.vertex(b.x, y, b.z, brick, light * 0.72),
      m.vertex(b.x, top, b.z, brick, light * 0.87),
      m.vertex(a.x, top, a.z, brick, light * 0.87),
    )
    // The membrane turns up the back of the parapet over a dark cant strip.
    m.quad(
      m.vertex(a.fx, y, a.fz, iron),
      m.vertex(b.fx, y, b.fz, iron),
      m.vertex(b.ix, y + 0.16, b.iz, 0x77736e),
      m.vertex(a.ix, y + 0.16, a.iz, 0x77736e),
    )
    m.quad(
      m.vertex(a.ix, y + 0.16, a.iz, 0x77736e),
      m.vertex(b.ix, y + 0.16, b.iz, 0x77736e),
      m.vertex(b.ix, top, b.iz, 0xbcb0a5, 1.6 - light),
      m.vertex(a.ix, top, a.iz, 0xbcb0a5, 1.6 - light),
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
  const side = 0.21 * (0.86 * v + 0.51 * u),
    end = 0.21 * (0.86 * u - 0.51 * v)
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
      face([l, lo, b], [r, lo, b], [r, hi, b], [l, hi, b], color, 0.79 + (b === s ? -side : side))
    for (const a of [l, r])
      face([a, lo, s], [a, lo, t], [a, hi, t], [a, hi, s], color, 0.79 + (a === l ? end : -end))
    if (cap) lid(l, r, s, t, hi, cap)
  }
  function panel(a, b, h, w, height, color) {
    face([a, h, b], [a + w, h, b], [a + w, h + height, b], [a, h + height, b], color)
  }
  const metal = [0xb2b0a4, zinc, 0x8b9a9c][(seed >>> 14) % 3]
  const masonry = [0x995b45, 0xb57355, 0xb29f83, 0x8f7164][(seed >>> 9) % 4]
  if (kind === 'stack') {
    const pots = 1 + ((seed >>> 17) % 3)
    const w = pots * 0.2 + 0.06
    const h = 0.9 + 0.1 * ((seed >>> 20) % 7)
    box(-w, w, -0.28, 0.28, 0, h, masonry)
    box(-w - 0.06, w + 0.06, -0.34, 0.34, h, h + 0.13, stone, stone)
    for (let i = 0; i < pots; i++) {
      const a = (i + 0.5) * 0.4 - w + 0.06
      if (seed & 8) box(a - 0.13, a + 0.13, -0.13, 0.13, h + 0.13, h + 0.36, 0xb87751, iron)
      else lid(a - 0.13, a + 0.13, -0.13, 0.13, h + 0.15, iron)
    }
  } else if (kind === 'hatch') {
    box(-0.94, 0.94, -0.62, 0.62, 0, 0.23, iron, iron)
    box(-0.84, 0.84, -0.52, 0.52, 0.23, 0.46, metal, 0x818d8f)
  } else if (kind === 'glass' || kind === 'monitor') {
    // Sash bars are flush courses in the slope, not floating cross strips.
    const long = kind === 'monitor',
      pitch = long ? 0.82 : 0.62,
      depth = long ? 0.96 : 0.63,
      bays = (long ? 6 : 2) + ((seed >>> 18) % 3),
      w = bays * pitch * 0.5,
      h = (long ? 1.08 : 0.66) + ((seed >>> 10) % 4) * 0.09
    box(-w - 0.08, w + 0.08, -depth - 0.08, depth + 0.08, 0, 0.29, iron, metal)
    for (const a of [-w, w])
      m.indices.push(point(a, 0.29, -depth, iron), point(a, h, 0, iron), point(a, 0.29, depth, iron))
    for (const b of [-depth, depth]) {
      const glass = b < 0 ? 0x58757f : 0x96b4ba
      for (let i = 0; i < bays; i++) {
        const a = i * pitch - w
        const edge = i === 0 ? a : a + 0.07
        if (i) face([a, 0.29, b], [edge, 0.29, b], [edge, h, 0], [a, h, 0], iron)
        face([edge, 0.29, b], [a + pitch, 0.29, b], [a + pitch, h, 0], [edge, h, 0], glass)
      }
    }
  } else if (kind === 'stair' || kind === 'plant' || kind === 'head') {
    // A shed over the upper stair run on a narrow lot; a level service
    // bulkhead with an attached lower intake on a larger apartment roof.
    const large = kind !== 'stair'
    const l = kind === 'plant' ? -4.46 : large ? -2.16 : -1.56,
      r = kind === 'plant' ? 0.86 : -l,
      w = large ? 1.78 + ((seed >>> 16) % 4) * 0.16 : 0.96,
      low = large ? 1.82 : 0.94
    const wall = seed & 32 ? masonry : metal
    box(l - 0.11, r + 0.11, -w - 0.11, w + 0.11, 0, 0.19, iron, iron)
    for (const b of [-w, w]) {
      face([l, 0.19, b], [r, 0.19, b], [r, low, b], [l, 1.82, b], wall, 0.79 + (b < 0 ? -side : side))
      face([l, 1.82, b], [r, low, b], [r, low + 0.13, b], [l, 1.95, b], iron)
    }
    for (const [a, h] of [[l, 1.82], [r, low]]) {
      face([a, 0.19, -w], [a, 0.19, w], [a, h, w], [a, h, -w], wall, 0.79 + (a === l ? end : -end))
      face([a, h, -w], [a, h, w], [a, h + 0.13, w], [a, h + 0.13, -w], iron)
    }
    face([l, 1.95, -w], [r, low + 0.13, -w], [r, low + 0.13, w], [l, 1.95, w], large ? 0x98948b : metal)
    const door = l - 0.025
    face([door, 0.19, -0.46], [door, 0.19, 0.46], [door, 1.77, 0.46], [door, 1.77, -0.46], iron)
    if (large) {
      box(l + 0.2, r - 0.2, 0.2 - w, w - 0.2, 1.95, 1.99, metal, metal)
      for (const b of [-w - 0.03, w + 0.03]) {
        panel(l + 0.44, b, 0.81, 1.44, 0.69, iron)
        for (const h of [0.97, 1.17, 1.37]) panel(l + 0.44, b * 1.015, h, 1.44, 0.06, metal)
      }
    }
    if (kind === 'plant') {
      // A folded sheet-metal return on a raised curb, turning down into
      // the deck. Keep the whole assembly inside one tested footprint.
      box(r + 0.11, 4.52, -0.15, 1.38, 0, 0.19, iron, iron)
      box(r, 4.38, -0.02, 1.25, 0.19, 1.08, metal, zinc)
      box(3.09, 4.38, -2.04, -0.02, 0.19, 1.08, metal, zinc)
      box(2.93, 4.52, -2.2, -0.15, 0, 0.19, iron, iron)
      for (const a of [1.87, 2.96]) box(a, a + 0.08, -0.05, 1.28, 0.19, 1.12, 0x82817c, 0x82817c)
    }
  } else {
    // One or two condensers on a common vibration curb.
    const fans = 1 + ((seed >>> 17) & 1)
    const w = 0.69 * fans,
      h = 1.06 + ((seed >>> 7) % 4) * 0.12
    box(-w - 0.1, w + 0.1, -0.86, 0.86, 0, 0.21, iron, iron)
    box(-w, w, -0.78, 0.78, 0.21, h, metal, 0xd6d5cb)
    for (const b of [-0.8, 0.8]) {
      panel(0.23 - w, b, 0.35, 2 * w - 0.36, h - 0.47, iron)
      for (const t of [0.49, 0.71]) panel(0.23 - w, b * 1.025, t, 2 * w - 0.36, 0.08, 0x89908e)
    }
    for (let i = 0; i < fans; i++) {
      const a = (i + 0.5) * 1.38 - w
      const first = m.pos.length / 3
      for (let j = 0; j < 10; j++) {
        const t = (j * Math.PI) / 5
        point(a + 0.56 * Math.cos(t), h + 0.02, 0.56 * Math.sin(t), iron)
        if (j >= 2) m.indices.push(first, first + j - 1, first + j)
      }
      lid(a - 0.54, a + 0.54, -0.04, 0.04, h + 0.04, zinc)
      lid(a - 0.04, a + 0.04, -0.54, 0.54, h + 0.05, zinc)
    }
  }
}

// Conservative plan radii include overhangs, plinths and duct collars.
const radii = {
  plant: 5.2,
  head: 3.3,
  stair: 2,
  monitor: 3.53,
  fan: 1.72,
  glass: 1.5,
  hatch: 1.13,
  stack: 0.8,
}
// Illustrative silhouettes, not measured installations. The last narrow
// option leaves the flues alone, or fits a roof light if there are none.
const broad = ['fan', 'monitor', 'plant', 'plant', 'head', 'head']
const narrow = ['hatch', 'glass', 'stair', 'glass', 'fan', 'stair', 'hatch', 'glass']

function equip(m, roof, seed) {
  const { rim, y, axis } = roof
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
    const radius = radii[kind]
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
  parapet(m, roof, seed)
  if (y < 3.5) return // Small yard garages only get an edge cap.
  // Use different parts of the lot seed for type and position. Identical
  // adjoining footprints should not form ranks of skylights or condensers.
  const lane = 0.21 + ((seed >>> 8) % 17) * 0.01
  const side = seed & 1 ? lane : 1 - lane
  const across = 0.37 + ((seed >>> 22) % 14) * 0.02
  if (wide) {
    const main = broad[(seed >>> 24) % broad.length]
    const offset = main === 'plant' ? 0.75 - side * 0.5 : 1 - side
    if (length > 17 && main !== 'fan' && (place(main, offset, across) || place(main, 0.5, 0.5))) {
      place(main !== 'monitor' && (seed & 4) ? 'glass' : 'fan', side, 1 - across)
    } else {
      if (!place('fan', side, across)) place('fan', 0.5, 0.5)
      if (length > 14) place(seed & 4 ? 'stack' : 'stair', 1 - side, 1 - across)
    }
  } else {
    const wall = 1.64 / width
    if ((seed >>> 16) % 4) place('stack', side, seed & 64 ? wall : 1 - wall)
    const choice = ((seed ^ (seed >>> 12)) >>> 0) % narrow.length
    if (choice === narrow.length - 1 && occupied.length) return
    const kind = narrow[choice]
    if (!place(kind, 1 - side, across) && !place(kind, 0.5, 0.5) && !occupied.length)
      place('hatch', 0.5, 0.5)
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
    // Complete the rim (eight triangles per edge) and both fixtures:
    // the heaviest pair is a service bulkhead (116) and a fan bank (56).
    if (m.indices.length / 3 > budget - maxEdges * 8 - 172) break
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
