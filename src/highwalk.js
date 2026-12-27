import { Batch } from './tiles.js'

// High Bridge, Old Croton Aqueduct. Along (u) and across (v), in metres
// from the fork on Manhattan. Harbor 14-4827-6152: 602515300, 3937671612,
// 10166527442. Heights compressed to meet the city's level park paths.
// Span and finish references: NYC DOT 2014 Bridges & Tunnels report p.115,
// NYC DDC 2015 rehabilitation and Li/Saltzman project photographs.
const x0 = 6115.91,
  z0 = -14314.67,
  c = 0.992572294,
  s = 0.121656244

export function highwalkClearing(x, z) {
  const u = (x - x0) * c + (z - z0) * s,
    v = (z - z0) * c - (x - x0) * s
  return u > -25 && u < 376 && v > -6 && v < (u < -16 ? 17 : 6)
}

const grade = (u) => {
  if (u < 65) return 7.8 + ((u + 18) * 13.2) / 83
  if (u <= 292) return 21
  if (u <= 347) return 21 - ((u - 292) * 10) / 55
  return 11 - ((u - 347) * 11.8) / 28
}
const granite = 0xa49d91,
  trim = 0xd6c8ac,
  ashlar = 0xbfb5a5,
  shadow = 0x70655c,
  steel = 0xb0c8ce,
  web = 0x6e8f9c,
  iron = 0x242831,
  brass = 0xc19758,
  lamp = 0xffedbd

export function highwalk() {
  const m = new Batch()
  // Vertices are [along, across, height] with optional paving UVs in detail.
  function face(points, color, light = 1, kind = 0) {
    const ids = points.map(([u, v, y, a = 0, b = light]) =>
      m.vertex(x0 + u * c - v * s, y, z0 + u * s + v * c, color, b, kind, a),
    )
    for (let i = 2; i < ids.length; i++) m.indices.push(ids[0], ids[i - 1], ids[i])
  }
  function join(lo, hi, color, kind = 0) {
    for (let i = 0; i < lo.length; i++) {
      const j = (i + 1) % lo.length
      face([lo[i], lo[j], hi[j], hi[i]], color, 0.87 + 0.16 * Math.sin(i), kind)
    }
  }
  function box(a, b, l, r, y, h, color, skew = 0) {
    const ring = (z) => [
      [a + skew * l, l, z],
      [b + skew * l, l, z],
      [b + skew * r, r, z],
      [a + skew * r, r, z],
    ]
    join(ring(y), ring(h), color)
    face(ring(h), color, 1.05)
  }
  function band(a, b, l, r, low, high, color, bottom = false) {
    const line = (v, h) => [
      [a, v, grade(a) + h],
      [b, v, grade(b) + h],
    ]
    face([...line(l, high), ...line(r, high).reverse()], color)
    face([...line(r, low), ...line(r, high).reverse()], color, 0.92)
    face([...line(l, low), ...line(l, high).reverse()], color, 0.76)
    if (bottom) face([...line(r, low), ...line(l, low).reverse()], color, 0.52)
  }
  const sides = [-1, 1]
  // Alternate diagonal courses through the existing paving shader. Local
  // brick coordinates keep mortar off the mapped world-grid axes.
  const cuts = [-18, 8, 65, 148, 292, 347, 375]
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1],
      b = cuts[i]
    for (let j = 0; j < 12; j++) {
      const point = (u, k) => {
        const v = (k - 6) * 0.4,
          t = j % 2 ? -v : v
        return [u, v, grade(u), 4.125 * (u + t), 8.25 * (u - t)]
      }
      face(
        [point(a, j), point(a, j + 1), point(b, j + 1), point(b, j)],
        a >= 8 && b <= 148 ? 0xc68068 : 0xaa8073,
        1,
        -2,
      )
    }
    band(a, b, -2.88, 2.88, -0.42, -0.03, shadow, true)
    for (const d of sides) {
      band(a, b, d * 2.4, d * 2.96, -0.32, 0.02, trim)
      band(a, b, d * 2.48, d * 2.6, 0.02, 0.13, iron)
      band(a, b, d * 2.44, d * 2.61, 0.99, 1.08, iron)
      band(a, b, d * 2.75, d * 2.79, 2.55, 2.59, web)
      const count = Math.ceil((b - a) / 2.7)
      for (let k = 0; k <= count; k++) {
        if (i > 1 && !k) continue
        const u = a + ((b - a) * k) / count,
          v = 2.54 * d,
          y = grade(u)
        // Thin edge-on blades; keep views of the river through both fences.
        face(
          [
            [u - 0.03, d * 2.77, y],
            [u + 0.03, d * 2.77, y],
            [u + 0.03, d * 2.77, y + 2.64],
            [u - 0.03, d * 2.77, y + 2.64],
          ],
          web,
        )
        face(
          [
            [u, v - 0.06, y],
            [u, v + 0.06, y],
            [u, v + 0.06, y + 1.16],
            [u, v - 0.06, y + 1.16],
          ],
          iron,
        )
        // Ball finial over each rail division and a return on the taller post.
        const cap = [
          [u - 0.09, v, y + 1.22],
          [u, v - 0.09, y + 1.22],
          [u + 0.09, v, y + 1.22],
          [u, v + 0.09, y + 1.22],
        ]
        for (let j = 0; j < 4; j++) {
          const p = cap[j],
            q = cap[(j + 1) % 4]
          face([p, q, [u, v, y + 1.33]], iron, 1.24)
          face([p, q, [u, v, y + 1.12]], iron, 0.88)
        }
        face(
          [
            [u, d * 2.74, y],
            [u, d * 2.8, y],
            [u, d * 2.8, y + 2.64],
            [u, d * 2.74, y + 2.64],
          ],
          web,
          0.84,
        )
        if (!k) continue
        for (let n = 0; n < 12; n++) {
          const p = u - (n * (b - a)) / (12 * count),
            t = grade(p),
            w = n ? 0.019 : 0.064
          face(
            [
              [p - w, v, t + 0.1],
              [p + w, v, t + 0.1],
              [p + w, v, t + 1.04],
              [p - w, v, t + 1.04],
            ],
            iron,
          )
        }
      }
    }
  }
  const circle = (u, v, y, r, n) =>
    Array.from({ length: n }, (_, i) => {
      const t = (2 * Math.PI * i) / n
      return [u + r * Math.cos(t), v + r * Math.sin(t), y]
    })
  // Nine bronze inserts. Original compass motifs rather than reproductions
  // of the historical medallions; all flush on the sloping deck.
  for (let u = 2; u <= 362; u += 45) {
    const disc = (r, dy) => circle(u, 0, 0, r, 16).map(([p, v]) => [p, v, grade(p) + dy])
    face(disc(0.46, 0.009), brass)
    face(disc(0.4, 0.014), 0x655440)
    const outer = disc(0.36, 0.02),
      inner = disc(0.14, 0.02)
    for (let i = 0; i < 16; i += 2)
      face([[u, 0, grade(u) + 0.02], inner[(i + 15) % 16], outer[i], inner[i + 1]], brass)
  }
  for (const d of sides) {
    for (let u = d > 0 ? -9 : 2; u < 371; u += 22) {
      const v = 2.37 * d,
        y = grade(u)
      const ring = (h, r) => circle(u, v, y + h, r, 6)
      box(u - 0.14, u + 0.14, v - 0.14, v + 0.14, y - 0.05, y + 0.55, iron)
      join(ring(0.55, 0.083), ring(3.2, 0.06), iron)
      join(ring(3.16, 0.06), ring(3.29, 0.15), iron)
      join(ring(3.29, 0.15), ring(3.68, 0.24), lamp, 9)
      join(ring(3.68, 0.28), ring(3.85, 0.05), iron)
      face(ring(3.85, 0.05), brass)
      const lo = ring(3.28, 0.159),
        hi = ring(3.69, 0.25)
      for (let i = 0; i < 6; i++) {
        const t = (i * Math.PI) / 3
        const edge = ([a, b, h], w) => [a + w * Math.sin(t), b - w * Math.cos(t), h]
        face([edge(lo[i], -0.012), edge(hi[i], -0.012), edge(hi[i], 0.012), edge(lo[i], 0.012)], iron)
      }
      join(ring(0.5, 0.148), ring(0.63, 0.092), iron)
      join(ring(2.93, 0.08), ring(3.02, 0.08), brass)
    }
  }
  for (const u of [84, 130, 176, 237, 280]) {
    const v = u % 3 ? 1.98 : -1.98
    for (const d of sides) {
      const a = u + d * 0.76
      box(a - 0.052, a + 0.052, v - 0.25, v + 0.25, 21, 21.44, iron)
      box(
        a - 0.05,
        a + 0.05,
        v + Math.sign(v) * 0.22 - 0.04,
        v + Math.sign(v) * 0.22 + 0.04,
        21.44,
        21.98,
        iron,
      )
    }
    for (let j = -1; j <= 1; j++) {
      const w = v + j * 0.17
      box(u - 1, u + 1, w - 0.077, w + 0.077, 21.44, 21.51, 0x915539)
      const back = v + Math.sign(v) * 0.22,
        h = 21.78 + j * 0.15
      box(u - 1, u + 1, back - 0.034, back + 0.034, h, h + 0.12, 0xa66745)
    }
  }

  // Manhattan: fold the climb into the narrow park strip between the gate
  // house and the elevated ramps. Reach the tiled path on its south arm.
  box(-25, -21, -2.2, 3, -1.8, -0.8, ashlar)
  box(-21, -18, -2.7, 3, -1.8, 7.8, ashlar)
  box(-24.2, -18, 13, 16, -1.8, 3.5, ashlar)
  for (let i = 0; i < 25; i++) {
    const v = 3 + 0.4 * i
    box(-24.2, -21, v, v + 0.4, -1.8, -0.8 + 0.172 * (i + 1), i % 2 ? ashlar : trim)
    box(-21, -18, v, v + 0.4, -1.8, 7.8 - 0.172 * (i + 1), i % 2 ? ashlar : trim)
  }
  for (const [u, h, k] of [
    [-24.12, -0.8, 3.5],
    [-20.99, 7.8, 3.5],
    [-18.1, 7.8, 3.5],
  ]) {
    const rail = (v, y) => [
      [u - 0.06, v, y + 1.02],
      [u + 0.06, v, y + 1.02],
    ]
    face([...rail(3, h), ...rail(13, k).reverse()], iron)
    face(
      [
        [u, 3, h + 0.92],
        [u, 13, k + 0.92],
        [u, 13, k + 1.02],
        [u, 3, h + 1.02],
      ],
      iron,
    )
    for (let i = 0; i <= 25; i++) {
      const v = 3 + 0.4 * i,
        y = h + ((k - h) * i) / 25
      face(
        [
          [u, v - 0.03, y - 0.15],
          [u, v + 0.03, y - 0.15],
          [u, v + 0.03, y + 1],
          [u, v - 0.03, y + 1],
        ],
        iron,
      )
    }
  }
  box(-24.2, -18, 15.7, 16, 3.5, 4.52, granite)
  box(-21, -18, -2.7, -2.4, 7.8, 8.82, granite)
  box(-21, -20.82, -2.4, 3, 7.8, 8.82, granite)
  for (const u of [-24.12, -18.1]) box(u - 0.08, u + 0.08, 13, 15.7, 3.5, 4.52, granite)
  // Only the paving, furniture and parapets are walking surfaces. Leave
  // out the vaults, exposed pipes and support flanges below the path.
  const walkIndex = new Uint32Array(m.indices)

  // The original west opening and nine survivors to the east. The city's
  // schematic street widths leave only narrow medians below some piers;
  // neck those bases in and skew the stems to follow the mapped lanes.
  function arch(a, b, rise, depth = 3) {
    const at = (i, v, r = 0) => {
      const t = (Math.PI * i) / 16,
        u = (a + b) / 2 - ((b - a) / 2 + r) * Math.cos(t)
      return [u, v, grade(u) - depth - rise + (rise + r) * Math.sin(t)]
    }
    for (let i = 0; i < 16; i++) {
      face([at(i, -2.64), at(i, 2.64), at(i + 1, 2.64), at(i + 1, -2.64)], shadow, 0.89)
      for (const d of sides) {
        const v = 2.64 * d,
          w = 2.69 * d
        const top = ([u]) => [u, v, grade(u) - 0.35]
        const p = at(i, v),
          q = at(i + 1, v)
        face([p, q, top(q), top(p)], granite, d > 0 ? 0.97 : 0.81)
        face(
          [at(i, w), at(i + 1, w), at(i + 1, w, 0.61), at(i, w, 0.61)],
          i % 2 ? trim : ashlar,
          d > 0 ? 1 : 0.85,
        )
      }
    }
    for (const d of sides) {
      if (depth >= 3) band(a, b, d * 2.63, d * 2.85, -2.19, -1.97, trim)
      band(a, b, d * 2.63, d * 2.8, -0.93, -0.36, ashlar)
    }
  }
  // The parkway is already raised 1.5 m so use a shallower west vault.
  arch(-18, 8, 0.92, 0.94)
  box(8, 9.5, -4.2, 4.2, -2, 6.9, granite)
  box(8, 9.5, -4.35, 4.35, 6.9, 7.35, trim)
  band(8, 9.5, -3.8, 3.8, -5, -0.4, ashlar)
  box(141, 155, -7.2, 7.2, -2, 1.3, granite)
  box(141.5, 154.5, -6.5, 6.5, 1.3, 2.3, trim)
  box(141.75, 154.25, -5.8, 5.8, 2.3, 2.9, shadow)
  box(141.9, 154.1, -4.3, 4.3, 2.9, 20.5, granite)
  box(141.5, 154.5, -4.68, 4.68, 9, 9.45, ashlar)
  box(141, 155, -4.67, 4.67, 18.6, 19.05, trim)
  box(141, 155, -4.67, 4.67, 20.35, 20.9, trim)
  for (const d of sides) {
    for (const u of [143.25, 152.75]) {
      box(u - 1.05, u + 1.05, d * 4.25, d * 4.61, 2.91, 20.3, ashlar)
      for (let j = 0; j < 12; j++) {
        const y = 3.05 + j * 1.29
        box(u - 1.08, u + 1.08, d * 4.54, d * 4.64, y, y + 0.083, granite)
      }
    }
  }
  const piers = [
    // station, base half-width, skew, transverse limits
    [184, 2.3, -0.22],
    [207, 2, -0.24],
    [225, 2],
    [240, 1.95],
    [259.55, 0.19, -0.04, -5.8, -2.3],
    [291.88, 1.23, -0.16],
    [310.96, 0.24, -0.175],
    [326.49, 0.39, -0.31],
    [347, 2],
  ]
  let start = 154.1
  for (const [u, w, k = 0, l = -3.25, r = 3.25] of piers) {
    const h = grade(u),
      spring = Math.min(h - 4.45, 9)
    arch(start, u - 2, h - 3 - spring)
    box(u - w, u + w, l, r, -2, spring - 1, granite, k)
    box(u - 2, u + 2, Math.min(l, -3.2), 3.2, spring - 1, spring, ashlar)
    box(u - 2.26, u + 2.26, -3.36, 3.36, spring, spring + 0.32, trim)
    band(u - 2, u + 2, -2.76, 2.76, spring - h - 0.16, -0.39, granite)
    for (const d of sides) {
      // Narrow raised pilasters and stepped cornice on the skyline.
      band(u - 0.46, u + 0.46, d * 2.71, d * 2.94, spring - h + 0.15, -0.4, ashlar)
      band(u - 0.69, u + 0.69, d * 2.68, d * 3.15, -1.08, -0.88, trim)
      band(u - 0.78, u + 0.78, d * 2.7, d * 3.24, -0.62, -0.39, trim)
      const p = (a, y) => [u + a, 3.08 * d, y]
      face(
        [
          p(-0.19, spring + 0.32),
          p(0.19, spring + 0.32),
          p(0.19, spring + 0.48),
          p(-0.19, spring + 0.48),
        ],
        lamp,
        1,
        9,
      )
    }
    band(u - 2.28, u + 2.28, -3, 3, -2.19, -1.97, trim)
    band(u - 2.1, u + 2.1, -2.95, 2.95, -0.92, -0.41, ashlar)
    start = u + 2
  }
  for (const d of sides) {
    const slope = (u, y) => [u, 2.86 * d, y]
    face([slope(349, -1.8), slope(375, -1.8), slope(375, -0.9), slope(349, grade(349) - 0.26)], granite)
  }

  // 1928 replacement: a three-hinged steel span under the old water main.
  // Bias the crown eastward slightly for the climb from the west landing.
  const archY = (u) => 16 - 12 * ((u - 83) / (u < 83 ? 73.5 : 59)) ** 2
  const stations = [9.5, ...Array.from({ length: 21 }, (_, i) => 17 + 6 * i), 142]
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1],
      b = stations[i]
    const pipe = (u) =>
      Array.from({ length: 10 }, (_, i) => {
        const t = (i * Math.PI) / 5
        return [u, 1.14 * Math.cos(t), grade(u) - 1.53 + 1.14 * Math.sin(t)]
      })
    join(pipe(a), pipe(b), 0x576568)
    band(a, b, -2.7, 2.7, -0.79, -0.37, web)
    for (const d of sides) {
      const v = 2.45 * d,
        t = 1.92 * d
      const row = (w, h) => [
        [a, w, archY(a) + h],
        [b, w, archY(b) + h],
      ]
      face([...row(v, 0), ...row(v, 1.45).reverse()], steel)
      face([...row(t, 0), ...row(t, 1.45).reverse()], web)
      for (const h of [0, 1.45])
        face([...row(v + 0.12 * d, h), ...row(t - 0.12 * d, h).reverse()], steel, 0.84)
      const base = archY(a) + 1.4,
        top = grade(a) - 0.78
      box(a - 0.26, a + 0.26, v - 0.25, v + 0.25, base, top, steel)
      box(a - 0.35, a + 0.35, v - 0.29, v + 0.29, top - 0.5, top, web)
      // Alternating perforated lattice plates in each spandrel column.
      const n = Math.ceil((top - base) / 1.18)
      for (let j = 0; j < n; j++) {
        const y = base + ((top - base) * j) / n,
          Y = base + ((top - base) * (j + 1)) / n,
          w = v + d * 0.26,
          dx = j % 2 ? -0.2 : 0.2
        face(
          [
            [a - dx, w, y + 0.1],
            [a + dx, w, (y + Y) / 2],
            [a - dx, w, Y - 0.1],
          ],
          iron,
        )
      }
      const light = (p, h) => [a + p, v + d * 0.022, archY(a + p) + h]
      face(
        [light(-0.16, 0.48), light(0.16, 0.48), light(0.16, 0.77), light(-0.16, 0.77)],
        0xd7faff,
        1,
        9,
      )
      const brace = (u, w) => [u, w, archY(u) + 0.41]
      face([brace(a - 0.18, t), brace(a + 0.18, t), brace(b + 0.18, -t), brace(b - 0.18, -t)], web)
    }
    box(a - 0.18, a + 0.18, -2, 2, archY(a) + 0.49, archY(a) + 0.79, steel)
  }
  return { ...m.pack(), walkIndex }
}
