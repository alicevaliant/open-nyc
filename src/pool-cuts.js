import { poolCenters, poolHalf, poolCos, poolSin } from './memorial.js'

// Split only the flat ground layers, before buildings and their index ranges
// are registered. Each cut keeps the outside polygon and hands the remainder
// to the next side. The final inside piece is the void, down to the pool bed.
export function excavate(m) {
  const { pos, detail, colors } = m
  const radius = poolHalf * (poolCos + poolSin)
  for (const [x, z] of poolCenters) {
    const indices = m.indices
    m.indices = []
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i],
        b = indices[i + 1],
        d = indices[i + 2]
      if (
        Math.min(pos[3 * a], pos[3 * b], pos[3 * d]) > x + radius ||
        Math.max(pos[3 * a], pos[3 * b], pos[3 * d]) < x - radius ||
        Math.min(pos[3 * a + 2], pos[3 * b + 2], pos[3 * d + 2]) > z + radius ||
        Math.max(pos[3 * a + 2], pos[3 * b + 2], pos[3 * d + 2]) < z - radius
      ) {
        m.indices.push(a, b, d)
        continue
      }
      let points = [a, b, d],
        c = poolCos,
        s = poolSin
      for (let j = 0; j < 4 && points.length >= 3; j++) {
        const outside = [],
          inside = []
        const distance = (k) => (pos[k * 3] - x) * c + (pos[k * 3 + 2] - z) * s - poolHalf
        let prev = points.at(-1),
          p = distance(prev)
        for (const next of points) {
          const q = distance(next)
          if (p * q < 0) {
            const t = p / (p - q)
            const mix = (arr, k) => arr[3 * prev + k] + t * (arr[3 * next + k] - arr[3 * prev + k])
            const color = colors[a * 3] * 65536 + colors[a * 3 + 1] * 256 + colors[a * 3 + 2]
            const at = m.vertex(
              mix(pos, 0),
              mix(pos, 1),
              mix(pos, 2),
              color,
              mix(detail, 1),
              detail[a * 3 + 2],
              mix(detail, 0),
            )
            outside.push(at)
            inside.push(at)
          }
          if (q >= 0) outside.push(next)
          if (q <= 0) inside.push(next)
          prev = next
          p = q
        }
        for (let k = 2; k < outside.length; k++) m.indices.push(outside[0], outside[k - 1], outside[k])
        points = inside
        ;[c, s] = [-s, c]
      }
    }
  }
}
