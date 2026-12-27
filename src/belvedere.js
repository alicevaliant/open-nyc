import { Batch } from './tiles.js'

// Local metres along the park axes, origin at Castle POI 2783630232.
// Footprints and terrace: OpenStreetMap contributors, OpenFreeMap 14/4825/6156.
// Proportions and finishes interpreted from the Conservancy's restoration views:
// https://www.centralparknyc.org/restoration/belvedere-castle
// https://oldstructures.com/portfolio/belvedere-castle/
const world = (x, z) => [
  2956.35 + 0.87462461 * x - 0.48480078 * z,
  -7279.53 + 0.48480078 * x + 0.87462461 * z,
]
const granite = 0xc5beab,
  coping = 0xddd4c2,
  joint = 0x655f5b,
  slate = 0x465064,
  glass = 0x324853,
  cream = 0xffedcd,
  ochre = 0xe0af62,
  vermilion = 0xb9563c,
  iron = 0x393f45
const schist = [0xa19787, 0x8e8a82, 0xada797, 0xa29e96, 0x837f78, 0x9d9792, 0x898680, 0xaba193]
const tau = Math.PI * 2

export function belvedere(ground) {
  const m = new Batch(),
    walk = []
  // The courtyard is level. The surveyed ground rolls away rapidly under its retaining walls.
  const deck = ground(...world(-19, 5)) + 0.14
  function grade(x, z) {
    return ground(...world(x, z)) - deck
  }
  function vertex([x, y, z], col, light) {
    const [a, b] = world(x, z)
    return m.vertex(a, deck + y, b, col, light)
  }
  function quad(a, b, c, d, col, light = 1, solid = false) {
    const ids = [a, b, c, d].map((p) => vertex(p, col, light))
    m.quad(...ids)
    if (solid) walk.push(ids[0], ids[1], ids[2], ids[2], ids[3], ids[0])
  }
  function tri(a, b, c, col, light = 1, solid = false) {
    const ids = [a, b, c].map((p) => vertex(p, col, light))
    m.indices.push(...ids)
    if (solid) walk.push(...ids)
  }
  const rect = (x, z, w, d, h) => [
    [x - w / 2, h, z - d / 2],
    [x + w / 2, h, z - d / 2],
    [x + w / 2, h, z + d / 2],
    [x - w / 2, h, z + d / 2],
  ]
  function join(a, b, col) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length
      quad(a[i], a[j], b[j], b[i], col, 0.88 + 0.12 * Math.cos((i * tau) / a.length + 1))
    }
  }
  function box(x, z, w, d, y, h, col, solid = false, dx = 0, dz = 0) {
    const top = rect(x + dx, z + dz, w, d, h),
      base = rect(x, z, w, d, y)
    join(base, top, col)
    quad(...top, col, 1.06, solid)
    if (y > 0) quad(...base, col, 0.62)
  }
  function lathe(x, z, n, profile, solid = false) {
    let last
    for (const [h, r, col] of profile) {
      const ring = Array.from({ length: n }, (_, i) => [
        x + r * Math.cos((i * tau) / n),
        h,
        z + r * Math.sin((i * tau) / n),
      ])
      if (last) join(last, ring, col)
      last = ring
    }
    for (let i = 1; i < n - 1; i++) tri(last[0], last[i], last[i + 1], profile.at(-1)[2], 1, solid)
  }
  // Side-local coordinates: u along a wall, depth projecting outwards.
  function face(x, z, dx, dz) {
    return (u, h, d = 0) => [x + dx * u + dz * d, h, z + dz * u - dx * d]
  }
  let seed = 778
  function random() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  function masonry(p, w, low, high) {
    const rows = Math.ceil((high - low) / 0.27),
      rise = (high - low) / rows
    for (let i = 0; i < rows; i++) {
      const y = low + i * rise + 0.016
      let u = 0.012
      while (u < w - 0.08) {
        let v = u + 0.53 + 0.64 * random()
        if (v > w - 0.25) v = w - 0.012
        const depth = 0.014 + 0.018 * random(),
          stone = schist[Math.floor(8 * random())]
        quad(
          p(u, y, depth),
          p(v, y + 0.01, depth),
          p(v, y + rise - 0.026, depth),
          p(u, y + rise - 0.02, depth),
          stone,
          0.86 + 0.19 * random(),
        )
        u = v + 0.022
      }
    }
  }
  // Mapped terrace 2783630532. Bluestone squares backed by deep retaining walls.
  function court(l, r, a, b) {
    box((l + r) / 2, (a + b) / 2, r - l, b - a, -6, -0.025, joint)
    const nx = Math.round((r - l) / 0.73),
      nz = Math.round((b - a) / 0.73),
      w = (r - l) / nx,
      d = (b - a) / nz
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) {
        quad(
          ...rect(l + (i + 0.5) * w, a + (j + 0.5) * d, w, d, 0),
          (i + j) % 2 ? 0xb2b1a9 : 0x959da1,
          0.96 + 0.07 * random(),
          true,
        )
      }
  }
  court(-32, -0.8, 1.35, 5.8)
  court(-19.5, -10.8, 5.8, 11.6)
  court(-32, -18.6, -2.6, 1.35)
  court(-29.45, -18.6, -16.8, -2.6)
  court(-18.6, -9.6, -1.5, 1.35)
  court(-18.6, -17, -10.3, -1.5)
  lathe(
    -16,
    -2,
    18,
    [
      [-6, 3.02],
      [0.021, 3.02, 0x989b98],
    ],
    true,
  )
  function parapet(x, z, u, v) {
    const w = Math.hypot(u - x, v - z),
      p = face(x, z, (u - x) / w, (v - z) / w)
    for (const [y, h, d, col] of [
      [-6, 0.92, 0.22, joint],
      [0.92, 1.04, 0.31, coping],
    ]) {
      for (const s of [-d, d]) quad(p(0, y, s), p(w, y, s), p(w, h, s), p(0, h, s), col)
      quad(p(0, h, -d), p(w, h, -d), p(w, h, d), p(0, h, d), col, 1, true)
      for (const t of [0, w]) quad(p(t, h, -d), p(t, y, -d), p(t, y, d), p(t, h, d), col)
    }
    for (const s of [-1, 1]) masonry((u, y, d) => p(u, y, s * (0.22 + d)), w, -0.03, 0.92)
  }
  function rail(points) {
    for (let i = 1; i < points.length; i++) parapet(...points[i - 1], ...points[i])
  }
  rail([
    [-9.6, -1.5],
    [-13, -1.5],
    [-13.4, -3.6],
    [-15, -4.8],
    [-17, -4.8],
    [-17, -10.3],
    [-18.6, -10.3],
    [-18.6, -16.8],
    [-29.45, -16.8],
    [-29.45, -2.6],
  ])
  rail([
    [-32, -2.6],
    [-32, 5.8],
    [-19.5, 5.8],
    [-19.5, 11.6],
    [-16.8, 11.6],
  ])
  rail([
    [-13.5, 11.6],
    [-10.8, 11.6],
    [-10.8, 5.8],
    [-0.8, 5.8],
  ])
  for (const [x, z, u, v] of [
    [-19.5, 5.8, -32, 5.8],
    [-32, 5.8, -32, -2.6],
    [-0.8, 5.8, -10.8, 5.8],
    [-29.45, -16.8, -18.6, -16.8],
    [-18.6, -16.8, -18.6, -10.3],
    [-17, -10.3, -17, -4.8],
    [-29.45, -2.6, -29.45, -16.8],
  ]) {
    const w = Math.hypot(u - x, v - z),
      p = face(x, z, (u - x) / w, (v - z) / w)
    masonry((a, y, d) => p(a, y, d + 0.22), w, -4.5, -0.03)
  }
  // West stair and south approach. Steps meet surveyed paths, not a flat city plane.
  const drop = grade(-30.7, -11.6) + 0.12
  for (let i = 0; i < 20; i++) {
    const z = -2.6 - (i + 0.5) * 0.45,
      y = (drop * (i + 1)) / 20
    box(-30.72, z, 2.56, 0.45, Math.min(-4, y - 0.2), y, granite, true)
    box(-31.86, z, 0.31, 0.45, y - 0.21, y + 0.8, schist[i % 8], true)
  }
  for (let i = 0; i < 4; i++) {
    const z = 11.6 + i * 1.1,
      y = (i * (grade(-15, 16) + 0.08)) / 4
    box(-15.15, z + 0.55, 3.3, 1.1, Math.min(-1, y - 0.2), y, i % 2 ? granite : 0xaaa99f, true)
  }

  // Recessed-looking faceted trefoil glazing with a stepped archivolt and
  // alternating voussoirs. The steel casements are closed, not walk-through.
  function opening(p, u, sill, r, spring, door = false, paired = false) {
    const arch = (x, y, d) => p(u + r * x, spring + r * y, d)
    const path = [
      [-1, 0],
      [-0.94, 0.32],
      [-0.75, 0.5],
      [-0.56, 0.56],
      [-0.44, 0.8],
      [-0.2, 0.94],
      [0, 0.97],
      [0.2, 0.94],
      [0.44, 0.8],
      [0.56, 0.56],
      [0.75, 0.5],
      [0.94, 0.32],
      [1, 0],
    ]
    const ring = (i, scale, d) =>
      arch(-scale * Math.cos((i * Math.PI) / 12), scale * Math.sin((i * Math.PI) / 12), d)
    const cast = door ? 0x172835 : glass
    quad(p(u - r, sill, 0.05), p(u + r, sill, 0.05), arch(1, 0, 0.05), arch(-1, 0, 0.05), cast)
    for (let i = 0; i < 12; i++) {
      tri(arch(0, 0, 0.05), arch(...path[i], 0.05), arch(...path[i + 1], 0.05), cast)
      quad(
        arch(...path[i], 0.05),
        arch(...path[i + 1], 0.05),
        ring(i + 1, 1.14, 0.145),
        ring(i, 1.14, 0.145),
        joint,
        0.83,
      )
      quad(
        ring(i, 1.14, 0.145),
        ring(i + 1, 1.14, 0.145),
        ring(i + 1, 1.29, 0.19),
        ring(i, 1.29, 0.19),
        granite,
        0.91,
      )
      if (!paired) {
        quad(
          ring(i, 1.29, 0.19),
          ring(i + 1, 1.29, 0.19),
          ring(i + 1, 1.38, 0.145),
          ring(i, 1.38, 0.145),
          joint,
        )
        quad(
          ring(i, 1.38, 0.145),
          ring(i + 1, 1.38, 0.145),
          ring(i + 1, 1.74, 0.24),
          ring(i, 1.74, 0.24),
          i % 3 ? granite : coping,
        )
        quad(
          ring(i, 1.74, 0.24),
          ring(i + 1, 1.74, 0.24),
          ring(i + 1, 1.74, 0),
          ring(i, 1.74, 0),
          granite,
          0.81,
        )
      }
    }
    for (const s of [-1, 1]) {
      const jamb = (a, b, d, e, col, h = spring) =>
        quad(
          p(u + s * r * a, sill, d),
          p(u + s * r * b, sill, e),
          p(u + s * r * b, h, e),
          p(u + s * r * a, h, d),
          col,
        )
      jamb(1, 1.14, 0.05, 0.145, joint)
      jamb(1.14, 1.29, 0.145, 0.19, granite)
      if (!paired) {
        jamb(1.29, 1.38, 0.19, 0.145, joint)
        jamb(1.38, 1.74, 0.145, 0.24, granite)
        jamb(1.74, 1.74, 0.24, 0, joint)
      }
      if (door) {
        jamb(0, 0.055, 0.07, 0.07, iron)
        jamb(0.13, 0.21, 0.081, 0.081, ochre, 1.13)
      }
    }
    const band = (y, h, d, col) =>
      quad(p(u - r, y, d), p(u + r, y, d), p(u + r, h, d), p(u - r, h, d), col)
    band(spring - 0.045, spring, 0.072, iron)
    if (!door) {
      const pane = (t, h) => p(u + t * r, sill + h * (spring - sill), 0.061)
      quad(pane(-0.9, 0.34), pane(0.36, 1), pane(0.88, 1), pane(-0.9, 0.16), 0x405968)
      quad(pane(-0.96, 0.04), pane(0.97, 0.04), pane(0.97, 0.09), pane(-0.96, 0.09), iron)
    }
    if (door) {
      band(0.08, 0.22, 0.076, iron)
      band(0.93, 0.97, 0.074, ochre)
    } else band(sill - 0.105, sill, 0.115, coping)
  }
  function keep(x, z, w, d, h) {
    box(x, z, w, d, -6, h - 0.75, joint, true)
    const walls = [
      [x - w / 2, z - d / 2, 1, 0, w],
      [x + w / 2, z - d / 2, 0, 1, d],
      [x + w / 2, z + d / 2, -1, 0, w],
      [x - w / 2, z + d / 2, 0, -1, d],
    ]
    for (const [a, b, dx, dz, len] of walls) {
      const p = face(a, b, dx, dz)
      masonry(p, len, -4, h - 0.75)
      // Punctured stone parapet with miniature round-headed openings.
      const count = Math.round(len / 0.31),
        pitch = len / count
      for (const [low, high, depth, col] of [
        [-0.26, -0.09, 0.08, granite],
        [1.08, 1.21, 0.045, granite],
        [h - 0.75, h - 0.52, 0.085, granite],
        [h - 0.17, h, 0.14, coping],
      ]) {
        const u = (len + depth * 2) / 2,
          v = depth + 0.16
        box(
          a + (dx * len) / 2 + (dz * (depth - 0.16)) / 2,
          b + (dz * len) / 2 - (dx * (depth - 0.16)) / 2,
          dx ? u * 2 : v,
          dx ? v : u * 2,
          low,
          high,
          col,
        )
      }
      for (let i = 0; i < count; i++) {
        const q = (t, k) => p((i + t) * pitch, h - k, 0.045)
        const panel = (a, b, c, d) =>
          quad(
            q(a, b),
            q(c, d),
            p((i + c) * pitch, h - d, -0.12),
            p((i + a) * pitch, h - b, -0.12),
            joint,
          )
        if (i % 7 < 2 || i === count - 1)
          quad(q(0, 0.52), q(1, 0.52), q(1, 0.17), q(0, 0.17), schist[i % 8])
        else {
          quad(q(0, 0.52), q(0.18, 0.52), q(0.18, 0.17), q(0, 0.17), granite)
          quad(q(0.82, 0.52), q(1, 0.52), q(1, 0.17), q(0.82, 0.17), granite)
          quad(q(0.18, 0.35), q(0.5, 0.245), q(0.5, 0.17), q(0.18, 0.17), granite)
          quad(q(0.5, 0.245), q(0.82, 0.35), q(0.82, 0.17), q(0.5, 0.17), granite)
          panel(0.18, 0.52, 0.18, 0.35)
          panel(0.18, 0.35, 0.5, 0.245)
          panel(0.5, 0.245, 0.82, 0.35)
          panel(0.82, 0.35, 0.82, 0.52)
        }
      }
    }
  }
  keep(-5.2, -1.4, 8.8, 5.5, 4.53)
  keep(1.8, 2.3, 5.2, 6.9, 8.35)
  const west = face(-9.6, -1.4, 0, -1),
    south = face(-5.2, 1.35, -1, 0),
    north = face(-5.2, -4.15, 1, 0)
  for (const t of [-1, 1]) opening(west, t * 1.16, 0.74, 0.56, 2.16)
  for (const i of [-3, -1, 1, 3]) {
    opening(north, i * 1.05, 0.74, 0.56, 2.16)
    opening(south, i * 1.05, i === 3 ? 0.03 : 0.74, 0.55, 2.16, i === 3)
  }
  opening(face(-0.8, 3.58, 0, -1), 0, 0.025, 0.65, 2.12, true)
  opening(face(-0.8, 3.58, 0, -1), 0, 5.1, 0.44, 6.22, false, true)
  opening(face(-0.8, -2.63, 0, 1), 0, 0.74, 0.56, 2.16)
  for (const p of [face(2.4, -1.15, 1, 0), face(4.4, 0.95, 0, 1), face(1.12, 5.75, -1, 0)]) {
    opening(p, 0, 0.74, 0.59, 2.16)
    for (const s of [-1, 1]) opening(p, s * 0.37, 4.99, 0.28, 6.13, false, true)
  }
  // Corbelled octagonal bartizans on the two western corners of the lower gallery.
  for (const z of [-4.15, 1.35]) {
    box(-9.6, z, 0.84, 0.84, -5, 1.03, schist[2], true)
    lathe(-9.6, z, 8, [
      [1, 0.55],
      [1.2, 0.25, granite],
      [2.6, 0.2, granite],
      [2.7, 0.38, coping],
      [2.94, 0.4, granite],
      [3.31, 0.64, granite],
      [3.5, 0.64, coping],
      [3.54, 0.69, granite],
      [4.32, 0.69, granite],
      [4.38, 0.74, coping],
      [4.67, 0.74, granite],
      [4.72, 0.69, coping],
    ])
  }
  // Mouldings and inset panels wrap the projecting bartizans.
  for (const z of [-4.15, 1.35]) {
    for (const h of [1.2, 2.38, 2.6])
      lathe(-9.6, z, 8, [
        [h, 0.24],
        [h + 0.065, 0.28, coping],
        [h + 0.13, 0.23, granite],
      ])
    for (const h of [3.6, 4.19, 4.53])
      lathe(-9.6, z, 8, [
        [h, 0.7],
        [h + 0.025, 0.757, granite],
        [h + 0.096, 0.757, coping],
      ])
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) * tau) / 8,
        c = Math.cos(a),
        s = Math.sin(a),
        p = face(-9.6 + c * 0.65, z + s * 0.65, -s, c)
      quad(p(-0.19, 3.77), p(0.19, 3.77), p(0.19, 4.1), p(-0.19, 4.1), 0xa99e88)
      quad(p(-0.16, 3.94, 0.012), p(0, 4.09, 0.012), p(0.16, 3.94, 0.012), p(0, 3.79, 0.012), granite)
    }
  }
  box(-10.06, 1.35, 0.11, 0.78, 0.21, 0.92, 0x504238)
  for (let i = 0; i < 8; i++)
    box(-10.127, 1.35, 0.023, 0.52 - 0.05 * (i % 3), 0.33 + i * 0.061, 0.351 + i * 0.061, 0x907b57)
  // Southeast stair tower. The flagpole rises from a silver crest
  // above the conical slate roof. Oculi sit in east/west-facing gables.
  const tx = 4.3,
    tz = 5.06
  lathe(
    tx,
    tz,
    20,
    [
      [-5.4, 1.64],
      [0.6, 1.64, joint],
      [0.72, 1.68, granite],
    ],
    true,
  )
  lathe(tx, tz, 20, [
    [-5, 1.57],
    [1.15, 1.57, joint],
    [1.21, 1.49, granite],
    [5.83, 1.49, joint],
    [5.88, 1.55, granite],
    [6.01, 1.55, coping],
    [6.1, 1.49, granite],
    [8.97, 1.49, joint],
    [9.05, 1.57, coping],
    [9.16, 1.55, granite],
    [9.3, 1.39, granite],
    [11.08, 1.39, joint],
    [11.21, 1.52, granite],
    [11.59, 1.6, coping],
    [11.65, 1.69, iron],
    [13.86, 0.67, slate],
    [14.05, 0.61, granite],
    [14.18, 0.7, coping],
  ])
  for (let j = 0; j < 43; j++) {
    const y = j * 0.26,
      r = y < 1.15 ? 1.59 : y < 9.2 ? 1.515 : 1.417
    for (let i = 0; i < 16; i++) {
      const v = (f, h) => {
        const a = ((i + f + j * 0.5) * tau) / 16
        return [tx + r * Math.cos(a), h, tz + r * Math.sin(a)]
      }
      quad(
        v(0.01, y),
        v(0.975, y),
        v(0.975, y + 0.24),
        v(0.01, y + 0.24),
        schist[Math.floor(8 * random())],
        0.91 + 0.16 * Math.cos(((i + j * 0.5) * tau) / 16),
      )
    }
  }
  for (const s of [-1, 1]) {
    const p = face(tx, tz + s * 1.43, -s, 0)
    opening(p, 0, 7.11, 0.19, 7.96, false, true)
    opening(p, 0, 9.64, 0.145, 10.61, false, true)
    const q = face(tx + s * 1.42, tz, 0, s)
    box(tx + s * 1.29, tz, 0.66, 1.39, 9.38, 11.57, granite)
    box(tx + s * 1.44, tz, 0.53, 1.64, 11.44, 11.6, coping)
    tri(q(-0.85, 11.56, 0.24), q(0.85, 11.56, 0.24), q(0, 12.85, 0.24), coping)
    for (const side of [-1, 1])
      quad(
        q(0.85 * side, 11.56, 0.24),
        q(0.85 * side, 11.56, -0.55),
        q(0, 12.85, -0.55),
        q(0, 12.85, 0.24),
        slate,
      )
    for (const side of [-1, 1]) {
      box(tx + s * 1.65, tz + 0.66 * side, 0.13, 0.11, 9.42, 11.51, coping)
      box(tx + s * 1.65, tz + 0.66 * side, 0.18, 0.15, 10.84, 10.99, granite)
    }
    for (let i = 0; i < 16; i++) {
      const o = (k, r, d) => q(r * Math.cos((k * tau) / 16), 10.35 + r * Math.sin((k * tau) / 16), d)
      tri(o(i, 0.45, 0.26), o(i + 1, 0.45, 0.26), q(0, 10.35, 0.26), glass)
      quad(o(i, 0.45, 0.26), o(i + 1, 0.45, 0.26), o(i + 1, 0.58, 0.31), o(i, 0.58, 0.31), coping)
    }
  }
  box(tx, tz, 1.55, 0.62, 14.05, 14.39, iron)
  box(tx + 0.57, tz, 0.036, 0.036, 14.35, 15.24, iron)
  box(tx + 0.57, tz, 0.48, 0.04, 15.11, 15.16, iron)
  lathe(tx + 0.77, tz, 6, [
    [15.05, 0.066],
    [15.21, 0.063, iron],
  ])
  for (let i = -3; i <= 3; i++) box(tx + i * 0.24, tz, 0.095, 0.49, 14.39, 14.6, granite)
  lathe(tx, tz, 8, [
    [14.28, 0.042],
    [17.95, 0.042, coping],
    [18.05, 0.09, ochre],
    [18.16, 0.025, ochre],
  ])
  function flag(y, w, h, rows) {
    function cloth(i, j) {
      const t = i / 10
      return [
        tx - 0.76 * w * t,
        y - (h * j) / rows - 0.26 * t + 0.07 * Math.sin(t * 8),
        tz - 0.65 * w * t + 0.14 * Math.sin(t * 11),
      ]
    }
    for (let i = 0; i < 10; i++)
      for (let j = 0; j < rows; j++) {
        const navy = rows === 1 || (i < 4 && j < 7)
        quad(
          cloth(i, j),
          cloth(i + 1, j),
          cloth(i + 1, j + 1),
          cloth(i, j + 1),
          navy ? 0x244372 : j % 2 ? 0xfff5de : 0xbe3838,
          0.94 + 0.11 * Math.sin(i),
        )
      }
  }
  flag(17.85, 2.24, 1.19, 13)
  flag(16.17, 1.54, 0.87, 1)

  // The timber structures have open sides, contrasting fascias and lead hips.
  // Carry only their feet in walkIndex, never the eaves, rafters or braces.
  function roof(x, z, w, d, y, h, ridge, striped) {
    const section = (f) => rect(x, z, w + (ridge - w) * f, d + (0.18 - d) * f, y + h * f)
    const bands = striped
      ? [
          [0.04, 0xa4b7ae],
          [0.08, vermilion],
          [0.13, 0xa4b7ae],
          [0.39, slate],
          [0.42, 0xa4b7ae],
          [0.47, vermilion],
          [0.5, 0xa4b7ae],
          [0.81, slate],
          [0.84, 0xa4b7ae],
          [0.9, vermilion],
          [0.94, 0xa4b7ae],
          [1, slate],
        ]
      : [[1, slate]]
    let f = 0
    box(x, z, w, d, y - 0.11, y, iron)
    for (const [t, col] of bands) {
      join(section(f), section(t), col)
      f = t
    }
    box(x, z, ridge + 0.17, 0.23, y + h, y + h + 0.08, granite)
    for (const [a, , b] of section(0))
      box(
        a,
        b,
        0.11,
        0.11,
        y - 0.04,
        y + h + 0.06,
        granite,
        false,
        ((ridge - w) * Math.sign(a - x)) / 2,
        ((0.18 - d) * Math.sign(b - z)) / 2,
      )
  }
  function valance(p, w, y) {
    const n = Math.round(w / 0.44),
      b = w / n
    for (let i = 0; i < n; i++) {
      const u = i * b
      quad(p(u, y), p(u + b, y), p(u + b, y + 0.42), p(u, y + 0.42), iron)
      for (const s of [-1, 1]) {
        const a = u + b * 0.5,
          c = a + s * b * 0.37,
          e = a - s * b * 0.37
        quad(
          p(c - 0.035, y + 0.04, 0.016),
          p(c + 0.035, y + 0.04, 0.016),
          p(e + 0.035, y + 0.38, 0.016),
          p(e - 0.035, y + 0.38, 0.016),
          vermilion,
        )
      }
      quad(
        p(u, y, 0.025),
        p(u + 0.036, y, 0.025),
        p(u + 0.036, y + 0.42, 0.025),
        p(u, y + 0.42, 0.025),
        cream,
      )
    }
  }
  function shelter(x, z, w, d, n, m, y = 0) {
    const top = y + 3.38
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= m; j++) {
        if (i !== 0 && i !== n && j !== 0 && j !== m) continue
        const a = x + w * (i / n - 0.5),
          b = z + d * (j / m - 0.5)
        box(a, b, 0.39, 0.39, y, y + 0.72, granite, true)
        box(a, b, 0.45, 0.45, y + 0.72, y + 0.81, coping)
        box(a, b, 0.2, 0.2, y + 0.81, top, cream)
        for (const s of [-1, 1]) {
          if (i + s >= 0 && i + s <= n && (j === 0 || j === m))
            box(a, b, 0.155, 0.12, top - 1, top - 0.36, ochre, false, 0.65 * s)
          if (j + s >= 0 && j + s <= m && (i === 0 || i === n))
            box(a, b, 0.12, 0.155, top - 1, top - 0.36, ochre, false, 0, 0.65 * s)
        }
      }
    for (const s of [-1, 1]) {
      box(x, z + (s * d) / 2, w + 0.22, 0.26, top - 0.49, top - 0.39, cream)
      box(x + (s * w) / 2, z, 0.26, d + 0.22, top - 0.49, top - 0.39, cream)
      valance(face(x + (s * w) / 2, z + s * (d / 2 + 0.045), -s, 0), w, top - 0.39)
      valance(face(x + s * (w / 2 + 0.045), z - (s * d) / 2, 0, s), d, top - 0.39)
    }
    roof(x, z, w + 0.93, d + 0.93, top, 1.88, w - d + 0.51, w > 6)
  }
  shelter(-29, 3.41, 5.17, 4.1, 3, 2)
  shelter(-22.69, -12.91, 7.41, 4.19, 4, 2)
  // Tiny, golden rooftop shelter over the top stair.
  for (const [x, , z] of rect(0.32, 0.11, 1.9, 1.94, 0)) {
    box(x, z, 0.095, 0.095, 7.59, 9.39, ochre)
    box(x, z, 0.24, 0.24, 9.06, 9.36, cream)
  }
  roof(0.32, 0.11, 3, 2.85, 9.4, 1.16, 1.48, false)
  const bx = -27.9,
    bz = -14.9
  for (const [x, , z] of rect(bx, bz, 2.49, 2.67, 0)) {
    box(x, z, 0.52, 0.52, 0, 6.39, cream, true)
    box(x, z, 0.555, 0.555, 3.04, 3.21, ochre)
    for (const s of [-1, 1]) {
      const p = face(x, z + s * 0.27, -s, 0)
      for (const y of [1.28, 4.31])
        quad(p(-0.19, y), p(0, y + 0.39), p(0.19, y), p(0, y - 0.39), vermilion)
    }
  }
  for (const s of [-1, 1])
    for (const h of [2.64, 5.79]) {
      box(bx, bz + s * 1.34, 2.86, 0.14, h - 0.06, h + 0.54, cream)
      box(bx + s * 1.24, bz, 0.14, 3.09, h - 0.06, h + 0.54, cream)
      valance(face(bx + s * 1.23, bz + s * 1.42, -s, 0), 2.46, h)
      valance(face(bx + s * 1.33, bz - s * 1.34, 0, s), 2.68, h)
    }
  // Rust red lozenges in a dark slate mansard.
  join(rect(bx, bz, 4.05, 4.14, 6.35), rect(bx, bz, 2.02, 2.02, 8.08), slate)
  box(bx, bz, 4.05, 4.14, 6.26, 6.35, granite)
  for (const s of [-1, 1]) {
    const p = face(bx, bz, -s, 0),
      a = (u, t) => p(u * (1 - 0.5 * t), 6.35 + 1.73 * t, 2.092 - 1.06 * t)
    for (let i = -2; i <= 2; i++)
      for (const k of [-1, 1]) {
        const x = i * 0.71
        if (Math.abs(x + k * 0.7) > 2) continue
        quad(
          a(x - 0.045, 0.08),
          a(x + 0.045, 0.08),
          a(x + 0.045 + k * 0.7, 0.96),
          a(x - 0.045 + k * 0.7, 0.96),
          vermilion,
        )
      }
    for (const t of [-1, 1])
      box(bx + 2 * t, bz + 2.04 * s, 0.14, 0.14, 6.31, 8.12, granite, false, -t, -s)
    valance(face(bx + s * 1.01, bz + s * 1.018, -s, 0), 2.02, 8.16)
    valance(face(bx + s * 1.018, bz - s * 1.01, 0, s), 2.02, 8.16)
  }
  box(bx, bz, 2.02, 2.02, 8.08, 8.77, cream)
  roof(bx, bz, 2.68, 2.68, 8.77, 1.93, 0.18, false)
  lathe(bx, bz, 8, [
    [10.72, 0.14],
    [10.9, 0.14, iron],
    [11.05, 0.05, iron],
  ])

  // Tilted schist outcrops. Skirts start below the sampled surface; compress
  // the high edge beneath the courtyard, and leave the waterline alone.
  function crag(x, z, w, d, rise) {
    const n = 8,
      outline = []
    for (let i = 0; i < n; i++) {
      const t = (i * tau) / n,
        r = 0.76 + 0.23 * random()
      outline.push([Math.cos(t) * r * w, Math.sin(t) * r * d])
    }
    const ring = (f, h) =>
      outline.map(([u, v]) => {
        const a = x + f * u + h * 0.48,
          b = z + f * v + h * 0.77
        return [a, Math.min(-0.48, grade(a, b) + h * rise + 0.24 * u + (random() - 0.5) * 0.43), b]
      })
    let prev = ring(1, -1.2)
    for (const [f, h] of [
      [1, 0.21],
      [0.91, 0.49],
      [0.93, 0.52],
      [0.53, 0.9],
      [0.19, 1],
    ]) {
      const next = ring(f, h)
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n,
          col = h === 0.52 ? 0xbeb1a0 : schist[(i * 3 + Math.floor(random() * 4)) % 8]
        const light = 0.62 + random() * 0.36
        tri(prev[i], prev[j], next[j], col, light, true)
        tri(prev[i], next[j], next[i], col, light + 0.08, true)
      }
      prev = next
    }
    for (let i = 1; i < n - 1; i++) tri(prev[0], prev[i], prev[i + 1], 0xa69c91, 0.86, true)
  }
  for (let x = -15; x < 10; x += 3.3) {
    crag(x, -7, 4.5, 4.6, 2 + random() * 1.64)
    crag(x - 1.5, -11.7, 4.3, 4.8, 1.5 + random() * 2)
    crag(x, -16, 3.7, 3.7, 1 + random() * 1.31)
  }
  crag(-17, -18, 4, 6, 2.52)
  crag(-19, -21, 5, 5, 2.2)
  crag(-22, -22, 5.3, 5.9, 1.71)
  return { ...m.pack(), walkIndex: Uint32Array.from(walk) }
}
