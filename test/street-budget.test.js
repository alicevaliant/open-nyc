import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import {
  BufferAttribute,
  BufferGeometry,
  Matrix4,
  Mesh,
  OrthographicCamera,
  Scene,
  Vector3,
} from 'three'
import { cameraFrustum } from '../src/culling.js'
import { citySurface } from '../src/surfaces.js'
import { layout, maxProps } from '../src/road-layout.js'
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

// Two intersections and their props, well separated on either side of the camera.
function testStreets() {
  const p = { x: 1633.4, z: -3840.7, y: 15 }
  const roads = []
  for (const side of [-1, 1]) {
    const z = p.z + side * 75
    roads.push(p.x - 65, z, p.x + 65, z, 6.5, 0, p.x, z - 35, p.x, z + 35, 6.5, 0)
  }
  return { p, tiles: [roads] }
}

function liveMatrices({ count, instanceMatrix: { array, itemSize } }) {
  return Array.from({ length: count }, (_, i) => [...array.slice(i * itemSize, (i + 1) * itemSize)])
}

test('rotation compacts live matrices without refreshing layout or dropping offscreen collision', () => {
  const { p, tiles } = testStreets()
  const scene = new Scene()
  const street = streets(scene, undefined, mesh)
  street.update(p, tiles)
  const { paving, cars, furniture } = street
  const objects = scene.children[0].children.filter((o) => o.isInstancedMesh)
  const full = objects.map(liveMatrices)
  const camera = new OrthographicCamera(-150, 150, 80, -80, 2, 200)
  camera.position.set(p.x, p.y, p.z)
  const frustumFor = cameraFrustum()
  const frustum = frustumFor(camera)
  const surface = citySurface({ tileAt: () => [], ground: () => 0, landmarks: mesh(), street })
  const behind = [cars.find((o) => o.z > p.z), furniture.find((o) => o.z > p.z)]

  function face(side, turn = 0) {
    camera.lookAt(p.x + turn, p.y, p.z + side)
    assert.equal(frustumFor(camera), frustum, 'camera updates use the same frustum object')
    street.update(p, tiles, frustum)
    assert.deepEqual(
      objects.map(liveMatrices),
      full.map((matrices) => matrices.filter((m) => Math.sign(m[14] - p.z) === side)),
    )
    assert.ok(objects.some((o) => o.visible) && objects.some((o, i) => o.count < full[i].length))
    assert.equal(street.paving, paving)
    assert.equal(street.cars, cars)
    assert.equal(street.furniture, furniture)
  }
  face(-1)
  for (const o of behind) {
    assert.ok(o, 'offscreen vehicle and furniture are present in the layout')
    assert.equal(surface(o.x, o.z), o.top)
  }
  // Simulate the renderer consuming any queued upload.
  for (const o of objects) o.instanceMatrix.clearUpdateRanges()
  const versions = objects.map((o) => o.instanceMatrix.version)
  face(-1, 0.03)
  assert.deepEqual(
    objects.map((o) => o.instanceMatrix.version),
    versions,
  )
  assert.ok(objects.every((o) => o.instanceMatrix.updateRanges.length === 0))

  face(1)
  for (const o of objects) o.instanceMatrix.clearUpdateRanges()
  const beforeEmpty = objects.map((o) => o.instanceMatrix.version)
  camera.lookAt(p.x, p.y + 1, p.z)
  street.update(p, tiles, frustumFor(camera))
  assert.ok(objects.every((o) => o.count === 0 && !o.visible))
  assert.deepEqual(
    objects.map((o) => o.instanceMatrix.version),
    beforeEmpty,
  )
  face(-1)
  for (const o of objects.filter((o) => o.visible)) {
    assert.deepEqual(o.instanceMatrix.updateRanges, [{ start: 0, count: o.count * 16 }])
  }
  street.update(p, tiles)
  assert.deepEqual(objects.map(liveMatrices), full, 'callers without a frustum see the full layout')
})

test('a rotated signal stays visible when its suspended head enters before its post', () => {
  const { p, tiles } = testStreets()
  const signal = layout(tiles, p).items.find((o) => o.type === 'red' && Math.cos(o.rotation) < -0.9)
  assert.ok(signal)
  const matrix = new Matrix4().makeRotationY(signal.rotation).setPosition(signal.x, signal.y, signal.z)
  const head = new Vector3(0.21, 6.19, -4).applyMatrix4(matrix) // center of the red lens
  const camera = new OrthographicCamera(-0.2, 0.2, 0.2, -0.2, 0.1, 3)
  camera.position.copy(head).add(new Vector3(0, 2, 0))
  camera.up.set(0, 0, -1)
  camera.lookAt(head)
  const frustum = cameraFrustum()(camera)
  assert.ok(frustum.containsPoint(head))
  assert.ok(!frustum.containsPoint(new Vector3(signal.x, head.y, signal.z)))

  const scene = new Scene()
  const street = streets(scene, undefined, mesh)
  street.update(p, tiles, frustum)
  const objects = scene.children[0].children.filter((o) => o.isInstancedMesh)
  assert.ok(objects.some((o) => !o.visible && o.count === 0 && o.instanceMatrix.version === 0))
  assert.ok(
    objects.some(
      (o) =>
        o.visible &&
        liveMatrices(o).some((m) => m[12] === Math.fround(signal.x) && m[14] === Math.fround(signal.z)),
    ),
    'the overhanging signal must not be culled by its origin or unrotated extent',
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
