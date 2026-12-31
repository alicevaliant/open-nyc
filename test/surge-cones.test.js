import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, BufferAttribute, BufferGeometry, PerspectiveCamera, Vector3 } from 'three'
import { applySelection } from '../src/block.js'
import { streetShadows } from '../src/occlusion.js'
import { liftBuildings } from '../src/relief.js'

function walls(...segments) {
  const p = [],
    idx = []
  for (const [x, z, X, Z] of segments) {
    const a = p.length / 3
    p.push(x, -2, z, X, -2, Z, X, 22, Z, x, 22, z)
    idx.push(a, a + 1, a + 2, a + 2, a + 3, a)
  }
  return new BufferGeometry()
    .setAttribute('position', new BufferAttribute(Float32Array.from(p), 3))
    .setIndex(idx)
}

function view() {
  const camera = new PerspectiveCamera(60, 1.5, 0.25, 10000)
  camera.position.set(0, 2, 0)
  function hidden(target, ...ranges) {
    const shadows = streetShadows(camera)
    for (const [g, start = 0, end = g.index.count] of ranges) shadows.add(g, start, end)
    shadows.merge()
    return shadows.hidden(target)
  }
  return { camera, hidden }
}

function box(x, z) {
  return new Box3(new Vector3(x - 5, -2, z - 5), new Vector3(x + 5, 45, z + 5))
}

test('merging two districts never extends the cached wall when its neighbour drops out', () => {
  const { camera, hidden } = view()
  const g = walls([-10, -20, 1, -20], [-1, -20, 10, -20])
  const right = box(150, -500)
  assert.equal(hidden(right, [g, 0, 6], [g, 6, 12]), true)
  camera.rotation.y += 0.5
  assert.equal(hidden(right, [g, 0, 6]), false)
  assert.equal(hidden(right, [g, 0, 12]), true)
  assert.equal(hidden(right, [g, 0, 9]), false)
})

test('resting views respond to live index masks, terrain and replacement buffers', () => {
  const { camera, hidden } = view()
  const g = walls([-10, -20, 10, -20])
  g.userData.buildings = [0, -20, 0, 6, 1000001]
  const blocked = () => hidden(box(0, -500), [g])
  assert.equal(blocked(), true)
  const index = g.index
  g.setIndex([0, 0, 0, 0, 0, 0])
  assert.equal(blocked(), false)
  g.setIndex(index)
  assert.equal(blocked(), true)
  applySelection(g, { x: 0, z: -20 }, new Map([[1000001, {}]]))
  assert.equal(blocked(), false)
  applySelection(g, null)
  assert.equal(blocked(), true)
  camera.position.y = 17
  assert.equal(blocked(), false)
  liftBuildings(g, () => 2)
  assert.equal(blocked(), true)
  camera.near = 20
  assert.equal(blocked(), false)
})

test('atan2 distinguishes signed zero at the wraparound seam', () => {
  const { camera, hidden } = view()
  const g = walls([-20, -10, -20, -0], [-20, -0, -20, 10])
  const target = box(-500, -1)
  assert.equal(hidden(target, [g]), true)
  camera.position.z = -0
  assert.equal(hidden(target, [g]), false)
})
