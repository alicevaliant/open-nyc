import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1079992.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1079992)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 40, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('Mulberry: belfry ring stays generated; the nave follows the two roof slopes', () => {
  assert.equal(feature.loadGeometry().length, 2)
  assert.ok(index.length / 3 < 12000)
  assertTriangleAreas(points, index, 1e-9)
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
