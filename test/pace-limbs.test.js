import assert from 'node:assert/strict'
import test from 'node:test'
import * as THREE from 'three'
import { grove } from '../src/grove.js'

test('tree uploads merge skipped writes per layer and restore clipped slots on regrowth', () => {
  const trees = [1, 2, 3, 4, 5, 6].map((x) => ({ x, y: 0, z: 0, height: 10 }))
  const [wood] = grove(trees, new THREE.Texture(), {}).children
  const [leaves] = wood.children
  const attrs = [wood.instanceMatrix, leaves.instanceMatrix, leaves.instanceColor]
  const camera = new THREE.PerspectiveCamera()
  function show(...xs) {
    wood.userData.prepareTrees(camera, {
      intersectsBox: ({ min, max }) => xs.includes(Math.round((min.x + max.x) / 2)),
    })
    for (const mesh of [wood, leaves]) {
      assert.equal(mesh.count, xs.length)
      for (const [i, x] of xs.entries()) assert.equal(mesh.instanceMatrix.array[i * 16 + 12], x)
    }
  }
  function span(attr, first, count) {
    assert.deepEqual(attr.updateRanges, [{ start: first * attr.itemSize, count: count * attr.itemSize }])
  }

  wood.userData.near(camera.position)
  for (const attr of attrs) attr.onUploadCallback() // initial bufferData
  show(1, 2, 4, 5, 6)
  for (const attr of attrs) span(attr, 2, 3)
  show(1, 3, 4, 5, 6) // Only slot 1 changed, but slots 2–4 still need uploading.
  for (const attr of attrs) span(attr, 1, 4)
  wood.instanceMatrix.onUploadCallback()
  show(1, 3, 4, 6)
  span(wood.instanceMatrix, 3, 1)
  span(leaves.instanceMatrix, 1, 3)
  span(leaves.instanceColor, 1, 3)
  for (const attr of attrs) attr.onUploadCallback()
  show(1, 3, 4, 5, 6)
  for (const attr of attrs) span(attr, 3, 2)
  for (const attr of attrs) attr.onUploadCallback()
  show(1, 2, 4, 5, 6)
  for (const attr of attrs) span(attr, 1, 1)
})
