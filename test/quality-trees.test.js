import assert from 'node:assert/strict'
import test from 'node:test'
import * as THREE from 'three'
import { grades } from '../src/grades.js'
import { grove } from '../src/grove.js'

function stand() {
  const treeView = { value: new THREE.Vector3(0, 2, 0) }
  const treeDetail = { value: grades.standard.leaves }
  const trees = [-170, -100, -60, 0, 168].map((x) => ({ x, y: 0, z: 0, height: 14 }))
  const [wood, cards] = grove(trees, new THREE.Texture(), { treeDetail, treeView }).children
  return { treeView, treeDetail, wood, cards, leaves: wood.children[0] }
}

test('switching quality while stationary repacks both solid layers and preserves offscreen trees', () => {
  const { wood, leaves, treeView, treeDetail } = stand()
  const bounds = wood.boundingSphere.clone()
  const roots = (mesh) => Array.from({ length: mesh.count }, (_, i) => mesh.instanceMatrix.array[i * 16 + 12])
  const update = (grade) => {
    treeDetail.value = grade.leaves
    wood.userData.near(treeView.value)
    assert.ok(bounds.equals(wood.boundingSphere))
    return [roots(wood), roots(leaves)]
  }
  const full = update(grades.standard)
  assert.deepEqual(full, [[-170, -100, -60, 0, 168], [-100, -60, 0]])
  assert.deepEqual(update(grades.low), [[-100, -60, 0], [-60, 0]])
  assert.deepEqual(update(grades.photoreal), full)
  const version = leaves.instanceMatrix.version
  assert.deepEqual(update(grades.high), full)
  assert.equal(leaves.instanceMatrix.version, version)
})

test('Low halves complete card layers without losing a tree or changing the distance budget', () => {
  const { cards, treeDetail } = stand()
  const count = cards.instanceMatrix.count / 4
  for (const layers of [4, 2, 1]) {
    cards.count = layers * count
    for (const grade of [grades.low, grades.low, grades.standard]) {
      treeDetail.value = grade.leaves
      cards.onBeforeRender()
      const expected = grade === grades.low ? Math.max(1, layers / 2) : layers
      assert.equal(cards.count, count * expected)
      cards.onAfterRender()
      assert.equal(cards.count, count * layers)
    }
  }
})

test('bark, close foliage and distant cards all advertise both still passes and share the observer', () => {
  const { wood, leaves, cards, treeView, treeDetail } = stand()
  for (const { material } of [wood, leaves, cards]) {
    assert.ok(material.uniforms.treeView === treeView)
    assert.ok(material.uniforms.treeDetail === treeDetail)
    assert.ok(material.fragmentShader.includes('PLATE') && material.fragmentShader.includes('DEPTH'))
    assert.ok(!material.transparent)
  }
})
