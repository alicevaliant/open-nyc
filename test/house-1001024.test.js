import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Vector3, Ray } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import site from '../surveys/1001024.json' with { type: 'json' }

function selected(tile, id) {
  const file = new URL(`../public/harbor/14-${tile.join('-')}.gz`, import.meta.url)
  const buildings = decode(gunzipSync(readFileSync(file))).building
  const match = studiesFor(tile.join(','))
  const batch = new Batch()
  let count = 0
  for (const feature of features(buildings)) {
    if (feature.id !== id) continue
    for (const ring of feature.loadGeometry()) {
      const draw = match(feature, [ring], site.bin)
      if (!draw) continue
      assert.equal(match(feature, [ring], 0), undefined)
      draw(batch)
      count++
    }
  }
  assert.equal(count, 1)
  return batch.pack()
}

const { position, index, detail } = selected(site.tile, site.feature)
const [a, b] = site.ring
const theta = Math.atan2(b[1] - a[1], b[0] - a[0])
const vertices = []
for (let i = 0; i < position.length; i += 3) {
  const p = new Vector3().fromArray(position, i)
  p.sub(new Vector3(a[0] * TILE / 4096, -0.68, a[1] * TILE / 4096))
  vertices.push(p.applyAxisAngle(new Vector3(0, 1, 0), theta))
}

function first(x, y, z, dy, dz) {
  const ray = new Ray(new Vector3(x, y, z), new Vector3(0, dy, dz))
  let result, distance = Infinity
  const point = new Vector3()
  for (let i = 0; i < index.length; i += 3) {
    const hit = ray.intersectTriangle(vertices[index[i]], vertices[index[i + 1]], vertices[index[i + 2]], false, point)
    if (!hit || point.distanceTo(ray.origin) >= distance) continue
    distance = point.distanceTo(ray.origin)
    result = { y: point.y, z: point.z, kind: detail[3 * index[i] + 2] }
  }
  return result
}
const roof = (x, d) => first(x, 120, -d, -1, 0).y
const front = (x, y) => first(x, y, 5, 0, -1)
const close = (a, b) => assert.ok(Math.abs(a - b) < 0.003, `${a} not near ${b}`)

test('1001024: finite packed mesh within the street study budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
})

test('100 Broadway: eleven recessed bays at each of eleven measured shaft rows', () => {
  const width = 38.537
  for (let i = 0; i < 11; i++) {
    const x = (i + 0.5) * width / 11
    for (const y of [17.59, 22.46, 27.36, 32.36, 37.36, 42.27, 47.18, 52.18, 57, 61.73, 66.55]) {
      const hit = front(x, y)
      assert.ok(hit.kind > 9.125)
      close(hit.z, -0.27)
    }
    assert.ok(front(x, 83).kind > 9.125)
  }
  assert.ok(front(4 * width / 11, 12.42).z > 0.37)
  close(front(17, 90.81).z, 1.59)
})

test('ground part closes at the first map setback without replacing either penthouse', () => {
  close(roof(19, 2), 91.68)
  close(roof(16, 12), 91.68)
  assert.ok(vertices.every(p => p.y < 91.69))
  const file = new URL('../public/harbor/14-4823-6160.gz', import.meta.url)
  const layer = decode(gunzipSync(readFileSync(file))).building
  const match = studiesFor('4823,6160')
  const heights = []
  for (const f of features(layer)) {
    if (f.id !== 3745289562 && f.id !== 3745289572) continue
    heights.push(f.properties.render_min_height)
    assert.equal(match(f, f.loadGeometry(), site.bin), undefined)
  }
  assert.deepEqual(heights.sort(), [91, 99])
})
