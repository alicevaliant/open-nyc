import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { classifyRings } from '@mapbox/vector-tile'
import { TILE } from '../src/geo.js'
import { Batch, decode } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import { draw } from '../src/house-2086849.js'
import spec from '../surveys/2086849.json' with { type: 'json' }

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
      hit = { y: p.y, z: p.z, kind: detail[3 * a + 2] }
    }
  }
  return hit
}
const front = (x, y) => probe([x, y, 6], [0, 0, -1])
const above = (x, d) => probe([x, 35, -d], [0, -1, 0])
const near = (v, expected) => assert.ok(Math.abs(v - expected) < 0.003, `${v} vs ${expected}`)

test('Saint Philip Neri Catholic Church: only the exact street polygon selects the illustrated mesh', () => {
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
  assert.ok(index.length <= 36000)
  for (let i = 0; i < index.length; i += 3) {
    const t = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(t.getArea() > 1e-8)
  }
})

test('Three bells are suspended in openings below a stepped crown', () => {
  for (const x of [6.95,8.38,9.81]) {
    assert.equal(front(x+0.15,13.8),undefined)
    assert.ok(front(x,14.64).z < 0.68)
    near(front(x,15.94).z,0.68)
  }
  for (const x of [5,11.6]) near(above(x,-0.21).y,16.41)
  near(above(6.8,-0.21).y,17.409)
  near(above(8.375,-0.14).y,21.04)
})

test('Grand Concourse: recessed lights, raised portal and steps', () => {
  for (const x of [2.31,14.27]) {
    const light = front(x,3.1)
    near(light.z,-0.23)
    assert.equal(light.kind,9.375)
  }
  for (const x of [7.45,9.02]) near(front(x,8.8).z,0.45)
  near(front(7.64,1.56).z,0.095)
  for (let i=0; i<6; i++) near(above(8.2,-1.12-0.287*i).y,0.97*(6-i)/6)
  assert.equal(above(8.2,-2.8),undefined)
})

test('Nave, transept and low service roof stay distinct', () => {
  near(above(8.375-(8.375-8.21)*6/36.47,6).y,13.09)
  near(above(2.48,17.1).y,10.89)
  near(above(13.79,24.92).y,10.89)
  near(above(8,53.6).y,1.61)
  near(above(3.4,49).y,15.68)
  assert.equal(above(-3.2,23),undefined)
  assert.ok(above(-3.2,36.47).y>13.1)
})
