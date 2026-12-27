// Illustrative profiles from the NYC Parks Drinking Fountains user guide
// (qnv7-p7a2) and https://www.nycstreetdesign.info/furniture/benches.
// The records give positions, not precise dimensions, finishes or bearings.
const iron = 0x344344,
  stone = 0xc9c2b0,
  steel = 0xbecac8

// Half extents for clearance, in metres. The worker owns park exclusions.
const footprint = {
  fountainA: [0.57, 0.4],
  fountainB: [0.3, 0.3],
  fountainC: [0.3, 0.65],
  fountainD: [0.3, 0.65],
  fountain: [0.65, 0.25],
  fountain2: [0.65, 0.25],
  dog2: [0.65, 0.43],
  dog3: [0.65, 0.43],
  bottle1: [0.21, 0.21],
  bottle2: [0.65, 0.25],
  bottle3: [0.65, 0.25],
  bin: [0.37, 0.37],
  bench: [1.15, 0.27],
  backless: [1.15, 0.27],
}

// Append directly to the near Batch. Spread the budget over the x-sorted
// tile instead of dropping an entire edge on the densest tiles.
export function furnish(m, rows, ground) {
  if (!Array.isArray(rows)) return
  const count = Math.min(128, rows.length)
  for (let i = 0; i < count; i++) {
    const row = rows[Math.floor(((i + 0.5) * rows.length) / count)]
    if (!Array.isArray(row)) continue
    const [x, z, kind, angle] = row
    if (typeof kind !== 'string' || !Object.hasOwn(footprint, kind)) continue
    if (![x, z, angle].every(Number.isFinite)) continue
    const y = ground(x, z)
    if (!Number.isFinite(y)) continue
    const c = Math.cos(angle),
      s = Math.sin(angle)
    const [w, d] = footprint[kind]
    function clear(u, v) {
      const h = ground(x + c * u - s * v, z + s * u + c * v)
      // Tolerate the 9 cm path seam but keep the 10 cm foot buried.
      return Number.isFinite(h) && Math.abs(h - y) <= 0.095
    }
    if (!clear(-w, -d) || !clear(w, -d) || !clear(-w, d) || !clear(w, d)) continue
    // Local +u along the bench, +v facing into the park.
    const vertex = (u, h, v, color, shade) =>
      m.vertex(x + c * u - s * v, y + h, z + s * u + c * v, color, shade)
    const frame = shapes(m, vertex)
    if (kind === 'bench' || kind === 'backless') seat(frame, kind === 'bench')
    else if (kind === 'bin') basket(frame)
    else fountain(frame, kind)
  }
}

// Share vertices between successive sections. Matte surfaces have a darker
// underside; narrow rolled rims and exposed edges catch a little more light.
function shapes(m, vertex) {
  const face = (a, b, c, d) => m.quad(a, b, c, d)
  function join(lo, hi) {
    for (let i = 0; i < lo.length; i++) {
      const j = (i + 1) % lo.length
      face(lo[i], hi[i], hi[j], lo[j])
    }
  }
  function fan(edge, tip) {
    for (let i = 0; i < edge.length; i++) m.indices.push(edge[i], tip, edge[(i + 1) % edge.length])
  }
  function ring(n, u, v, y, radius, color, light = 1) {
    const points = []
    for (let i = 0; i < n; i++) {
      const a = (2 * Math.PI * i) / n
      points.push(
        vertex(
          u + radius * Math.cos(a),
          y,
          v + radius * Math.sin(a),
          color,
          light * (0.92 + 0.19 * Math.sin(a - 0.9)),
        ),
      )
    }
    return points
  }
  function box(u, v, width, depth, base, top, color, cap = true) {
    function section(h, light) {
      const l = u - width / 2,
        r = u + width / 2,
        a = v - depth / 2,
        b = v + depth / 2
      return [
        vertex(l, h, a, color, light),
        vertex(r, h, a, color, light * 0.82),
        vertex(r, h, b, color, light * 0.9),
        vertex(l, h, b, color, light * 1.06),
      ]
    }
    const hi = section(top, 1.1)
    join(section(base, 0.62), hi)
    if (cap) face(hi[0], hi[3], hi[2], hi[1])
  }
  return { vertex, join, face, fan, ring, box }
}

function fountain({ vertex, join, face, fan, ring, box }, kind) {
  // Concave stainless bowl with a shaded drain and a raised bubbler guard.
  function bowl(u, v, h, n, radius = 0.19, color = iron, spout = true) {
    const rim = ring(n, u, v, h, radius, steel, 1.13)
    join(ring(n, u, v, h - 0.095, radius * 0.58, color, 0.7), rim)
    fan(rim, vertex(u, h - 0.05, v, 0x495960))
    if (spout) {
      const z = v - radius * 0.62
      fan(ring(4, u, z, h - 0.032, 0.048, 0x637376), vertex(u, h + 0.075, z, 0xe2ece4))
    }
  }
  if (kind === 'fountainA') {
    // Banded concrete pier with a child-height step.
    box(0, 0, 0.44, 0.67, -0.1, 0.65, 0xb4aea0, false)
    box(0, 0, 0.48, 0.7, 0.21, 0.57, stone)
    box(0, 0, 0.5, 0.72, 0.65, 0.81, 0xdad6c7)
    box(0, -0.27, 0.5, 0.18, 0.81, 0.94, stone)
    box(0.39, 0.08, 0.33, 0.42, -0.1, 0.16, stone)
    bowl(0, 0.09, 0.87, 8, 0.215, stone)
  } else if (kind === 'fountainB') {
    const base = ring(8, 0, 0, 0.095, 0.27, stone)
    const foot = ring(8, 0, 0, 0.19, 0.155, stone, 1.12)
    join(ring(8, 0, 0, -0.1, 0.27, stone, 0.62), base)
    join(base, foot)
    join(foot, ring(8, 0, 0, 0.77, 0.145, stone, 0.76))
    bowl(0, 0, 0.865, 8, 0.25, stone)
  } else if (kind === 'fountainC' || kind === 'fountainD') {
    // Sweep a rectangular casting around a quarter turn to leave knee room.
    const stepped = kind === 'fountainC'
    let last
    for (let i = -1; i <= 4; i++) {
      const a = (Math.max(i, 0) * Math.PI) / 8
      function edge(side, radius, shade) {
        return vertex(
          side * (stepped ? 0.145 : 0.19),
          i < 0 ? -0.1 : 0.13 + radius * Math.sin(a),
          0.34 - radius * Math.cos(a),
          stone,
          shade,
        )
      }
      const next = [
        edge(-1, 0.725, 1.1),
        edge(1, 0.725, 0.92),
        edge(1, 0.52, 0.55),
        edge(-1, 0.52, 0.69),
      ]
      if (last) join(last, next)
      last = next
    }
    face(...last)
    if (stepped) box(0, -0.046, 0.32, 0.28, -0.1, 0.2, stone)
    bowl(0, 0.355, 0.925, 8, 0.23, stone)
  } else {
    const bottle = kind.startsWith('bottle')
    const paired = kind === 'fountain2' || kind === 'bottle3' || kind === 'dog3'
    const dog = kind === 'dog2' || kind === 'dog3'
    if (bottle) {
      // Filling bay recessed between the tray and the overhead dispenser.
      box(0, 0, 0.24, 0.24, -0.1, 1.02, iron)
      box(0, -0.075, 0.24, 0.09, 1.02, 1.4, 0x839d9e, false)
      box(0, 0, 0.25, 0.25, 1.4, 1.51, iron)
      face(
        vertex(-0.04, 1.4, 0.03, steel),
        vertex(0.04, 1.4, 0.03, steel),
        vertex(0.024, 1.35, 0.03, iron),
        vertex(-0.024, 1.35, 0.03, iron),
      )
    } else {
      const cap = ring(6, 0, 0, 0.925, 0.107, iron, 1.15)
      const base = ring(6, 0, 0, -0.1, 0.155, iron, 0.58)
      if (paired) join(base, cap)
      else {
        // Flared shoe, collar and tapered shaft of a cast-iron Parks pedestal.
        const shoe = ring(6, 0, 0, 0.075, 0.19, iron, 1.22)
        const collar = ring(6, 0, 0, 0.155, 0.119, iron)
        join(base, shoe)
        join(shoe, collar)
        join(collar, cap)
      }
      fan(cap, vertex(0, 1.016, 0, 0x657575))
    }
    function arm(side, h) {
      box(side * 0.205, 0, 0.4, 0.125, h - 0.13, h - 0.055, iron)
      bowl(side * 0.41, 0, h, paired ? 5 : 7)
    }
    if (kind !== 'bottle1') arm(-1, 0.94)
    if (paired) arm(1, 0.765)
    if (dog) bowl(0, 0.221, 0.225, 4, 0.185, iron, false)
  }
}

function basket({ vertex, join, ring, fan, face }) {
  // Splayed wire basket, dark liner below a green rolled lip.
  const green = 0x347154
  const neck = ring(8, 0, 0, 0.73, 0.325, green)
  const lip = ring(8, 0, 0, 0.83, 0.35, green, 1.2)
  const inner = ring(8, 0, 0, 0.815, 0.297, 0x273d35)
  join(ring(8, 0, 0, -0.1, 0.25, 0x1c302d), neck)
  join(neck, lip)
  join(lip, inner)
  fan(inner, vertex(0, 0.405, 0, 0x101817))
  for (let i = 0; i < 8; i++) {
    // Interpolate on each flat side, not a cylinder outside its corners.
    const a = (i * Math.PI) / 4,
      b = a + Math.PI / 4
    function wire(t, h, offset) {
      const r = 0.25 + offset + ((h + 0.1) * 0.075) / 0.83
      return vertex(
        r * ((1 - t) * Math.cos(a) + t * Math.cos(b)),
        h,
        r * ((1 - t) * Math.sin(a) + t * Math.sin(b)),
        0x518666,
        0.65 + h * 0.6,
      )
    }
    for (const start of [0.05, 0.86]) {
      const end = 0.91 - start,
        offset = start === 0.05 ? 0.004 : 0.008
      face(
        wire(start, -0.015, offset),
        wire(start + 0.09, -0.015, offset),
        wire(end + 0.09, 0.73, offset),
        wire(end, 0.73, offset),
      )
    }
  }
}

function seat({ vertex, face, box }, backed) {
  // Thin folded panels and bent aluminium loops, not solid blocks. DOT
  // CityBench: 90 × 20½ inches, seat 18 inches above pavement.
  const frame = 0x919995,
    paint = 0x414347
  for (const u of [-1.075, 1.075]) box(u, 0, 0.081, 0.165, -0.1, 0.37, frame, false)
  box(0, 0, 2.23, 0.165, 0.37, 0.45, frame)
  for (const u of [-0.762, 0, 0.762]) {
    const edge = (v, h, light, width = 0.371) => [
      vertex(u - width, h, v, paint, light),
      vertex(u + width, h, v, paint, light),
    ]
    const rear = edge(backed ? -0.18 : -0.26, backed ? 0.446 : 0.443, 0.76)
    const fold = edge(0.236, 0.463, 1.24)
    const nose = edge(0.26, 0.425, 0.65)
    face(rear[0], fold[0], fold[1], rear[1])
    face(fold[0], nose[0], nose[1], fold[1])
    if (backed) {
      // Simplify the perforations to one horizontal slot per back panel.
      const lower = edge(-0.221, 0.65, 1.08, 0.3)
      const upper = edge(-0.228, 0.69, 0.74, 0.3)
      const top = edge(-0.26, 0.874, 1.13)
      face(...rear, lower[1], lower[0])
      face(...upper, top[1], top[0])
      for (let i = 0; i < 2; i++) face(rear[i], lower[i], upper[i], top[i])
    }
  }
  for (const u of [-1.075, -0.381, 0.381, 1.075]) {
    const h = backed ? 0.655 : 0.575
    for (const v of [-0.076, 0.076]) {
      const rail = (side, y) => vertex(u + 0.016 * side, y, v + 0.012 * side, steel, y < h ? 0.72 : 1.12)
      face(rail(-1, 0.44), rail(1, 0.44), rail(1, h), rail(-1, h))
    }
    face(
      vertex(u - 0.016, h, -0.088, steel),
      vertex(u - 0.016, h, 0.064, steel),
      vertex(u + 0.016, h, 0.088, steel),
      vertex(u + 0.016, h, -0.064, steel),
    )
  }
}
