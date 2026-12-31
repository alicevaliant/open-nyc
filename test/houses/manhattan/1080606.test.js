import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { Batch, features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1080606.json' with { type: 'json' }

const key = spec.tile.join(',')
const { building } = loadHouseTile(spec.tile.join('-'))
const match = studiesFor(key)
const part = [...features(building)].find(f => f.id === spec.feature)
const rings = part.loadGeometry().filter(r => match(part, [r], spec.bin))
const batch = new Batch()
match(part, rings, spec.bin)(batch)
const { position, detail, index } = batch.pack()

test('1080606 selects one ring and retains a bounded mesh', () => {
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

const wall = frame(0)
test('1080606: central south wall has recessed glazing and two projecting ribs', () => {
  for (const y of [21, 53.13, 85.26]) {
    for (const x of [2.34,4.48,6.72,9.33,11.73]) {
      const p = wall(x,y)
      near(p.kind,9.375)
      near(p.z,x === 6.72 ? -0.51 : -0.285)
    }
    for (const x of [5.61,7.94]) near(wall(x,y).z,0.81)
  }
  near(wall(2.34,22.55).z,0)
  near(wall(2.34,87.2).z,0)
})

test('1080606: three continuous channels step back between punched outer files', () => {
  for (const row of [0, 9, 17]) {
    const y = 22.55 + 3.57 * row
    for (const x of [2.34, 11.73]) near(wall(x, y).z, 0)
    for (const x of [4.48, 9.33]) near(wall(x, y).z, -0.15)
    near(wall(6.72, y).z, -0.32)
    // The dark sash head and sill sit inside the deep slot, not on the rib faces.
    near(wall(6.72, y - 0.62).z, -0.47)
    near(wall(6.72, y + 1.06).z, -0.25)
  }
})

test('1080606: a pale stepped bridge closes the slot above the last sash', () => {
  near(wall(6.72, 87).z, -0.32)
  near(wall(6.72, 88).z, 0.38)
  near(wall(6.72, 90.2).z, 0.65)
  near(wall(6.72, -0.50, true).y, 90.31)
  for (const x of [5.61, 7.94]) {
    near(wall(x, 89.95).z, 0.81)
    assert.ok(wall(x, 90.2).z < 0) // Beyond the fin tip, the ray reaches the rear stack.
  }
})

test('1080606: roof remains low outside the two retained map stacks', () => {
  near(wall(5,2,true).y,88.15)
  near(wall(10.5,12,true).y,88.15)
  near(wall(6,9,true).y,91.68)
  near(wall(2,20,true).y,91.68)
})

test('1080606: the neighboring podium, shoulders and rooftop stacks are not matched', () => {
  const retained = new Set([2653020932,3025950050,3025949942,3025950142])
  for (const feature of features(building)) {
    if (!retained.has(feature.id)) continue
    for (const r of feature.loadGeometry()) assert.equal(match(feature,[r],spec.bin),undefined)
    retained.delete(feature.id)
  }
  assert.equal(retained.size,0)
})
