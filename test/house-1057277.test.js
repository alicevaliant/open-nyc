import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1057277.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1057277)
const [a, , b] = spec.ring
const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3(x, position[i + 1] + 0.68, z).applyAxisAngle(new Vector3(0, 1, 0), angle))
}

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 40, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1057277 exact production ring: packed triangle budget and valid geometry', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
})

test('317 West 107th: stepped lid stops at the service notch', () => {
  for (const [d, height] of [[3.55,19.3], [5.2,18], [7,20.755], [13,20.755], [18,17.625], [22,14.325]]) {
    near(top(3,d).y, height)
  }
  assert.equal(top(5,19), undefined)
  near(probe([1,3,0.59],[0,-1,0]).y,1.31)
  near(probe([1,3,1.15],[0,-1,0]).y,1.31*5/7)
})

test('317 West 107th: photograph controls and packed lights on the two clear facets', () => {
  const { projection, bow, lights } = spec.fit
  let control = 0
  function check(x,y,z) {
    const [u,v,w] = projection.map(([a,b,c,d]) => a*x + b*y + c*z + d)
    const [px,py] = spec.sources[0].controlsPx[control++]
    assert.ok(Math.hypot(u/w-px,v/w-py) < 5, `miss at ${px},${py}`)
  }
  for (const [i,j] of [[0,0],[0,1],[1,1],[0,2],[1,2],[0,3],[1,3]]) {
    const [l,r,y,h] = lights[i][j], center = (l+r)/2
    const [[x0,z0],[x1,z1]] = bow.slice(i,i+2)
    const depth = x => z0 + (x-x0)*(z1-z0)/(x1-x0)
    if (j === 3) check(center,h,depth(center))
    else {
      check(l,h,depth(l))
      if (!(i && j === 1)) check(r,y,depth(r))
    }
    const hit = front(center,y+0.51,depth(center)-0.03)
    near(hit.kind,9.375)
    assert.ok(hit.z < depth(center)-0.17)
  }
  for (const x of [1.59,4.54]) check(x,17.41,-0.07)
  assert.equal(control,spec.sources[0].controlsPx.length)
})
