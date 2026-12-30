import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1076254.json' with { type: 'json' }

const tile = gunzipSync(readFileSync(new URL('../../../public/harbor/14-4825-6155.gz', import.meta.url)))
const feature = [...features(decode(tile).building)].find(f => f.id === spec.feature)
const lookup = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter(r => lookup(feature, [r], spec.bin))
assert.equal(rings.length, 1)
const mesh = new Batch()
lookup(feature, rings, spec.bin)(mesh)
const { position, detail, index } = mesh.pack()
const points = []
const angle = 29 * Math.PI / 180, u = Math.cos(angle), v = Math.sin(angle)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - spec.ring[0][0] * TILE / 4096
  const z = position[i + 2] - spec.ring[0][1] * TILE / 4096
  points.push(new Vector3(u*x+v*z, position[i + 1] + 0.68, u*z-v*x))
}

test('222 Riverside Drive: packed drawing is finite and requires the correct polygon and BIN', () => {
  assert.equal(feature.properties.render_height, 68)
  assert.equal(lookup(feature, rings, 0), undefined)
  assert.equal(lookup(feature, [[...rings[0]].reverse()], spec.bin), undefined)
  assert.ok(index.length > 0 && index.length < 12000 * 3)
  for (let i = 0; i < index.length; i += 3) {
    const t = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(Number.isFinite(t.getArea()) && t.getArea() > 1e-9)
  }
})

function hit(x, y, z, dx, dy, dz) {
  const ray = new Ray(new Vector3(x, y, z), new Vector3(dx, dy, dz)),
    p = new Vector3()
  let nearest = Infinity,
    found
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i],
      b = index[i + 1],
      c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const distance = p.distanceTo(ray.origin)
    if (distance >= nearest) continue
    nearest = distance
    found = { x: p.x, y: p.y, z: p.z, kind: detail[3 * a + 2], distance }
  }
  return found
}
function near(value, expected, margin = 0.004) {
  assert.ok(Math.abs(value - expected) < margin, `${value} vs ${expected}`)
}
const top = (x,z) => hit(x,80,z,0,-1,0).y

test('Riverside: two deep recesses, three roof terraces and a shorter east end', () => {
  near(top(7,.69),42.64)
  near(top(7,-1),49.1)
  near(top(7,-3),55.44)
  near(top(7,-7),61.8)
  near(top(35,-11),55.44)
  near(top(17,-12),70.99)
  near(top(22,-12),72.36)
  assert.equal(hit(17,75,1,0,-1,0),undefined)
  assert.equal(hit(13,75,-18,0,-1,0),undefined)
})

test('Five lights on West 94th with a pair on the recessed return, separated by a belt', () => {
  for (const y of [3.28,6,9.31,34.72,37.82,40.7]) {
    for (const x of [2.8,4.88,7.36,8.89,10.82]) {
      const p = hit(x,y,5,0,0,-1)
      assert.equal(p.kind,9.375)
      assert.ok(p.z > 1.55)
    }
    for (const x of [15.58,18.86]) {
      const p = hit(x,y,5,0,0,-1)
      assert.equal(p.kind,9.375)
      assert.ok(p.z<.12)
    }
  }
  const trim = hit(7.36,36.95,5,0,0,-1)
  assert.equal(trim.kind,0)
  assert.ok(trim.z>1.68)
})
