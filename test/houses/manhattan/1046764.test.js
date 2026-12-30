import { test } from 'node:test'
import assert from 'node:assert/strict'
import { packHouse } from '../../../support/house-mesh.js'
import { Vector3, Triangle, Ray } from 'three'
import { TILE } from '../../../src/geo.js'
import { Batch } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import { draw } from '../../../src/houses/manhattan/1046764.js'
import spec from '../../../surveys/1046764.json' with { type: 'json' }

const { index, position, detail } = packHouse(draw, spec)
const origin = new Vector3(8268 * TILE / 4096, -0.68, -15882 * TILE / 4096)
const axis = new Vector3(-22, 0, -12).normalize()
const out = new Vector3(-axis.z, 0, axis.x)
const points = Array.from({ length: position.length / 3 }, (_, i) => {
  const p = new Vector3().fromArray(position, 3 * i).sub(origin)
  return new Vector3(p.dot(axis), p.y, p.dot(out))
})
const triangles = Array.from({ length: index.length / 3 }, (_, i) =>
  new Triangle(...Array.from(index.slice(3 * i, 3 * i + 3), j => points[j])))

function probe(x, y, z, down = false) {
  const ray = new Ray(new Vector3(x, y, z), down ? new Vector3(0, -1, 0) : new Vector3(0, 0, -1))
  let best
  for (const [i, t] of triangles.entries()) {
    const hit = ray.intersectTriangle(t.a, t.b, t.c, false, new Vector3())
    if (!hit) continue
    const h = down ? hit.y : hit.z
    if (!best || h > best.h) best = { h, kind: detail[3 * index[3 * i] + 2] }
  }
  return best
}

test('54 East 83rd: packed shell, rear notch and raised roof returns', () => {
  assert.ok(triangles.length < 12000 && triangles.every(t => t.getArea() > 1e-9))
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  const roof = (x, d) => probe(x, 30, -d, true)?.h
  for (const [x, d, h] of [[3, 2, 18.127], [7, 14, 17.491], [5, 8, 21.09],
    [7, 8, 20.355], [4, 18, 10.625], [7, 24, 10.563]]) {
    assert.ok(Math.abs(roof(x, d) - h) < 0.002)
  }
  assert.equal(roof(3, 24), undefined)
})

test('54 East 83rd: bowed three-light oriel, iron bars and paired sash', () => {
  const front = (x, h) => probe(x, h, 2)
  for (const x of [8.45, 9.39, 10.33]) assert.equal(front(x, 8).kind, 9.375)
  assert.ok(front(9.39, 8).h - front(8.45, 8).h > 0.29)
  for (const y of [4.46, 10.96, 15.07]) {
    for (const x of [8.5, 10.19]) assert.equal(front(x, y).kind, 9.375)
  }
  assert.ok(front(8.13, 3.55).h > 0.2)
  assert.ok(front(9.51, 19.34).h > 0.1)
})

test('54 East 83rd: suppress only the exact clipped copy', () => {
  const study = studiesFor('4825,6156')
  const feature = { id: 2048762140, extent: 4096, properties: { render_height: 19 } }
  const ring = [[4155, 534], [4150, 531], [4146, 539], [4140, 536], [4133, 549], [4125, 545], [4135, 523], [4132, 522], [4150, 490], [4160, 496], [4160, 524], [4155, 534]].map(([x, y]) => ({ x, y }))
  const batch = new Batch()
  study(feature, [ring], spec.bin)(batch)
  assert.equal(batch.indices.length, 0)
  assert.equal(study(feature, [ring], 1046765), undefined)
  ring[0].x++
  assert.equal(study(feature, [ring], spec.bin), undefined)
})
