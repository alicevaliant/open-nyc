import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1087756.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1087756))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1087756)(m)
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
const top = (x, d) => probe([x, 110, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1087756 exact production ring: packed triangle budget and valid geometry', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

test('150 Nassau: rear terrace, two eaves and four measured hip slopes', () => {
  near(top(7,17).y,74.13)
  near(top(18,16).y,78.33)
  near(top(10,10).y,79)
  near(top(9,5.29).y,88.65)
  for (const [x,d] of [[4,5],[26,5],[13,2.5],[14,8.2]]) {
    const y = Math.min(76.699+2.24147*d,100.087-2.17827*d,73.774+2.29265*x,150.766-2.49293*x)
    assert.ok(Math.abs(top(x,d).y-y) < 0.01)
  }
})

test('150 Nassau: Spruce paired bays, stepped upper arcade and corner glazing', () => {
  const { axes, tiers, projection } = spec.fit
  const s = Math.hypot(2.31129,27.6117)
  const spruce = (x,y) => probe([(s-x)*2.31129/s-3,y,-(s-x)*27.6117/s-3*2.31129/27.6117], [1,0,2.31129/27.6117])
  for (const [i,[u,v]] of spec.sources[0].marksPx.entries()) {
    const x = axes[Math.floor(i/2)] + (i%2 ? 0.99 : -0.99)
    const [a,b,w] = projection.map(([l,r,t]) => l*x+r*tiers[8][1]+t)
    assert.ok(Math.hypot(a/w-u,b/w-v) < 5)
    near(spruce(x,53.34).kind,9.375)
  }
  near(spruce(axes[1],75).x,14.5)
  for (const x of axes.slice(3)) near(spruce(x,75).kind,9.375)
  near(front(3.1,75).kind,9.375)
})
