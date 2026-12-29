import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1016063.json' with { type: 'json' }

const key = spec.tile.join(',')
const { building } = decode(gunzipSync(readFileSync(new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url))))
const match = studiesFor(key)
const part = [...features(building)].find(f => f.id === spec.feature)
const rings = part.loadGeometry().filter(r => match(part, [r], spec.bin))
const batch = new Batch()
match(part, rings, spec.bin)(batch)
const { position, detail, index } = batch.pack()

test('1016063 selects one ring and retains a bounded mesh', () => {
  assert.equal(rings.length, 1)
  assert.equal(match(part, rings, 0), undefined)
  assert.equal(match(part, [rings[0].slice(1)], spec.bin), undefined)
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite))
})

// Intersect in a wall frame so the checks include projection, winding and packing.
function frame(edge) {
  const a = spec.ring[edge], b = spec.ring[edge + 1]
  const theta = Math.atan2(b[1] - a[1], b[0] - a[0]), up = new Vector3(0, 1, 0)
  const pts = []
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
    pts.push(new Vector3(x, position[i + 1] + 0.68, z).applyAxisAngle(up, theta))
  }
  return (x, y, roof = false) => {
    const ray = roof ? new Ray(new Vector3(x, 120, -y), new Vector3(0, -1, 0))
      : new Ray(new Vector3(x, y, 2), new Vector3(0, 0, -1))
    const q = new Vector3()
    let closest = Infinity, hit
    for (let i = 0; i < index.length; i += 3) {
      if (!ray.intersectTriangle(pts[index[i]], pts[index[i+1]], pts[index[i+2]], true, q)) continue
      const d = q.distanceTo(ray.origin)
      if (d < closest) {
        closest = d
        hit = { z: q.z, y: q.y, kind: detail[3 * index[i] + 2] }
      }
    }
    assert.ok(hit, `No surface at ${x},${y}`)
    return hit
  }
}
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.005, `${actual} vs ${expected}`)

test('14th Street: seven deep arched lights below a second broader arcade', () => {
  const f = frame(0)
  for (const x of [3.06,7.77,12.6,17.5,22.32,27.23,32.56]) {
    for (const y of [13.66,29.11]) {
      const p = f(x+0.18,y)
      near(p.z,-0.26)
      near(p.kind,9.375)
    }
    near(f(x,14.45).z,0.08)
  }
})

test('Square: paired windows, four broad arches and a deeper last doorway', () => {
  const f = frame(1)
  for (const x of [2.4,6.12,9.78,13.5]) {
    near(f(x-0.74,16.02).z,-0.26)
    near(f(x+0.74,16.02).z,-0.26)
    near(f(x+0.19,13.55).z,-0.26)
  }
  near(f(14.25,4.34).z,-0.68)
  near(f(6.5,4.34).z,-0.42)
})

test('1016063 wraps a pitched roof around the corner above a lower inner deck', () => {
  const f = frame(0)
  near(f(10,2.6,true).y,38.29)
  near(f(21,7,true).y,36.89)
  near(f(26,14,true).y,41.18)
  assert.ok(f(32,8,true).y > 38)
})
