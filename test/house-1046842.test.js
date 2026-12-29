import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { classifyRings } from '@mapbox/vector-tile'
import { TILE } from '../src/geo.js'
import { Batch, decode } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import { draw } from '../src/house-1046842.js'
import spec from '../surveys/1046842.json' with { type: 'json' }

const batch = new Batch()
draw(batch, spec)
const { position, index, detail } = batch.pack()
const [[x0, z0], [x1, z1]] = spec.ring
const span = Math.hypot(x1 - x0, z1 - z0), u = (x1 - x0) / span, v = (z1 - z0) / span
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - x0 * TILE / 4096, z = position[i + 2] - z0 * TILE / 4096
  points.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, u * z - v * x))
}

function probe(origin, dir) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...dir)), p = new Vector3()
  let distance = Infinity, hit
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const d = ray.origin.distanceToSquared(p)
    if (d < distance) {
      distance = d
      hit = { x: p.x, y: p.y, z: p.z, kind: detail[3 * a + 2] }
    }
  }
  return hit
}
const front = (x, y) => probe([x, y, 6], [0, 0, -1])
const above = (x, d) => probe([x, 90, -d], [0, -1, 0])
const near = (v, expected) => assert.ok(Math.abs(v - expected) < 0.003, `${v} vs ${expected}`)

test('1049 Fifth Avenue: only the exact street polygon selects the illustrated mesh', () => {
  const key = spec.tile.join('-'), study = studiesFor(spec.tile.join(','))
  const file = new URL(`../public/harbor/14-${key}.gz`, import.meta.url)
  const { building } = decode(gunzipSync(readFileSync(file)))
  let matches = 0
  for (let i = 0; i < building.length; i++) {
    const f = building.feature(i)
    if (f.id !== spec.feature) continue
    for (const rings of classifyRings(f.loadGeometry())) {
      if (!study(f, rings, spec.bin)) continue
      matches++
      assert.equal(study(f, rings, 0), undefined)
      rings[0][1].x++
      assert.equal(study(f, rings, spec.bin), undefined)
    }
  }
  assert.equal(matches, 1)
  assert.ok(index.length / 3 < 12000)
  assert.ok(position.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const t = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(t.getArea() > 1e-8)
  }
})

test('East 86th: ten bays, bracketed belt, deep central portal and west return', () => {
  for (const x of [2.96,5.62,7.97,11.21,13.84,16.65,19.38,22.83,25.08,27.84]) {
    near(front(x+0.19,10.76).z,-0.235)
    near(front(x+0.19,43.88).z,-0.235)
    near(front(x,8.52).z,0.32)
  }
  near(front(14.73,1.83).z,-0.82)
  near(front(15.4,4.05).z,1.48)
  near(front(7.97,27.55).z,0.64)
  near(front(25.26,50.73).z,-3.335)
  near(front(25.26,63.27).z,-6.435)
  for (const d of [2.52,6.32,9.03,11.65]) {
    const hit = probe([36,37.68,-d], [-1,0,0])
    near(hit.x,30.378-0.235)
  }
})

test('1049 Fifth Avenue: separate front shelves, high central equipment and low rear wings', () => {
  for (const [x,d,h] of [[3,1.2,45.92],[14,1.2,58.16],[3,4.4,58.91],[3,8,67.34],
    [15,11,79.72],[11,11,74.53],[11,22,36.8],[15,23,6.06],[20,26,20.94],[1,25,3.17]]) {
    near(above(x,d).y,h)
  }
  assert.equal(above(15,28),undefined)
})

test('BIN 1046842: only the matched neighboring buffer yields no Illustrated vertices', () => {
  const study = studiesFor('4826,6155')
  const file = new URL('../public/harbor/14-4826-6155.gz', import.meta.url)
  const { building } = decode(gunzipSync(readFileSync(file)))
  let matches = 0
  for (let i = 0; i < building.length; i++) {
    const f = building.feature(i)
    if (f.id !== 2669265620) continue
    for (const rings of classifyRings(f.loadGeometry())) {
      const select = study(f, rings, spec.bin)
      if (!select) continue
      const mesh = new Batch()
      select(mesh)
      assert.equal(mesh.pack().index.length, 0)
      matches++
      rings[0][1].y++
      assert.equal(study(f, rings, spec.bin), undefined)
    }
  }
  assert.equal(matches, 1)
})
