import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/3059187.json' with { type: 'json' }

const tile = decode(gunzipSync(readFileSync(new URL('../public/harbor/14-4825-6161.gz', import.meta.url))))
const feature = [...features(tile.building)].find(f => f.id === 2503513260)
const select = studiesFor('4825,6161')
const matches = feature.loadGeometry().filter(ring => select(feature, [ring], 3059187))

test('Hanson and Saint Felix: select just the corner church outline', () => {
  assert.equal(matches.length, 1)
  assert.equal(select(feature, matches, 3059188), undefined)
  const changed = matches[0].map(({ x, y }) => ({ x, y }))
  changed[2].x++
  assert.equal(select(feature, [changed], 3059187), undefined)
})

test('15 Hanson: measured nave over low aisles, four glazed east bays above recessed arcade', () => {
  const batch = new Batch()
  select(feature, matches, 3059187)(batch)
  const { position, index, detail } = batch.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  const [[x0, z0], [x1, z1]] = spec.ring, span = Math.hypot(x1 - x0, z1 - z0)
  const u = (x1 - x0) / span, v = (z1 - z0) / span
  const vertices = []
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - x0 * TILE / 4096, z = position[i + 2] - z0 * TILE / 4096
    vertices.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, v * x - u * z))
  }
  function sample(x, y, depth, down = false) {
    const ray = new Ray(new Vector3(x, y, depth), down ? new Vector3(0, -1, 0) : new Vector3(-1, 0, 0))
    const p = new Vector3()
    let nearest = Infinity, hit
    for (let j = 0; j < index.length; j += 3) {
      const a = index[j], b = index[j + 1], c = index[j + 2]
      if (!ray.intersectTriangle(vertices[a], vertices[b], vertices[c], false, p)) continue
      const d = p.distanceTo(ray.origin)
      if (d < nearest) {
        nearest = d
        hit = { x: p.x, y: p.y, kind: detail[3 * a + 2] }
      }
    }
    return hit
  }
  for (const [x, height] of [[4, 10.95], [10, 22.82], [15, 25.7], [20, 22.82], [26, 10.95]]) {
    assert.ok(Math.abs(sample(x, 40, 21, true).y - height) < 0.01)
  }
  for (const d of [17.4, 23.8, 30.2, 36.55]) {
    const light = sample(40, 14.1, d)
    assert.ok(light.kind > 9 && light.x < 23)
    assert.ok(sample(40, 3.03, d).x < 27.5)
  }
  assert.ok(sample(40, 3.03, 20.48).x > 29)
})
