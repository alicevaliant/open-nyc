import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, meshProbe } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { Batch, features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1012876.json' with { type: 'json' }

const { building } = loadHouseTile('4824-6157')
const feature = [...features(building)].find((f) => f.id === spec.feature)
const study = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matches = rings.map((ring) => study(feature, [ring], 1012876)).filter(Boolean)
assert.equal(matches.length, 1)
const m = new Batch()
matches[0](m)
const { position, index, detail } = m.pack()

assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
assert.ok(index.length > 0 && index.length <= 3 * 12000)
const [a, b] = spec.ring, u = b[0] - a[0], v = b[1] - a[1]
const points = [], span = Math.hypot(u, v)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3((u * x + v * z) / span, position[i + 1] + 0.68, (v * x - u * z) / span))
}

const hit = meshProbe(points, index, detail, (p, kind) => ({ d: p.z, y: p.y, kind }))
const front = (x, h) => hit([x, h, -1], [0, 0, 1])
const top = (x, d) => hit([x, 60, d], [0, -1, 0])
const close = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} != ${b}`)

test('446 West 36th: three recessed arch heads with higher central key and projecting beam', () => {
  for (const x of [1.33, 3.74, 6.18]) {
    for (const h of [6.04, 8.24, 9.31]) {
      const p = front(x, h)
      close(p.d, 0.18)
      assert.equal(p.kind, 9.375)
    }
    close(front(x, x === 3.74 ? 10.17 : 9.78).d, -0.162)
    close(front(x, 7.275).d, -0.271)
  }
  close(front(3.74, 9.74).d, 0.18)
  close(front(2.64, 1.64).d, 0.088)
  close(front(1.42, 1.64).d, -0.023)
  close(top(3.635, 0.1).y, 15.03)
})

test('only the centre arch has a rail above the spring; five bosses cross the beam', () => {
  for (const x of [1.33, 6.18]) {
    assert.equal(front(x, 9.41).kind, 9.375)
    close(front(x, 9.41).d, 0.18)
  }
  for (const x of [3.13, 3.74, 4.35]) close(front(x, 9.41).d, 0.059)
  for (const x of [0.62, 2.17, 3.72, 5.27, 6.82]) {
    close(front(x, 7.13).d, -0.164)
    close(front(x + 0.12, 7.13).d, -0.148)
  }
})

test('painted plinth steps back under the sign and frames the right blind panel', () => {
  close(front(1.53, 2.34).d, -0.023)
  close(front(1.53, 2.47).d, 0.052)
  close(front(0.21, 2.47).d, -0.104)
  close(front(5.7, 2.74).d, -0.066)
  close(front(5.7, 2.87).d, 0.148)
  close(front(6.4, 2.87).d, 0.052)
  close(front(3.5, 1.55).d, 0.146)
  for (const x of [3.43, 3.575]) close(front(x, 1.04).d, -0.017)
})

test('the shallow central valley and two raised patches are distinct from the gable', () => {
  for (const [d, h] of [[2, 11.21], [14.686, 10.62], [27, 11.068]]) {
    const surface = top(5, d)
    close(surface.y, h)
    assert.equal(surface.kind, 5)
  }
  close(top(3, 10).y, 11.49)
  close(top(2, 20).y, 12.85)
})
