import * as THREE from 'three'
import { Batch } from './tiles.js'
import { layout, fleet, maxProps } from './road-layout.js'
import { vehicle } from './vehicles.js'
import { cart, boxes } from './vendors.js'
import { fixture } from './curbside.js'
import { streetBlades } from './blades.js'

const empty = []

function sameTiles(before, after) {
  if (before.length !== after.length) return false
  for (let i = 0; i < after.length; i++) if (!before.includes(after[i])) return false
  return true
}

// Shared by map and game. One paving batch, one sign atlas and instanced
// draws per model. Lamp heads and street names follow the full layout,
// not the view-dependent subset of visible poles.
export function streets(scene, material, mesh) {
  const models = new Map(),
    batches = []
  const state = { paving: null, cars: [], update }
  const root = new THREE.Group()
  scene.add(root)
  const blades = streetBlades(root, material?.uniforms)
  const poles = []
  let namedTiles = empty,
    full = false
  let anchor,
    sources = []
  function model(type) {
    let batch = models.get(type)
    if (!batch) {
      const m = new Batch()
      if (typeof type === 'number') vehicle(m, ...fleet[type])
      else if (type === 'cart') cart(m)
      else if (type === 'boxes') boxes(m)
      else fixture(m, type)
      const geometry = mesh(m.pack(), material).geometry
      geometry.computeBoundingBox()
      const object = new THREE.InstancedMesh(geometry, material, maxProps)
      object.count = 0
      object.visible = false
      const matrices = object.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
      // Three clears ranges after bufferSubData, not the initial bufferData.
      matrices.onUpload(() => matrices.clearUpdateRanges())
      batch = { object, items: [], slots: [], range: { start: 0, count: 0 } }
      models.set(type, batch)
      batches.push(batch)
      root.add(object)
    }
    return batch
  }
  function sameLayout(p, tiles, municipal) {
    if (anchor?.municipal !== municipal) return false
    if (!anchor || Math.hypot(anchor.x - p.x, anchor.z - p.z) >= 32) return false
    return sameTiles(sources, tiles)
  }
  function refresh(p, tiles, municipal) {
    anchor = { x: p.x, z: p.z, municipal }
    sources = tiles
    if (state.paving) {
      root.remove(state.paving)
      state.paving.geometry.dispose()
    }
    const { paving, items } = layout(tiles, p, municipal)
    state.paving = mesh(paving, material)
    root.add(state.paving)
    state.lamps = []
    state.signals = items.filter((o) => o.type === 'red' || o.type === 'green')
    state.cars = []
    state.cabs = []
    state.furniture = []
    for (const batch of batches) {
      batch.items.length = 0
      batch.slots.length = 0
      // All live slots will be written anew for the replacement layout.
      batch.object.instanceMatrix.clearUpdateRanges()
    }
    poles.length = 0
    for (const item of items) {
      const { type, x, y, z, rotation } = item
      if (type === 'red' || type === 'green') poles.push(item)
      const batch = model(type)
      const matrix = new THREE.Matrix4().makeRotationY(rotation).setPosition(x, y, z)
      // Bound the rotated geometry, not the pole base or car center. Leave a
      // little room for the GPU's float32 instance and world coordinates.
      const bounds = batch.object.geometry.boundingBox.clone().applyMatrix4(matrix)
      bounds.expandByScalar(0.05)
      batch.items.push({ matrix, bounds })
      if (type === 'lamp') {
        // Centre of the diffuser in curbside.js is 1.8 m along local -Z.
        state.lamps.push({ x: x - 1.8 * matrix.elements[8], z: z - 1.8 * matrix.elements[10] })
      } else if (type === 'cart' || type === 'boxes') {
        const cart = type === 'cart'
        state.furniture.push({
          x,
          z,
          dx: -matrix.elements[8],
          dz: -matrix.elements[10],
          depth: cart ? 0.82 : 0.4,
          width: cart ? 1.18 : 0.89,
          top: y + (cart ? 3 : 1.18),
        })
      } else if (typeof type === 'number') {
        const [body] = fleet[type]
        const height = body === 'suv' ? 1.78 : body === 'van' ? 2.24 : 1.48
        if (body === 'taxi') state.cabs.push({ x, y: y + height + 0.09, z })
        // Vehicle forward is local -Z: use the rotation already in the matrix.
        state.cars.push({
          x,
          z,
          top: y + height,
          dx: -matrix.elements[8],
          dz: -matrix.elements[10],
        })
      }
    }
  }
  function update(p, tiles, frustum, municipal, names = empty, illustrated = true) {
    root.visible = p.y < 125 && tiles.length > 0
    if (!root.visible) {
      if (namedTiles.length) blades(poles, empty)
      namedTiles = empty
      anchor = null
      state.lamps = undefined
      return
    }
    const changed = !sameLayout(p, tiles, municipal)
    if (changed) refresh(p, tiles, municipal)
    const labels = illustrated ? names : empty
    if (changed || !sameTiles(namedTiles, labels)) {
      blades(poles, labels)
      namedTiles = labels
    }
    // The walking collision pass may request the same unculled layout again.
    if (!changed && !frustum && full) return
    full = !frustum
    for (let i = 0; i < batches.length; i++) {
      const { object, items, slots, range } = batches[i]
      // A supplied frustum replaces Three's coarser aggregate sphere test.
      object.frustumCulled = !frustum
      // Track what occupies each buffer slot, even beyond a temporary draw
      // shrink. A returning item there needs neither a copy nor an upload.
      let count = 0,
        first = items.length,
        end = 0
      for (let j = 0; j < items.length; j++) {
        const item = items[j]
        if (frustum && !frustum.intersectsBox(item.bounds)) continue
        if (slots[count] !== item) {
          object.setMatrixAt(count, item.matrix)
          slots[count] = item
          if (!end) first = count
          end = count + 1
        }
        count++
      }
      if (!end && count === object.count) continue
      object.count = count
      object.visible = count > 0
      object.boundingSphere = null
      const matrices = object.instanceMatrix
      if (!count) {
        slots.length = 0
        matrices.clearUpdateRanges()
        continue
      }
      if (end) matrices.needsUpdate = true
      if (matrices.updateRanges.length) {
        // A skipped draw can leave writes pending. Merge the spans, but
        // forget clipped slots: the renderer hasn't received that tail.
        const pendingEnd = (range.start + range.count) / matrices.itemSize
        if (pendingEnd > count) slots.length = count
        end = Math.min(count, Math.max(end, pendingEnd))
        // If the entire pending span was clipped, keep one live matrix:
        // an outstanding version with no range uploads the whole buffer.
        first = Math.min(first, range.start / matrices.itemSize, count - 1)
      } else if (end) matrices.updateRanges.push(range)
      else continue
      range.start = first * matrices.itemSize
      range.count = (end - first) * matrices.itemSize
    }
  }
  return state
}
