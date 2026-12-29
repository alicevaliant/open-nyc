import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1000874.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const draw = match(feature, feature.loadGeometry(), 1000874)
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

test('90 Pine Street: exact map part only', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length / 3 < 12000)
  for (const f of features(tile.building)) {
    if ([36933340, 1569737232, 2604376350, 2604376382].includes(f.id)) assert.equal(match(f, f.loadGeometry(), 1000874), undefined)
  }
})

test('90 Pine: deck below the retained rooftop structure, no rebuilding the low shoulders', () => {
  close(top(2, 7), 166.66)
  close(top(4, 27), 166.66)
  close(top(-14, 28), 166.66)
  assert.equal(top(-12, 4), -Infinity)
  assert.equal(top(22, 4), -Infinity)
})

test('Twelve-light bevel: recessed glazing, narrow mullions, horizontal joints and upper arrises', () => {
  const pitch = Math.hypot(21, 20) * TILE / 4096 / 12
  for (let i = 0; i < 12; i++) {
    close(front(pitch * (i + 0.5), 36.1), 0.022)
    if (i) close(front(pitch * i, 36.1), 0.098)
  }
  close(front(4.83, 166.66 / 2 + 0.034), 0.064)
  close(front(0.19, 152.3), 0.15)
  close(front(0.19, 112.9), 0.022)
})
