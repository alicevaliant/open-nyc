import earcut from 'earcut'
import { Batch } from './tiles.js'
import { rad } from './geo.js'
import map from './maria.json' with { type: 'json' }

// Metres east and south of the plaza, © OpenStreetMap contributors (scripts/maria.py).
// The street grid and the sports plan run at a different angle from the two diagonals.
// Form and material references (not textures): bklyner.com/maria-hernandez-renovation/
// and forgotten-ny.com/2025/05/maria-hernandez-park/. Summer, pre-playground rebuild.
const street = (u, v) => [0.8 * u - 0.6 * v, 0.6 * u + 0.8 * v]
const frame = ([x, z], angle) => {
  const c = Math.cos(angle),
    s = Math.sin(angle)
  return (u, v) => [x + u * c - v * s, z + u * s + v * c]
}
const mix = ([x, z], [u, v], t) => [x + (u - x) * t, z + (v - z) * t]
const tau = Math.PI * 2
const circle = ([x, z], r, n) =>
  Array.from({ length: n }, (_, i) => [x + r * Math.cos((i * tau) / n), z + r * Math.sin((i * tau) / n)])
const iron = 0x29393a,
  stone = 0xc7bbab,
  brass = 0xd7a65b,
  white = 0xf5f1dc,
  brick = 0xa95e47
const metal = 0xabbab9,
  black = 0x273031,
  moss = 0x415647

export function maria() {
  const m = new Batch()
  const vertex = ([x, z], h, color, light = 1, kind = 0) =>
    m.vertex(6753 + x, h - 0.8, 1200 + z, color, light, kind)
  function fill(points, h, color, kind = 0) {
    const ids = points.map((p) => vertex(p, h, color, 1, kind))
    for (const i of earcut(points.flat())) m.indices.push(ids[i])
  }
  function face(a, b, lo, hi, color, light = 1, kind = 0) {
    m.quad(
      vertex(a, lo, color, light, kind),
      vertex(b, lo, color, light, kind),
      vertex(b, hi, color, light, kind),
      vertex(a, hi, color, light, kind),
    )
  }
  function span(a, b, w) {
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      d = (0.5 * w) / Math.hypot(dx, dz)
    const x = dz * d,
      z = -dx * d
    return [
      [a[0] + x, a[1] + z],
      [a[0] - x, a[1] - z],
      [b[0] - x, b[1] - z],
      [b[0] + x, b[1] + z],
    ]
  }
  function beam(a, b, w, lo, hi, color, kind = 0) {
    const pts = span(a, b, w)
    m.quad(...pts.map((p) => vertex(p, hi, color, 1.04, kind)))
    for (let i = 0; i < 4; i++)
      face(pts[i], pts[(i + 1) % 4], lo, hi, color, [0.83, 0.98, 0.91, 0.76][i], kind)
  }
  const post = ([x, z], w, lo, hi, color, kind) =>
    beam([x - w / 2, z], [x + w / 2, z], w, lo, hi, color, kind)
  const line = (a, b, w, h, color, kind) =>
    m.quad(...span(a, b, w).map((p) => vertex(p, h, color, 1, kind)))
  // A narrow tilted ribbon, e.g. on a roof seam or a swing frame.
  function strut([x, z], [u, v], w, bottom, top, color) {
    const s = Math.abs(v - z) > Math.abs(x - u) ? w / 2 : 0,
      t = s ? 0 : w / 2
    m.quad(
      vertex([x - s, z - t], bottom, color),
      vertex([x + s, z + t], bottom, color),
      vertex([u + s, v + t], top, color),
      vertex([u - s, v - t], top, color),
    )
  }
  function ring(p, r, w, h, color, n = 32, skip = 0) {
    const a = circle(p, r - w / 2, n),
      b = circle(p, r + w / 2, n)
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      if (skip && i % skip === 0) continue
      m.quad(...[a[i], a[j], b[j], b[i]].map((q) => vertex(q, h, color)))
    }
  }
  function path(points, w, h, color, closed = false) {
    // Share mitered corners, including the last one around the loop.
    const edges = points.slice(1).map((p, i) => span(points[i], p, w))
    const end = edges.length - 1
    const pairs = points.map((p, i) => {
      const a = edges[i - 1] || (closed && edges[end]),
        b = edges[i] || (closed && edges[0])
      if (!a) return [b[0], b[1]]
      if (!b) return [a[3], a[2]]
      return [mix(a[3], b[0], 0.5), mix(a[2], b[1], 0.5)]
    })
    for (let i = 1; i < pairs.length; i++) {
      const [a, b] = pairs[i - 1],
        [c, d] = pairs[i]
      m.quad(...[a, b, d, c].map((p) => vertex(p, h, color, 1, -1)))
      for (const [u, v] of [
        [a, c],
        [b, d],
      ])
        line(u, v, 0.16, h + 0.008, stone)
    }
  }
  // Signwriter's strokes on a 3×3 grid, numbered left to right from the top.
  function plaque(gate) {
    const strokes = {
      M: '60428',
      A: '6028 35',
      R: '602548',
      I: '17',
      H: '06 28 35',
      E: '2068 35',
      N: '6082',
      D: '601576',
      Z: '0268',
    }
    for (const [word, height] of [
      ['MARIA', 1.62],
      ['HERNANDEZ', 1.32],
    ]) {
      for (let i = 0; i < word.length; i++) {
        const left = 4.65 + (i - word.length / 2) * 0.19 + 0.035
        const point = (k) => [left + (k % 3) * 0.06, height - Math.floor(k / 3) * 0.097]
        for (const stroke of strokes[word[i]].split(' ')) {
          for (let j = 1; j < stroke.length; j++) {
            const strip = span(point(stroke[j - 1]), point(stroke[j]), 0.029)
            m.quad(...strip.map(([v, h]) => vertex(gate(0.93, v), h, white)))
          }
        }
      }
    }
  }
  function grounds() {
    fill(map.park, -0.072, 0x89a658, 8)
    path(map.loop, 4.8, -0.048, 0xbda993, true)
    path(map.arc, 2.8, -0.045, 0xb9a89a)
    for (const [i, spoke] of map.spokes.entries()) {
      const a = spoke[0],
        b = spoke.at(-1)
      path([mix(a, spoke[1], 0.045), ...spoke.slice(1)], 5.7, -0.022, i === 0 ? 0x9d9991 : 0xb5b0a6)
      // Paired stone posts and painted panel flank each corner opening.
      const gate = frame(mix(a, b, 0.092), Math.atan2(b[1] - a[1], b[0] - a[0]))
      for (const s of [-1, 1]) {
        const p = gate(0, 3.18 * s)
        post(p, 0.6, -0.1, 1, 0x927d69)
        post(p, 0.74, 1, 1.14, stone)
      }
      for (const v of [3.8, 5.5]) post(gate(1, v), 0.09, -0.12, 1.8, iron)
      beam(gate(1, 3.65), gate(1, 5.65), 0.11, 0.94, 1.76, 0x2b574b)
      plaque(gate)
    }
    for (const bed of map.beds) fill(bed, 0.016, 0x627a44, 8)
    const center = [0.88, -0.52]
    fill(circle(center, 23, 56), 0.01, 0xb8b2a9, -1)
    ring(center, 22, 0.21, 0.023, 0x83756c, 64)
    // Pale square setts across the darker outer plaza.
    for (let k = 0; k < 6; k++) {
      const n = 47 + 8 * k
      for (let j = 0; j < n; j++) {
        const q = frame(center, ((j + 0.5 * (k % 2)) * tau) / n),
          r = 11.5 + k * 1.8
        line(q(r - 0.19, 0), q(r + 0.19, 0), 0.38, 0.026, (k + j) % 3 ? 0xd7cdbf : 0x968e88)
      }
    }
    // Interrupted bands in the labyrinth. An original geometric rosette in place
    // of the mosaic artwork; alternate radial joints in the two outer courses.
    fill(circle(center, 9.3, 56), 0.025, 0xddd1bb, -1)
    for (let i = 0; i < 8; i++) ring(center, 3.1 + i * 0.83, 0.15, 0.045, 0x9a7e6b, 48, i % 2 ? 12 : 16)
    for (let k = 0; k < 2; k++) {
      const r = 9.35 + k * 0.58
      ring(center, r, 0.55, 0.041, k ? 0xa98c77 : 0xa27961, 56)
      for (let i = 0; i < 56; i++) {
        const q = frame(center, ((i + 0.5 * k) * tau) / 56)
        line(q(r - 0.26, 0), q(r + 0.26, 0), 0.05, 0.053, stone)
      }
    }
    fill(circle(center, 2.6, 24), 0.035, 0x367769)
    for (let i = 0; i < 16; i++) {
      const q = frame(center, (tau * i) / 16)
      fill(
        [q(0.2, 0), q(1.4, -0.24), q(i % 2 ? 1.88 : 2.5, 0), q(1.4, 0.24)],
        0.048,
        i % 2 ? brass : white,
      )
    }
    // Two shallow steps up onto the performance platform opposite the flagstaff.
    for (let k = 0; k < 2; k++)
      beam(
        street(-5 + k * 0.38, -19),
        street(5 - k * 0.38, -19),
        7 - k * 0.8,
        0.01 + k * 0.17,
        0.18 + k * 0.17,
        k ? stone : 0xa0907f,
      )
    for (let k = 0; k < 6; k++)
      line(street(-4.55, -16.2 - k * 0.42), street(4.55, -16.2 - k * 0.42), 0.09, 0.36, 0x987c70)
  }
  function house() {
    // Wrap just the retained 5 m tile shell, OSM 250423216. Hipped zinc roof.
    beam(street(-5.35, 25.18), street(6.63, 25.18), 8.2, -0.09, 5.88, brick)
    beam(street(-5.41, 25.18), street(6.69, 25.18), 8.32, 4.84, 5.84, 0xe7d2b0)
    beam(street(-5.8, 25.18), street(7.08, 25.18), 8.96, 5.84, 6, iron)
    const roof = (u, v, h, l) => vertex(street(u, v), h, 0x97a6a7, l)
    for (const s of [-1, 1]) {
      const eave = 25.18 + 4.48 * s
      m.quad(
        roof(-5.8, eave, 6, 0.86),
        roof(7.08, eave, 6, 0.84),
        roof(3, 25.18, 7.7, 1.1),
        roof(-1.72, 25.18, 7.7, 1.04),
      )
      const end = s < 0 ? -5.8 : 7.08,
        peak = s < 0 ? -1.72 : 3
      m.indices.push(roof(end, 20.7, 6, 0.7), roof(end, 29.66, 6, 0.76), roof(peak, 25.18, 7.7, 0.97))
      for (let i = 0; i < 16; i++) {
        const u = -5.4 + i * 0.79
        strut(
          street(u, eave),
          street(Math.max(-1.72, Math.min(u, 3)), 25.18),
          0.045,
          6.03,
          7.73,
          0x566768,
        )
      }
      const edge = 25.18 + s * 4.13
      for (let i = 1; i < 33; i++) {
        const v = 25.18 + s * 4.111
        face(street(-5.3, v), street(6.6, v), i * 0.145, i * 0.145 + 0.016, 0xbc7c61)
      }
      for (const u of [-3.35, 4.63]) {
        beam(street(u - 0.78, edge), street(u + 0.78, edge), 0.16, 2.45, 4.1, stone)
        if (s < 0) continue // Filled-in arches facing the plaza.
        face(street(u - 0.66, edge + s * 0.1), street(u + 0.66, edge + s * 0.1), 2.62, 3.98, 0x354648)
        for (let i = -2; i <= 2; i++)
          post(street(u + 0.24 * i, edge + s * 0.14), 0.057, 2.62, 3.98, iron)
      }
      for (let u = -5; u < 6; u += 1.4) post(street(u, edge + s * 0.06), 0.17, 5.23, 5.54, black)
      const x = 0.64 + s * 6.02
      beam(street(x, 24.14), street(x, 26.22), 0.18, -0.08, 3.28, stone)
      face(street(x + 0.12 * s, 24.35), street(x + 0.12 * s, 26), -0.08, 3.1, moss)
    }
    beam(street(-0.45, 21.04), street(1.7, 21.04), 0.16, -0.05, 4.83, black)
    const mast = [-8.58, 12.44]
    for (const [w, h, c] of [
      [1.6, 0.32, stone],
      [1, 0.68, iron],
      [0.61, 1.24, black],
      [0.19, 15, metal],
    ])
      post(mast, w, 0.02, h, c)
    beam(street(-4, 15.1), street(5, 15.1), 0.11, 10.8, 10.95, metal)
    for (let i = 0; i < 7; i++)
      face(mast, [-6.1, 12.87], 13 + i * 0.24, 13.24 + i * 0.24, i % 2 ? white : brick)
    face([-8.58, 12.4], [-7.47, 12.58], 13.75, 14.68, 0x30476b)
    // Rolling skate feature at OSM 10184162455; keep both through-walks clear.
    for (let i = -15; i < 15; i++) {
      const h = (t) => 0.12 + 0.73 * Math.sin((t * Math.PI) / 10) ** 2
      const at = (t, v) => vertex(street(0.63 + t * 0.4, v), h(t), 0x51595a)
      m.quad(at(i, 10.3), at(i + 1, 10.3), at(i + 1, 13.5), at(i, 13.5))
      for (const v of [10.3, 13.5])
        m.quad(
          at(i, v),
          at(i + 1, v),
          vertex(street(0.63 + (i + 1) * 0.4, v), 0.01, brick),
          vertex(street(0.63 + i * 0.4, v), 0.01, brick),
        )
    }
    for (const s of [-1, 1]) {
      const x = 0.63 + s * 6
      face(street(x, 10.3), street(x, 13.5), 0.01, 0.85, brick)
      beam(street(x, 10.28), street(x, 13.52), 0.09, 0.83, 0.9, metal)
    }
  }
  function furniture() {
    for (const [x, z, a, w] of map.bench) {
      const q = frame([x, z], a * rad),
        d = w / 2
      beam(q(-d, 0), q(d, 0), 0.49, 0.36, 0.46, moss)
      for (const h of [0.54, 0.7, 0.86]) face(q(-d, -0.24), q(d, -0.24), h, h + 0.132, 0x355347)
      for (const u of [-d * 0.76, d * 0.76]) {
        face(q(u, -0.21), q(u, 0.2), -0.09, 0.37, iron)
        face(q(u - 0.04, -0.24), q(u + 0.04, -0.24), 0.42, 1, iron)
      }
    }
    for (const p of map.street_lamp) {
      post(p, 0.44, -0.09, 0.25, black)
      post(p, 0.28, 0.25, 1.14, iron)
      post(p, 0.126, 1.14, 3.94, black)
      post(p, 0.36, 3.94, 4.04, iron)
      post(p, 0.4, 4.04, 4.62, 0xffdea2, 9)
      post(p, 0.55, 4.62, 4.73, black)
      post(p, 0.21, 4.73, 4.88, iron)
      const [x, z] = p
      for (const s of [-0.2, 0.2])
        for (const t of [-0.2, 0.2]) {
          face([x + s - 0.02, z + t], [x + s + 0.02, z + t], 4.01, 4.62, black)
          face([x + s, z + t - 0.02], [x + s, z + t + 0.02], 4.01, 4.62, black)
        }
    }
    for (const p of map.waste_basket) {
      post(p, 0.56, -0.09, 0.86, moss)
      post(p, 0.62, 0.86, 0.97, iron)
      post(p, 0.43, 0.97, 0.98, 0x192326)
    }
    for (const p of map.drinking_water) {
      post(p, 0.29, -0.09, 0.95, iron)
      post(p, 0.47, 0.95, 1.06, metal)
      post(p, 0.36, 1.06, 1.07, 0x547780)
    }
  }
  function crown([x, z], r, h, color, n = 6) {
    // Separate low and high lobes, with a darker underside under the canopy.
    const low = vertex([x, z], h - r * 0.74, color, 0.54),
      top = vertex([x + r * 0.1, z], h + r, color, 1.17)
    const a = circle([x, z], r, n).map((p, i) =>
      vertex(p, h + r * 0.17 * Math.sin(i * 2 + x), color, 0.72 + 0.16 * Math.cos(i)),
    )
    const b = circle([x, z], r * 0.76, n).map((p, i) =>
      vertex(p, h + r * (0.56 + 0.14 * Math.cos(i + z)), color, 1 + 0.1 * Math.sin(i)),
    )
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      m.indices.push(low, a[i], a[j], top, b[i], b[j])
      m.quad(a[i], a[j], b[j], b[i])
    }
  }
  function plant() {
    const greens = [0x5e893d, 0x75964b, 0x588346, 0x608f4f, 0x467345]
    for (const [i, p] of map.trees.entries()) {
      const size = 3.7 + 1.72 * Math.sin(i * 1.71) ** 2,
        h = size * 2.15,
        q = frame(p, i * 2.4)
      post(p, 0.58, -0.09, 2.24, 0x685443)
      post(p, 0.48, 2.24, h, 0x745e4a)
      crown(p, size, h + 1.1, greens[i % 5], 7)
      for (const s of [-1, 1]) {
        const end = q(s * size * 0.68, s * 0.7)
        strut(p, end, 0.38, 2.7, h - 0.52, 0x605140)
        crown(end, size * 0.68, h - 0.6 + s * 0.66, greens[(i + s + 5) % 5], 5)
      }
    }
    for (const [i, bed] of map.beds.entries()) {
      for (let j = 1; j < bed.length; j++) {
        const p = mix(bed[j - 1], bed[j], 0.5)
        crown(p, 0.78, 0.61, greens[(i + j) % 5], 5)
        if (j % 2) crown(mix(bed[j - 1], bed[j], 0.42), 0.38, 1.12, i % 2 ? 0xdb9169 : 0xe6ca72, 4)
      }
    }
  }
  // A continuous waist rail has a horizontal face for walkSurface. Leave
  // explicit openings rather than draping railings across paths and gates.
  function fence(pts, h, gates = [], picket = 0) {
    function run(a, b) {
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]),
        n = Math.ceil(d / 3.4)
      beam(a, b, 0.083, 0.88, 0.94, black)
      face(a, b, 0.12, 0.18, iron)
      face(a, b, h - 0.07, h, black)
      for (let i = 0; i < n; i++) {
        const t = i / n
        face(mix(a, b, t), mix(a, b, t + 0.094 / d), -0.08, h + 0.08, iron)
        if (h > 2) {
          const left = mix(a, b, t),
            right = mix(a, b, t + 1 / n)
          strut(left, right, 0.036, 0.14, h, iron)
          strut(right, left, 0.036, 0.14, h, iron)
        }
      }
      if (picket)
        for (let s = picket / 2; s < d; s += picket)
          face(mix(a, b, s / d), mix(a, b, (s + 0.034) / d), 0.09, h - 0.06, black)
    }
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i],
        b = pts[i + 1]
      if (!gates.includes(i)) run(a, b)
      else {
        const t = 0.5 - 1.2 / Math.hypot(a[0] - b[0], a[1] - b[1])
        run(a, mix(a, b, t))
        run(mix(a, b, 1 - t), b)
      }
    }
  }
  function boundaries() {
    const p = map.park
    for (const i of [1, 3, 5, 7, 9]) {
      const a = p[i],
        b = p[i + 1],
        trim = 5 / Math.hypot(a[0] - b[0], a[1] - b[1])
      fence([mix(a, b, i === 3 ? 0 : trim), mix(a, b, i === 1 ? 1 : 1 - trim)], 1.09, [], 0.73)
    }
    fill(map.dogs, -0.046, 0xc4a17c, -1)
    fence(map.dogs, 1.55, [8, 10], 0.53)
    fence([street(1, -99.7), street(1, -90.8)], 1.55, [], 0.37)
    for (const u of [-15, 22]) {
      for (const x of [u - 3, u + 3]) {
        for (const z of [-97, -94]) post(street(x, z), 0.18, -0.06, 2.85, moss)
        beam(street(x, -97.4), street(x, -93.6), 0.25, 2.85, 3.05, iron)
      }
      for (let i = 0; i < 10; i++)
        beam(
          street(u - 3.3, -97.22 + i * 0.39),
          street(u + 3.3, -97.22 + i * 0.39),
          0.26,
          3.05,
          3.23,
          0x927158,
        )
    }
  }
  function sports() {
    const paint = (a, b) => line(a, b, 0.11, 0.046, white)
    function border(q, x, z) {
      for (const s of [-1, 1]) {
        paint(q(-x, s * z), q(x, s * z))
        paint(q(s * x, -z), q(s * x, z))
      }
    }
    // Synthetic turf, not the former baseball diamond. Spectator seating
    // tucked behind its short edge; three entries off the outer loop.
    fill(map.turf, 0.003, 0x669c50, -1)
    fence(map.turf, 3.56, [4, 8, 12])
    const pitch = (u, v) => street(u, v - 59)
    border(pitch, 21, 14.5)
    paint(pitch(0, -14.5), pitch(0, 14.5))
    ring(pitch(0, 0), 4, 0.102, 0.048, white)
    for (const s of [-1, 1]) {
      for (const v of [-6, 6]) paint(pitch(16 * s, v), pitch(21 * s, v))
      paint(pitch(16 * s, -6), pitch(16 * s, 6))
      for (const v of [-2, 2]) post(pitch(s * 21, v), 0.105, 0, 2.12, white)
      beam(pitch(21 * s, -2.05), pitch(21 * s, 2.05), 0.11, 2.12, 2.23, white)
    }
    for (let i = 0; i < 3; i++) {
      const v = -39.2 + i * 0.56
      beam(street(-9, v), street(9, v), 0.43, 0.22 + i * 0.32, 0.34 + i * 0.32, stone)
      for (let u = -8; u < 9; u += 4) post(street(u, v), 0.18, 0, 0.22 + i * 0.32, iron)
    }
    fill(map.gym, 0.035, 0xe1ba86, -1)
    for (const u of [-10, -6.3, -3.5, -0.4, 2.9, 5.8]) {
      const z = -32.3 + (u + 2) ** 2 * 0.017
      for (const dx of [-0.39, 0.39]) {
        const h = u > 0 ? 1.38 : 0.86
        for (const v of [-0.94, 0.94]) post(street(u + dx, z + v), 0.09, 0.02, h, iron)
        beam(street(u + dx, z - 0.94), street(u + dx, z + 0.94), 0.1, h, h + 0.1, metal)
      }
      if (u > 0) beam(street(u - 0.44, z - 0.94), street(u + 0.44, z - 0.94), 0.1, 1.41, 1.52, brass)
    }
    const hoop = frame([-12.82, -50.31], 0.027)
    line(hoop(0, -11.7), hoop(0, 11.7), 15.7, 0.004, 0x627c75, -1)
    border(hoop, 7, 10.85)
    paint(hoop(-7, 0), hoop(7, 0))
    ring(hoop(0, 0), 1.85, 0.11, 0.055, white)
    for (const s of [-1, 1]) {
      line(hoop(0, 10.85 * s), hoop(0, 5.85 * s), 4.5, 0.023, 0xab654d)
      ring(hoop(0, 5.85 * s), 1.82, 0.09, 0.045, white)
      for (const u of [-2.25, 2.25]) paint(hoop(u, 10.85 * s), hoop(u, 5.85 * s))
      paint(hoop(-2.25, 5.85 * s), hoop(2.25, 5.85 * s))
      post(hoop(0, 11.45 * s), 0.21, -0.07, 3.63, iron)
      beam(hoop(0, 11.45 * s), hoop(0, 10 * s), 0.14, 3.41, 3.6, iron)
      beam(hoop(-0.94, 10 * s), hoop(0.94, 10 * s), 0.09, 2.97, 4.07, white)
      face(hoop(-0.36, 9.94 * s), hoop(0.36, 9.94 * s), 3.12, 3.63, brick)
      face(hoop(-0.3, 9.93 * s), hoop(0.3, 9.93 * s), 3.17, 3.58, white)
      const rim = hoop(0, 9.67 * s)
      ring(rim, 0.24, 0.068, 3.07, 0xf26b31, 14)
      for (const p of circle(rim, 0.21, 8)) strut(mix(rim, p, 0.66), p, 0.025, 2.72, 3.07, white)
      ring(rim, 0.14, 0.03, 2.72, white, 10)
    }
    // Four handball boxes sharing a central concrete wall.
    const ball = frame([52.37, -1.79], -0.318)
    line(ball(-13.6, 0), ball(13.6, 0), 17.61, 0.004, 0x9a9990, -1)
    border(ball, 12.9, 7.3)
    paint(ball(-12.9, 0), ball(12.9, 0))
    for (const u of [-7.5, 7.5]) paint(ball(u, -7.3), ball(u, 7.3))
    beam(ball(0, -7.43), ball(0, 7.43), 0.36, -0.06, 1.9, 0xc1a487)
    beam(ball(0, -7.43), ball(0, 7.43), 0.36, 1.9, 5.2, 0xd1cbb9)
    for (const z of [-7.41, 0, 7.41]) post(ball(0, z), 0.42, 0, 5.2, 0xb9ad9c)
    const volley = frame([16.42, 50.07], 0.018)
    fill(circle(volley(0, 0), 12.95, 36), 0.002, 0xb6ab97, -1)
    line(volley(0, -9), volley(0, 9), 9, 0.019, 0xab745d, -1)
    border(volley, 4.5, 9)
    for (const v of [-3, 0, 3]) paint(volley(-4.5, v), volley(4.5, v))
    for (const s of [-1, 1]) post(volley(s * 5, 0), 0.13, 0, 2.58, iron)
    for (let i = 0; i < 8; i++)
      face(volley(-5, 0), volley(5, 0), 1.45 + i * 0.14, 1.48 + i * 0.14, i === 7 ? white : iron)
    for (let i = -25; i <= 25; i++)
      strut(volley(i * 0.19, 0), volley(i * 0.19, 0), 0.02, 1.45, 2.45, iron)
  }
  // Equipment palette and massing: Brownstoner, January 2024
  // /brooklyn-life/bushwick-maria-hernandez-park-dog-run-renovation-turf-shade/
  function playground() {
    const red = 0xbd3f32,
      peach = 0xf38c63,
      blue = 0x3688a9,
      gold = 0xf2b339
    fill(map.play, -0.004, 0x99908a, -1)
    fence(map.play, 1.36, [1, 2, 3, 5], 0.28)
    // Circular splash pad between the toddler equipment and larger play decks.
    const pad = [-31.34, 41.23]
    fill(circle(pad, 4.04, 32), 0.018, 0x70babb)
    ring(pad, 3.66, 0.53, 0.032, blue)
    for (const [i, p] of circle(pad, 2.5, 9).entries()) {
      const height = 1 + 0.27 * Math.sin(i * 4)
      post(p, 0.17, 0.018, 0.12, metal)
      const q = mix(p, pad, 0.32)
      strut(p, q, 0.087, 0.12, height, 0xddfbfc)
      strut(q, mix(p, pad, 0.64), 0.057, height, 0.032, 0xa4d9ea)
    }
    // Seats hang from paired chains with an A-frame at each bay.
    for (const [u, v, count] of [
      [0.3, 37.9, 3],
      [26.5, 63, 6],
    ]) {
      const w = count * 0.87
      line(street(u - w - 0.75, v), street(u + w + 0.75, v), 7.1, 0.012, 0x625f64)
      beam(street(u - w, v), street(u + w, v), 0.12, 3.03, 3.15, iron)
      for (let i = 0; i <= count; i += count === 3 ? 3 : 2) {
        const x = u - w + i * 1.74
        for (const s of [-1, 1]) strut(street(x, v + 1.56 * s), street(x, v), 0.13, 0, 3.1, black)
      }
      for (let i = 0; i < count; i++) {
        const x = u - w + (i + 0.5) * 1.74
        beam(street(x - 0.34, v), street(x + 0.34, v), 0.4, 0.51, 0.58, black)
        for (const s of [-1, 1])
          strut(street(x + s * 0.31, v), street(x + s * 0.46, v), 0.036, 0.55, 3.06, metal)
        if (count === 3) face(street(x - 0.34, v - 0.19), street(x + 0.34, v - 0.19), 0.58, 0.93, red)
      }
    }
    const decks = [
      [-17, 54, red],
      [-10.5, 54, gold],
      [-17, 60, blue],
      [9, 58, peach],
      [15, 58, red],
      [-9.4, 41, blue],
    ]
    for (const [u, v, color] of decks) {
      line(street(u - 3.15, v), street(u + 3.15, v), 5.7, 0.013, 0x746668)
      beam(street(u - 1.33, v), street(u + 1.33, v), 2.66, 1.45, 1.61, iron)
      for (const s of [-1, 1]) {
        for (const t of [-1, 1]) post(street(u + 1.27 * s, v + 1.27 * t), 0.158, -0.03, 3.56, peach)
        const z = v + s * 1.27
        beam(street(u - 1.27, z), street(u + 1.27, z), 0.08, 2.64, 2.73, color)
        for (let i = -4; i <= 4; i++) post(street(u + 0.25 * i, z), 0.065, 1.61, 2.67, color)
      }
      const arch = (a, x) =>
        vertex(
          street(u + x, v + 1.44 * Math.cos(a)),
          3.47 + 1.21 * Math.sin(a),
          color,
          0.81 + 0.24 * Math.sin(a),
        )
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 10,
          b = ((i + 1) * Math.PI) / 10
        m.quad(arch(a, -1.44), arch(a, 1.44), arch(b, 1.44), arch(b, -1.44))
      }
    }
    for (const [u, v] of [
      [-17, 54],
      [9, 58],
    ]) {
      beam(street(u + 1.3, v), street(u + 4.74, v), 1.3, 1.47, 1.6, blue)
      for (const s of [-1, 1]) {
        beam(street(u + 1.27, v + s * 0.64), street(u + 4.75, v + s * 0.64), 0.095, 2.63, 2.73, gold)
        for (let i = 0; i < 14; i++)
          post(street(u + 1.38 + 0.25 * i, v + s * 0.64), 0.06, 1.6, 2.68, red)
      }
    }
    for (const [u, v, s] of [
      [-17, 54, -1],
      [-17, 60, -1],
      [15, 58, 1],
      [-9.4, 41, -1],
    ]) {
      const slide = (i, t, h = 0) =>
        vertex(
          street(u + s * (1.27 + i * 0.67), v + t * 0.53),
          0.29 + 0.66 * (1 + Math.cos((Math.PI * i) / 7)) + h,
          metal,
        )
      for (let i = 0; i < 7; i++) {
        m.quad(slide(i, -1), slide(i, 1), slide(i + 1, 1), slide(i + 1, -1))
        for (const t of [-1, 1])
          m.quad(slide(i, t), slide(i, t, 0.23), slide(i + 1, t, 0.23), slide(i + 1, t))
      }
    }
    // Climbing ladder and overhead monkey bars.
    for (const u of [-18.1, -15.9]) beam(street(u, 55.2), street(u, 58.8), 0.09, 3.08, 3.16, red)
    for (let i = 0; i < 10; i++) {
      beam(street(-18.1, 55.35 + 0.36 * i), street(-15.9, 55.35 + 0.36 * i), 0.065, 3.06, 3.13, gold)
      beam(street(7.1, 57.53), street(7.1, 58.47), 0.059, 0.2 + 0.28 * i, 0.27 + 0.28 * i, red)
    }
    for (const v of [57.52, 58.48]) post(street(7.1, v), 0.12, 0, 2.96, peach)
  }
  grounds()
  house()
  furniture()
  plant()
  boundaries()
  sports()
  playground()
  return m.pack()
}
