import { TILE } from './geo.js'
import { liberty } from './liberty.js'
import { ferries } from './ferries.js'

export function harbor(m) {
  liberty(m)
  ferries(m)
  return m.pack()
}

// OSM stores the sloping corner panels as full-height triangles. Taper to
// the top square rather than extruding the whole octagon up to the roof.
export function tradeCenter(m) {
  const s = TILE / 4096
  const top = [
    [2302, 201],
    [2398, 171],
    [2430, 268],
    [2332, 299],
  ]
  const bottom = [
    [2268, 266],
    [2334, 138],
    [2463, 205],
    [2397, 332],
  ]
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    const v = ([x, z], y, u, light) => m.vertex((x - 4096) * s, y, z * s, 0xaad6ed, light, 2, u)
    const l = [0.69, 0.72, 1.12, 0.93][i]
    m.indices.push(
      v(bottom[i], 33, 0, l),
      v(bottom[j], 33, 63, l),
      v(top[i], 417, 31, l),
      v(top[i], 417, 0, l - 0.14),
      v(top[j], 417, 46, l - 0.14),
      v(bottom[j], 33, 23, l - 0.14),
    )
  }
  m.flat(
    top.map(([x, z]) => [(x - 4096) * s, z * s]),
    417,
    0xd3dae4,
  )
}
