import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { classifyRings } from '@mapbox/vector-tile'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import { TILE } from '../src/geo.js'
import spec from '../surveys/3335867.json' with { type: 'json' }

const [tx, ty] = spec.tile
const tile = decode(gunzipSync(readFileSync(new URL(`../public/harbor/14-${tx}-${ty}.gz`, import.meta.url))))
const part = [...features(tile.building)].find(f => f.id === spec.feature)
const study = studiesFor(spec.tile.join(','))
const matches = classifyRings(part.loadGeometry()).filter(r => study(part, r, spec.bin))
assert.equal(matches.length, 1)
const batch = new Batch()
study(part, matches[0], spec.bin)(batch)
const { position, index, detail } = batch.pack()
const [, , [x, z], [u, v]] = spec.ring
const angle = Math.atan2(v - z, u - x)
const points = []
for (let i = 0; i < position.length; i += 3) {
  const dx = position[i] - x * TILE / 4096, dz = position[i + 2] - z * TILE / 4096
  points.push(new Vector3(dx * Math.cos(angle) + dz * Math.sin(angle), position[i + 1] + 0.68,
    dz * Math.cos(angle) - dx * Math.sin(angle)))
}

test('3335867: exact tile dispatch and nondegenerate packed triangles', () => {
  assert.equal(study(part, matches[0], 0), undefined)
  const moved = structuredClone(matches[0])
  moved[0][1].x++
  assert.equal(study(part, moved, spec.bin), undefined)
  assert.ok(index.length / 3 <= 12000)
  for (let i = 0; i < index.length; i += 3) {
    assert.ok(new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]]).getArea() > 1e-9)
  }
})

function first(x, y, z, direction = [0, 0, -1]) {
  const ray = new Ray(new Vector3(x, y, z), new Vector3(...direction))
  const p = new Vector3()
  let best
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const distance = ray.origin.distanceTo(p)
    if (!best || distance < best.distance) best = { distance, y: p.y, z: p.z, x: p.x, kind: detail[3 * a + 2] }
  }
  return best
}
const top = (x, z) => first(x, 70, z, [0, -1, 0])?.y
function near(value, expected) {
  assert.ok(Math.abs(value - expected) < 0.007, `${value} vs ${expected}`)
}

test('Water Street deck, raised L, cylinder and high rectangular core', () => {
  near(top(7, -2), 45.91)
  near(top(7, -6), 49)
  near(top(32, -19), 49)
  near(top(10, -19), 50.49)
  near(top(16, -20), 58.98)
  near(top(17.37, -17.15), 58.59)
  near(top(18.45, -17.15), 57.92)
  near(top(14.7, -17.15), 52.85)
  assert.equal(top(18, -36), undefined)
})

test('Howard Alley: narrow corner, tripartite arch, brackets and frieze', () => {
  const wall = (x, y) => first(39.6252 - x, y, -40, [0, 0, 1])
  near(wall(4, 36.5).z, -34.706)
  assert.equal(wall(4, 36.5).kind, 9.375)
  near(wall(5, 36.5).z, -34.896)
  for (const x of [6.42, 7.48, 8.54]) near(wall(x, 41.2).z, -34.706)
  near(wall(7.8, 41.37).z, -34.896)
  near(wall(7.48, 38.72).z, -35.196)
  near(wall(15, 44).z, -34.896)
  near(wall(15, 46).z, -35.616)
})
