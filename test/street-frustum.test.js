import assert from 'node:assert/strict'
import test from 'node:test'
import { BufferGeometry, Float32BufferAttribute, Mesh, PerspectiveCamera } from 'three'
import { applySelection } from '../src/block.js'
import { cameraFrustum, districts } from '../src/culling.js'
import { pickBuilding } from '../src/pick.js'
import { shell } from '../src/shell.js'

// One surface, a study (placeholder + three model spans), then a neighbour.
// The short final span crosses the view even though its first vertex is out.
function fixture() {
  const g = new BufferGeometry()
  const source = new Mesh(g)
  const positions = [],
    index = []
  function face(z, count, left = -2) {
    const i = positions.length / 3
    positions.push(left, -2, z, 2, -2, z, 0, 3, z)
    for (let n = 0; n < count; n++) index.push(i, i + 1, i + 2)
  }
  face(-50, 1)
  face(-10, 1)
  face(-20, 256)
  face(10, 256)
  face(-15, 1, -40)
  const end = index.length
  face(-35, 1)
  g.setAttribute('position', new Float32BufferAttribute(positions, 3))
  g.setAttribute('detail', new Float32BufferAttribute(new Float32Array(positions.length), 3))
  g.setIndex(index)
  g.userData.buildings = [0, -35, end, end + 3, 1000002, 0, -10, 3, end, 1000001]
  g.userData.studies = [{ slot: 5, count: 3 }]
  const proxy = shell(source, 3)
  districts(source, [0, 3, end, end + 3], 3)
  const camera = new PerspectiveCamera(60, 1.5, 0.14, 10000)
  return { source, g, end, camera, proxy }
}

test('only camera groups split: full blockers, partial picks and masks survive a study swap', () => {
  const { source, g, end, camera, proxy } = fixture()
  const view = cameraFrustum()(camera)
  const draw = () => {
    source.userData.cull(view)
    proxy.update(camera.position)
    return proxy.mesh.geometry.drawRange.count / 3
  }
  const pick = () => pickBuilding(camera, { x: 0, y: 0 }, [source])?.z
  // Refresh bounds while both halves are masked. Restoring uses the same
  // position version; the masked index cannot be the source of bounds.
  applySelection(g, { x: 0, z: -10 }, new Map([[1000001, {}]]))
  assert.equal(draw(), 3)
  assert.equal(pick(), -35)
  applySelection(g, null, null)
  assert.equal(draw(), 260)
  assert.equal(pick(), -15)
  const spans = (groups) => groups.map(({ start, count }) => [start, count])
  assert.deepEqual(spans(g.groups), [
    [0, 6 + 256 * 3],
    [end - 3, 6],
  ])
  assert.deepEqual(spans(source.userData.pickGroups({ intersectsBox: () => true })), [
    [0, 3],
    [3, 3 + 256 * 3],
    [end - 3, 3],
    [end, 3],
  ])
  const blockers = []
  source.userData.blockers({ reach: 200, add: (_, a, b) => blockers.push([a, b]) }, camera.position)
  assert.deepEqual(blockers, [
    [3, end],
    [end, end + 3],
  ])
  let tested = 0
  source.userData.cull(view, { hidden: () => ++tested === 2 })
  assert.equal(tested, 3)
  assert.equal(pick(), -35)
  applySelection(g, null, null, false)
  assert.equal(draw(), 3)
  assert.equal(pick(), -10)
  applySelection(g, null, null, true)
  assert.equal(draw(), 260)
  assert.equal(pick(), -15)
})

test('position refresh retains a model span on a float32 camera edge', () => {
  const { source, g, camera } = fixture()
  const position = g.attributes.position
  const view = cameraFrustum()
  source.userData.cull(view(camera))
  assert.equal(g.groups.length, 2)
  // At this city coordinate the shader rounds the eye to 10000 before
  // subtracting it. The left edge is just visible despite the CPU projection.
  camera.position.x = 9999.99952
  for (let i = 0; i < position.count; i++) position.setX(i, position.getX(i) + 10000)
  for (let i = 9; i < 12; i++)
    position.setXYZ(i, 10000.2158203125 + (i === 10 ? 1 : 0), i - 10, -0.2495)
  position.needsUpdate = true
  source.userData.cull(view(camera))
  assert.equal(g.groups.length, 1)
  assert.equal(g.groups[0].count, g.index.count)
})
