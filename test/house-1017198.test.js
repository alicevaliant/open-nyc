import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { drawStudy } from '../src/study.js'
import spec from '../surveys/1017198.json' with { type: 'json' }

const mesh = new Batch()
drawStudy(mesh, spec)
const { position, index, detail } = mesh.pack()
// Recover the study frame from packed city vertices. Positive z is into the lot.
const [[a, b], [c, d]] = spec.ring, span = Math.hypot(c - a, d - b)
const u = (c - a) / span, v = (d - b) / span, points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (a * TILE) / 4096, z = position[i + 2] - (b * TILE) / 4096
  points.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, v * x - u * z))
}

function probe(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let hit, distance = Infinity
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const d = ray.origin.distanceTo(p)
    if (d < distance) {
      hit = { depth: p.z, height: p.y, kind: detail[a * 3 + 2] }
      distance = d
    }
  }
  return hit
}
const front = (x, h) => probe([x, h, -3], [0, 0, 1])
const top = (x, d) => probe([x, 40, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('De Lamar House: copper-rimmed roofs and the north cross-slope', () => {
  assert.ok(index.length <= 36000 && position.every(Number.isFinite))
  for (const [x, d, h] of [[5, 6, 26.645], [9, 17, 29.98], [11, 5, 32.08],
    [9.65, 5, 33.05], [12, 24, 31.07], [5, 21, 33.385], [3, 13, 28.6228]]) {
    const hit = top(x, d)
    near(hit.height, h)
    assert.equal(hit.kind, 5)
  }
  assert.equal(top(1.8, 25), undefined)
  assert.equal(top(15.9, 14), undefined)
})

test('paired Madison windows; the recessed entrance and fanlight are on East 37th', () => {
  for (const x of [4.4, 11.89]) {
    for (const h of [8.24, 14.25]) {
      const hit = front(x, h)
      near(hit.depth, 0.275)
      assert.equal(hit.kind, 9.375)
    }
  }
  near(front(11.62, 18.43).depth, -0.743)
  const side = (h, d) => probe([20, h, d], [-1, 0, 0])
  assert.equal(side(8.11, 13.04).kind, 9.375)
  assert.equal(side(10.42, 13.34).kind, 9.375)
  assert.equal(side(3.09, 13.1).kind, 0)
  assert.equal(side(8.49, 3.23).kind, 9.375)
})
