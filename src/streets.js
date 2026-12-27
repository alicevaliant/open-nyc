import * as THREE from 'three'
import { Batch } from './tiles.js'
import { layout, fleet, maxProps } from './road-layout.js'
import { vehicle } from './vehicles.js'
import { cart, boxes } from './vendors.js'
import { fixture } from './curbside.js'

// Shared by map and game. Only local geometry is drawn, in one paving
// batch and one instanced draw per model. Lamp heads follow the full layout,
// not the view-dependent subset of visible poles.
export function streets(scene, material, mesh) {
  const models = new Map(),
    batches = []
  const state = { paving: null, cars: [], update }
  const root = new THREE.Group()
  scene.add(root)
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
      object.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
      batch = { object, items: [], range: { start: 0, count: 0 } }
      models.set(type, batch)
      batches.push(batch)
      root.add(object)
    }
    return batch
  }
  function sameLayout(p, tiles, municipal) {
    if (anchor?.municipal !== municipal) return false
    if (!anchor || Math.hypot(anchor.x - p.x, anchor.z - p.z) >= 32 || sources.length !== tiles.length)
      return false
    for (let i = 0; i < tiles.length; i++) if (!sources.includes(tiles[i])) return false
    return true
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
    state.cars = []
    state.furniture = []
    for (const batch of batches) batch.items.length = 0
    for (const { type, x, y, z, rotation } of items) {
      const batch = model(type)
      const matrix = new THREE.Matrix4().makeRotationY(rotation).setPosition(x, y, z)
      // Bound the rotated geometry, not the pole base or car center. Leave a
      // little room for the GPU's float32 instance and world coordinates.
      const bounds = batch.object.geometry.boundingBox.clone().applyMatrix4(matrix)
      bounds.expandByScalar(0.05)
      batch.items.push({ matrix, bounds, slot: -1 })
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
  function update(p, tiles, frustum, municipal) {
    root.visible = p.y < 125 && tiles.length > 0
    if (!root.visible) {
      anchor = null
      state.lamps = undefined
      return
    }
    if (!sameLayout(p, tiles, municipal)) refresh(p, tiles, municipal)
    for (let i = 0; i < batches.length; i++) {
      const { object, items, range } = batches[i]
      // A supplied frustum replaces Three's coarser aggregate sphere test.
      object.frustumCulled = !frustum
      // Each item remembers its slot in the previous compacted prefix.
      let count = 0,
        dirty = false
      for (let j = 0; j < items.length; j++) {
        const item = items[j]
        if (frustum && !frustum.intersectsBox(item.bounds)) {
          item.slot = -1
          continue
        }
        if (item.slot !== count) {
          object.setMatrixAt(count, item.matrix)
          item.slot = count
          dirty = true
        }
        count++
      }
      if (!dirty && count === object.count) continue
      object.count = count
      object.visible = count > 0
      object.boundingSphere = null
      const matrices = object.instanceMatrix
      // Only the live prefix is drawn. A shrink with an unchanged prefix
      // needs no new upload, but may shorten a range the renderer hasn't read.
      const pending = matrices.updateRanges.length > 0
      matrices.clearUpdateRanges()
      if (count > 0 && (dirty || pending)) {
        range.count = count * matrices.itemSize
        matrices.updateRanges.push(range)
      }
      if (dirty) matrices.needsUpdate = true
    }
  }
  return state
}
