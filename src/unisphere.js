import earcut from 'earcut'
import { Batch } from './tiles.js'
import { rad } from './geo.js'
import plates from './unisphere.json' with { type: 'json' }

// Summer, jets on. Center and radii from harbor/14-4831-6158: water 99797703,
// Unisphere 5962734582, plaza 57106483. Design dimensions and 48 nozzle pairs:
// https://s-media.nyc.gov/agencies/lpc/lp/1925.pdf (LP-1925)
// Tilt direction, orbital planes and spray estimated from photos, particularly
// commons.wikimedia.org/wiki/File:Unisphere-2_(27835155267).jpg and
// commons.wikimedia.org/wiki/File:Unisphere_in_summer.jpg . No image textures.
const { cos, sin, PI } = Math,
  turn = 2 * PI
const steel = 0xbac6cf,
  edge = 0x39475b,
  lightSteel = 0xe4e8e9,
  iron = 0x354542
const polar = (r, a, h) => [r * cos(a), h, r * sin(a)]
const radius = 18.29,
  axis = 23.5 * rad,
  hub = 24.38

// Prime meridian faces roughly along the Court of Honor towards the east.
// Project original, simplified lon/lat outlines (unisphere.json), not a map
// texture: the ribs should show through the Atlantic and the Indian Ocean.
function earth(lon, lat, r) {
  const a = (lon + 29) * rad,
    b = lat * rad
  const x = r * cos(b) * cos(a),
    y = r * sin(b)
  return [x * cos(axis) + y * sin(axis), hub + y * cos(axis) - x * sin(axis), -r * cos(b) * sin(a)]
}

// Clip in degrees before bending each small patch over the ribs. Triangulating
// an entire continent first would run long chords right through the globe.
function clip(poly, k, bound, sign) {
  const out = []
  let p = poly.at(-1)
  for (const q of poly) {
    const u = (p[k] - bound) * sign,
      v = (q[k] - bound) * sign
    if (u * v < 0) out.push(p.map((x, i) => x + ((q[i] - x) * u) / (u - v)))
    if (v >= 0) out.push(q)
    p = q
  }
  return out
}

export function unisphere() {
  const m = new Batch()
  const V = ([x, y, z], color, light = 1, kind = 0) =>
    m.vertex(13400.8 + x, y, -3611.9 + z, color, light, kind)
  const quad = (row, color, light, kind) => m.quad(...row.map((p) => V(p, color, light, kind)))
  function bridge(a, b, closed = true) {
    for (let j = 0; j < a.length - (closed ? 0 : 1); j++) {
      const k = (j + 1) % a.length
      m.quad(a[j], a[k], b[k], b[j])
    }
  }
  function rib(meridian, n) {
    const steps = meridian ? 21 : 36
    let prev
    for (let i = 0; i <= steps; i++) {
      const lon = meridian ? n : (360 * i) / steps,
        lat = meridian ? (176 * i) / steps - 88 : n
      const width = meridian ? (lat < 0 ? 0.25 : 0.16) : lat === 0 ? 0.4 : 0.21 - lat * 0.0007
      const flange = width / (2 * radius * rad)
      const p = (s, d) =>
        earth(lon + (meridian ? s / cos(lat * rad) : 0), lat + (meridian ? 0 : s), radius - d)
      // Front and deep return. The heavier meridians support the southern plates.
      const next = [
        V(p(-flange, 0), edge),
        V(p(flange, 0), steel),
        V(p(flange, meridian ? 0.36 : 0.22), 0x475966),
      ]
      if (prev) bridge(prev, next, false)
      prev = next
    }
  }
  function plate(points, r) {
    const loop = []
    for (let i = 0; i < points.length; i += 2) loop.push([points[i], points[i + 1]])
    const step = 7.5
    const [lons, lats] = [0, 1].map((k) => loop.map((p) => p[k]))
    const east = Math.max(...lons),
      north = Math.max(...lats)
    const start = (values) => step * Math.floor(Math.min(...values) / step)
    for (let y = start(lats); y < north; y += step) {
      const strip = clip(clip(loop, 1, y, 1), 1, y + step, -1)
      if (!strip.length) continue
      for (let x = start(lons); x < east; x += step) {
        let panel = clip(clip(strip, 0, x, 1), 0, x + step, -1)
        // The entire edge on the pole projects to one point. End with a fan.
        if (y === -90)
          panel = panel.filter(([, lat], i) => lat !== -90 || panel[(i + 1) % panel.length][1] !== -90)
        if (panel.length < 3) continue
        const glint = 0.028 * sin(x * 4 + y * 19)
        const ids = panel.map(([a, b]) => {
          const p = earth(a, b, r),
            light = 0.85 + glint + (0.58 * p[2] - 0.46 * p[0] + p[1] - hub) * 0.012
          return V(p, r > 18.6 ? lightSteel : steel, light)
        })
        for (const i of earcut(panel.flat())) m.indices.push(ids[i])
      }
    }
    // Visible cut edges on raised contours and coastlines.
    for (let i = 0; i < loop.length; i++) {
      const a = loop[i],
        b = loop[(i + 1) % loop.length]
      if (a[1] === -90 && b[1] === -90) continue
      const count = Math.ceil(Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])) / step)
      let prev
      for (let j = 0; j <= count; j++) {
        const p = a.map((v, k) => v + ((b[k] - v) * j) / count)
        const pair = [V(earth(...p, r - 0.23), 0x495360), V(earth(...p, r), edge)]
        if (prev) bridge(prev, pair, false)
        prev = pair
      }
    }
  }
  function orbit(r, bearing, incline) {
    let prev
    const a = bearing * rad,
      b = incline * rad
    for (let i = 0; i <= 72; i++) {
      const t = (turn * i) / 72
      const p = (R, h) => {
        const x = R * cos(t),
          z = R * sin(t) * cos(b) - h * sin(b)
        return [x * cos(a) - z * sin(a), hub + R * sin(t) * sin(b) + h * cos(b), x * sin(a) + z * cos(a)]
      }
      const next = [
        V(p(r - 0.09, 0), edge),
        V(p(r + 0.065, 0.085), lightSteel),
        V(p(r + 0.065, -0.085), 0x485360),
      ]
      if (prev) bridge(prev, next)
      if (i % 6 === 0 && i < 72) quad([p(r, -0.02), p(r, 0.02), p(radius, 0.02), p(radius, -0.02)], edge)
      prev = next
    }
  }
  function sculpture() {
    for (let lon = 0; lon < 360; lon += 10) rib(true, lon)
    for (let lat = -80; lat <= 80; lat += 10) rib(false, lat)
    for (const coast of Object.values(plates.coasts)) plate(coast, 18.46)
    for (const [name, hill] of Object.entries(plates.relief))
      plate(hill, name === 'Himalaya' ? 18.85 : 18.66)
    orbit(21.3, 100, -31)
    orbit(22, 138, 14)
    orbit(22.6, -27, 29)
    // Three splayed arms bear on a narrow tripod shoe in the reflecting pool.
    for (let i = 0; i < 3; i++) {
      const a = (turn * i) / 3
      let prev
      for (const [inner, outer, h, w] of [
        [0, 3, 0.02, 2],
        [0, 3.6, 1.8, 1.8],
        [2.7, 5.3, 3.25, 1.3],
        [6.1, 8.9, 8.35, 0.85],
      ]) {
        const row = [
          [inner, -w],
          [outer, -w],
          [outer, w],
          [inner, w],
        ].map(([u, v], j) =>
          V([u * cos(a) - v * sin(a), h, u * sin(a) + v * cos(a)], steel, [0.44, 0.72, 0.59, 0.36][j]),
        )
        if (prev) bridge(prev, row)
        prev = row
      }
    }
  }

  // A section revolved about a vertical line. Each row specifies
  // [radius,height,tint,material]. The first row need not close at the axis.
  function lathe(x, z, sides, rows) {
    let prev
    for (const [r, y, color, kind] of rows) {
      const row = []
      for (let j = 0; j < sides; j++) {
        const a = (j * turn) / sides
        row.push(
          V([x + r * cos(a), y, z + r * sin(a)], color, r > 30 ? 1 : 0.93 - 0.15 * cos(a + 0.58), kind),
        )
      }
      if (prev) bridge(prev, row)
      prev = row
    }
  }
  let seed = 1964
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  function jet(a, r, h) {
    const [x, , z] = polar(r, a, 0)
    const p = (angle, d, y) => [x + d * cos(angle) + (0.27 * y) / h, y, z + d * sin(angle)]
    let prev
    // Needle-thin start, brighter cooling column and a ragged spray crown.
    for (const [size, y, color] of [
      [0.073, 0.05, 0x46838f],
      [0.063, 0.56, 0x94b2b7],
      [0.11, h * 0.7, 0xd8f6fa],
      [0.42, h * 0.92, 0xf4ffff],
      [0.12, h, 0xffffef],
    ]) {
      const row = [0, 1, 2].map((j) => V(p(a + (j * turn) / 3, size, y), color, [0.88, 1.08, 0.98][j]))
      if (prev) bridge(prev, row)
      prev = row
    }
    for (let j = 0; j < 5; j++) {
      const b = (j * turn) / 5 + a,
        d = 0.5 + 0.47 * random(),
        y = h * (0.52 + 0.3 * random())
      const white = 0xf0ffff
      m.indices.push(
        V(p(b, 0.09, h * 0.99), white),
        V(p(b - 0.13, d, y), 0xadd8e4),
        V(p(b + 0.15, d, y + 0.65), white),
      )
      const v = h * (0.61 + 0.47 * random())
      m.indices.push(
        V(p(b, d, v + 0.19), white),
        V(p(b, d - 0.09, v), white),
        V(p(b, d + 0.05, v - 0.07), white),
      )
      quad(
        [p(b, 0.4, 0.09), p(b + 0.65, 0.51, 0.09), p(b + 0.72, 1.2, 0.083), p(b + 0.19, 0.93, 0.083)],
        j % 2 ? 0x9fdae3 : 0xd4eef0,
      )
    }
  }
  function fountain() {
    // Existing basin is a water annulus at y=0 with an 18 m hole under the globe.
    const center = V([0, 0.05, 0], 0x82bbc9, 1, 3)
    for (let i = 0; i < 96; i++) {
      const p = (j) => V(polar(46.57, (turn * j) / 96, 0.05), 0x82bbc9, 1, 3)
      m.indices.push(center, p(i + 1), p(i))
      jet((i * turn) / 96, i % 2 ? 18.7 : 22.4, (i % 2 ? 5.95 : 8.9) + random() * 0.85)
    }
    lathe(0, 0, 96, [
      [46.54, 0.02, 0x818480],
      [46.54, 0.18, 0x9d9589],
      [46.58, 0.22, 0xe3d6c2],
      [47.21, 0.22, 0xdfceb3],
      [47.27, 0.15, 0xbaa895],
      [47.27, -0.32, 0x968479],
    ])
  }
  // Inner and outer angles in degrees clockwise from east, measured between
  // the paired paths (landcover ways 1263583031–36, 38–39, 67–68 and 70).
  const greens = [
    [-1, 22.7, -7, 23.4],
    [28.4, 52, 27.8, 56.6],
    [60, 73, 62, 71.7],
    [83, 130, 78, 137],
    [137.5, 177, 142, 172],
    [185, 232.5, 177, 236],
    [241.5, 254.5, 243, 252.5],
    [263, 285, 259, 285],
    [291, 312, 290, 319],
    [320, 326, 324, 329],
    [345.5, 352, 342.8, 347],
  ]
  function plaza() {
    // A slight apron up to the coping keeps the wall at seat height while
    // meeting the original pedestrian ways at -0.90 and clearing mapped water.
    const stone = 0xb3a08e,
      granite = 0xd5c6ae,
      brick = 0xb99479
    lathe(0, 0, 96, [
      [47.21, -0.28, stone, -0.75],
      [47.98, -0.34, granite, -0.75],
      [48.2, -0.37, stone, -0.75],
      [51, -0.73, brick, -0.75],
      [54.65, -0.73, 0xc7ab91, -0.75],
      [55, -0.73, granite, -0.75],
      [55.4, -0.73, granite, -0.75],
      [55.65, -0.73, stone, -0.75],
      [61, -0.73, brick, -0.75],
      [62.85, -0.73, granite, -0.75],
      [63.55, -0.77, stone, -0.75],
      [90, -0.83, 0xc5b8a7, -0.75],
      [93, -1.58, stone, -0.75],
    ])
    for (let i = 0; i < 96; i++) {
      const a = (turn * i) / 96,
        d = i % 4 ? 0.00053 : 0.0026
      const p = (r, b) => polar(r, a + b, -0.715)
      quad([p(51, -d), p(51, d), p(62.7, d), p(62.7, -d)], i % 4 ? 0x978675 : granite)
    }
    for (const [l, r, L, R] of greens) {
      const n = Math.ceil((r - l) / 5)
      let prev
      for (let i = 0; i <= n; i++) {
        const a = rad * (l + ((r - l) * i) / n),
          b = rad * (L + ((R - L) * i) / n)
        const row = [
          V(polar(63, a, -0.73), 0xcdc5ab, 1, 8),
          V(polar(63.5, a, -0.63), 0xffedcd, 1, 8),
          V(polar(64, a, -0.7), 0x719347, 1, 8),
          V(polar(90, b, -0.73), 0x95b952, 1, 8),
          V(polar(93, b, -1.51), 0x9abc59, 1, 8),
        ]
        if (prev) bridge(prev, row, false)
        prev = row
      }
    }
  }

  // Axis-aligned in the local radial/tangential frame of each furniture bay.
  function bay(a, r) {
    const c = cos(a),
      s = sin(a)
    return (u, v, w, d, lo, hi, color) => {
      const ring = (y) =>
        [
          [-w, -d],
          [w, -d],
          [w, d],
          [-w, d],
        ].map(([i, j], k) =>
          V(
            [(r + u + i) * c - (v + j) * s, y, (r + u + i) * s + (v + j) * c],
            color,
            [0.82, 0.66, 0.85, 1.02][k],
          ),
        )
      const top = ring(hi)
      bridge(top, ring(lo))
      m.quad(...top)
    }
  }
  function bench(a) {
    const plank = bay(a, 61.95)
    for (const v of [-0.79, 0.79]) {
      plank(0, v, 0.23, 0.045, -0.74, -0.29, iron)
      plank(0.23, v, 0.043, 0.045, -0.36, 0.16, iron)
      plank(0, v, 0.24, 0.045, -0.15, -0.1, iron)
    }
    for (let i = -1; i <= 1; i++) plank(i * 0.17, 0, 0.077, 1.08, -0.315, -0.26, 0xbc7845)
    for (const h of [-0.05, 0.085]) plank(0.17, 0, 0.04, 1.08, h, h + 0.12, 0xab6636)
  }
  function lantern(a, bin) {
    const [x, , z] = polar(62.12, a, 0)
    lathe(x, z, 5, [
      [0.22, -0.74, iron],
      [0.17, -0.12, iron],
      [0.076, 0.02, iron],
      [0.06, 3.94, iron],
      [0.23, 4.03, iron],
      [0.24, 4.13, iron],
    ])
    lathe(x, z, 6, [
      [0.15, 4.12, 0xffedc0, 9],
      [0.32, 4.4, 0xfff8e4, 9],
      [0.21, 4.65, 0xfffbe5, 9],
      [0.025, 4.73, 0xf8f4df, 9],
    ])
    if (bin) {
      const [u, , v] = polar(61.9, a + 0.023, 0)
      lathe(u, v, 6, [
        [0.29, -0.74, iron],
        [0.33, 0.12, 0x3a6253],
        [0.36, 0.19, 0x244738],
        [0.22, 0.22, 0x627564],
        [0.21, 0.12, iron],
        [0.01, 0.12, 0x1e2c29],
      ])
    }
  }
  function foliage(x, y, z, r, h, n, tint) {
    const top = V([x + 0.21 * r, y + h, z + 0.08 * r], tint, 1.19),
      bottom = V([x - 0.14 * r, y - 0.68 * h, z + 0.2 * r], tint, 0.47)
    const row = []
    for (let i = 0; i < n; i++) {
      const a = (turn * i) / n + x,
        d = r * (0.9 + 0.22 * random())
      row.push(
        V(
          [x + d * cos(a), y + h * (random() - 0.5) * 0.79, z + d * sin(a)],
          tint,
          0.89 - 0.19 * cos(a + 0.65),
        ),
      )
    }
    for (let i = 0; i < n; i++) {
      const a = row[i],
        b = row[(i + 1) % n]
      m.indices.push(bottom, a, b)
      if (i % 2) {
        const dir = ((i + 0.44) * turn) / n + x
        const shoulder = V(
          [x + 0.86 * r * cos(dir), y + 0.54 * h, z + 0.78 * r * sin(dir)],
          tint,
          1.08 - 0.14 * cos(dir + 0.8),
        )
        m.indices.push(shoulder, b, a, top, b, shoulder, top, shoulder, a)
      } else m.indices.push(top, b, a)
    }
  }
  function tree(a, r) {
    const [x, , z] = polar(r, a, 0),
      h = 10 + 8 * random(),
      bark = 0x685646
    lathe(x, z, 4, [
      [0.49, -0.86, bark],
      [0.3, 0.25, bark],
      [0.2, h * 0.51, bark],
    ])
    // Cap below walkSurface's ceiling so a trunk has a solid footprint.
    quad(
      [
        [x - 0.21, 0.24, z],
        [x, 0.24, z - 0.21],
        [x + 0.21, 0.24, z],
        [x, 0.24, z + 0.21],
      ],
      bark,
    )
    const tint = [0x598535, 0x78983c, 0x527839, 0x728f40][Math.floor(random() * 4)]
    foliage(x, h * 0.74, z, h * 0.31, h * 0.37, 7, tint)
    for (let i = 0; i < 3; i++) {
      const dir = (i * turn) / 3 + a
      const u = x + h * 0.21 * cos(dir),
        v = z + h * 0.21 * sin(dir),
        y = h * (0.48 + 0.18 * random())
      quad(
        [
          [x - 0.14, h * 0.26, z],
          [x + 0.14, h * 0.26, z],
          [u + 0.09, y, v],
          [u - 0.09, y, v],
        ],
        bark,
      )
      quad(
        [
          [x, h * 0.26, z - 0.14],
          [x, h * 0.26, z + 0.14],
          [u, y, v + 0.09],
          [u, y, v - 0.09],
        ],
        bark,
      )
      foliage(u, y, v, h * 0.23, h * 0.27, 5, tint)
    }
  }
  function gardens() {
    // Furniture and planting illustrate the restored landscape; not an inventory.
    for (const [l, r, L, R] of greens) {
      const mid = (l + r) * 0.5
      const wide = r - l >= 10
      lantern(mid * rad, wide)
      if (wide) for (const sign of [-1, 1]) bench((mid + sign * 3.2) * rad)
      const count = Math.max(1, Math.floor((r - l) / 8.5))
      for (let i = 0; i < count; i++) {
        const t = (i + 0.5) / count,
          a = (l + (r - l) * t) * rad,
          b = (L + (R - L) * t) * rad
        tree(a * 0.82 + b * 0.18, 67 + random() * 3)
        tree(a * 0.21 + b * 0.79, 80.5 + random() * 5)
        if (wide)
          for (let j = -1; j <= 1; j++) {
            const [x, , z] = polar(65, a + j * 0.022, 0)
            foliage(x, -0.08, z, 1.31, 0.88, 5, j === 0 ? 0x637c32 : 0x41703b)
          }
      }
    }
  }
  sculpture()
  fountain()
  plaza()
  gardens()
  return m.pack()
}
