import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1022052.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1022052))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1022052)(m)
const { position, index, detail } = m.pack()
const [a, b] = spec.ring
const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3(x, position[i + 1] + 0.68, z).applyAxisAngle(new Vector3(0, 1, 0), angle))
}

function probe(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let nearest = Infinity, hit
  for (let i = 0; i < index.length; i += 3) {
    if (!ray.intersectTriangle(points[index[i]], points[index[i + 1]], points[index[i + 2]], false, p)) continue
    const d = p.distanceTo(ray.origin)
    if (d < nearest) {
      nearest = d
      hit = { x: p.x, y: p.y, z: p.z, kind: detail[3 * index[i] + 2] }
    }
  }
  return hit
}
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 60, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1022052 exact production ring: packed triangle budget and valid geometry', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

test('First Avenue and East 23rd: fit both stepped elevations', () => {
  for (const [x,h,d,u,v] of spec.sources[0].marksPx) {
    const [X,Y,W] = spec.fit.projection.map(([a,b,c,t]) => x*a+h*b+d*c+t)
    assert.ok(Math.hypot(X/W-u,Y/W-v) < 9)
    if (h < 5 || h > 22) continue
    // Reproject the reveal rather than relying on wall-plane marks alone.
    const side = d !== 0
    assert.ok((side ? spec.fit.south : spec.fit.front).includes(side ? d : x))
    assert.ok(spec.fit.levels.flat().includes(h))
    const [a,b,k] = spec.fit.projection.map(([l,m,n,t]) =>
      (side ? x-0.2 : x)*l + h*m + (side ? d : 0.2)*n + t)
    assert.ok(Math.hypot(a/k-u,b/k-v) < 9)
  }
  for (const [y] of spec.fit.levels) {
    for (const x of spec.fit.front) {
      const hit = front(x + 0.26, y + 0.34)
      near(hit.kind, 9.375)
      assert.ok(hit.z < -0.18)
    }
    for (const d of spec.fit.south) {
      const hit = probe([33, y + 0.34, -d - 0.35], [-1,0,0])
      near(hit.kind, 9.375)
      assert.ok(hit.x < (d > 6 ? 30.07 : 29.41))
    }
  }
  near(front(7.5,1.5).z, -0.5)
  near(front(7.5,3.6).z, 2.12)
  near(probe([33,1.5,-20], [-1,0,0]).x, 29.75)
})

test('400 First Avenue: the central dip runs past the two raised wings', () => {
  for (const [l,r,a,b,h] of spec.fit.decks) {
    assert.ok(Math.abs(top((l+r)/2,(a+b)/2).y - h) < 0.02)
  }
  near(top(2,7).y,4.67)
  near(top(2,14).y,20.98)
  near(top(22,0.06).y,27.46)
})
