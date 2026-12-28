import { geographic } from './geo.js'

// Existing neighborhoods and park properties store flat model-space rings.
export function shape(id, name, polygons) {
  const coordinates = polygons.map((poly) =>
    poly.map((ring) => {
      const pts = []
      for (let i = 0; i < ring.length; i += 2) {
        const { lon, lat } = geographic(ring[i], ring[i + 1])
        pts.push([lon, lat])
      }
      return pts
    }),
  )
  return { type: 'Feature', properties: { id, name }, geometry: { type: 'MultiPolygon', coordinates } }
}

function crossings(poly, lat) {
  const xs = []
  for (const ring of poly) {
    let [x, y] = ring.at(-1)
    for (const [u, v] of ring) {
      if (y > lat !== v > lat) xs.push(x + ((u - x) * (lat - y)) / (v - y))
      x = u
      y = v
    }
  }
  return xs
}

// Choose an interior label on a broad span, not a bounding-box midpoint
// which may be in a river or inside a hole. Screen a few scanlines per part.
export function district(feature, kind) {
  const {
    geometry,
    properties: { id, name },
  } = feature
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
  let width = 0,
    point
  const parts = polygons.map((poly) => {
    let w = Infinity,
      e = -Infinity,
      n = -Infinity,
      s = Infinity
    for (const [x, y] of poly[0]) {
      w = Math.min(w, x)
      e = Math.max(e, x)
      s = Math.min(s, y)
      n = Math.max(n, y)
    }
    for (const f of [0.5, 0.35, 0.65, 0.2, 0.8]) {
      const lat = s + f * (n - s),
        xs = crossings(poly, lat).sort((a, b) => a - b)
      for (let i = 1; i < xs.length; i += 2) {
        const score = (xs[i] - xs[i - 1]) * (1 - Math.abs(f - 0.5))
        if (score > width) {
          width = score
          point = [lat, (xs[i] + xs[i - 1]) / 2]
        }
      }
    }
    return { w, e, n, s, poly }
  })
  const contains = (lat, lon) =>
    parts.some(
      ({ w, e, n, s, poly }) =>
        lon >= w &&
        lon <= e &&
        lat >= s &&
        lat <= n &&
        crossings(poly, lat).filter((x) => x > lon).length % 2,
    )
  const label = kind === 'zip' ? 'ZIP ' + id : name
  // Only examine edges in parts close enough to affect the readout.
  const nearEdge = (lat, lon) =>
    parts.some(({ w, e, n, s, poly }) => {
      if (lon < w - 0.00012 || lon > e + 0.00012 || lat < s - 0.0001 || lat > n + 0.0001) return false
      for (const ring of poly) {
        let [x, y] = ring.at(-1)
        for (const [u, v] of ring) {
          const dx = (u - x) * 84000,
            dy = (v - y) * 111000,
            px = (lon - x) * 84000,
            py = (lat - y) * 111000
          const t = Math.max(0, Math.min(1, (px * dx + py * dy) / (dx * dx + dy * dy || 1)))
          if ((px - t * dx) ** 2 + (py - t * dy) ** 2 <= 100) return true
          x = u
          y = v
        }
      }
      return false
    })
  return { kind, id, label, point, contains, nearEdge, feature }
}

// A civic code must not start pointing at a station when that overlay loads.
const normalize = (s) =>
  s
    .toLowerCase()
    .replace(/[.’']/g, '')
    .trim()
    .replace(/[-–\s]+/g, ' ')
export function searchMap(rows, text, center) {
  const q = normalize(text)
  if (!q) return []
  const distance = ({ point }) =>
    center && point ? Math.hypot(point[0] - center.lat, 0.76 * (point[1] - center.lng)) : 0
  const results = []
  for (const row of rows) {
    const { kind, label, id } = row,
      title = normalize(label)
    const civic = kind === 'zip' || kind === 'council' || kind === 'community'
    const code = civic && String(id) === q
    const component = kind === 'area' && label.split('-').some((s) => normalize(s) === q)
    const rank = code
      ? 6
      : title === q
        ? 5
        : component
          ? 4
          : title.startsWith(q)
            ? 3
            : title.includes(q)
              ? 2
              : 0
    if (rank) results.push({ row, rank, optional: kind === 'parks' || kind === 'subway' })
  }
  return results
    .sort(
      (a, b) =>
        b.rank - a.rank ||
        a.optional - b.optional ||
        distance(a.row) - distance(b.row) ||
        a.row.label.localeCompare(b.row.label),
    )
    .slice(0, 6)
    .map((v) => v.row)
}
