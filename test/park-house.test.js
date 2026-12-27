import test from 'node:test'
import assert from 'node:assert/strict'
import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  Raycaster,
  Vector3,
} from 'three'
import { parkHouse, parkHouseContains } from '../src/park-house.js'
import { indexSurface } from '../src/surfaces.js'

const { position, index, tint, detail } = parkHouse()

test('Park House stays at the dog run within the single low-building budget', () => {
  assert.ok(index.length < 15000 * 3)
  assert.ok(index.every((v) => v * 3 < position.length))
  assert.equal(detail.length, position.length)
  assert.equal(tint.length, position.length)
  for (let i = 0; i < position.length; i += 3) {
    assert.ok(position[i] > 456 && position[i] < 486)
    assert.ok(position[i + 1] > -1.2 && position[i + 1] < 3.8)
    assert.ok(position[i + 2] > -1883 && position[i + 2] < -1856)
  }
})

test('Dog run has built-in seat ledges; the park path can approach under the eaves', () => {
  const low = []
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i],
      b = index[i + 1],
      c = index[i + 2]
    if (Math.max(position[a * 3 + 1], position[b * 3 + 1], position[c * 3 + 1]) < 0) low.push(a, b, c)
  }
  const y = indexSurface(position, low)(468.159, -1868.675)
  assert.ok(y > -0.4 && y < -0.35)
  assert.ok(!parkHouseContains(468.159, -1868.675))
  assert.ok(parkHouseContains(467.763, -1868.248))
  assert.ok(parkHouseContains(479.946, -1859.252))
  assert.ok(parkHouseContains(458.798, -1877.327))
})

test('Trellis and porch roof are overhead, not obstructions between the granite piers', () => {
  const top = indexSurface(position, index)
  const porch = [474.048, -1873.573],
    gap = [473.969, -1874.951],
    pier = [474.906, -1874.115],
    interior = [471.953, -1871.397]
  for (const p of [gap, porch]) {
    assert.ok(top(...p) > 2.7)
    assert.ok(parkHouseContains(...p))
  }
  assert.ok(top(...interior) > 3)
  for (const p of [pier, interior]) assert.ok(!parkHouseContains(...p))

  const geo = new BufferGeometry()
  geo.setAttribute('position', new BufferAttribute(position, 3))
  geo.setIndex(new BufferAttribute(index, 1))
  const mesh = new Mesh(geo, new MeshBasicMaterial({ side: DoubleSide }))
  function approach([x, z]) {
    const d = new Vector3(-0.67, 0, 0.74).normalize()
    const eye = new Vector3(x, 0.8, z).addScaledVector(d, -2)
    return new Raycaster(eye, d).intersectObject(mesh)[0].distance
  }
  assert.ok(approach(pier) < 2)
  assert.ok(approach(gap) > 3.9 && approach(gap) < 4.4)
})
