import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'

export function loadHouseTile(key) {
  const file = new URL(`../public/harbor/14-${key}.gz`, import.meta.url)
  return decode(gunzipSync(readFileSync(file)))
}

// Only for tests that select the first feature with this ID. Some tiles
// require a ring check or multiple parts; those tests select from the tile.
function firstFeature(tile, spec) {
  return [...features(tile.building)].find(f => f.id === spec.feature)
}

export function loadHouseFeature(spec) {
  return firstFeature(loadHouseTile(spec.tile.join('-')), spec)
}

// Pass the registry lookup in so mesh-only tests don't import every house.
export function loadHouseFixture(spec, studiesFor) {
  const tile = loadHouseTile(spec.tile.join('-'))
  const match = studiesFor(spec.tile.join(','))
  const feature = firstFeature(tile, spec)
  return { tile, match, feature }
}

export function packHouse(draw, spec) {
  const batch = new Batch()
  draw(batch, spec)
  return batch.pack()
}

export function packMatchedRing(match, feature, bin) {
  const rings = feature.loadGeometry().filter(r => match(feature, [r], bin))
  assert.equal(rings.length, 1)
  assert.equal(match(feature, rings, 0), undefined)
  const batch = new Batch()
  match(feature, rings, bin)(batch)
  return batch.pack()
}

// Recover metres at sidewalk level independently of the production drawing code.
function localPoints(position, origin, transform) {
  const points = []
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - origin[0] * TILE / 4096, z = position[i + 2] - origin[1] * TILE / 4096
    points.push(transform(x, position[i + 1] + 0.68, z))
  }
  return points
}

// Keep each survey family's original arithmetic: rounding can change edge hits.
export function rotatedPoints(position, [a, b]) {
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
  const up = new Vector3(0, 1, 0)
  return localPoints(position, a, (x, y, z) => new Vector3(x, y, z).applyAxisAngle(up, angle))
}

export function outwardPoints(position, [a, b]) {
  const dx = b[0] - a[0], dz = b[1] - a[1], span = Math.hypot(dx, dz)
  return localPoints(position, a, (x, y, z) => new Vector3((x * dx + z * dz) / span, y, (z * dx - x * dz) / span))
}

export function inwardPoints(position, [a, b]) {
  const dx = b[0] - a[0], dz = b[1] - a[1], span = Math.hypot(dx, dz)
  const u = dx / span, v = dz / span
  return localPoints(position, a, (x, y, z) => new Vector3(u * x + v * z, y, v * x - u * z))
}

export function assertTriangleAreas(points, index, minimum, label) {
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > minimum, label && `${label} ${i / 3}`)
  }
}

// Test both sides of the packed triangles in index order. The point is scratch
// space; read its coordinates before advancing to the next intersection.
function* intersections(points, index, detail, origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    yield { p, distance: ray.origin.distanceTo(p), kind: detail[3 * a + 2] }
  }
}

const xyz = (p, kind) => ({ x: p.x, y: p.y, z: p.z, kind })

export function meshProbe(points, index, detail, read = xyz) {
  return (origin, direction) => {
    let nearest = Infinity, hit
    for (const { p, distance, kind } of intersections(points, index, detail, origin, direction)) {
      if (distance < nearest) {
        nearest = distance
        hit = read(p, kind)
      }
    }
    return hit
  }
}

export function depthHit(points, index, detail, origin, direction) {
  let best
  for (const { p, distance, kind } of intersections(points, index, detail, origin, direction)) {
    if (!best || distance < best.distance) best = { y: p.y, d: p.z, kind, distance }
  }
  return best
}
