import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { wallStyle } from '../src/facades.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1036890.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1036890))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1036890)(m)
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
const top = (x, d) => probe([x, 80, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.005, `${a} vs ${b}`)

test('1036890: only the nominated ring builds a finite mesh within budget', () => {
  assert.equal(match(feature, [rings[0].slice(1)], spec.bin), undefined)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000, `${index.length/3} triangles`)
})

test('Lexington: inset sashes and dark sill panels above the original shop wall', () => {
  near(top(1.7, 1.5).y, 48.5)
  near(top(2.35, 0.1).y, 49.55)
  const h = (10.05+3.14*7)*0.92
  near(front(2.35, h+0.34).z, -0.15)
  assert.ok(front(2.35, h+0.34).kind > 9.125)
  near(front(2.35, h-1.03).z, 0.02)
  near(front(1, h).z, 0)
  const base = front(2.35, 2)
  near(base.z, 0)
  assert.equal(wallStyle(base.kind).style, 'shop')
})

test('Both narrow elbow lights and the deeper return stacks are recessed', () => {
  for (const [i, x] of [[1, 3.08], [1, 6.22], [2, 0.72], [2, 4.35], [3, 1.82]]) {
    const [ax, az] = spec.ring[i], [bx, bz] = spec.ring[i+1]
    const theta = Math.atan2(bz-az, bx-ax)-angle
    const start = new Vector3(ax-a[0], 0, az-a[1]).multiplyScalar(TILE/4096)
      .applyAxisAngle(new Vector3(0, 1, 0), angle)
    const u = Math.cos(theta), v = Math.sin(theta)
    const hit = probe([start.x+u*x-v*0.5, 32.6, start.z+v*x+u*0.5], [v, 0, -u])
    assert.ok(hit.kind > 9.125)
    near((hit.z-start.z)*u - (hit.x-start.x)*v, -0.15)
  }
})

test('Both Lexington retail bays retain their map endpoints and phase', () => {
  const shop = []
  for (let i = 0; i < position.length; i += 3) {
    if (position[i+1] === -2 && wallStyle(detail[i+2]).style === 'shop') {
      shop.push([Math.round(position[i]*4096/TILE), Math.round(position[i+2]*4096/TILE), detail[i]])
    }
  }
  assert.deepEqual(shop, [
    [6435, -11523, -0.5], [6431, -11515, 0.5],
    [6415, -11487, -0.5], [6410, -11479, 0.5],
  ])
})
