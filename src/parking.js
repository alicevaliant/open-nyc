import earcut, { flatten } from 'earcut'

// Footprints are mapped; circulation, markings and occupancy are illustrative.
// Above service roads but below the raised sidewalk. Use the grain shader, not
// the orthophoto with its baked-in cars. Heights below are relative to the lot.
const grade = -0.807,
  stripe = 0.036,
  width = 2.72,
  paint = 0xfff8df,
  gold = 0xffbe3d

// Project each edge clipped to the entire depth of a row onto its long axis.
// Only gaps between these shadows can take stalls, and only if the centerline
// parity is odd there. This catches tiny islands and notches between corners.
function runs(rings, dx, dz) {
  let min = Infinity,
    max = -Infinity
  const edges = []
  for (const ring of rings) {
    const points = ring.map(([x, z]) => [x * dx + z * dz, z * dx - x * dz])
    let a = points.at(-1)
    for (const b of points) {
      min = Math.min(min, b[1])
      max = Math.max(max, b[1])
      edges.push(a[1] <= b[1] ? [a, b] : [b, a])
      a = b
    }
  }
  const rows = []
  let total = 0
  // Each module is two 6 m bays (including clearance) sharing a 5.6 m
  // drive aisle. Allow one unpaired outer row with a narrower aisle.
  const depth = max - min
  const pairs = Math.floor(depth / 17.6)
  const single = depth - pairs * 17.6 >= 10
  const start = min + 3 + (depth - pairs * 17.6 - (single ? 10 : 0)) / 2
  for (let i = 0; i < 2 * pairs + Number(single); i++) {
    const v = start + Math.floor(i / 2) * 17.6 + (i % 2) * 11.6
    const low = v - 2.96,
      high = v + 2.96 // 24 cm past each end of the paint
    const cuts = []
    for (const [[x, y], [X, Y]] of edges) {
      if (Y < low || y > high) continue
      const left = y < low ? x + ((X - x) * (low - y)) / (Y - y) : x
      const right = Y > high ? X + ((x - X) * (Y - high)) / (Y - y) : X
      cuts.push([Math.min(left, right), Math.max(left, right), y <= v && v < Y])
    }
    let inside = false,
      end = -Infinity
    for (const [a, b, cross] of cuts.sort((a, b) => a[0] - b[0])) {
      const count = Math.floor((a - end - 0.64) / width)
      if (inside && count >= 2) {
        const u = (a + end) / 2
        const sign = i % 2 ? -1 : 1
        rows.push({ x: u * dx - v * dz, z: u * dz + v * dx, dx: sign * dx, dz: sign * dz, count })
        total += count
      }
      if (cross) inside = !inside
      end = Math.max(end, b)
    }
  }
  return { total, rows }
}

function layout(rings) {
  const outer = rings[0]
  let length = 0,
    dx,
    dz
  let [x, z] = outer.at(-1)
  for (const [X, Z] of outer) {
    const d = Math.hypot(X - x, Z - z)
    if (d > length) {
      length = d
      dx = (X - x) / d
      dz = (Z - z) / d
    }
    x = X
    z = Z
  }
  if (!length) return []
  const along = runs(rings, dx, dz),
    across = runs(rings, -dz, dx)
  return (across.total > along.total ? across : along).rows.sort((a, b) => b.count - a.count)
}

// Local +Z points into the drive aisle. Share vertices on continuous surfaces.
function frame(m, { x, z, dx, dz }) {
  function vertex(u, v, y, color, light) {
    return m.vertex(x + u * dx - v * dz, grade + y, z + u * dz + v * dx, color, light)
  }
  function rect(a, b, c, d, y, color) {
    m.quad(
      vertex(a, c, y, color),
      vertex(b, c, y, color),
      vertex(b, d, y, color),
      vertex(a, d, y, color),
    )
  }
  function section(w, a, b, y, color, light) {
    return [
      vertex(-w, a, y, color, light),
      vertex(w, a, y, color, light),
      vertex(w, b, y, color, light),
      vertex(-w, b, y, color, light),
    ]
  }
  function band(lower, upper) {
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      m.quad(lower[i], lower[j], upper[j], upper[i])
    }
  }
  return { m, vertex, rect, section, band }
}

function wheelStop({ m, section, band }) {
  const top = section(0.76, -2.17, -2.04, 0.145, gold, 1)
  band(section(0.82, -2.24, -1.97, 0, gold, 0.54), top)
  m.quad(...top)
}

function accessible({ m, rect, vertex }) {
  // Blue bay with an adjacent diagonal access aisle, left clear of cars.
  rect(-1.22, 1.22, -2.48, 2.6, stripe, 0x1865ac)
  for (let i = 0; i < 6; i++) {
    const z = -2.35 + i * 0.74
    m.quad(
      vertex(1.54, z, stripe, gold),
      vertex(3.9, z + 1.07, stripe, gold),
      vertex(3.9, z + 1.23, stripe, gold),
      vertex(1.54, z + 0.16, stripe, gold),
    )
  }
  const point = (x, z) => vertex(x, z, 0.064, paint)
  // Open wheel, seat and footrest, readable from the aisle.
  let last
  for (let i = 0; i <= 9; i++) {
    const a = 0.37 + i * 0.52
    const rim = (r) => point(-0.19 + r * Math.cos(a), 0.37 + r * Math.sin(a))
    const pair = [rim(0.47), rim(0.62)]
    if (last) m.quad(...last, pair[1], pair[0])
    last = pair
  }
  m.quad(point(-0.4, -1.08), point(-0.25, -1.08), point(-0.13, -0.96), point(-0.52, -0.96))
  rect(-0.52, -0.13, -0.96, -0.8, 0.064, paint)
  m.quad(point(-0.52, -0.8), point(-0.13, -0.8), point(-0.25, -0.68), point(-0.4, -0.68))
  m.quad(point(-0.44, -0.61), point(-0.25, -0.61), point(-0.11, 0.04), point(-0.31, 0.04))
  rect(-0.31, 0.49, 0.04, 0.21, 0.064, paint)
  m.quad(point(0.31, 0.21), point(0.49, 0.21), point(0.75, 0.65), point(0.57, 0.65))
  rect(0.57, 0.94, 0.65, 0.81, 0.064, paint)
}

const fleet = [0xeff0ec, 0xbebdb7, 0x31323c, 0x386185, 0xad382e, 0x254951, 0xd2c6b0, 0x798da4]

// The curbside vehicles are instanced close to the camera. Tile-resident
// vehicles instead need a small silhouette that fits directly in the batch.
function car({ m, section, band, vertex, rect }, random) {
  const tint = fleet[Math.floor(random() * fleet.length)]
  const tall = random() < 0.38
  const h = tall ? 1.03 : 0.91,
    roof = tall ? 1.76 : 1.47
  const end = tall ? 2.03 : 1.65,
    back = tall ? 1.77 : 1.01
  const glass = 0x60839a,
    trim = 0x171e29
  rect(-1.05, 1.05, -2.33, 2.39, 0.024, 0x353844)
  band(section(0.86, -2.16, 2.16, 0.19, tint, 0.39), section(0.92, -2.26, 2.26, h, tint, 0.96))
  rect(-0.92, 0.92, -2.26, -1.34, h, tint)
  rect(-0.92, 0.92, end, 2.26, h, tint)
  band(section(0.92, -1.34, end, h, glass, 0.36), section(0.71, -0.68, back, roof, glass, 1.12))
  rect(-0.71, 0.71, -0.68, back, roof, tint)
  for (const s of [-1, 1]) {
    function panel(x, X, z, y, Y, color) {
      m.quad(
        vertex(x, z, y, color),
        vertex(X, z, y, color),
        vertex(X, z, Y, color),
        vertex(x, z, Y, color),
      )
    }
    // B-pillar, tires and hubs. Dark tread on the exposed end of each tire.
    m.quad(
      vertex(s * 0.935, 0, h, trim),
      vertex(s * 0.935, 0.14, h, trim),
      vertex(s * 0.725, 0.14, roof, trim),
      vertex(s * 0.725, 0, roof, trim),
    )
    for (const e of [-1, 1]) {
      const axle = e * 1.39
      const tire = (z, y) => vertex(s * 0.93, axle + z, y, trim)
      const a = tire(-0.16, 0),
        b = tire(0.16, 0),
        c = tire(0.34, 0.3),
        d = tire(0.16, 0.6),
        f = tire(-0.16, 0.6),
        g = tire(-0.34, 0.3)
      m.quad(a, b, c, d)
      m.quad(d, f, g, a)
      m.quad(
        e === 1 ? b : a,
        e === 1 ? c : g,
        vertex(s * 0.71, axle + e * 0.34, 0.3, trim),
        vertex(s * 0.71, axle + e * 0.16, 0, trim),
      )
      const hub = (z, y) => vertex(s * 0.946, axle + z, y, 0xb6bdbf)
      m.quad(hub(-0.15, 0.15), hub(0.15, 0.15), hub(0.15, 0.45), hub(-0.15, 0.45))
      panel(s * 0.43, s * 0.86, e * 2.27, h - 0.22, h - 0.065, e === 1 ? 0xf03632 : 0xfff6cd)
    }
    panel(-0.17, 0.17, s * 2.24, 0.37, 0.51, 0xffc957)
  }
}

// Continue each asphalt edge below the -2 m terrain, through any intervening
// road or planting surface. Flare the footing outward a few centimetres so
// abutting lots don't have coplanar walls, even across independently loaded tiles.
function footing(m, rings, top) {
  for (const ring of rings) {
    // The source stores open rings. Use signed area to handle either winding.
    let area = 0
    const normals = ring.map(([x, z], i) => {
      const [a, b] = ring.at(i - 1)
      area += a * z - b * x
      const length = Math.hypot(x - a, z - b)
      return [(z - b) / length, (a - x) / length, length]
    })
    const side = Math.sign(area) * (ring === rings[0] ? 1 : -1)
    const base = m.pos.length / 3
    for (let i = 0; i < ring.length; i++) {
      const j = (i + 1) % ring.length
      const [x, z] = ring[i]
      const [u, v, a] = normals[i],
        [U, V, b] = normals[j]
      // Average the two outward normals; limit the spread at short corners.
      const spread = side * Math.min(0.02, a * 0.1, b * 0.1)
      m.vertex(x + (u + U) * spread, -2.05, z + (v + V) * spread, 0x817669, 0.46, -1)
    }
    for (let i = 0; i < ring.length; i++) {
      const j = (i + 1) % ring.length
      m.quad(top + i, top + j, base + j, base + i)
    }
    top += ring.length
  }
}

export function parking(main, near, lots, plants) {
  if (!lots?.length) return
  const rows = []
  const [x0, z0] = lots[0][0][0]
  let seed = Math.imul(Math.round(x0 * 100), 16381) + Math.round(z0 * 100)
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (const rings of lots) {
    const { vertices, holes } = flatten(rings)
    const triangles = earcut(vertices, holes)
    plants?.triangles(vertices, triangles)
    const start = main.pos.length / 3
    const tint = random() < 0.5 ? 0x5c6066 : 0x65666a
    for (let i = 0; i < vertices.length; i += 2)
      main.vertex(vertices[i], grade, vertices[i + 1], tint, 1, -1)
    for (const j of triangles) main.indices.push(start + j)
    footing(main, rings, start)
    layout(rings).forEach((row, rank) => rows.push({ ...row, rank }))
  }

  // Give each lot its best run before adding secondary rows. In total at
  // most 1200 paint quads, 12 accessible pairs, 42 stops and 24 cars/tile.
  const stalls = []
  let quads = 1200,
    pairs = 12,
    stops = 42
  rows.sort((a, b) => a.rank - b.rank)
  const lotCount = rows.filter((row) => !row.rank).length
  const firstRow = Math.max(2, Math.floor(quads / Math.max(1, lotCount)) - 2)
  for (const row of rows) {
    if (quads < 4) break
    const { x, z, dx, dz } = row
    const n = Math.min(row.count, quads - 2, row.rank ? Infinity : firstRow)
    const half = (n * width) / 2
    const { rect } = frame(near, row)
    rect(-half - 0.08, half + 0.08, -2.72, -2.56, stripe, paint)
    for (let i = 0; i <= n; i++) {
      const u = i * width - half
      rect(u - 0.08, u + 0.08, -2.56, 2.72, stripe, paint)
    }
    quads -= n + 2
    const reserved = !row.rank && pairs > 0 && n >= 5
    if (reserved) pairs--
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) * width - half
      const spot = { x: x + dx * u, z: z + dz * u, dx, dz }
      if (reserved && i < 2) {
        if (i === 0) accessible(frame(near, spot))
        continue
      }
      if (stops > 0) {
        wheelStop(frame(near, spot))
        stops--
      }
      stalls.push(spot)
    }
  }
  const cars = Math.min(24, Math.round(stalls.length * 0.32))
  for (let i = 0; i < cars; i++) {
    const j = Math.floor(random() * stalls.length)
    const spot = stalls[j]
    stalls[j] = stalls.at(-1)
    stalls.pop()
    if (random() < 0.24) {
      spot.dx = -spot.dx
      spot.dz = -spot.dz
    }
    car(frame(near, spot), random)
  }
  // On large lots the tile's silhouette budget can leave hundreds of
  // empty spaces. Reserve a disjoint sample for the nearby instanced fleet.
  const close = []
  for (const { x, z, dx, dz } of stalls) {
    if (random() > 0.39) continue
    close.push(x, z, Math.atan2(-dz, dx) + (random() < 0.24 ? Math.PI : 0), random())
  }
  return new Float32Array(close)
}
