import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1008240.json' with { type: 'json' }

const url = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const { building } = decode(gunzipSync(readFileSync(url)))
const feature = [...features(building)].find(f => f.id === spec.feature)
const study = studiesFor(spec.tile.join(','))
const draws = feature.loadGeometry().map(r => study(feature, [r], spec.bin)).filter(Boolean)
assert.equal(draws.length, 1)
const batch = new Batch()
draws[0](batch)
const { position, index, detail } = batch.pack()
const points = []
for (let i = 0; i < position.length; i += 3) {
  points.push(new Vector3(position[i], position[i+1] + 0.68, position[i+2]))
}

test('611 Broadway: the packed study is finite, nondegenerate and within budget', () => {
  assert.ok(index.length <= 12000 * 3)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i+1]], points[index[i+2]])
    assert.ok(tri.getArea() > 1e-9, `degenerate triangle ${i/3}`)
  }
})

function probe(side, x, h, d = -3) {
  const a = spec.ring[side], b = spec.ring[(side+1) % spec.ring.length]
  const along = new Vector3(b[0]-a[0], 0, b[1]-a[1]).normalize()
  const inward = new Vector3(along.z, 0, -along.x)
  const start = new Vector3(a[0]*TILE/4096, h, a[1]*TILE/4096)
  start.addScaledVector(along, x).addScaledVector(inward, d)
  const ray = new Ray(start, h === 140 ? new Vector3(0,-1,0) : inward)
  let closest = Infinity, result
  const p = new Vector3()
  for (let i = 0; i < index.length; i += 3) {
    const j = index[i]
    if (!ray.intersectTriangle(points[j], points[index[i+1]], points[index[i+2]], false, p)) continue
    const distance = start.distanceTo(p)
    if (distance < closest) {
      result = { depth: distance+d, y: p.y, kind: detail[j*3+2] }
      closest = distance
    }
  }
  return result
}
const close = (a, b) => assert.ok(Math.abs(a-b) < 0.004, `${a} vs ${b}`)

test('611 Broadway: Houston, diagonal and Broadway arcades sit behind piers; the shop slot stays flush', () => {
  for (const [i,x] of [[0,11.8],[0,47.42],[1,3.03],[2,4.04],[2,24.64]]) {
    for (const [X,h] of [[x,8.8],[x,14.6],[x,26.8],[x+1.48,36.4]]) {
      const pane = probe(i,X,h)
      close(pane.depth,0.28)
      assert.equal(pane.kind,9.375)
    }
    close(probe(i,x,31).depth,0)
  }
  for (const x of [7.1,9,10.9]) close(probe(2,x,3.4).depth,0)
  close(probe(0,25.64,16.2).depth,-1.42)
})

test('611 Broadway: deep paired light wells, separating spine and higher eastern mass', () => {
  for (const [x,d,h] of [[10,3,40.15],[20,22,15.91],[25,22,40.15],[30,22,12.99],
    [41,12,43.1],[41,24,43],[50,32,45.24]]) close(probe(0,x,140,d).y,h)
})
