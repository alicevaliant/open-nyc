import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE, unlisted } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import { indexSurface } from '../src/surfaces.js'
import spec from '../surveys/1076680.json' with { type: 'json' }

function packed(site) {
  const key = site.tile.join(',')
  const path = new URL(`../public/harbor/14-${site.tile.join('-')}.gz`, import.meta.url)
  const tile = decode(gunzipSync(readFileSync(path)))
  const part = [...features(tile.building)].find((f) => f.id === site.feature)
  const match = studiesFor(key)
  const rings = part.loadGeometry().filter((r) => match(part, [r], site.bin))
  assert.equal(rings.length, 1)
  assert.equal(match(part, rings, 0), undefined)
  assert.equal(match(part, [rings[0].slice(1)], site.bin), undefined)
  const mesh = new Batch()
  match(part, rings, site.bin)(mesh)
  return mesh.pack()
}

const { position, index, detail } = packed(spec)
const [a, b] = spec.ring
const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096
  const z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3(x, position[i + 1] + 0.68, z).applyAxisAngle(new Vector3(0, 1, 0), angle))
}

function probe(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let hit, distance = Infinity
  for (let i = 0; i < index.length; i += 3) {
    if (!ray.intersectTriangle(points[index[i]], points[index[i + 1]], points[index[i + 2]], false, p)) continue
    const d = p.distanceTo(ray.origin)
    if (d < distance) {
      distance = d
      hit = { x: p.x, y: p.y, z: p.z, kind: detail[3 * index[i] + 2] }
    }
  }
  return hit
}
const top = (x, depth) => probe([x, 170, -depth], [0, -1, 0]).y
const close = (a, b) => assert.ok(Math.abs(a - b) < 0.006, `${a} vs ${b}`)

test('1076680: exact dispatch, packed mesh and walk clearance', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  const stop = unlisted.find((p) => p.walk === 'bin-1076680')
  assert.equal(indexSurface(position, index)(stop.x, stop.z, -2), -2)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-7, `triangle ${i / 3}`)
  }
})

test('1076680: podium, west setback, mechanical screen and cantilever', () => {
  assert.equal(packed(spec.clip).index.length, 0)
  close(top(22, 7), 5.77)
  close(top(29, 15), 33)
  close(top(25, 29), 38.4)
  close(top(59, 5), 13.56)
  close(top(60, 25), 26.35)
  const west = (x) => probe([x, 22, 1], [0, 0, -1])
  close(west(58.25).z, -11.54)
  close(west(57.62).z, -12.25)
  const south = (y) => probe([72, y, -22], [-1, 0, 0])
  close(south(25.8).x, 62.05)
  close(south(24.5).x, 61.48)
  assert.ok(south(24.5).kind > 9.125)
})

test('1076680: fin tips, louver and reading bay corners in the October image', () => {
  const [cx, cd, ch, yaw, pitch, focal, roll] = spec.fit.camera
  const projected = points.map((pt) => {
    const x = pt.x - cx, d = -pt.z - cd, h = pt.y - ch
    const u = x * Math.cos(yaw) + d * Math.sin(yaw)
    const r = d * Math.cos(yaw) - x * Math.sin(yaw)
    const v = r * Math.sin(pitch) - h * Math.cos(pitch)
    const f = focal / (r * Math.cos(pitch) + h * Math.sin(pitch))
    return [400 + f * (u * Math.cos(roll) - v * Math.sin(roll)),
      300 + f * (u * Math.sin(roll) + v * Math.cos(roll))]
  })
  for (const [x, depth, height, u, v] of spec.fit.controls) {
    const i = points.findIndex((pt) => Math.hypot(pt.x - x, pt.z + depth, pt.y - height) < 0.02)
    assert.ok(i >= 0, `missing control near ${u},${v}`)
    assert.ok(Math.hypot(projected[i][0] - u, projected[i][1] - v) < 6, `projection near ${u},${v}`)
  }
})
