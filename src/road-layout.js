import { strip, priority, exposed, overlaps as overlapsStrip } from './paving-cuts.js'
import { footing, sidewalkWidth } from './grade.js'
import { clamp } from './geo.js'
import { nearCircle, rotary } from './rotary.js'
import { blocks } from './road-network.js'
import { indexSurface } from './surfaces.js'
import { Batch } from './tiles.js'

// The centerlines and one-way tags are mapped; lane counts, curb widths,
// parked vehicles and signal locations are illustrations, not DOT records.
export const maxProps = 160
const pavingLimit = 36000 - 6
const detailLimit = pavingLimit - maxProps * 12 // leave two ground quads per retained prop
const propRange = 175
const fixtureOffset = 0.68
const maxCurbShift = 4
const curbWidth = 0.23
// Surface tags consumed by pavement.js. Keep -1 for generic grain (lots, paths).
const slab = -2,
  curbStone = -3,
  gutter = -4,
  roadBed = -5,
  marking = -6
const parkingWidth = 2.35
// NYC DOT Typical Pavement Markings, TSC-1: 10 ft stripe, 30 ft skip.
const dash = 3.048,
  period = dash * 4
const asphalt = -0.86,
  pavement = -0.68,
  stripe = -0.834
const paint = 0xfffbef,
  yellow = 0xffc134
export const fleet = [
  ['taxi', 0xffae0a],
  ['suv', 0x263141],
  ['sedan', 0xf2eee8],
  ['sedan', 0x48718c],
  ['van', 0xeae6df],
  ['suv', 0x98a2a3],
  ['sedan', 0xa33e36],
  ['sedan', 0x363945],
]
// The worker transfers packed bays separately. Associate them with the
// road buffer already shared by the renderer and walking collision.
const bays = new WeakMap()
export function bindBays(roads, slots) {
  if (slots?.length) bays.set(roads, slots)
}
const mix = (n) => {
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b)
  return (n ^ (n >>> 16)) >>> 0
}

const large = (t) => t === 'cart' || t === 'boxes'
function overlaps(a, b) {
  const cars = typeof a.type === 'number' && typeof b.type === 'number'
  // Marked bays can be side by side; curbside cars need a full car length.
  const gap = a.bay && b.bay ? 2.6 : cars ? 5.35 : large(a.type) || large(b.type) ? 1.85 : 1.22
  return (a.x - b.x) ** 2 + (a.z - b.z) ** 2 < gap ** 2
}

// Transfer the measured setback, not the absolute curb position: the drawn
// road follows a different centerline and has an illustrative width.
function setback(x, z, curbs) {
  let best = 2.5 ** 2
  for (const line of curbs) {
    for (let i = 1; i < line.length; i++) {
      const [a, b] = line[i - 1]
      const dx = line[i][0] - a,
        dz = line[i][1] - b
      const length2 = dx * dx + dz * dz
      if (!length2) continue
      const t = clamp(((x - a) * dx + (z - b) * dz) / length2, 0, 1)
      best = Math.min(best, (x - a - t * dx) ** 2 + (z - b - t * dz) ** 2)
    }
  }
  return best < 2.5 ** 2 ? clamp(Math.sqrt(best), 0.5, 1.15) : fixtureOffset
}

function fitHydrants({ hydrants, curbs = [] }, edges, p) {
  const mapped = []
  for (const [x, z, id] of hydrants) {
    if ((x - p.x) ** 2 + (z - p.z) ** 2 > (propRange + maxCurbShift + 1.15) ** 2) continue
    let best = maxCurbShift,
      match
    for (const { road, side, start, end } of edges) {
      const { dx, dz, w } = road
      const u = x - road.x,
        v = z - road.z
      const s = u * dx + v * dz
      // Never drag a point out of an intersection or across the centerline.
      const t = side * (v * dx - u * dz)
      const shift = Math.abs(t - w)
      if (s < start || s > end || t <= 0 || shift >= best) continue
      best = shift
      match = { road, side, s: clamp(s, start + 0.35, end - 0.35) }
    }
    if (!match) continue
    const { road, side, s } = match
    const { dx, dz, w } = road
    const t = side * (w + setback(x, z, curbs))
    const px = road.x + dx * s - dz * t,
      pz = road.z + dz * s + dx * t
    const dist = Math.hypot(px - p.x, pz - p.z)
    const rotation = Math.atan2(-dx, -dz) + (side * Math.PI) / 2
    if (dist <= propRange)
      mapped.push({ type: 'hydrant', id, x: px, z: pz, y: pavement, rotation, dist })
  }
  return mapped
}

// Poles must still have a sidewalk after clipping; cars need clear wheels.
// Sample the finished curb mesh before adding shadows or collision boxes.
function propClearance(m) {
  const tops = []
  for (let i = 0; i < m.indices.length; i += 3) {
    const a = m.indices[i],
      kind = m.detail[a * 3 + 2]
    if (kind === slab || kind === curbStone) tops.push(a, m.indices[i + 1], m.indices[i + 2])
  }
  const surface = indexSurface(m.pos, tops)
  return ({ x, z, rotation, type }) => {
    if (typeof type !== 'number') return surface(x, z) > -0.76
    if (surface(x, z) > -0.76) return false
    const dx = Math.sin(rotation),
      dz = Math.cos(rotation)
    function axle(d, w) {
      const u = x + d * dx,
        v = z + d * dz
      return surface(u + w * dz, v - w * dx) <= -0.76 && surface(u - w * dz, v + w * dx) <= -0.76
    }
    // An oblique, short curb can miss the outer corners but catch a wheel.
    return axle(1.72, 0.96) && axle(-1.72, 0.96) && axle(1.5, 0.8) && axle(-1.5, 0.8)
  }
}

export function layout(tiles, p, municipal) {
  const edges = municipal?.hydrants?.length ? [] : null
  const { roads, runs } = blocks(tiles, p)
  const m = new Batch(),
    props = []
  if (nearCircle(p.x, p.z, 270) && roads.some((r) => nearCircle(r.x, r.z, 46)))
    rotary(m, p, props, propRange)
  let limit = detailLimit
  function frame(road, travel, lanes) {
    const { x, z, dx, dz } = road
    // Project onto the street axis, not the start of this tile or camera crop.
    const station = x * dx + z * dz
    // s along the road, t to the right of its forward direction.
    function point(s, t) {
      return [x + dx * s - dz * t, z + dz * s + dx * t]
    }
    function vertex(s, t, y, color, kind) {
      const [a, b] = point(s, t)
      if (kind === slab || kind === curbStone || kind === gutter) {
        // Metres from the curb face, or the back of the cap for sidewalk joints.
        const edge = road.w + (kind === slab ? curbWidth : 0)
        return m.vertex(a, y, b, color, t - Math.sign(t) * edge, kind, station + s)
      }
      if (kind === marking) {
        // Fractional lane position lets tires scour the bars of a crosswalk
        // without painting wheel tracks through overlapping intersection beds.
        const left = road.w < 4 && road.oneWay ? -road.w : -travel / 2
        return m.vertex(a, y, b, color, ((t - left) * lanes) / travel, kind, lanes)
      }
      return m.vertex(a, y, b, color, 1, kind, s)
    }
    function rect(a, b, l, r, y, color, kind = 0) {
      if (m.indices.length + 6 > limit) return
      m.quad(
        vertex(a, l, y, color, kind),
        vertex(b, l, y, color, kind),
        vertex(b, r, y, color, kind),
        vertex(a, r, y, color, kind),
      )
    }
    return { point, rect, vertex, road, station }
  }
  const beds = [],
    walks = []
  function curb(f, w, side, start, end) {
    if (end <= start) return
    if (edges && end - start >= 0.7) edges.push({ road: f.road, side, start, end })
    const panel = strip(f.road, start, end, side * w, side * (w + sidewalkWidth(w)))
    walks.push({ ...panel, f, side })
  }
  function pave(panel, masks, drain, drains) {
    const {
      f: { vertex },
      road,
      side,
      start,
      end,
      left,
    } = panel
    function top(points, y, color, kind) {
      const count = (points.length - 2) * 3
      if (m.indices.length + count > limit) return
      const ids = points.map(([s, t]) => vertex(s, t, y, color, kind))
      for (let i = 2; i < ids.length; i++) m.indices.push(ids[0], ids[i - 1], ids[i])
    }
    for (const poly of exposed(panel, masks)) {
      top(poly, pavement, 0xc8c3b9, slab)
      for (let i = 0; i < poly.length; i++) {
        if (m.indices.length + 6 > limit) return
        const [a, b] = poly[i],
          [c, d] = poly[(i + 1) % poly.length]
        const kind = Math.abs(b - d) < 1e-6 ? curbStone : 0
        const v = (s, t, h) => vertex(s, t, h, 0x9d9d99, kind)
        m.quad(v(a, b, pavement), v(c, d, pavement), v(c, d, footing), v(a, b, footing))
      }
    }
    const lip = strip(road, start, end, left, left + curbWidth * side)
    for (const poly of exposed(lip, masks)) top(poly, pavement + 0.015, 0xdad9d3, curbStone)
    for (const poly of exposed(drain, drains)) top(poly, asphalt + 0.009, 0x505257, gutter)
  }
  // Pave straight through the junction. Keep striping out of the box.
  for (const road of roads) {
    const { w, length, along, distance } = road
    if (distance > 205) continue
    const f = frame(road)
    const start = Math.max(0, along - 222),
      end = Math.min(length, along + 222)
    beds.push(strip(road, start, end, -w, w))
    f.rect(start, end, -w, w, asphalt, 0x696b70, roadBed)
    // The rotary has its own annular sidewalks. Elsewhere subtract the full
    // carriageways: a centerline setback leaves gaps at skewed junctions.
    for (const side of [-1, 1]) {
      if (road.circle) {
        curb(f, w, side, start, Math.min(end, road.circle.lo))
        curb(f, w, side, Math.max(start, road.circle.hi), end)
      } else curb(f, w, side, start, end)
    }
  }
  for (const r of runs) {
    if (m.indices.length >= detailLimit) break
    const { x, z, dx, dz, w, oneWay, lo, hi, begin, finish } = r
    const parking = w < 4 && oneWay ? parkingWidth : parkingWidth * 2
    const travel = Math.max(oneWay ? 2.8 : 5.6, 2 * w - parking)
    const lanes = oneWay ? Math.floor(travel / 2.8) : 2 * Math.floor(travel / 5.6)
    const f = frame(r, travel, lanes)
    const { point, rect, station } = f
    const seed = mix(Math.round(x * 17) + Math.imul(Math.round(z * 17), 7237))
    const angle = Math.atan2(-dx, -dz)
    const signal = Math.abs(dx) > Math.abs(dz) ? 'red' : 'green'
    const span = hi - lo
    const zebra = span >= 16
    const a = lo + (begin && zebra ? 5 : 0),
      b = hi - (finish && zebra ? 5 : 0)
    function prop(type, s, t, y, rotation) {
      const [px, pz] = point(s, t)
      const dist = Math.hypot(px - p.x, pz - p.z)
      if (dist > propRange) return
      // Generated poles would pierce the Schoenfeld, Golden,
      // Rodgers, Lunt-Fontanne and Ambassador canopies. Leave mapped fixtures alone.
      if (type === 'lamp' && pz < -4970 && pz > -5248 && (
        (Math.abs(px - 1406.31) < 0.2 && Math.abs(pz + 4970.86) < 0.2) ||
        (Math.abs(px - 1350.32) < 0.2 && Math.abs(pz + 5001.86) < 0.2) ||
        (Math.abs(px - 1456.34) < 0.2 && Math.abs(pz + 5034.69) < 0.2) ||
        (Math.abs(px - 1503.18) < 0.2 && Math.abs(pz + 5026.5) < 0.2) ||
        (Math.abs(px - 1596.33) < 0.2 && Math.abs(pz + 5247.5) < 0.2)
      )) return
      props.push({ type, x: px, z: pz, y, rotation, dist })
    }
    function car(variant, s, t, dir) {
      // A trimmed corner is an open approach, not a newly available parking
      // space. Keep five metres clear of oblique crossing arms too.
      const [px, pz] = point(s, t)
      for (const other of roads) {
        if (Math.abs(dx * other.dz - dz * other.dx) < 0.2) continue
        const u = px - other.x,
          v = pz - other.z
        const along = u * other.dx + v * other.dz
        if (
          along >= -2 &&
          along <= other.length + 2 &&
          Math.abs(u * other.dz - v * other.dx) < other.w + 5
        )
          return
      }
      prop(variant, s, t, asphalt, angle + (dir < 0 ? Math.PI : 0))
    }
    if (!oneWay) {
      for (const t of [-0.11, 0.11]) rect(a, b, t - 0.052, t + 0.052, stripe, yellow, marking)
    }
    // Don't stripe a second travel lane unless it fits between centerline
    // and parking; the narrow stripe near each curb isn't another lane.
    if (w >= 5) {
      const first = Math.floor((station + a) / period) * period - station
      for (let i = 1; i < lanes; i++) {
        if (!oneWay && i === lanes / 2) continue
        const t = travel * (i / lanes - 0.5)
        for (let s = first; s < b; s += period) {
          if (s + dash <= a) continue
          rect(Math.max(a, s), Math.min(s + dash, b), t - 0.076, t + 0.076, stripe, paint, marking)
        }
      }
    }
    for (const side of [-1, 1]) {
      const l = side * w
      if (w >= 5) {
        const edge = l - side * parkingWidth
        rect(a, b, edge - 0.045, edge + 0.045, stripe, 0xeee4cc, marking)
      }
      const pole = (type, s, offset = fixtureOffset) =>
        prop(type, s, l + side * offset, pavement, angle + (side * Math.PI) / 2)
      // One corner per arm, with the lamp head reaching over the carriageway.
      const at = side === 1 ? hi : lo
      if (zebra && (side === 1 ? finish : begin)) {
        const spacing = 1.15,
          bar = 0.56
        const count = Math.floor((2 * w - 0.8 - bar) / spacing) + 1
        for (let i = 0; i < count; i++) {
          const t = (i - (count - 1) / 2) * spacing
          rect(at - side * 0.6, at - side * 3.95, t - bar / 2, t + bar / 2, stripe, paint, marking)
        }
        if (!oneWay || side === 1) {
          rect(
            at - side * 4.55,
            at - side * 4.98,
            oneWay ? -w + 0.38 : side * 0.3,
            l - side * 0.38,
            stripe,
            paint,
            marking,
          )
          if (w >= 5 && signal === 'red' && span > 24) car(0, at - side * 8.6, side * 1.6, side)
        }
        pole(w >= 4.5 ? signal : 'lamp', at - side * 1.05)
        pole('bin', at - side * 5.5, 0.9)
        pole('hydrant', at - side * 9.5)
        // Keep the walking lane clear; cluster occasional vendors and
        // newspaper boxes in the furniture strip of wider sidewalks.
        if (w >= 5 && span >= 36) {
          const k = mix(seed ^ Math.round(at * 16) ^ (side + 1))
          if (k % 3 !== 0) {
            const cart = w >= 6 && k % 2 === 0
            prop(
              cart ? 'cart' : 'boxes',
              at - side * 13.2,
              l + side * (cart ? 1.08 : 0.7),
              pavement,
              angle - (side * Math.PI) / 2,
            )
          }
        }
      }
      for (let s = Math.ceil((a + 7) / 32) * 32 + (side > 0 ? 0 : 13); s < b - 7; s += 32)
        pole('lamp', s)
      if (w < 4 && (!oneWay || side === -1)) continue
      // Fixed slots relative to the source line, never relative to the camera.
      for (let s = Math.ceil((a + 4) / 8) * 8 + (side > 0 ? 0 : 2); s < b - 4; s += 8) {
        const k = mix(seed + s * 7793 + side * 37)
        if (k % 9 < 3) continue
        car(k % 10 === 1 ? 0 : k % fleet.length, s, l - side * 1.36, oneWay ? 1 : side)
      }
    }
  }
  // Cut order is stable across refreshes. Emit near streets first so a dense
  // district can exhaust its index budget only on the distant ones.
  beds.sort(priority)
  const owners = walks.slice().sort(priority)
  for (const walk of walks) {
    if (m.indices.length >= limit) break
    const masks = beds.filter((b) => b.road !== walk.road && overlapsStrip(b, walk))
    for (const other of owners) {
      if (other === walk) break
      if (overlapsStrip(other, walk)) masks.push(other)
    }
    const drain = strip(walk.road, walk.start, walk.end, walk.left, walk.left - 0.29 * walk.side)
    const drains = beds.filter((b) => b.road !== walk.road && overlapsStrip(b, drain))
    pave(walk, masks, drain, drains)
  }
  for (const tile of tiles) {
    const slots = bays.get(tile)
    if (!slots) continue
    for (let i = 0; i < slots.length; i += 4) {
      const x = slots[i],
        z = slots[i + 1],
        dist = Math.hypot(x - p.x, z - p.z)
      if (dist > 110) continue
      const type = Math.min(fleet.length - 1, 1 + Math.floor(slots[i + 3] * (fleet.length - 1)))
      props.push({ type, x, z, y: -0.807, rotation: slots[i + 2], dist, bay: true })
    }
  }
  const mapped = edges ? fitHydrants(municipal, edges, p) : []
  for (const hydrant of mapped) props.push(hydrant)
  // Sort to retain the closest details under load. Cull overlapping cars on
  // short bends and duplicate corner poles where several ways meet.
  const clear = propClearance(m)
  const items = []
  let parked = 0
  let carts = 0,
    boxes = 0
  for (const item of props.sort((a, b) => a.dist - b.dist)) {
    if (item.bay && parked >= 56) continue
    if ((item.type === 'cart' && carts >= 4) || (item.type === 'boxes' && boxes >= 6)) continue
    // Reserve space for mapped fixtures even when a bin or lamp is closer
    // to the camera. Retain illustrative hydrants outside the mapped area.
    if (mapped.length && item.id === undefined) {
      if (item.type === 'hydrant') {
        if (mapped.some((o) => (o.x - item.x) ** 2 + (o.z - item.z) ** 2 < 35 ** 2)) continue
      } else if (mapped.some((o) => overlaps(item, o))) continue
    }
    // Leave both landings of the Kosciuszko St stairs clear, including
    // the waiting space at the foot of each flight.
    const u = item.x - 6445.79,
      v = item.z - 2376.28,
      s = 0.8 * u + 0.6 * v,
      t = -0.6 * u + 0.8 * v
    if (
      Math.abs(Math.abs(t) - 8.76) < 3.6 &&
      (Math.abs(s + 222) < 9 || Math.abs(s + (t < 0 ? 55 : 72)) < 12)
    )
      continue
    if (items.some((o) => overlaps(item, o))) continue
    if (!clear(item)) continue
    if (item.type === 'cart') carts++
    if (item.type === 'boxes') boxes++
    if (item.bay) parked++
    items.push(item)
    if (items.length === maxProps) break
  }
  limit = pavingLimit
  for (const { type, x, z, y, rotation } of items) {
    const { rect } = frame({ x, z, dx: -Math.sin(rotation), dz: -Math.cos(rotation) })
    if (typeof type === 'number') {
      rect(-2.36, 2.2, -1.06, 1.06, y + 0.015, 0x32353e)
      rect(-2, 2, -0.94, 0.94, y + 0.022, 0x20222b)
    } else if (type === 'cart') rect(-0.8, 0.8, -1.22, 1.22, y + 0.015, 0x726e68)
    else if (type === 'boxes') rect(-0.39, 0.38, -0.88, 0.88, y + 0.015, 0x77756e)
    else rect(-0.24, 0.24, -0.25, 0.25, y + 0.01, 0x857f78)
  }
  return { paving: m.pack(), items }
}
