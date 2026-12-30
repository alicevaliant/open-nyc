import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { classifyRings } from '@mapbox/vector-tile'
import { Ray, Vector3, Triangle } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import { TILE } from '../src/geo.js'
import spec from '../surveys/1038003.json' with { type: 'json' }

const tile = new URL('../public/harbor/14-4825-6157.gz', import.meta.url)
const layers = decode(gunzipSync(readFileSync(tile)))
const feature = [...features(layers.building)].find(f => f.id === spec.feature)
const parts = classifyRings(feature.loadGeometry())
const select = studiesFor('4825,6157')
const picked = parts.filter(r => select(feature, r, spec.bin))
const batch = new Batch()
select(feature, picked[0], spec.bin)(batch)
const { position, index, detail } = batch.pack()
const vertices = []
for (let i = 0; i < position.length; i += 3) {
  const dx = position[i] - 6164 * TILE / 4096, dz = position[i+2] + 9931 * TILE / 4096
  vertices.push(new Vector3((2*dx+dz)/Math.sqrt(5), position[i+1]+0.68, (2*dz-dx)/Math.sqrt(5)))
}
const mesh = []
for (let i = 0; i < index.length; i += 3) {
  const a = index[i], b = index[i+1], c = index[i+2]
  mesh.push({ tri: new Triangle(vertices[a], vertices[b], vertices[c]), kind: detail[3*a+2] })
}
function probe(origin, dir) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...dir))
  let closest = Infinity, first
  for (const {tri, kind} of mesh) {
    const p = ray.intersectTriangle(tri.a, tri.b, tri.c, false, new Vector3())
    if (!p || ray.origin.distanceTo(p) >= closest) continue
    closest = ray.origin.distanceTo(p)
    first = { y: p.y, z: p.z, kind }
  }
  return first
}
const face = (x,y) => probe([x,y,5],[0,0,-1])
const top = (x,z) => probe([x,20,z],[0,-1,0])
const close = (a,b) => assert.ok(Math.abs(a-b) < 0.002, `${a} vs ${b}`)

test('215 East 48th selects just one part of the shared feature', () => {
  const neighbor = parts.find(([ring]) => ring.some(p => p.x === 6154 - 4096 && p.y === 12288 - 9937))
  assert.ok(neighbor)
  assert.equal(select(feature, neighbor, spec.bin), undefined)
  assert.equal(picked.length, 1)
  assert.equal(select(feature, picked[0], 1038002), undefined)
  assert.ok(mesh.length <= 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(mesh.every(({tri}) => tri.getArea() > 1e-9))
})

test('215 East 48th follows the falling roof and slight rear upturn, not the flat 14 m map height', () => {
  close(top(1,-1).y,13.3631)
  close(top(2,-12.5).y,12.58225)
  close(top(3,-14).y,12.70294)
  assert.equal(top(0.2,-14), undefined)
  assert.equal(top(2.5,-14.4), undefined)
})

test('215 East 48th: arch crown, sill box, brackets, door recess and descending steps', () => {
  assert.equal(face(1.16,11.76).kind,9.375)
  close(face(1.16,11.94).z,0)
  close(face(1.38,10.75).z,-0.16)
  close(face(3.78,10.24).z,0.41)
  close(face(2.56,12.95).z,0.36)
  close(face(1.81,12.95).z,0.12)
  close(top(1.5,0.72).y,13.58)
  close(face(1,4).z,-0.3)
  const step = z => probe([1,3,z],[0,-1,0])
  close(step(0.31).y,2.33)
  for (let i = 1; i <= 12; i++) close(step(0.53 + i*0.235).y,2.33*(13-i)/13)
})
