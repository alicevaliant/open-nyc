import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile } from '../../../support/house-mesh.js'
import { Vector3, Ray } from 'three'
import { Batch, features } from '../../../src/tiles.js'
import { brickFace } from '../../../src/row-frame.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import site from '../../../surveys/1062244.json' with { type: 'json' }

function selected(tile, id) {
  const buildings = loadHouseTile(tile.join('-')).building
  const match = studiesFor(tile.join(','))
  const batch = new Batch()
  let count = 0
  for (const feature of features(buildings)) {
    if (feature.id !== id) continue
    for (const ring of feature.loadGeometry()) {
      const draw = match(feature, [ring], site.bin)
      if (!draw) continue
      assert.equal(match(feature, [ring], 0), undefined)
      draw(batch)
      count++
    }
  }
  assert.equal(count, 1)
  return batch.pack()
}

const { position, index, detail } = selected(site.tile, site.feature)
const [a, b] = site.ring
const theta = Math.atan2(b[1] - a[1], b[0] - a[0])
const vertices = []
for (let i = 0; i < position.length; i += 3) {
  const p = new Vector3().fromArray(position, i)
  p.sub(new Vector3(a[0] * TILE / 4096, -0.68, a[1] * TILE / 4096))
  vertices.push(p.applyAxisAngle(new Vector3(0, 1, 0), theta))
}

function first(x, y, z, dy, dz) {
  const ray = new Ray(new Vector3(x, y, z), new Vector3(0, dy, dz))
  let result, distance = Infinity
  const point = new Vector3()
  for (let i = 0; i < index.length; i += 3) {
    const hit = ray.intersectTriangle(vertices[index[i]], vertices[index[i + 1]], vertices[index[i + 2]], false, point)
    if (!hit || point.distanceTo(ray.origin) >= distance) continue
    distance = point.distanceTo(ray.origin)
    result = { y: point.y, z: point.z, kind: detail[3 * index[i] + 2] }
  }
  return result
}
const roof = (x, d) => first(x, 120, -d, -1, 0).y
const front = (x, y) => first(x, y, 5, 0, -1)
const close = (a, b) => assert.ok(Math.abs(a - b) < 0.003, `${a} not near ${b}`)

test('1062244: finite packed mesh within the street study budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
})

test('West 153rd Street: no second nave in the south tile buffer', () => {
  assert.equal(selected([4826, 6153], 36282640).index.length, 0)
})

test('two high flanking lights, paired recessed doors, arch and roundel', () => {
  for (const x of [1.1, 6.59]) {
    assert.ok(front(x, 3.82).kind > 9.125)
    close(front(x, 6.83).z, 0.14)
  }
  for (const x of [3.2, 4.48]) assert.ok(front(x, 2.8).z < -0.1)
  close(front(3.85, 6.55).z, 0.67)
  close(front(3.85, 8.3).z, 0.11)
})

test('six recessed panes and a semicircular fan under each projected hood', () => {
  for (const x of [1.1, 6.59]) {
    for (let i = 0; i < 6; i++) {
      const glass = front(x, 2.4 + i * 0.7)
      assert.ok(glass.kind > 9.125)
      close(glass.z, -0.16)
      close(front(x, 2.75 + i * 0.7).z, -0.045)
    }
    close(front(x, 6.45).z, -0.16)
    for (const dx of [-0.5, 0, 0.5]) assert.equal(front(x + dx, 7.2).kind, brickFace)
  }
})

test('both hood brackets narrow towards the wall and both door crosses have a descending foot bar', () => {
  for (const x of [2.17, 5.53]) {
    close(front(x, 4.47).z, 0.67)
    assert.ok(front(x, 4.2).z > front(x, 3.5).z)
    close(front(x, 3.25).z, 0)
  }
  for (const x of [3.37, 4.33]) {
    close(front(x - 0.12, 2.31).z, -0.095)
    close(front(x + 0.12, 2.16).z, -0.095)
    close(front(x + 0.12, 2.31).z, -0.158)
  }
})

test('cupola rises above the front shoulder, sloping roof behind', () => {
  close(roof(3.94, 2.53), 16.45)
  assert.ok(roof(4.5, 2.53) > 14.4)
  close(roof(2, 3), 11.12)
  for (const d of [6, 12, 18]) close(roof(4, d), 8.95 - 0.023 * d)
})
