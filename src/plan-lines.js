import { canonicalRoute, routeColor, routeInk } from './metro-routes.js'

// Group identical paths in either direction, retaining every route for focus.
const METERS_PER_DEGREE = 111320
const SUBDUED = '#8b959b'

function offsetPoints(points, offset) {
  if (!offset) return points
  const kx = Math.max(METERS_PER_DEGREE * Math.cos((points[0][1] * Math.PI) / 180), 1000),
    ky = METERS_PER_DEGREE
  const result = new Array(points.length)
  for (let i = 0; i < points.length; i++) {
    const prev = i > 0 ? points[i - 1] : null,
      next = i + 1 < points.length ? points[i + 1] : null
    let nx,
      ny,
      miter = 1
    if (prev && next) {
      let ax = (points[i][0] - prev[0]) * kx,
        ay = (points[i][1] - prev[1]) * ky
      let bx = (next[0] - points[i][0]) * kx,
        by = (next[1] - points[i][1]) * ky
      const al = Math.hypot(ax, ay),
        bl = Math.hypot(bx, by)
      ax /= al || 1
      ay /= al || 1
      bx /= bl || 1
      by /= bl || 1
      const n1x = -ay,
        n1y = ax,
        n2x = -by,
        n2y = bx
      const sx = n1x + n2x,
        sy = n1y + n2y,
        sl = Math.hypot(sx, sy)
      if (sl < 1e-6) {
        nx = n2x
        ny = n2y
      } else {
        nx = sx / sl
        ny = sy / sl
        miter = Math.min(1.8, 1 / Math.max(0.5, nx * n1x + ny * n1y))
      }
    } else {
      const a = prev || points[i],
        b = next || points[i]
      const dx = (b[0] - a[0]) * kx,
        dy = (b[1] - a[1]) * ky,
        len = Math.hypot(dx, dy)
      nx = -dy / (len || 1)
      ny = dx / (len || 1)
    }
    const shift = offset * miter
    result[i] = [points[i][0] + (nx * shift) / kx, points[i][1] + (ny * shift) / ky]
  }
  // Return to the exact MTA stop at each end, including two-point segments.
  return [points[0], ...result, points.at(-1)]
}

export function prepareLines(network) {
  const corridors = new Map()
  for (const [raw, , , coords] of network.segments) {
    const points = []
    for (let i = 0; i < coords.length; i += 2) points.push([coords[i], coords[i + 1]])
    if (points.length < 2) continue
    const first = points[0],
      last = points.at(-1)
    if (first[1] > last[1] || (first[1] === last[1] && first[0] > last[0])) points.reverse()
    const key = points.join(';')
    if (!corridors.has(key)) corridors.set(key, { points, routes: new Set() })
    corridors.get(key).routes.add(canonicalRoute(raw))
  }
  const byRoute = new Map()
  for (const { points, routes } of corridors.values()) {
    // Services with the same trunk colour only need one lane.
    const colors = [...new Set([...routes].map(routeColor))].sort()
    for (const route of routes) {
      const color = routeColor(route)
      if (!byRoute.has(route)) byRoute.set(route, { route, color, ink: routeInk(route), paths: [] })
      byRoute.get(route).paths.push({ points, lane: colors.indexOf(color) - (colors.length - 1) / 2 })
    }
  }
  return [...byRoute.values()].sort((a, b) => a.route.localeCompare(b.route))
}

export function linePaths(record, zoom, shared) {
  // Approximate Web Mercator metres per pixel at NYC's latitude; cap the
  // overview spread to avoid suggesting separate alignments blocks apart.
  const spacing = shared
    ? Math.min(60, (3.6 * 156543 * Math.cos((40.72 * Math.PI) / 180)) / 2 ** zoom)
    : 0
  return record.paths.map(({ points, lane }) =>
    offsetPoints(points, lane * spacing).map(([lon, lat]) => [lat, lon]),
  )
}

const pathOptions = {
  fill: false,
  interactive: false,
  bubblingMouseEvents: false,
  lineCap: 'round',
  lineJoin: 'round',
  smoothFactor: 0.6,
}

function stroke(L, lines, options) {
  return L.polyline(lines, { ...pathOptions, ...options })
}

export function lineLayer(L, geometry, focus, zoom) {
  const group = L.layerGroup()
  const chosen = geometry.find((r) => r.route === canonicalRoute(focus))
  const strokes = []
  for (const record of geometry) {
    const paths = linePaths(record, zoom, !chosen)
    if (chosen && record !== chosen) {
      group.addLayer(stroke(L, paths, { color: SUBDUED, weight: 2.2, opacity: 0.35 }))
      continue
    }
    const casing = stroke(L, paths, { color: record.ink, weight: chosen ? 7.5 : 6.5, opacity: 0.9 })
    const line = stroke(L, paths, { color: record.color, weight: chosen ? 5 : 4 })
    strokes.push({ record, line, casing })
  }
  for (const { casing } of strokes) group.addLayer(casing)
  for (const { line } of strokes) group.addLayer(line)
  function resize(next) {
    if (chosen || next === zoom) return
    zoom = next
    for (const { record, line, casing } of strokes) {
      const paths = linePaths(record, zoom, true)
      line.setLatLngs(paths)
      casing.setLatLngs(paths)
    }
  }
  return { group, resize }
}
