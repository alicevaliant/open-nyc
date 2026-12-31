import assert from 'node:assert/strict'
import test from 'node:test'
import * as THREE from 'three'
import { grades } from '../src/grades.js'
import { grove } from '../src/grove.js'

function stand(xs) {
  const treeDetail = { value: grades.low.leaves }
  const trees = xs.map((x) => ({ x, y: 0, z: 0, height: 14 }))
  const [wood, cards] = grove(trees, new THREE.Texture(), { treeDetail }).children
  return { wood, cards, leaves: wood.children[0], treeDetail }
}

test('empty solids skip renderer setup without hiding cards or dropping pending ranges', () => {
  const { wood, leaves, cards } = stand([-100, -60, 0, 168])
  function near(x) {
    wood.visible = true // The tile passed the outer distance check.
    wood.userData.near({ x, z: 0 })
    assert.ok(cards.visible)
    return [wood.visible, leaves.visible, wood.count, leaves.count]
  }
  assert.deepEqual(near(0), [true, true, 3, 2])
  assert.deepEqual(near(225), [true, true, 1, 1]) // Culled before the renderer saw the update.
  assert.deepEqual(near(288), [false, false, 0, 0])
  assert.deepEqual(near(289), [false, false, 0, 0])
  for (const attr of [wood.instanceMatrix, leaves.instanceMatrix, leaves.instanceColor])
    assert.deepEqual(attr.updateRanges, [{ start: 0, count: attr.itemSize }])
  assert.deepEqual(near(256), [true, false, 1, 0])
  assert.deepEqual(near(0), [true, true, 3, 2])
  assert.equal(leaves.instanceMatrix.array[12], -60)
})

test('close crowns trim only a collapsed tail for this eye, without changing the cell pack', () => {
  const { wood, leaves, treeDetail } = stand([0, 72, 72.5, 85])
  wood.userData.near({ x: 0, z: 0 })
  const camera = new THREE.PerspectiveCamera()
  function draw(x, pass = leaves.material) {
    // Like the wet mirror, use a world transform distinct from camera.position.
    camera.matrixWorld.makeTranslation(x, 0, 0)
    leaves.onBeforeRender(null, null, camera, leaves.geometry, pass)
    const count = leaves.count
    leaves.onAfterRender()
    assert.equal(leaves.count, 4)
    return count
  }
  const version = leaves.instanceMatrix.version
  // The Low radius is 72.45 m; retain a precision margin around the threshold.
  assert.equal(draw(0), 3)
  assert.equal(draw(24), 4)
  assert.equal(draw(500), 0)
  assert.equal(draw(500, { defines: { DEPTH: 1 } }), 4)
  assert.equal(draw(500, { defines: { PLATE: 1 } }), 4)
  assert.equal(leaves.instanceMatrix.version, version)
  treeDetail.value = grades.standard.leaves
  wood.userData.near({ x: 0, z: 0 })
  assert.equal(draw(0), 4)
})
