// Same centre as the paving fan in columbus.js, 0.55 m north of the statue.
// OpenFreeMap 14/4824–4825/6156: the one-way centreline is 38–45 m out.
// Its short chords are not separate blocks with parking and paired sidewalks.
const cx = 1857.267,
  cz = -6026.331
const join = 58
export function nearCircle(x, z, radius) {
  return (x - cx) ** 2 + (z - cz) ** 2 < radius * radius
}

// Cut the straight curb runs (including the ones used by landing) back to
// the approaches. Keep the roadbeds underneath so the exits join seamlessly.
export function cutCircle(road) {
  const x = cx - road.x,
    z = cz - road.z
  const along = x * road.dx + z * road.dz
  if (along < -join || along > road.length + join) return
  const half2 = join * join - (x * road.dz - z * road.dx) ** 2
  if (half2 <= 0) return
  const span = Math.sqrt(half2)
  if (along + span > 0 && along - span < road.length) {
    road.circle = { lo: along - span, hi: along + span }
    road.cuts.push({ ...road.circle, sides: 3 })
  }
}

// Angular openings for Broadway, CPW, Central Park South, Eighth and 59th.
// Lane count, crosswalks, curb radius and cars are illustrations, not DOT data.
const sidewalks = [
  [-180, -130],
  [-85, -68],
  [-43, 6],
  [52, 65],
  [91, 106],
  [129, 180],
]
const tau = 2 * Math.PI
export function rotary(m, p, props, range) {
  function strip(a, b, inner, outer, h, y, color, kind) {
    const count = Math.ceil(((b - a) * 120) / tau - 1e-8)
    let l, r
    for (let i = 0; i <= count; i++) {
      const t = a + ((b - a) * i) / count,
        dx = Math.cos(t),
        dz = Math.sin(t)
      const v = (radius, level) =>
        m.vertex(cx + dx * radius, level, cz + dz * radius, color, radius - inner, kind, t * inner)
      const u = v(inner, h),
        w = v(outer, y)
      if (i) m.quad(l, u, w, r)
      l = u
      r = w
    }
  }
  // Cover the base imagery, below the plaza and the ordinary street batch.
  strip(0, tau, 32.15, 63, -0.879, -0.879, 0x696b70, -5)
  strip(0, tau, 32.27, 34.2, -0.855, -0.855, 0x659b89, -5)
  strip(0, tau, 34.2, 34.35, -0.84, -0.84, 0xfffbef, -6)
  for (const [lo, hi] of sidewalks) {
    const a = (lo * tau) / 360,
      b = (hi * tau) / 360
    strip(a, b, 50.5, 64, -0.695, -0.695, 0xc8c3b9, -2)
    strip(a, b, 50.5, 50.5, -0.88, -0.68, 0x9d9d99, -3)
    strip(a, b, 50.5, 50.74, -0.68, -0.68, 0xdad9d3, -3)
  }
  // Three clear passages through the fountain, centred on their paving axes.
  const paths = [27.5, 138.5, 255.5].map((d) => (d * tau) / 360)
  for (const a of paths)
    for (let i = 0; i < 14; i++) {
      const r = 34.5 + i * 1.14
      strip(a - 1.87 / r, a + 1.87 / r, r, r + 0.52, -0.825, -0.825, 0xfffbef, -6)
    }
  for (let i = 0; i < 24; i++) {
    const a = (i * tau) / 24
    if (paths.some((t) => Math.abs(t - a) < 0.14)) continue
    for (const r of [38.4, 42.4, 46.4])
      strip(a - 0.035, a + 0.035, r, r + 0.14, -0.834, -0.834, 0xfffbef, -6)
  }
  for (const [deg, r, type] of [
    [4, 40, 0],
    [59, 44, 1],
    [104, 36, 2],
    [167, 44, 6],
    [213, 40, 7],
    [282, 44, 1],
    [326, 36, 0],
  ]) {
    const a = (deg * tau) / 360,
      x = cx + r * Math.cos(a),
      z = cz + r * Math.sin(a),
      dist = Math.hypot(x - p.x, z - p.z)
    if (dist <= range) props.push({ x, z, y: -0.86, type, rotation: -a, dist })
  }
}
