import test from 'node:test'
import assert from 'node:assert/strict'
import { rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1074330.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1074330))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1074330)(m)
const { position, index, detail } = m.pack()
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 54, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1074330 exact production ring: packed triangle budget and valid geometry', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
})

test('Elmendorf: grade, fitted roof strips and vestibule setback', () => {
  for (const [x, depth, height] of [[3.425, 0.5, 13.38], [2, 4, 11.93], [9, 3, 9.92],
    [8.74, 0.4, 4.56], [3, 21, 11.292], [10, 18, 2.34], [7, 30, 12.66], [13, 30, 6.3]]) {
    near(top(x, depth).y, height)
  }
  near(front(8.91, 1.18).z, 0.095)
  near(front(8.8, 3.89).z, 0.42)
  near(front(8.18, 5.59).z, -0.75)
  near(front(9.18, 5.59).z, -0.75)
})

test('Elmendorf: reproject packed front hits to church photograph', () => {
  for (const [x, y, u, v] of [[1.58, 4.88, 119, 352], [5.35, 4.88, 278, 358],
    [1.58, 6.86, 120, 266], [3.45, 6.86, 199, 270], [5.35, 6.86, 271, 274],
    [3.45, 1.33, 201, 516], [8.8, 2.44, 398, 459]]) {
    const hit = front(x, y + (y === 6.86 ? 0.01 : -0.01))
    assert.ok(hit.z > 0.03)
    const [s, t, w] = spec.fit.projection.map(([a, b, c]) => a * hit.x + b * hit.y + c)
    assert.ok(Math.hypot(s / w - u, t / w - v) < 6)
  }
  for (const x of spec.fit.axes) {
    near(front(x, 7.52).z, 0.055)
    near(front(x, 9.92).z, 0.055)
    near(front(x, 10.18).z, 0.25)
  }
})

test('Elmendorf: only the exact cropped duplicate has an empty drawing', () => {
  const file = new URL('../public/harbor/14-4827-6154.gz', import.meta.url)
  const tile = decode(gunzipSync(readFileSync(file)))
  const clip = [...features(tile.building)].find(f => f.id === 36257080)
  const match = studiesFor('4827,6154')
  const mesh = new Batch()
  const selected = clip.loadGeometry().filter(r => match(clip, [r], spec.bin))
  assert.equal(selected.length, 1)
  match(clip, selected, spec.bin)(mesh)
  assert.equal(mesh.indices.length, 0)
  assert.equal(match(clip, rings, spec.bin), undefined)
})
