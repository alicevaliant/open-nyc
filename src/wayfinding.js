import { TILE, ORIGIN, clamp } from './geo.js'

const stride = 6 // ax, az, bx, bz, name index, street kind
const radius = 30 // meters from a centerline or an actual junction
const radius2 = radius ** 2
const cell = 64
const indexes = new WeakMap()
const roads = new Set([
  'trunk',
  'primary',
  'secondary',
  'tertiary',
  'minor',
  'residential',
  'pedestrian',
])

export function streetNames(layers, x, y) {
  const layer = layers?.transportation_name
  const names = [],
    segments = [],
    ids = new Map()
  const x0 = (x - ORIGIN[0]) * TILE,
    z0 = (y - ORIGIN[1]) * TILE
  for (let i = 0; i < (layer?.length ?? 0); i++) {
    const f = layer.feature(i)
    const { name, name_en, class: type, subclass, layer: level, brunnel } = f.properties
    const label = [name_en, name].find((s) => typeof s === 'string' && s.trim())?.trim()
    const kind =
      roads.has(type) || (type === 'path' && subclass === 'pedestrian')
        ? 0
        : type === 'service'
          ? 1
          : type === 'path'
            ? 2
            : -1
    if (f.type !== 2 || !label || kind < 0 || Number(level || 0) !== 0 || brunnel === 'tunnel') continue
    const scale = TILE / f.extent
    for (const line of f.loadGeometry()) {
      for (let j = 1; j < line.length; j++) {
        const a = line[j - 1],
          b = line[j]
        if (a.x === b.x && a.y === b.y) continue
        if (!ids.has(label)) ids.set(label, names.push(label) - 1)
        segments.push(
          x0 + a.x * scale,
          z0 + a.y * scale,
          x0 + b.x * scale,
          z0 + b.y * scale,
          ids.get(label),
          kind,
        )
      }
    }
  }
  return { x, y, names, segments: new Float32Array(segments) }
}

function index(tile) {
  let cached = indexes.get(tile)
  if (cached) return cached
  const bounds = [Infinity, Infinity, -Infinity, -Infinity]
  const buckets = new Map(),
    data = tile.segments
  for (let i = 0; i < data.length; i += stride) {
    const minx = Math.floor((Math.min(data[i], data[i + 2]) - radius) / cell)
    const maxx = Math.floor((Math.max(data[i], data[i + 2]) + radius) / cell)
    const minz = Math.floor((Math.min(data[i + 1], data[i + 3]) - radius) / cell)
    const maxz = Math.floor((Math.max(data[i + 1], data[i + 3]) + radius) / cell)
    bounds[0] = Math.min(bounds[0], minx)
    bounds[1] = Math.min(bounds[1], minz)
    bounds[2] = Math.max(bounds[2], maxx)
    bounds[3] = Math.max(bounds[3], maxz)
    for (let x = minx; x <= maxx; x++) {
      for (let z = minz; z <= maxz; z++) {
        const key = `${x},${z}`
        let bucket = buckets.get(key)
        if (!bucket) buckets.set(key, (bucket = []))
        bucket.push(i)
      }
    }
  }
  cached = { bounds, buckets }
  indexes.set(tile, cached)
  return cached
}

export function locationLabel(tiles, p) {
  if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.z)) return ''
  const x = Math.floor(p.x / cell),
    z = Math.floor(p.z / cell),
    key = `${x},${z}`
  const forwardX = Number.isFinite(p.yaw) ? Math.sin(p.yaw) : 0
  const forwardZ = Number.isFinite(p.yaw) ? -Math.cos(p.yaw) : 0
  const nearby = []
  let primary,
    primaryScore = Infinity
  for (const tile of tiles) {
    if (!tile?.segments?.length) continue
    const { bounds, buckets } = index(tile)
    if (x < bounds[0] || z < bounds[1] || x > bounds[2] || z > bounds[3]) continue
    const offsets = buckets.get(key)
    if (!offsets) continue
    const data = tile.segments
    for (const i of offsets) {
      const ax = data[i] - p.x,
        az = data[i + 1] - p.z
      const dx = data[i + 2] - data[i],
        dz = data[i + 3] - data[i + 1]
      const len2 = dx * dx + dz * dz
      if (!len2) continue
      const t = clamp(-(ax * dx + az * dz) / len2, 0, 1)
      const distance2 = (ax + t * dx) ** 2 + (az + t * dz) ** 2
      if (distance2 > radius2) continue
      const len = Math.sqrt(len2),
        distance = Math.sqrt(distance2),
        kind = data[i + 5]
      if (kind === 2 && distance > 12) continue
      const name = tile.names[data[i + 4]]
      const s = { ax, az, dx: dx / len, dz: dz / len, len, distance, kind, name }
      nearby.push(s)
      // Heading is only a small tie-breaker near a junction, never a look-ahead.
      const score = distance + 5 * kind - 4 * Math.abs(s.dx * forwardX + s.dz * forwardZ)
      if (score < primaryScore || (score === primaryScore && name > primary.name)) {
        primary = s
        primaryScore = score
      }
    }
  }
  if (!primary) return ''
  let cross = '',
    crossScore = Infinity
  // Also consider other segments with the primary name: the closest one can end
  // just before a bend, a tile seam, or the junction itself.
  for (const a of nearby) {
    if (a.kind === 2 || a.name !== primary.name) continue
    for (const b of nearby) {
      if (b.kind === 2 || a.name === b.name) continue
      const det = a.dx * b.dz - a.dz * b.dx
      if (Math.abs(det) < 0.18) continue // parallel lanes or barely diverging ramps
      const dx = b.ax - a.ax,
        dz = b.az - a.az
      const u = (dx * b.dz - dz * b.dx) / det
      const v = (dx * a.dz - dz * a.dx) / det
      // Allow a very small gap at simplified/split MVT endpoints.
      if (u < -2 || u > a.len + 2 || v < -2 || v > b.len + 2) continue
      const distance2 = (a.ax + u * a.dx) ** 2 + (a.az + u * a.dz) ** 2
      if (distance2 > radius2) continue
      // Centimeter rounding gives the two arms of a split street a stable tie at the node.
      const score = Math.round((Math.sqrt(distance2) + b.distance * 0.35 + 5 * b.kind) * 50)
      if (score < crossScore || (score === crossScore && b.name > cross)) {
        cross = b.name
        crossScore = score
      }
    }
  }
  return cross ? `${primary.name} & ${cross}` : primary.name
}
