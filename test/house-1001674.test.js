import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1001674.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const draw = match(feature, feature.loadGeometry(), 1001674)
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

test('26 Federal Plaza: only the white east wing and its exact clipped repeat', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length / 3 < 12000)
  assert.equal(match(feature, feature.loadGeometry(), 0), undefined)
  for (const f of features(tile.building)) {
    if ([1578742632, 2496644000].includes(f.id)) assert.equal(match(f, f.loadGeometry(), spec.bin), undefined)
  }
  const east = decode(gunzipSync(readFileSync(new URL('../public/harbor/14-4824-6159.gz', import.meta.url))))
  const copy = [...features(east.building)].find(f => f.id === spec.feature)
  const check = studiesFor('4824,6159')
  const rings = copy.loadGeometry(), hidden = new Batch()
  check(copy, rings, spec.bin)(hidden)
  assert.equal(hidden.indices.length, 0)
  rings[0][1].x++
  assert.equal(check(copy, rings, spec.bin), undefined)
})

test('The deck wraps the retained taller slab without roofing it', () => {
  close(top(45, 4), 164.1)
  close(top(4, 22), 164.1)
  close(top(88, 23), 164.1)
  assert.equal(top(46, 22), -Infinity)
})

test('Sixty vertical slots, alternating raised bridges and recessed plaza glazing', () => {
  const pitch = Math.hypot(110, 175) * TILE / 4096 / 60
  for (let j = 0; j < 60; j++) {
    const x = pitch * (j + 0.5)
    close(front(x, 9.9), 0.035)
    close(front(x, 11.9), j % 2 ? 0.155 : 0)
    close(front(x, 15.9), j % 2 ? 0 : 0.155)
    close(front(j * pitch + 0.1, 45), 0.18)
  }
  close(front(2, 2), -0.48)
  close(front(0.22, 2), 0.03)
  close(front(2, 6.2), 0.21)
})
