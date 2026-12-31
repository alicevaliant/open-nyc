import assert from 'node:assert/strict'
import test from 'node:test'
import { BufferAttribute, BufferGeometry, Mesh, Scene } from 'three'
import { bindBays } from '../src/road-layout.js'
import { streets } from '../src/streets.js'

function parking() {
  // One vehicle model, ordered by distance, with enough space to cull any bay.
  const roads = new Float32Array()
  const all = [10, 20, 30, 40, 50, 60]
  bindBays(roads, all.flatMap((x) => [x, 0, 0, 0]))
  const p = { x: 0, y: 2, z: 0 }
  const scene = new Scene()
  const street = streets(scene, undefined, ({ position }) =>
    new Mesh(new BufferGeometry().setAttribute('position', new BufferAttribute(position, 3))),
  )
  street.update(p, [roads])
  const cars = scene.children[0].children.find((o) => o.isInstancedMesh)
  assert.equal(cars.count, all.length)
  const matrices = cars.instanceMatrix
  matrices.onUploadCallback() // First bufferData, not a partial update.
  assert.equal(matrices.updateRanges.length, 0)
  let visible
  const view = { intersectsBox: (b) => visible.some((x) => b.min.x <= x && x <= b.max.x) }
  function show(xs) {
    visible = xs
    street.update(p, [roads], xs ? view : undefined)
    const expected = xs ?? all
    assert.equal(cars.count, expected.length)
    for (let i = 0; i < cars.count; i++) assert.equal(matrices.array[i * 16 + 12], expected[i])
  }
  return { cars, matrices, show }
}

test('street prop compaction reuses uploaded tails and merges changes across skipped draws', () => {
  const { cars, matrices, show } = parking()
  const version = matrices.version
  cars.computeBoundingSphere()
  show([10, 20, 30, 40])
  assert.equal(cars.boundingSphere, null)
  show()
  assert.equal(matrices.version, version)
  assert.equal(matrices.updateRanges.length, 0)

  show([10, 20, 40, 50, 60])
  assert.deepEqual(matrices.updateRanges, [{ start: 32, count: 48 }])
  show([10, 30, 40, 50, 60])
  assert.deepEqual(matrices.updateRanges, [{ start: 16, count: 64 }])
})

test('a pending tail clipped out before a draw must upload when it returns', () => {
  const { matrices, show } = parking()
  show([10, 20, 30, 50])
  assert.deepEqual(matrices.updateRanges, [{ start: 48, count: 16 }])
  show([10, 20, 30])
  // The outstanding version must not trigger a full-capacity upload.
  assert.deepEqual(matrices.updateRanges, [{ start: 32, count: 16 }])
  matrices.onUploadCallback()
  const version = matrices.version
  show([10, 20, 30, 50])
  assert.ok(matrices.version > version)
  assert.deepEqual(matrices.updateRanges, [{ start: 48, count: 16 }])
})
