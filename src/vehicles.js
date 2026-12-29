// Local meters, nose toward -Z. Built once per paint variant for instancing.
const trim = 0x232734
const rubber = 0x171b24
const chrome = 0xd8e1e4
const glass = 0x56748a
const yellow = 0xffb615

const dim = (color, k) =>
  [16, 8, 0].reduce((sum, bits) => sum + (Math.round(((color >> bits) & 255) * k) << bits), 0)

export function vehicle(m, type, color = 0xedece6) {
  const taxi = type === 'taxi'
  const van = type === 'van'
  const suv = type === 'suv'
  const tall = van || suv
  const paint = taxi ? yellow : color
  const w = tall ? 0.94 : 0.9
  const length = van ? 2.55 : suv ? 2.42 : 2.35 // half-length
  const belt = van ? 1.1 : suv ? 1.05 : 0.94
  const roof = van ? 2.24 : suv ? 1.78 : 1.48

  function face(a, b, c, d, tint, shade = 1, top = shade) {
    m.quad(
      m.vertex(...a, tint, shade),
      m.vertex(...b, tint, shade),
      m.vertex(...c, tint, top),
      m.vertex(...d, tint, top),
    )
  }
  function panel(z, left, right, y, h, tint, shade) {
    face([left, y, z], [right, y, z], [right, y + h, z], [left, y + h, z], tint, shade)
  }
  function side(x, a, b, y, h, tint, shade) {
    face([x, y, a], [x, y, b], [x, y + h, b], [x, y + h, a], tint, shade)
  }
  function disk(x, y, z, radius, n, tint, shade, arch = false) {
    const ring = []
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * (2 * i + 1)) / n
      const height = Math.max(0, y + radius * Math.cos(a))
      // Flatten the well at the sill, omitting the two lowermost points.
      if (arch && height < 0.1) continue
      ring.push(
        m.vertex(x, arch ? Math.max(0.22, height) : height, z + radius * Math.sin(a), tint, shade),
      )
    }
    for (let i = 2; i < ring.length; i++) m.indices.push(ring[0], ring[i - 1], ring[i])
    return ring
  }

  // Clip the corners of each horizontal section to round the bumpers and pillars.
  function section(y, x, a, b, cut) {
    return [
      [-x + cut, y, a],
      [x - cut, y, a],
      [x, y, a + cut],
      [x, y, b - cut],
      [x - cut, y, b],
      [-x + cut, y, b],
      [-x, y, b - cut],
      [-x, y, a + cut],
    ]
  }
  // A lens keeps its own light after dark once that light is strong enough (paint.js).
  // Give every side that much and carry the modelling in the tint: by day nothing changes.
  function band(lower, upper, tint, light = 1, lens = 0) {
    const shades = [0.84, 0.77, 0.7, 0.73, 0.78, 0.86, 0.95, 0.91]
    lower.forEach((point, i) => {
      const j = (i + 1) % 8,
        shade = shades[i] * light
      face(point, lower[j], upper[j], upper[i], lens ? dim(tint, shade / lens) : tint, lens || shade)
    })
  }
  function cap(ring, tint) {
    for (const [a, b, c, d] of [
      [0, 1, 2, 7],
      [7, 2, 3, 6],
      [6, 3, 4, 5],
    ]) {
      face(ring[a], ring[b], ring[c], ring[d], tint)
    }
  }
  const base = section(0.18, w - 0.06, -length + 0.08, length - 0.08, 0.17)
  const bumper = section(0.34, w, -length, length, 0.16)
  const shoulder = section(belt - 0.12, w, -length, length, 0.16)
  const hood = section(belt, w - 0.04, -length + 0.13, length - 0.09, 0.13)
  cap(base, rubber)
  band(base, bumper, tall ? trim : paint, 0.72)
  band(bumper, shoulder, paint)
  band(shoulder, hood, paint, 1.18)
  cap(hood, paint)

  const front = van ? -1.91 : suv ? -1.39 : -1.32
  const back = tall ? length - 0.12 : 1.71
  const topFront = front + (van ? 0.51 : suv ? 0.52 : 0.68)
  const topBack = back - (van ? 0.04 : suv ? 0.21 : 0.69)
  const lower = section(belt, w - 0.054, front, back, 0.115)
  const upper = section(roof - 0.075, w - (van ? 0.09 : 0.17), topFront, topBack, 0.095)
  const lid = section(roof, w - (van ? 0.14 : 0.23), topFront + 0.09, topBack - 0.08, 0.09)
  band(upper, lid, paint, 1.17)
  cap(lid, paint)
  // Sky reflection fades to a dark interior at the base of the windshields.
  face(lower[0], lower[1], upper[1], upper[0], glass, 0.54, 1.14)
  face(lower[4], lower[5], upper[5], upper[4], van ? paint : glass, van ? 0.78 : 0.52, van ? 0.78 : 0.96)

  for (const s of [-1, 1]) {
    const shade = s === 1 ? 0.7 : 0.95
    const x = s * w
    const lo = s * (w - 0.054),
      hi = s * upper[2][0]
    const pillar = van ? -0.34 : 0.18
    const last = back - 0.27
    const lastTop = topBack - 0.22
    function pane(a, b, c, d, tint) {
      face(
        [lo, belt, a],
        [lo, belt, b],
        [hi, upper[2][1], c],
        [hi, upper[2][1], d],
        tint,
        tint === glass ? 0.5 : shade,
        tint === glass ? shade + 0.13 : shade,
      )
    }
    const i = s === 1 ? 1 : 7,
      j = s === 1 ? 3 : 5
    for (const k of [i, j])
      face(lower[k], lower[(k + 1) % 8], upper[(k + 1) % 8], upper[k], paint, shade + 0.08)
    pane(front + 0.115, pillar, pillar + 0.02, topFront + 0.095, glass)
    pane(pillar, pillar + 0.13, pillar + 0.105, pillar + 0.02, trim)
    if (van) {
      pane(pillar + 0.13, back - 0.115, topBack - 0.095, pillar + 0.105, paint)
    } else {
      if (suv) {
        pane(pillar + 0.13, 1.27, 1.24, pillar + 0.105, glass)
        pane(1.27, 1.36, 1.33, 1.24, trim)
        pane(1.36, last, lastTop, 1.33, glass)
        // Raised roof rails.
        const a = s * 0.61,
          b = s * 0.67
        panel(-0.52, a, b, roof, 0.057, trim, shade)
        panel(1.8, a, b, roof, 0.057, trim, shade)
        side(a, -0.52, 1.8, roof, 0.057, trim, shade)
        side(b, -0.52, 1.8, roof, 0.057, trim, shade)
        face(
          [a, roof + 0.057, -0.52],
          [b, roof + 0.057, -0.52],
          [b, roof + 0.057, 1.8],
          [a, roof + 0.057, 1.8],
          trim,
        )
      } else {
        pane(pillar + 0.13, last, lastTop, pillar + 0.105, glass)
      }
      pane(last, back - 0.115, topBack - 0.095, lastTop, paint)
    }

    // Mirror cases with inset silver backs, belt trim and door hardware.
    const z = front + 0.36
    const inner = lo - s * 0.05,
      outer = x + s * 0.165
    panel(z, inner, outer, belt, 0.13, paint, shade)
    panel(z + 0.15, inner, outer, belt, 0.13, trim, shade)
    panel(z + 0.158, x, outer - s * 0.02, belt + 0.018, 0.095, chrome)
    side(outer, z, z + 0.15, belt, 0.13, paint, shade)
    const edge = x - s * 0.04
    face([edge, belt, z], [outer, belt, z], [outer, belt, z + 0.15], [edge, belt, z + 0.15], trim)
    face(
      [inner, belt + 0.13, z],
      [outer, belt + 0.13, z],
      [outer, belt + 0.13, z + 0.15],
      [inner, belt + 0.13, z + 0.15],
      paint,
    )
    side(x + s * 0.004, front, back - 0.05, belt - 0.16, 0.038, tall ? trim : chrome, shade)
    side(x + s * 0.005, pillar, pillar + 0.012, 0.34, belt - 0.5, paint, 0.5)
    for (const handle of [pillar - 0.12, van ? pillar + 0.34 : 0.97]) {
      side(x + s * 0.008, handle - 0.09, handle + 0.09, belt - 0.255, 0.045, tall ? trim : chrome, shade)
    }

    // Recess silhouette behind a faceted tread, machined rim and dark center.
    const r = tall ? 0.36 : 0.328
    const y = r * Math.cos(Math.PI / 10)
    for (const axle of [-length + 0.83, length - 0.88]) {
      disk(x + s * 0.005, y + 0.046, axle, r + 0.063, 10, rubber, 0.5, true)
      const wheel = disk(x + s * 0.019, y, axle, r, 10, rubber, shade)
      const inside = disk(x - s * 0.195, y, axle, r, 10, rubber, 0.55)
      for (let k = 0; k < 10; k++) {
        const next = (k + 1) % 10
        m.quad(wheel[k], wheel[next], inside[next], inside[k])
      }
      disk(x + s * 0.028, y, axle, r * 0.65, 10, chrome, shade)
      disk(x + s * 0.033, y, axle, r * 0.29, 6, trim, shade)
    }

    // Headlamps and tail lights wrap around the corners.
    for (const end of [-1, 1]) {
      const lamp = end < 0 ? 0xfff9da : 0xee3232
      const zl = end * (length + 0.008),
        h = belt - 0.265
      panel(zl, s * 0.4, s * (w - 0.16), h, 0.128, lamp, 1.45)
      face(
        [s * (w - 0.16), h, zl],
        [x + s * 0.008, h, end * (length - 0.16)],
        [x + s * 0.008, h + 0.128, end * (length - 0.16)],
        [s * (w - 0.16), h + 0.128, zl],
        end < 0 ? 0xff932e : lamp,
        1.25,
      )
    }
    if (taxi) {
      disk(x + s * 0.01, 0.565, -0.48, 0.187, 12, rubber, 0.65)
      side(x + s * 0.017, -0.6, -0.36, 0.615, 0.062, yellow)
      side(x + s * 0.017, -0.518, -0.442, 0.444, 0.171, yellow)
    }
  }
  panel(-length - 0.006, -0.39, 0.39, 0.39, belt - 0.53, trim, 0.65)
  panel(-length - 0.012, -0.39, 0.39, belt - 0.185, 0.045, chrome)
  for (const end of [-1, 1]) {
    panel(end * (length + 0.01), -0.71, 0.71, 0.355, 0.04, trim)
    panel(end * (length + 0.02), -0.168, 0.168, 0.448, 0.167, 0xffc359)
    panel(end * (length + 0.026), -0.123, 0.123, 0.51, 0.045, trim)
  }
  if (van) {
    // Split cargo doors and latch.
    face(
      [-0.012, belt, back + 0.01],
      [0.012, belt, back + 0.01],
      [0.012, roof - 0.075, topBack + 0.01],
      [-0.012, roof - 0.075, topBack + 0.01],
      trim,
    )
    panel(length + 0.008, -0.012, 0.012, 0.63, belt - 0.75, trim)
    panel(length + 0.015, 0.045, 0.245, 0.82, 0.055, trim)
  }
  if (taxi) {
    const sign = section(roof + 0.185, 0.31, -0.14, 0.16, 0.05)
    band(section(roof, 0.39, -0.19, 0.21, 0.06), sign, 0xfff3ba, 1.2, 1.45)
    cap(sign, trim)
  }
}
