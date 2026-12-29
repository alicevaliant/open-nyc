import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1057188.json' with { type: 'json' }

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

test('310 Riverside Drive: the packed study is finite, nondegenerate and within budget', () => {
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
  return hitMesh(start, h === 140 ? new Vector3(0,-1,0) : inward, d)
}

function hitMesh(start, direction, d = 0) {
  const ray = new Ray(start,direction)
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

test('310 Riverside: low rear apron, three setbacks and the narrow dark summit', () => {
  for (const [x,d,h] of [[34,4,9.28],[8,32,13.15],[1,3,51.88],[4,5,55.15],
    [7,6,61],[14,4,64],[7.41,9.3,77],[7.42,13.2,81.1],[10,9,87.5],
    [10,12.5,91],[16,14,98.75]]) close(probe(0,x,140,d).y,h)
})

test('310 Riverside: openings on three progressively recessed planes facing the drive', () => {
  // Cast from the Riverside side, parallel to West 103rd.
  const [a,b] = spec.ring
  const east = new Vector3(b[0]-a[0],0,b[1]-a[1]).normalize()
  const north = new Vector3(east.z,0,-east.x)
  for (const [x,d,y] of [[1.85,15.55,61.25],[1.85,18.04,55.1],[6.65,11.48,69.9],
    [6.65,15.37,76.7],[9.15,13.6,83.8],[9.15,15,88.2]]) {
    const start = new Vector3(a[0]*TILE/4096,y+0.4,a[1]*TILE/4096).addScaledVector(north,d)
    const pane = hitMesh(start,east)
    close(pane.depth,x-0.122)
    assert.equal(pane.kind,9.375)
  }
})
