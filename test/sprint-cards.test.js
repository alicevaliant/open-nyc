import assert from 'node:assert/strict'
import test from 'node:test'
import * as THREE from 'three'
import { grove } from '../src/grove.js'
import { reflections } from '../src/reflections.js'

function stand(xs) {
  const trees = xs.map((x) => ({ x, y: 0, z: -108, height: 20 }))
  const treeDetail = { value: 1 }
  const cards = grove(trees, new THREE.Texture(), { treeDetail }).children[1]
  cards.computeBoundingSphere()
  const bounds = cards.boundingSphere.clone()
  const { instanceMatrix: poses, instanceColor: colors, material } = cards
  const camera = new THREE.PerspectiveCamera(2 * Math.atan(0.3) * 180 / Math.PI, 1, 0.1, 400)
  camera.position.y = 10
  function draw(layers, detail = 1, eye = camera, pass = material) {
    cards.count = xs.length * layers
    cards.material = pass
    treeDetail.value = detail
    eye.updateMatrixWorld()
    cards.onBeforeRender(null, null, eye, cards.geometry, pass)
    const budget = xs.length * (detail < 1 ? Math.max(1, layers / 2) : layers)
    const count = cards.count
    assert.ok(count >= 0 && count <= budget)
    if (pass !== material) assert.equal(count, budget)
    // Independently project the four full-size corners of every omitted card.
    for (let i = count; i < budget; i++) {
      const m = poses.array, k = 16 * i
      const at = new THREE.Vector3().fromArray(m, k + 12).applyMatrix4(eye.matrixWorldInverse)
      const box = new THREE.Box3()
      for (const dx of [-0.5, 0.5]) for (const dy of [-0.5, 0.5]) {
        const point = at.clone().add(new THREE.Vector3(dx * m[k], dy * m[k + 5], 0))
        box.expandByPoint(point.applyMatrix4(eye.projectionMatrix))
      }
      assert.ok(box.min.x > 1 || box.max.x < -1 || box.min.y > 1 || box.max.y < -1)
    }
    cards.onAfterRender()
    assert.equal(cards.count, xs.length * layers)
    assert.ok(cards.visible && cards.boundingSphere.equals(bounds))
    assert.equal(poses.version + colors.version, 0)
    return count
  }
  return { draw, camera }
}

test('card trimming respects each layer, view offset, mirror and replacement pass without uploads', () => {
  const { draw, camera } = stand([-20, 10, 70, 110, 130, 160])
  assert.equal(draw(4), 20)
  for (const layers of [1, 4, 2]) for (const detail of [1, 0.45]) {
    const initial = draw(layers, detail)
    camera.setViewOffset(1200, 1200, 600, 0, 600, 1200)
    draw(layers, detail)
    camera.clearViewOffset()
    draw(layers, detail, reflections(null, null).aim(camera))
    for (const stage of ['PLATE', 'DEPTH']) draw(layers, detail, camera, { defines: { [stage]: 1 } })
    assert.equal(draw(layers, detail), initial)
  }
})

test('a side clump can reach the view when its top and the rest of the stand miss', () => {
  const { draw, camera } = stand([100, 110, 120, 41])
  assert.equal(draw(2), 8)
  camera.position.x = -100
  assert.equal(draw(4), 0)
  camera.position.x = 110
  assert.equal(draw(4), 15)
  camera.position.x = 0
  assert.equal(draw(4, 0.45), 8)
})
