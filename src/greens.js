import { clamp, TILE } from './geo.js'
import { parkIndex } from './relief.js'

// Higher priority wins regardless of vector-tile feature order. Keep the broad
// park tint below the smaller mapped lawns, gardens, courts and walkways.
const garden = 1,
  park = 2,
  wood = 3,
  clear = 4
const grounds = new Map([
  ['park', { y: -1.78, color: 0x90ad58, cover: park }],
  ['cemetery', { y: -1.78, color: 0x94a967, cover: garden }],
  ['garden', { y: -1.56, color: 0x84a24d, cover: garden }],
  ['grass', { y: -1.56, color: 0xa6c862, cover: clear }],
  ['grassland', { y: -1.56, color: 0xacbf63, cover: clear }],
  ['meadow', { y: -1.56, color: 0xb3c769, cover: clear }],
  ['recreation_ground', { y: -1.56, color: 0x98bd60, cover: clear }],
  ['wood', { y: -1.42, color: 0x5c8046, cover: wood }],
  ['scrub', { y: -1.42, color: 0x7d994e, cover: garden }],
  ['flowerbed', { y: -1.35, color: 0xc2a662, cover: clear }],
  ['playground', { y: -1.29, color: 0xd5a975, cover: clear }],
  ['track', { y: -1.26, color: 0xbe795c, cover: clear }],
  ['pitch', { y: -1.2, color: 0x69ac6a, cover: clear }],
  ['path', { y: -1.05, color: 0xe1c9a1, cover: clear }],
])

export function surface(layer, { class: type, subclass }) {
  if (layer === 'park') {
    // OMT also uses this layer for historic districts and marine sanctuaries.
    if (['State Park', 'national_park', 'nature_reserve', 'park'].includes(type))
      return grounds.get('park')
  } else if (type === 'grass') return grounds.get(subclass) || grounds.get('grass')
  else return grounds.get(type)
}

// One candidate per ~10 m cell, owned by its tile even when polygons have
// buffers. Rasterize at the jittered samples, not the cell centers: a path or
// courtyard smaller than a cell must still be clear. No second geometry decode.
const side = 184,
  count = side * side,
  step = TILE / side,
  limit = 1500
export function greenery(x0, z0, seed) {
  const xs = new Float32Array(count),
    zs = new Float32Array(count)
  const cover = new Uint8Array(count)
  const ground = new Float32Array(count)
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let i = 0; i < count; i++) {
    xs[i] = x0 + ((i % side) + 0.08 + random() * 0.84) * step
    zs[i] = z0 + (Math.floor(i / side) + 0.08 + random() * 0.84) * step
  }

  function stamp(left, top, right, bottom, value, y, inside) {
    const minX = Math.max(0, Math.floor((left - x0) / step)),
      maxX = Math.min(side - 1, Math.floor((right - x0) / step)),
      minZ = Math.max(0, Math.floor((top - z0) / step)),
      maxZ = Math.min(side - 1, Math.floor((bottom - z0) / step))
    for (let row = minZ; row <= maxZ; row++)
      for (let i = row * side + minX; i <= row * side + maxX; i++)
        if (cover[i] !== clear && inside(xs[i], zs[i])) {
          ground[i] = cover[i] ? Math.max(ground[i], y) : y
          cover[i] = Math.max(cover[i], value)
        }
  }

  function triangles(xy, tris, value = clear, y = 0) {
    // Earcut emits counterclockwise triangles (positive x/z determinant).
    for (let i = 0; i < tris.length; i += 3) {
      const a = 2 * tris[i],
        b = 2 * tris[i + 1],
        c = 2 * tris[i + 2]
      const x = xy[a],
        z = xy[a + 1],
        X = xy[b],
        Z = xy[b + 1],
        u = xy[c],
        v = xy[c + 1]
      stamp(
        Math.min(x, X, u),
        Math.min(z, Z, v),
        Math.max(x, X, u),
        Math.max(z, Z, v),
        value,
        y,
        (px, pz) =>
          (X - x) * (pz - z) >= (Z - z) * (px - x) &&
          (u - X) * (pz - Z) >= (v - Z) * (px - X) &&
          (x - u) * (pz - v) >= (z - v) * (px - u),
      )
    }
  }

  function road(x, z, X, Z, width) {
    const dx = X - x,
      dz = Z - z,
      length2 = dx * dx + dz * dz
    const r = width * 0.5 + 1.25
    stamp(
      Math.min(x, X) - r,
      Math.min(z, Z) - r,
      Math.max(x, X) + r,
      Math.max(z, Z) + r,
      clear,
      0,
      (px, pz) => {
        const t = clamp(((px - x) * dx + (pz - z) * dz) / length2, 0, 1)
        return (px - x - t * dx) ** 2 + (pz - z - t * dz) ** 2 <= r * r
      },
    )
  }

  function crowns() {
    const result = []
    let seen = 0
    for (let i = 0; i < count; i++) {
      const k = cover[i],
        x = xs[i],
        z = zs[i]
      if (!k || k === clear || parkIndex(x, z) >= 0) continue
      // Pockets of denser growth and taller stands rather than uniform rows.
      const grove = Math.sin(x * 0.045 + z * 0.031) * Math.cos(z * 0.053 - x * 0.012)
      const chance = k === wood ? 0.94 : k === park ? 0.78 : 0.34
      if (random() > chance + grove * 0.38) continue
      const h = (k === wood ? 15 : k === park ? 12 : 6) + random() * 11 + grove * 2
      // Uniform reservoir for fully wooded tiles; don't truncate the south end.
      seen++
      const n = seen <= limit ? seen - 1 : Math.floor(random() * seen)
      if (n >= limit) continue
      result[4 * n] = x
      result[4 * n + 1] = ground[i]
      result[4 * n + 2] = z
      result[4 * n + 3] = h
    }
    return new Float32Array(result)
  }
  return { triangles, road, crowns }
}
