import assert from 'node:assert/strict'
import test from 'node:test'
import * as THREE from 'three'
import { entrance, entranceDimensions } from '../src/entrance.js'

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} differs from ${b}`)

test('the entrance fits the declared centered footprint and the city mesh contract', () => {
  const geometry = entrance()
  const { position, detail, tint } = geometry.attributes
  assert.ok(geometry.isBufferGeometry)
  const index = geometry.getIndex()
  assert.ok(index.count > 0 && index.count % 3 === 0 && index.count / 3 <= 1200)
  assert.ok(index.array.every((i) => i < position.count))
  assert.ok(position.array.every(Number.isFinite))
  assert.equal(position.itemSize, 3)
  assert.equal(detail.itemSize, 3)
  assert.equal(detail.count, position.count)
  assert.ok(detail.array.every((v, i) => (i % 3 === 1 ? v >= 0.7 - 1e-6 && v <= 1.15 + 1e-6 : v === 0)))
  assert.equal(tint.itemSize, 3)
  assert.equal(tint.count, position.count)
  assert.ok(tint.array instanceof Uint8Array)
  assert.equal(tint.normalized, true)

  const { min, max } = geometry.boundingBox
  const { width, length, height } = entranceDimensions
  assert.ok(width <= 2.1 && length <= 5.8)
  close(min.x, -width / 2)
  close(max.x, width / 2)
  close(min.z, -length / 2)
  close(max.z, length / 2)
  close(min.y, 0)
  close(max.y, height)
})

test('the open +Z mouth leads down through exposed stair treads to a dark landing', () => {
  const geometry = entrance()
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }))
  function hit(x, y, z, dx, dy, dz) {
    const cast = new THREE.Raycaster(new THREE.Vector3(x, y, z), new THREE.Vector3(dx, dy, dz))
    return cast.intersectObject(mesh)[0]
  }
  const down = (x, z) => hit(x, 5, z, 0, -1, 0)
  const red = (h) => geometry.attributes.tint.getX(h.face.a)
  const samples = [2.8, 2.52, 2.18, 1.84, 1.5, 1.16, 0.82, 0.48, 0.14, -2].map((z) => down(0, z))
  for (const [i, point] of samples.entries()) {
    assert.ok(point.point.y > 0 && point.point.y < 0.3)
    if (i) {
      assert.ok(point.point.y < samples[i - 1].point.y)
      assert.ok(red(point) < red(samples[i - 1]))
    }
  }
  assert.equal(hit(0, 0.8, 3, 0, 0, -1), undefined)
  const board = hit(0.69, 2.17, 3, 0, 0, -1)
  assert.ok(board && red(board) < 0.1)
  for (const x of [-0.88, 0.88]) close(down(x, 2.67).point.y, entranceDimensions.height)
})
