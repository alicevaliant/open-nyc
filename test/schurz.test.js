import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { schurz, inSchurz } from '../src/schurz.js'
import plan from '../src/schurz.json' with { type: 'json' }
import { buildLayers, decode } from '../src/tiles.js'
import { shellFor } from '../src/inventory.js'
import { walkSurface, streetCanopy } from '../src/blocks.js'
import { indexSurface } from '../src/surfaces.js'
import { landing, stride } from '../src/walk.js'
import { places, rad } from '../src/geo.js'

const data = gunzipSync(readFileSync(new URL('../public/harbor/14-4826-6156.gz', import.meta.url)))
const tile = buildLayers(decode(data), 4826, 6156, () => null, undefined, undefined, {
  replacement: shellFor('4826,6156'),
}).map((t) => indexSurface(t.position, t.index))
const batch = schurz(),
  query = walkSurface('schurz', batch),
  solid = indexSurface(batch.position, batch.index)
const base = (x, z) => tile.reduce((h, g) => g(x, z, h), -2)
const c = Math.cos(29 * rad),
  s = Math.sin(29 * rad)
const at = (u, v) => [5094 + c * u - s * v, -6816 + s * u + c * v]
const sample = (x, z) => query(x, z, base(x, z))

test('Gracie Mansion lands on the promenade, not a nearby bench or the fallback avenue', () => {
  const site = places.find((p) => p.walk === 'gracie')
  const entry = landing([], site, sample)
  assert.equal(entry.x, site.x)
  assert.equal(entry.z, site.z)
  assert.ok(Math.abs(entry.y - 1.68 - 4.485) < 0.01)
})

test('Carl Schurz Park replaces the mansion shells but preserves restrooms, East End Avenue and river', () => {
  const { position, index, tint, detail, walkIndex } = batch
  assert.equal(position.length, tint.length)
  assert.equal(detail.length, position.length)
  assert.ok(index.length / 3 < 36000 && walkIndex.length < index.length)
  assert.ok(detail.some((v, i) => i % 3 === 2 && v === 9))
  for (const i of index) assert.ok(3 * i + 2 < position.length)
  for (let i = 0; i < position.length; i += 3) {
    const [x, y, z] = position.subarray(i, i + 3)
    assert.ok(x > 4910 && x < 5270 && z > -7050 && z < -6570 && y >= -2 && y < 29)
  }
  for (const point of [
    [-16, -113],
    [19, -143],
    [21, 72],
    [50, 80],
  ])
    assert.ok(inSchurz(...at(...point)))
  for (const point of [
    [-16, -113],
    [19, -143],
  ])
    assert.ok(base(...at(...point)) < 0)
  assert.ok(solid(...at(-16, -113)) > 12)
  const [x, z] = at(21, 72),
    [X, Z] = at(-85, 72)
  const trees = streetCanopy('4826,6156', new Float32Array([x, 0, z, 9, X, 0, Z, 10]))
  assert.deepEqual(trees, new Float32Array([X, 0, Z, 10]))
  for (const pt of [
    [-56, -37],
    [-25, 216],
    [-37, -108],
  ]) {
    assert.ok(base(...at(...pt)) > 3)
    assert.equal(sample(...at(...pt)), base(...at(...pt)))
  }
  for (const pt of [
    [-78, 71],
    [-77, -18],
    [-76, -149],
    [75, 0],
    [68, 106],
  ]) {
    assert.ok(!inSchurz(...at(...pt)))
    assert.equal(sample(...at(...pt)), base(...at(...pt)))
  }
})

test('Cherry Allée and the mansion overlook have unobstructed views', () => {
  const place = places.find((p) => p.walk === 'schurz')
  const p = landing([], place, sample)
  assert.equal(p.x, place.x)
  assert.equal(p.z, place.z)
  assert.ok(Math.abs(p.y - 1.02) < 0.02)
  for (let d = 0; d < 36; d += 0.15)
    assert.ok(solid(p.x + d * Math.sin(p.yaw), p.z - d * Math.cos(p.yaw)) < p.y - d * Math.tan(p.pitch))
  for (let u = 36; u >= 9; u -= 0.15)
    assert.ok(solid(...at(u, -115)) < 6.16 + (36 - u) * Math.tan(5 * rad))
})

const hoop = (sign) =>
  Array.from({ length: 41 }, (_, i) => {
    const theta = ((154 - (129 * i) / 40) * Math.PI) / 180
    return [21.3 + 13.7 * Math.cos(theta), 72 + sign * 1.18 * 13.7 * Math.sin(theta)]
  })
const routes = {
  river: plan.shore.map(([z, x]) => [x - 5, Math.max(-223, Math.min(z, 225))]),
  upper: [[-62, 72], [-55, 72], [-55, 64], [-19, 64.6], [8.8, 65.4], ...hoop(-1), [34, 73], [56, 74]],
  lower: [[-55, 72], [-55, 80], [8.8, 78.6], ...hoop(1), [34, 73], [56, 74]],
  bridge: [
    [59, 24],
    [26, 23],
    [12, 19],
    [6, 16],
    [3.7, 13.4],
    [1.7, 4],
    [1.8, -20],
    [1.4, -31.9],
    [4.2, -38.1],
    [38.4, -47.3],
    [54, -49.8],
  ],
  mansion: [
    [-65, -97],
    [-47.7, -99.9],
    [-53, -125],
    [-45.8, -150.7],
    [-25.3, -160.4],
    [-14.1, -182],
    [8.8, -197],
    [13, -195],
    [24, -191],
    [32, -187],
  ],
  oval: [
    [-65, -97],
    [-47.7, -99.9],
    [-25, -85],
    [-5, -78],
    [21, -79.5],
    [44.8, -88],
  ],
}

function walk(line) {
  const [x, z] = at(...line[0]),
    p = { x, z, y: sample(x, z) + 1.68 }
  for (const [u, v] of line.slice(1)) {
    const [X, Z] = at(u, v),
      d = Math.hypot(X - p.x, Z - p.z)
    p.yaw = Math.atan2(X - p.x, p.z - Z)
    for (let i = 0; i < d; i += 0.25) stride(p, sample, 1, 0, Math.min(0.25, d - i))
    assert.ok(Math.hypot(X - p.x, Z - p.z) < 0.01, `blocked at ${u},${v}`)
  }
}
test('Climb both Hoop flights and walk John Finley Walk, the bridge and Gracie Oval in both directions', () => {
  assert.ok(sample(...at(34, 73)) - sample(...at(8, 65)) > 4.9)
  for (const path of [...Object.values(routes), ...plan.trails]) {
    walk(path)
    walk(path.toReversed())
  }
})
