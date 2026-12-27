import assert from 'node:assert/strict'
import test from 'node:test'
import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  Raycaster,
  Vector3,
} from 'three'
import { Batch } from '../src/tiles.js'
import { harbor } from '../src/landmarks.js'
import { indexSurface } from '../glide/surfaces.js'

const { position, index } = harbor(new Batch())

test('Brooklyn Bridge towers have two open, pointed portals below a solid header', () => {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(position, 3))
  geometry.setIndex(new BufferAttribute(index, 1))
  const bridge = new Mesh(geometry, new MeshBasicMaterial({ side: DoubleSide }))
  const along = new Vector3(336, 0, 352).normalize()
  const across = new Vector3(-along.z, 0, along.x)
  for (const [x, z] of [
    [470, 744],
    [806, 1096],
  ]) {
    function blocked(y, b) {
      const start = new Vector3(x, y, z).addScaledVector(along, -9).addScaledVector(across, b)
      return new Raycaster(start, along, 0, 18).intersectObject(bridge).length > 0
    }
    for (const b of [-6.5, 6.5]) {
      assert.equal(blocked(73, b), false)
      assert.equal(blocked(76, b), true)
    }
    assert.equal(blocked(73, 0), true)
  }
})

test('the double-ended ferry has solid bows and pilothouses on both ends', () => {
  const surface = indexSurface(position, index)
  const k = 1.07,
    c = Math.cos(-1.97) * k,
    s = Math.sin(-1.97) * k
  const height = (a, b) => surface(-497 + a * c - b * s, 1720 + a * s + b * c, -2)
  for (const side of [-1, 1]) {
    assert.ok(Math.abs(height(side * 30, 0) - 4 * k) < 1e-4)
    assert.ok(Math.abs(height(side * 19, 0) - 16.45 * k) < 1e-4)
  }
  assert.equal(height(31, 7), -2)
})

test('the always-resident harbor detail stays within its pre-polish triangle count', () => {
  assert.ok(index.length / 3 <= 5718)
})
