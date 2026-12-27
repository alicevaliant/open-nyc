import { project, clamp } from './geo.js'

// The MTA describes station structures, not track elevations. These vertical
// separations and offsets illustrate the network, not surveyed tunnel paths.
function height(structure, id) {
  // 14 Street: Canarsie crosses below both north/south lines.
  if (id === 'L03') return -29
  if (id === '635' || id === 'R20') return -16
  if (structure === 'Elevated' || structure === 'Viaduct') return 9
  if (structure === 'Open Cut') return -6
  if (structure === 'At Grade' || structure === 'Embankment') return 1
  return -15 - (id.charCodeAt(0) % 3) * 4
}

export function railGraph(network) {
  const stops = new Map(),
    paths = new Map()
  for (const [id, [name, lon, lat, structure, routes, borough]] of Object.entries(network.stations)) {
    stops.set(id, {
      id,
      name,
      ...project(lon, lat),
      y: height(structure, id),
      structure,
      routes,
      borough,
      entries: [],
      headings: new Map(),
      islands: id === '635' || id === 'R20' ? 2 : 1,
    })
  }
  for (const [id, lon, lat, type] of network.entrances) {
    stops.get(id)?.entries.push({ ...project(lon, lat), type })
  }
  for (const segment of network.segments) {
    const [route, a, b, coords] = segment,
      from = stops.get(a),
      to = stops.get(b)
    if (!from || !to) continue
    const points = []
    let length = 0
    for (let i = 0; i < coords.length; i += 2) {
      const pt = project(coords[i], coords[i + 1]),
        prev = points.at(-1)
      if (prev) {
        const d = Math.hypot(pt.x - prev.x, pt.z - prev.z)
        if (d < 0.05) continue
        length += d
      }
      points.push({ ...pt, s: length })
    }
    if (!length) continue
    for (const pt of points) pt.y = from.y + (to.y - from.y) * clamp((pt.s / length - 0.16) / 0.68, 0, 1)
    const path = { route, from, to, length, points }
    const direction = segment[5]
    const key = route + direction
    const start = along(path, Math.min(length, 50)),
      end = along(path, Math.max(0, length - 50))
    const departure = Math.atan2(start.x - from.x, start.z - from.z)
    from.headings.set(key, departure)
    if (!to.headings.has(key)) to.headings.set(key, Math.atan2(to.x - end.x, to.z - end.z))
    paths.set(segment, path)
    from.path ??= path
  }
  // Include terminals with no scheduled departure in the extract.
  for (const path of paths.values()) path.to.path ??= path
  // The static shape follows a curved centerline under Lexington. Ease the
  // illustrated rails through a straight 146 m station box, so trains and
  // track share one alignment and neither intersects the island edges.
  for (const path of paths.values()) {
    if (path.from.id === '635' || path.to.id === '635') fitPlatform(path)
  }
  return { stops, paths }
}

function fitPlatform(path) {
  const start = path.from.id === '635'
  const stop = start ? path.from : path.to,
    theta = heading(stop)
  const dx = Math.sin(theta),
    dz = Math.cos(theta)
  const pt = along(path, start ? 84 : path.length - 84)
  const sign = Math.sign((pt.x - stop.x) * dx + (pt.z - stop.z) * dz)
  const distance = (p) => (start ? p.s : path.length - p.s)
  const entry = {
    x: stop.x + sign * dx * 84,
    z: stop.z + sign * dz * 84,
    s: start ? 84 : path.length - 84,
    y: stop.y,
  }
  const outside = path.points.filter((p) => distance(p) > 86)
  for (const p of outside) {
    const d = distance(p),
      weight = clamp((155 - d) / 71, 0, 1)
    p.x += (stop.x + sign * dx * d - p.x) * weight
    p.z += (stop.z + sign * dz * d - p.z) * weight
  }
  path.points = start ? [path.points[0], entry, ...outside] : [...outside, entry, path.points.at(-1)]
  const points = path.points
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i]
    b.s = a.s + Math.hypot(a.x - b.x, a.z - b.z)
  }
  path.length = points.at(-1).s
}

export function along(path, s) {
  const pts = path.points
  let i = 1
  while (i < pts.length - 1 && pts[i].s < s) i++
  const a = pts[i - 1],
    b = pts[i],
    d = b.s - a.s,
    u = (s - a.s) / d
  return {
    x: a.x + (b.x - a.x) * u,
    z: a.z + (b.z - a.z) * u,
    y: a.y + (b.y - a.y) * u,
    dx: (b.x - a.x) / d,
    dz: (b.z - a.z) / d,
  }
}
export function nearestStation(graph, p) {
  let stop,
    distance = Infinity
  for (const s of graph.stops.values()) {
    const d = Math.hypot(s.x - p.x, s.z - p.z)
    if (d < distance && s.path) {
      stop = s
      distance = d
    }
  }
  return stop
}
export function heading(stop) {
  return stop.headings.values().next().value
}
// Flare out from a pair of running tracks to two islands and four tracks.
// Local and express assignments here are illustrative, not dispatcher data.
export function flare(path, s) {
  const d = Math.min(
    path.from.islands === 2 ? s : Infinity,
    path.to.islands === 2 ? path.length - s : Infinity,
  )
  return clamp((176 - d) / 84, 0, 1)
}
export function trainOffset(route, spread) {
  return 4.45 + spread * ('45NQ'.includes(route[0]) ? -2.6 : 6.3)
}

// Face the stair along the nearest street, not the subway bearing.
export function entrancePose(entry, tiles) {
  let angle = 0,
    best = 32
  for (const roads of tiles)
    for (let i = 0; i < roads.length; i += 6) {
      const x = roads[i],
        z = roads[i + 1],
        dx = roads[i + 2] - x,
        dz = roads[i + 3] - z
      const t = clamp(((entry.x - x) * dx + (entry.z - z) * dz) / (dx * dx + dz * dz), 0, 1)
      const d = Math.hypot(x + dx * t - entry.x, z + dz * t - entry.z)
      if (d < best) {
        best = d
        angle = Math.atan2(dx, dz)
      }
    }
  return angle
}
