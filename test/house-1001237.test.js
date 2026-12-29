import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1001237.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const draw = match(feature, feature.loadGeometry(), 1001237)
const mesh = new Batch()
draw(mesh)
const { position, index, detail } = mesh.pack()
const [a, b] = spec.ring
const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
const vertices = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096
  const z = position[i + 2] - a[1] * TILE / 4096
  vertices.push(new Vector3(x * Math.cos(angle) + z * Math.sin(angle), position[i + 1] + 0.68,
    z * Math.cos(angle) - x * Math.sin(angle)))
}
function probe(x, y, z, dir) {
  const ray = new Ray(new Vector3(x, y, z), dir)
  const hit = new Vector3()
  let value = Infinity
  for (let i = 0; i < index.length; i += 3) {
    if (ray.intersectTriangle(vertices[index[i]], vertices[index[i + 1]], vertices[index[i + 2]], false, hit)) {
      value = Math.min(value, hit.distanceTo(ray.origin))
    }
  }
  return value
}
const top = (x, d) => 200 - probe(x, 200, -d, new Vector3(0, -1, 0))
const front = (x, y) => 5 - probe(x, y, 5, new Vector3(0, 0, -1))
const close = (a, b) => assert.ok(Math.abs(a - b) < 0.003, `${a} expected ${b}`)

test('30 Vesey Street: exact map part only', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length / 3 < 12000)
  for (const f of features(tile.building)) {
    if ([2779047552, 3775754582].includes(f.id)) assert.equal(match(f, f.loadGeometry(), 1001237), undefined)
  }
})

test('30 Vesey: stepped deck meets the unmodified upper part, with two projecting cornices', () => {
  close(top(2, 1.5), 65.9)
  close(top(8, 7), 66.68)
  close(top(6, -1.29), 63)
  close(top(-1.34, 12), 63)
  assert.equal(top(8, -1.7), -Infinity)
  close(front(6, 51.42), 0.84)
})

test('Paired shaft lights on both streets and clear shop zone on Vesey', () => {
  for (const x of [3, 8, 13]) {
    close(front(x, 17.82), 0.215)
    for (const dx of [-0.69, 0.69]) close(front(x + dx, 17.82), 0.032)
  }
  for (const d of [2.59, 6.79, 10.99, 15.19, 19.39]) {
    for (const offset of [-0.61, 0.61]) {
      const side = 5 - probe(-5, 14.2, -d + offset, new Vector3(1, 0, 0))
      assert.ok(side > 0.014 && side < 0.04)
    }
  }
  for (let x = 0.5; x < 16; x += 0.25) close(front(x, 1.7), 0)
  close(front(8.42, 4.65), 0.23)
})
