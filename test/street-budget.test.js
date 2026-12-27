import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { BufferAttribute, BufferGeometry, Mesh, Scene } from 'three'
import { citySurface } from '../glide/surfaces.js'
import { maxProps } from '../src/road-layout.js'
import { streets } from '../src/streets.js'
import { buildTile } from '../src/tiles.js'

function mesh({ position = new Float32Array(), index = new Uint32Array() } = {}) {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(position, 3))
  geometry.setIndex(new BufferAttribute(index, 1))
  return new Mesh(geometry)
}

test('street refresh dirties only live matrices, including when a culled batch shrinks', () => {
  const batches = buildTile(gunzipSync(readFileSync('public/harbor/14-4824-6157.gz')), 4824, 6157)
  const tiles = [batches[0].roads]
  const scene = new Scene()
  const street = streets(scene, undefined, mesh)
  const p = { x: 1633.4, z: -3840.7, y: 15 }
  street.update(p, tiles)
  const root = scene.children[0]
  const counts = new Map()
  for (const object of root.children) {
    if (!object.isInstancedMesh) continue
    counts.set(object, object.count)
    object.computeBoundingSphere()
  }
  assert.ok(counts.size > 1)

  const paving = street.paving
  let disposed = 0
  paving.geometry.addEventListener('dispose', () => disposed++)
  street.update(p, [...tiles])
  assert.equal(street.paving, paving)
  street.update({ ...p, x: p.x + 40 }, tiles)
  assert.equal(disposed, 1)

  const objects = root.children.filter((o) => o.isInstancedMesh)
  const active = objects.filter((o) => o.visible)
  assert.ok(active.length > 1)
  assert.ok(active.some((o) => o.count < counts.get(o)))
  let capacity = 0,
    touched = 0
  for (const object of active) {
    const matrices = object.instanceMatrix
    assert.equal(object.boundingSphere, null, 'culling must use the new positions')
    assert.equal(matrices.count, maxProps, 'do not resize buffers across refreshes')
    assert.deepEqual(matrices.updateRanges, [{ start: 0, count: object.count * 16 }])
    capacity += matrices.array.byteLength
    touched += matrices.updateRanges[0].count * Float32Array.BYTES_PER_ELEMENT
  }
  assert.ok(touched > 0 && touched <= maxProps * 64 && touched < capacity)

  const versions = objects.map((o) => o.instanceMatrix.version)
  street.update(p, [[]])
  assert.ok(objects.every((o) => !o.visible && o.count === 0))
  assert.deepEqual(
    objects.map((o) => o.instanceMatrix.version),
    versions,
  )
})

test('car lookups match oriented roofs across bucket edges and refresh with the street', () => {
  const car = { x: -32.2, z: 31.7, dx: Math.SQRT1_2, dz: Math.SQRT1_2, top: 1.38 }
  let distantReads = 0
  const distant = {
    ...car,
    get x() {
      distantReads++
      return 170
    },
  }
  const paving = mesh()
  const scene = new Scene().add(paving)
  const street = { paving, cars: [car, distant] }
  const surface = citySurface({ tileAt: () => [], ground: () => 0, landmarks: mesh(), street })
  const local = (along, across) => [
    car.x + along * car.dx - across * car.dz,
    car.z + along * car.dz + across * car.dx,
  ]
  const nearCorner = local(2.37, 1.06)
  assert.ok(nearCorner[0] > -32 && nearCorner[1] > 32)
  assert.equal(surface(...nearCorner), car.top)
  distantReads = 0
  assert.equal(surface(...local(2.39, 1.06)), -2)
  assert.equal(surface(...local(2.37, 1.08)), -2)
  assert.equal(distantReads, 0, 'cached searches do not scan distant cars')
  scene.visible = false
  assert.equal(surface(...nearCorner), -2)
  scene.visible = true
  street.cars = [{ ...car, top: 0.9 }]
  assert.equal(surface(...nearCorner), 0.9)
  street.cars = []
  assert.equal(surface(...nearCorner), -2)
})
