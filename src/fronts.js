import { modeledFront } from './front-masks.js'
export { starrFront } from './front-masks.js'
import { reserved } from './uptown.js'
import { Batch } from './tiles.js'
import { wallStyle } from './facades.js'
import { roofscape } from './roofscape.js'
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
export function nearbyTrim(geometries, p, signs) {
  const local = [],
    windows = []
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
      if (modeledFront(x + u / 2, z + v / 2)) continue
      const length = Math.hypot(u, v),
        height = pos[a + 7],
        bays = info[a + 3] - info[a]
      const { style, pitch } = wallStyle(info[a + 2])
      // What stands lit behind this wall after dark, for the pavement outside (light-field.js).
      if (style !== 'row') windows.push({ x, z, dx: u / length, dz: v / length, length, style })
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
  return Object.assign(m.pack(), { windows })
}

// Both layers track edits to a tile index (a survey can mask the base
// building) and to the terrain elevation. Keep their motion gates separate.
function layer(scene, material, mesh, build, step) {
  let anchor,
    object,
    sources = []
  return (p, geometries, signs) => {
    if (
      anchor &&
      anchor.signs === signs &&
      Math.hypot(p.x - anchor.x, p.z - anchor.z) < step &&
      sources.length === geometries.length &&
      sources.every(
        ({ g, version, y }) =>
          geometries.includes(g) && version === g.index.version && y === g.attributes.position.version,
      )
    )
      return object
    if (object) {
      scene.remove(object)
      object.geometry.dispose()
      object = null
    }
    sources = geometries.map((g) => ({ g, version: g.index.version, y: g.attributes.position.version }))
    anchor = { x: p.x, z: p.z, signs }
    if (!geometries.length) return
    const batch = build(geometries, p, signs)
    if (batch.index.length) {
      object = mesh(batch, material)
      object.userData.windows = batch.windows
      scene.add(object)
      return object
    }
  }
}

export function streetFronts(scene, material, mesh) {
  const walls = layer(scene, material, mesh, nearbyTrim, 18)
  const roofs = layer(scene, material, mesh, roofscape, 23)
  function update(p, geometries, signs) {
    update.windows = walls(p, p.y < 55 ? geometries : [], signs)?.userData.windows
    return roofs(p, geometries)
  }
  return update
}
