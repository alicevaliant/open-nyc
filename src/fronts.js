import { reserved } from './uptown.js'
import { Batch } from './tiles.js'
import { wallStyle } from './facades.js'
import { trim } from './trim.js'
import { clamp } from './geo.js'

const budget = 6500
const fronts = new WeakMap()
// Index only the first triangle of each fitted frontage quad. Geometry can
// be masked by an address survey, in which case the base trim must go too.
function candidates(g) {
  const old = fronts.get(g)
  if (old?.version === g.index.version) return old.offsets
  const idx = g.index.array,
    info = g.attributes.detail.array,
    pos = g.attributes.position.array
  const offsets = []
  for (let k = 0; k < idx.length; k += 3) {
    const a = idx[k] * 3,
      code = info[a + 2] % 10
    if (code < 1 || code >= 2.5 || code % 1 < 3 / 16 || pos[a + 1] >= 0) continue
    offsets.push(a)
  }
  const packed = Uint32Array.from(offsets)
  fronts.set(g, { version: g.index.version, offsets: packed })
  return packed
}
// Hand-built commercial fronts on Starr and Cypress. Match wall midpoints,
// not whole buffered tile features that also contain neighboring buildings.
export function starrFront(x, z) {
  if (Math.abs(x - 7060) > 120 || Math.abs(z - 660) > 118) return false
  const dx = x - 7083.11,
    dz = z - 634.99,
    along = -0.615 * dx + 0.789 * dz,
    side = 0.789 * dx + 0.615 * dz
  return (
    Math.hypot(x - 7046.9, z - 665.77) < 0.25 ||
    Math.hypot(x - 7057.31, z - 628.88) < 0.25 ||
    Math.hypot(x - 7094.2, z - 657.62) < 1 ||
    (along > 11 && along < 104 && Math.abs(side - 10.3) < 0.6) ||
    (along > 81 && along < 140 && (Math.abs(side + 9.45) < 0.6 || Math.abs(side + 15.7) < 0.6))
  )
}

export function nearbyTrim(geometries, p, signs) {
  const local = []
  for (const g of geometries) {
    const { position, detail, tint } = g.attributes
    const pos = position.array,
      info = detail.array,
      c = tint.array
    for (const a of candidates(g)) {
      const x = pos[a],
        z = pos[a + 2],
        u = pos[a + 3] - x,
        v = pos[a + 5] - z
      const t = clamp(((p.x - x) * u + (p.z - z) * v) / (u * u + v * v), 0, 1)
      const distance = Math.hypot(p.x - x - t * u, p.z - z - t * v)
      if (distance > 96 || reserved(x + u / 2, z + v / 2)) continue
      // Keep generic trim off the two sculpted porticos.
      if (
        Math.hypot(x + u / 2 + 601.72, z + v / 2 - 793.62) < 22 ||
        Math.hypot(x + u / 2 - 2220.88, z + v / 2 + 4263.44) < 56
      )
        continue
      if (starrFront(x + u / 2, z + v / 2)) continue
      // The custom Wonderville frontage occupies just this edge, not its whole tile feature.
      if (Math.hypot(x + u / 2 - 6447.21, z + v / 2 - 2392.19) < 0.2) continue
      const length = Math.hypot(u, v),
        height = pos[a + 7],
        bays = info[a + 3] - info[a]
      const { style, pitch } = wallStyle(info[a + 2])
      const floors = Math.round((height + 0.68) / pitch)
      if (floors < 2 || Math.abs(floors * pitch - height - 0.68) > 0.5) continue
      const color = c[a] * 65536 + c[a + 1] * 256 + c[a + 2]
      local.push({
        x,
        z,
        dx: u / length,
        dz: v / length,
        length,
        height,
        bays,
        floors,
        style,
        signs,
        finish: Math.floor(info[a + 1] / 2),
        color,
        distance,
      })
    }
  }
  const m = new Batch()
  let left = budget
  for (const wall of local.sort((a, b) => a.distance - b.distance)) {
    if (left < 32) break
    left -= trim(m, wall, Math.min(480, left))
  }
  return m.pack()
}

export function streetFronts(scene, material, mesh) {
  let anchor,
    object,
    sources = []
  return (p, geometries, signs) => {
    if (
      anchor &&
      anchor.signs === signs &&
      Math.hypot(p.x - anchor.x, p.z - anchor.z) < 18 &&
      sources.length === geometries.length &&
      sources.every(
        ({ g, version, y }) =>
          geometries.includes(g) && version === g.index.version && y === g.attributes.position.version,
      )
    )
      return
    if (object) {
      scene.remove(object)
      object.geometry.dispose()
      object = null
    }
    sources = geometries.map((g) => ({ g, version: g.index.version, y: g.attributes.position.version }))
    anchor = { x: p.x, z: p.z, signs }
    if (!geometries.length) return
    const batch = nearbyTrim(geometries, p, signs)
    if (batch.index.length) {
      object = mesh(batch, material)
      scene.add(object)
    }
  }
}
