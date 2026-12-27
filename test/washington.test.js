import test from 'node:test'
import mapped from '../src/washington-data.json' with { type: 'json' }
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
import { project, rad } from '../src/geo.js'
import { washington } from '../src/washington.js'

const data = washington()

test('Washington Square is a bounded static city detail batch', () => {
  const { position, index, tint, detail } = data
  assert.ok(index.length < 65000 * 3)
  assert.equal(position.length, tint.length)
  assert.equal(position.length, detail.length)
  assert.ok(position.every(Number.isFinite))
  assert.ok(index.every((i) => i * 3 < position.length))
  const lenses = mapped.lamps.reduce((sum, lamp) => sum + (lamp[3] ? 4 : 18), 0)
  assert.equal(detail.filter((v, i) => i % 3 === 2 && v !== 0).length, lenses)
  for (let i = 0; i < index.length; i += 3) {
    const material = detail[3 * index[i] + 2]
    assert.ok(material === 0 || material === 9)
    assert.equal(detail[3 * index[i + 1] + 2], material)
    assert.equal(detail[3 * index[i + 2] + 2], material)
  }
})

test('The passage is open between solid marble piers; the vault spans overhead', () => {
  const geo = new BufferGeometry()
  geo.setAttribute('position', new BufferAttribute(data.position, 3))
  geo.setIndex(new BufferAttribute(data.index, 1))
  const model = new Mesh(geo, new MeshBasicMaterial({ side: DoubleSide }))
  const { x, z } = project(-73.9971025, 40.7312347)
  const c = Math.cos(32.56 * rad),
    s = Math.sin(32.56 * rad)
  function crossing(offset, h) {
    const eye = new Vector3(x + c * offset - s * 12, h, z + s * offset + c * 12)
    return new Raycaster(eye, new Vector3(s, 0, -c), 0, 24).intersectObject(model).length
  }
  for (const u of [-3, 0, 3]) assert.equal(crossing(u, 0.9), 0)
  for (const u of [-7, 7]) assert.ok(crossing(u, 0.9) > 0)
  assert.equal(crossing(0, 12), 0)
  assert.ok(crossing(0, 14) > 0)
  assert.ok(crossing(0, 20) > 0)
})

test('The central spray rises above the pool on the mapped axis', () => {
  const { x, z } = project(-73.99745165, 40.7308228)
  let peak = -Infinity
  for (let i = 0; i < data.position.length; i += 3) {
    const p = data.position
    if (Math.hypot(p[i] - x, p[i + 2] - z) < 2) peak = Math.max(peak, p[i + 1])
  }
  assert.ok(peak > 4 && peak < 6)
})
