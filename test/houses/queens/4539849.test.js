import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/4539849.json' with { type: 'json' }

const tile = gunzipSync(readFileSync(new URL('../../../public/harbor/14-4834-6155.gz', import.meta.url)))
const feature = [...features(decode(tile).building)].find(f => f.id === spec.feature)
const lookup = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter(r => lookup(feature, [r], spec.bin))
assert.equal(rings.length, 1)
const mesh = new Batch()
lookup(feature, rings, spec.bin)(mesh)
const { position, detail, index } = mesh.pack()
const points = []
const angle = 220 * Math.PI / 180, u = Math.cos(angle), v = Math.sin(angle)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - spec.ring[0][0] * TILE / 4096
  const z = position[i + 2] - spec.ring[0][1] * TILE / 4096
  points.push(new Vector3(u*x+v*z, position[i + 1] + 1.78, u*z-v*x))
}

test('Fort Totten · The Castle: packed drawing is finite and requires the correct polygon and BIN', () => {
  assert.equal(feature.properties.render_height, 11)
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
const top = (x,z) => hit(x,16,z,0,-1,0).y

test('Castle octagons, center, sloping rear roof and two separate porch roofs', () => {
  near(top(-8.86,-4.91),11.9)
  near(top(14.32,-4.69),11.9)
  near(top(2.55,-4.65),11.26)
  near(top(7,-19.75),6.827)
  near(top(7,-15.75),7.615)
  near(top(2.55,-1.52),4.54)
  near(top(18.5,-9.8),4.54)
  near(top(2.55,.32),.5175)
  near(top(20.8,-9.8),.1725)
})

test('Castle: three tiers on the octagons but only two on the links', () => {
  for (const x of [-8.57,14.53]) for (const h of [2,5.4,8.4]) {
    assert.equal(hit(x,h,2,0,0,-1).kind,9.375)
  }
  for (const h of [1.9,5.2]) assert.equal(hit(7.22,h,2,0,0,-1).kind,9.375)
  assert.equal(hit(7.22,8,2,0,0,-1).kind,0)
})
