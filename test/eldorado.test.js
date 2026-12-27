import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { Ray, Vector3 } from 'three'
import { walkSurface } from '../src/blocks.js'
import { eldorado } from '../src/eldorado.js'
import { shellFor } from '../src/inventory.js'
import { tileMatcher, footprintIndex } from '../src/records.js'
import { parkPoint } from '../src/relief.js'
import { indexSurface } from '../src/surfaces.js'
import { buildLayers, decode, features } from '../src/tiles.js'

const mesh = eldorado()
const { position, index, detail, tint } = mesh
const roof = indexSurface(position, index)
const walk = walkSurface('eldorado', mesh)
const vertices = Array.from({ length: position.length / 3 }, (_, i) =>
  new Vector3().fromArray(position, 3 * i),
)
function at(u, v, sample = roof) {
  const { x, z } = parkPoint(u, v)
  return sample(x, z)
}

test('Eldorado fits a single packed batch and contains only finite, nondegenerate triangles', () => {
  assert.ok(index.length <= 22000 * 3)
  assert.equal(index.length % 3, 0)
  assert.equal(position.length, detail.length)
  assert.equal(position.length, tint.length)
  assert.ok(position.every(Number.isFinite))
  assert.ok(detail.every(Number.isFinite))
  assert.ok(index.every((i) => i < vertices.length))
  assert.ok(detail.some((d, i) => i % 3 === 2 && d === 9))
  const ab = new Vector3(),
    ac = new Vector3()
  for (let i = 0; i < index.length; i += 3) {
    const a = vertices[index[i]],
      b = vertices[index[i + 1]],
      c = vertices[index[i + 2]]
    assert.ok(ab.subVectors(b, a).cross(ac.subVectors(c, a)).lengthSq() > 1e-12)
  }
})

test('two 119 m finials rise from stepped shoulders with a clear gap above the seventeenth floor', () => {
  for (const v of [2542.8, 2573.8]) {
    const heights = [0, 2.5, 4.2, 6.25].map((offset) => at(-23.3 + offset, v))
    assert.ok(Math.abs(heights[0] - 118.32) < 0.01)
    assert.ok(heights[1] > 108 && heights[1] < 110)
    assert.ok(heights[2] > 101 && heights[2] < 104)
    assert.ok(heights[3] > 94 && heights[3] < 97)
    assert.ok(at(-17, v + 6) > 91 && at(-17, v + 6) < 93)
  }
  for (const v of [2552, 2558, 2564]) assert.ok(at(-22, v) > 57 && at(-22, v) < 59)
  assert.ok(at(-13, 2558) > 47 && at(-13, 2558) < 49)
  assert.ok(at(-13, 2580) > 54)
})

test('walkers meet the mapped footprint without filling either light court or blocking the avenue', () => {
  for (const v of [2530, 2558, 2586]) {
    assert.ok(at(-13, v, walk) > 0)
    assert.equal(at(-8, v), -Infinity)
  }
  for (const v of [2530, 2562, 2586]) assert.ok(at(-60, v, walk) > 0)
  for (const v of [2548, 2569]) assert.equal(at(-42, v), -Infinity)
  assert.equal(at(-10, 2558.3, walk), -Infinity)
  assert.ok(at(-10, 2558.3) > 2.8)
})

test('each tower shows six glazed bays toward the park above the setback', () => {
  const hit = new Vector3()
  for (const v of [2542.8, 2573.8])
    for (const bay of [-5.74, -3.13, -1.01, 1.01, 3.13, 5.74]) {
      const { x, z } = parkPoint(0, v + bay + 0.29)
      const ray = new Ray(new Vector3(x, 69.29, z), new Vector3(-0.874625, 0, -0.484801))
      let nearest = Infinity,
        k
      for (let i = 0; i < index.length; i += 3) {
        const a = vertices[index[i]],
          b = vertices[index[i + 1]],
          c = vertices[index[i + 2]]
        if (!ray.intersectTriangle(a, b, c, false, hit)) continue
        const distance = hit.distanceTo(ray.origin)
        if (distance < nearest) {
          nearest = distance
          k = index[i] * 3
        }
      }
      assert.ok(nearest > 15 && nearest < 16 && tint[k + 2] > tint[k], `bay ${bay} at ${v}`)
    }
})

test('the actual tile replaces only its 106 m block and keeps a single selectable BIN', () => {
  const load = (path) => gunzipSync(readFileSync(new URL(`../public/${path}.gz`, import.meta.url)))
  const { cells } = footprintIndex(JSON.parse(load('records/nyc')))
  const layer = decode(load('harbor/14-4825-6155')).building
  const replacement = shellFor('4825,6155')
  const parts = [...features(layer)].filter(
    (f) => replacement(f.id, f.loadGeometry()[0][0], f.extent) === eldorado,
  )
  assert.deepEqual(
    parts.map((f) => f.id),
    [2708795642],
  )
  const building = { length: parts.length, feature: (i) => parts[i] }
  const [main] = buildLayers({ building }, 4825, 6155, tileMatcher(cells, 4825, 6155), null, null, {
    replacement,
  })
  assert.equal(main.buildings.length, 5)
  assert.equal(main.buildings[4], 1031607)
  assert.equal(main.buildings[3] - main.buildings[2], index.length)
})
