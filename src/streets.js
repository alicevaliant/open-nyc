import * as THREE from 'three'
import { Batch } from './tiles.js'
import { layout, fleet, maxProps } from './road-layout.js'
import { vehicle } from './vehicles.js'
import { cart, boxes } from './vendors.js'
import { fixture } from './curbside.js'

// Shared by map and game. Only local geometry is drawn, in one paving
// batch and one instanced draw per model. No extra passes or textures.
export function streets(scene, material, mesh) {
  const models = new Map(),
    transform = new THREE.Matrix4()
  const state = { paving: null, cars: [], update }
  const root = new THREE.Group()
  scene.add(root)
  let anchor,
    sources = []
  function instance(type) {
    if (!models.has(type)) {
      const m = new Batch()
      if (typeof type === 'number') vehicle(m, ...fleet[type])
      else if (type === 'cart') cart(m)
      else if (type === 'boxes') boxes(m)
      else fixture(m, type)
      const object = new THREE.InstancedMesh(mesh(m.pack(), material).geometry, material, maxProps)
      object.count = 0
      object.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
      models.set(type, object)
      root.add(object)
    }
    return models.get(type)
  }
  function update(p, tiles) {
    root.visible = p.y < 125 && tiles.length > 0
    if (!root.visible) {
      anchor = null
      return
    }
    if (
      anchor &&
      Math.hypot(anchor.x - p.x, anchor.z - p.z) < 32 &&
      sources.length === tiles.length &&
      tiles.every((t) => sources.includes(t))
    )
      return
    anchor = { x: p.x, z: p.z }
    sources = tiles
    if (state.paving) {
      root.remove(state.paving)
      state.paving.geometry.dispose()
    }
    const { paving, items } = layout(tiles, p)
    state.paving = mesh(paving, material)
    root.add(state.paving)
    state.cars = []
    state.furniture = []
    for (const object of models.values()) object.count = 0
    for (const item of items) {
      const { type, x, y, z, rotation } = item
      const object = instance(type)
      transform.makeRotationY(rotation).setPosition(x, y, z)
      object.setMatrixAt(object.count++, transform)
      if (type === 'cart' || type === 'boxes') {
        const cart = type === 'cart'
        state.furniture.push({
          x,
          z,
          dx: -transform.elements[8],
          dz: -transform.elements[10],
          depth: cart ? 0.82 : 0.4,
          width: cart ? 1.18 : 0.89,
          top: y + (cart ? 3 : 1.18),
        })
      } else if (typeof type === 'number') {
        const [body] = fleet[type]
        const height = body === 'suv' ? 1.78 : body === 'van' ? 2.24 : 1.48
        // Vehicle forward is local -Z: use the rotation already in the matrix.
        const matrix = transform.elements
        state.cars.push({ x, z, top: y + height, dx: -matrix[8], dz: -matrix[10] })
      }
    }
    for (const object of models.values()) {
      object.visible = object.count > 0
      if (!object.visible) continue
      // Every active matrix was rewritten. Discard any queued range from a
      // culled frame; the old tail isn't drawn, even when this batch shrinks.
      const matrices = object.instanceMatrix
      matrices.clearUpdateRanges()
      matrices.addUpdateRange(0, object.count * matrices.itemSize)
      matrices.needsUpdate = true
      object.boundingSphere = null
    }
  }
  return state
}
