import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1079992.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1079992))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1079992)(m)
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
const top = (x, d) => probe([x, 40, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('Mulberry: belfry ring stays generated; the nave follows the two roof slopes', () => {
  assert.equal(feature.loadGeometry().length, 2)
  assert.ok(index.length / 3 < 12000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
  const middle = 12.38035 + 0.41364 * 20 / 46.79962
  near(top(middle, 20).y, 25.64)
  for (const dx of [-6.190175, 6.190175]) near(top(middle + dx, 20).y, 20.77)
  near(front(12.38, 21).z, 0.2)
  near(front(12.38, 12).z, 0.165)
  near(front(13, 4).z, 0.33)
})

test('Mulberry: paired blind recesses project to the four photographed pointed heads', () => {
  const M = spec.sources[0].frontPlaneToPreview
  for (const [x, y, u, v] of [[3.94,13.7,91,356],[3.94,8.38,90,445],[20.82,13.7,303,242],[20.82,8.38,308,375]]) {
    near(front(x,y-1).z, 0.0925)
    const apex = points.find(p => Math.abs(p.x-x)<0.01 && p.y>y+0.24 && p.y<y+0.28 && p.z>0.3)
    assert.ok(apex)
    const [a,b,c] = M.map(([l,h,d]) => l*apex.x + h*apex.y + d)
    assert.ok(Math.hypot(a/c-u,b/c-v)<8)
  }
})
