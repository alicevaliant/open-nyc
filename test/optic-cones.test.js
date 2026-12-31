import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, BufferAttribute, BufferGeometry, PerspectiveCamera, Vector3 } from 'three'
import { streetShadows } from '../src/occlusion.js'

test('moving shadows recognize only complete walls in the current live buffers', () => {
  const camera = new PerspectiveCamera(60, 1.5, 0.25, 10000)
  camera.position.set(0, 2, 0)
  const g = new BufferGeometry()
  const p = Float32Array.of(-10, -2, -20, 10, -2, -20, 10, 22, -20, -10, 22, -20)
  g.setAttribute('position', new BufferAttribute(p, 3))
  g.setIndex([0, 0, 0, 0, 1, 2, 2, 3, 0])
  const target = new Box3(new Vector3(-5, -2, -505), new Vector3(5, 45, -495))
  function blocked(end = 9) {
    camera.position.x += 0.1
    const shadows = streetShadows(camera)
    shadows.add(g, 0, end)
    shadows.merge()
    return shadows.hidden(target)
  }
  assert.equal(blocked(), true)
  assert.equal(blocked(6), false)
  assert.equal(blocked(), true)
  // Same attribute, same version, but the wall now starts a triangle earlier.
  g.index.array = Uint16Array.of(0, 1, 2, 2, 3, 0, 0, 0, 0)
  assert.equal(blocked(), true)
  g.attributes.position.array = p.slice()
  g.attributes.position.array[1] = 0
  assert.equal(blocked(), false)
  g.attributes.position.array[1] = -2
  g.attributes.position.needsUpdate = true
  assert.equal(blocked(), true)
  g.index.array[5] = 1
  g.index.needsUpdate = true
  assert.equal(blocked(), false)
})
