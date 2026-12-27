import { TILE } from './geo.js'
import { monument } from './liberty.js'
const { cx, cz, c, s, axis } = monument

// Fort Wood and Hunt's pedestal share the same footprint in the city
// height survey. Preserve the eleven points and the mapped 47 m cap.
export const fortId = 329654122
export const pedestalParts = new Set([
  30790100, 30790050, 30790010, 30790140, 2296511472, 30790090, 30790060, 30790020, 30790130, 2296511432,
  2296511442, 2296511452, 2296511462,
])
const stone = 0xb7a58d,
  coping = 0xe7d6bc,
  shade = 0x837567,
  shadow = 0x534f4a,
  granite = 0xcebaa0
export function fortWood(m, ring, bin) {
  const first = m.indices.length
  const plan = ring.map(({ x, y }) => [(x / 4096 - 2) * TILE - cx, (y / 4096 + 1) * TILE - cz])
  const middle = m.vertex(cx, 10, cz, 0xd4c9ae)
  for (let i = 1; i < plan.length; i++) {
    const [x, z] = plan[i - 1],
      [X, Z] = plan[i]
    const dx = X - x,
      dz = Z - z,
      len = Math.hypot(dx, dz)
    const light = 0.78 + (0.21 * (-dz * 0.86 - dx * 0.51)) / len
    const end = (a, b, y, r, tint, brightness) => m.vertex(cx + a * r, y, cz + b * r, tint, brightness)
    const pair = (y, r, tint, l) => [end(x, z, y, r, tint, l), end(X, Z, y, r, tint, l)]
    function strip(y, r, h, R, tint, l = light) {
      const [a, b] = pair(y, r, tint, l),
        [d, c] = pair(h, R, tint, l)
      m.quad(a, b, c, d)
    }
    strip(-2, 1, 9, 0.973, i % 2 ? 0x998a79 : 0xa09584)
    strip(9, 0.973, 9.3, 0.978, shade)
    strip(9.3, 0.978, 10.8, 0.978, stone)
    strip(10.8, 0.978, 11, 0.982, coping)
    strip(11, 0.982, 11, 0.952, coping, 1)
    strip(11, 0.952, 10, 0.952, shade)
    m.indices.push(middle, ...pair(10, 0.952, 0xc2b9a9, 1))
  }
  // Section from the broad foot to the projecting observation gallery.
  const profile = [
    [10, 20, stone],
    [13.5, 20, stone],
    [14, 20.25, coping],
    [14, 14.2, granite],
    [17.5, 14, stone],
    [18, 14.3, coping],
    [18, 10.5, granite],
    [19.5, 10.5, shade],
    [20.2, 10.8, coping],
    [25, 10.25, stone],
    [25.6, 10.65, coping],
    [26.2, 10.65, granite],
    [26.2, 9.4, shade],
    [35.6, 8.3, granite],
    [36.2, 8.65, coping],
    [37.2, 8.65, stone],
    [37.2, 7.82, shade],
    [42.4, 7.82, shadow],
    [42.7, 8.6, granite],
    [43.7, 8.6, stone],
    [44.1, 9, shade],
    [44.6, 9.25, coping],
    [45, 9.25, granite],
    [45, 7.98, shade],
    [46.7, 7.98, stone],
    [47, 8.35, coping],
  ]
  for (let side = 0; side < 4; side++) {
    const a = axis + (side * Math.PI) / 2,
      cos = Math.cos(a),
      sin = Math.sin(a)
    const light = [0.76, 0.69, 0.94, 1.02][side]
    function v(x, y, z, color, l = light) {
      return m.vertex(cx + x * cos + z * sin, y, cz - x * sin + z * cos, color, l, 0.25)
    }
    for (let j = 1; j < profile.length; j++) {
      const [y, r] = profile[j - 1],
        [h, R, tint] = profile[j],
        l = y === h ? 1 : light
      m.quad(v(-r, y, r, tint, l), v(r, y, r, tint, l), v(R, h, R, tint, l), v(-R, h, R, tint, l))
    }
    function block(x, w, y, h, z, d, tint) {
      const lo = x - w / 2,
        hi = x + w / 2
      m.quad(v(lo, y, z, tint), v(hi, y, z, tint), v(hi, h, z, tint), v(lo, h, z, tint))
      for (const i of [lo, hi])
        m.quad(
          v(i, y, z - d, tint, 0.53),
          v(i, y, z, tint, 0.53),
          v(i, h, z, tint, 0.53),
          v(i, h, z - d, tint, 0.53),
        )
      m.quad(
        v(lo, h, z - d, tint, 1),
        v(hi, h, z - d, tint, 1),
        v(hi, h, z, tint, 1),
        v(lo, h, z, tint, 1),
      )
    }
    for (const sign of [-1, 1]) block(6.35 * sign, 4.35, 37.2, 42.7, 8.45, 0.72, granite)
    for (let i = -2; i <= 2; i++) {
      block(i * 1.86, 0.64, 37.2, 42.55, 8.34, 0.57, stone)
      block(i * 1.86, 0.95, 42, 42.55, 8.53, 0.75, coping)
      block(i * 1.86, 0.94, 37.2, 37.7, 8.52, 0.75, granite)
    }
    for (let i = -5; i <= 5; i++) block(i * 1.53, 0.78, 43.6, 44.4, 9.13, 0.81, granite)
    for (let i = 1; i < 8; i++) {
      const y = 26.2 + i * 1.175,
        z = 9.4 - (i * 1.1) / 8 + 0.012
      m.quad(
        v(-z, y, z, stone),
        v(z, y, z, stone),
        v(z - 0.008, y + 0.07, z - 0.008, stone),
        v(-z + 0.008, y + 0.07, z - 0.008, stone),
      )
    }
    block(0, 4.3, 20.2, 24.5, 10.78, 0.65, granite)
    block(0, 3.3, 20.2, 23.9, 10.81, 0.1, shadow)
    block(0, 5.2, 24, 24.6, 11.1, 0.85, coping)
    m.indices.push(v(-2.75, 24.6, 11, granite), v(2.75, 24.6, 11, granite), v(0, 25.8, 11, granite))
    for (let j = 0; j < 12; j++) block(0, 8, 10 + j / 3, 10 + (j + 1) / 3, 25 - j * 0.4, 0.43, stone)
  }
  m.flat(
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([x, z]) => [cx + 8.35 * (x * c + z * s), cz + 8.35 * (z * c - x * s)]),
    47,
    coping,
  )
  m.buildings.push(cx, cz, first, m.indices.length, bin)
}
