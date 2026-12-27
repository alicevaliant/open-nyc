import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  Raycaster,
  Vector3,
} from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { williamsburgBridge } from '../src/williamsburg-bridge.js'

const batch = new Batch()
williamsburgBridge(batch)
const { position, index, detail, tint } = batch.pack()
const geometry = new BufferGeometry()
geometry.setAttribute('position', new BufferAttribute(position, 3))
geometry.setIndex(new BufferAttribute(index, 1))
const bridge = new Mesh(geometry, new MeshBasicMaterial({ side: DoubleSide }))

function towerCenter(row, id) {
  const url = new URL(`../public/harbor/14-4825-${row}.gz`, import.meta.url)
  const layers = decode(gunzipSync(readFileSync(url)))
  const tower = [...features(layers.building)].find((f) => f.id === id)
  const [a, b, c, d] = tower.bbox()
  return new Vector3(
    (1 + (a + c) / (2 * tower.extent)) * TILE,
    0,
    (row - 6160 + (b + d) / (2 * tower.extent)) * TILE,
  )
}
const west = towerCenter(6159, 10164340342)
const east = towerCenter(6160, 10164340352)
const along = east.clone().sub(west).normalize()
const across = new Vector3(-along.z, 0, along.x)
const up = new Vector3(0, 1, 0)

test('mapped Williamsburg towers have open portals and four cable saddles each', () => {
  for (const center of [west, east]) {
    function blocked(y, b) {
      const start = center.clone().addScaledVector(along, -9).addScaledVector(across, b)
      start.y = y
      return new Raycaster(start, along, 0, 18).intersectObject(bridge).length > 0
    }
    for (const side of [-1, 1]) {
      assert.equal(blocked(42, side * 7), false, 'inside traffic')
      assert.equal(blocked(42, side * 14), false, 'outside traffic')
      for (const saddle of [6.85, 13.55]) assert.ok(blocked(101, side * saddle))
    }
    assert.equal(blocked(42, 0), false, 'railway')
    assert.ok(blocked(56, 0), 'portal header')
  }
})

test('two cradled cable pairs climb towards each tower', () => {
  const mid = west.clone().lerp(east, 0.5)
  for (const s of [-170, 170]) {
    const start = mid.clone().addScaledVector(along, s).addScaledVector(across, -20)
    start.y = 73.6
    const hits = new Raycaster(start, across, 0, 40).intersectObject(bridge)
    // Four separate cables, each with a near and a far surface. The two
    // inner cables run inside the truss line, and the two outer run outside.
    assert.equal(hits.length, 8)
    for (const [i, b] of [-12, -8, 8, 12].entries()) {
      const center = (hits[2 * i].distance + hits[2 * i + 1].distance) / 2 - 20
      assert.ok(Math.abs(center - b) < 1)
    }
  }
})

test('continuous roadway to both shores and 135 feet of clearance at midspan', () => {
  const mid = west.clone().lerp(east, 0.5)
  for (const offset of [-14, 14]) {
    for (const s of [-1090, -550, -300, 0, 300, 550, 970]) {
      const start = mid.clone().addScaledVector(along, s).addScaledVector(across, offset)
      start.y = -5
      const [hit] = new Raycaster(start, up, 0, 50).intersectObject(bridge)
      assert.ok(hit, `roadway missing at ${s} m`)
      if (!s) assert.ok(hit.point.y > 41 && hit.point.y < 42)
      if (Math.abs(s) > 950) assert.ok(hit.point.y < 0, 'ramps descend to streets')
    }
  }
  for (const s of [-180, -100, 0, 100, 180]) {
    const start = mid.clone().addScaledVector(along, s)
    assert.equal(new Raycaster(start, across, 0, 30).intersectObject(bridge).length, 0)
  }
})

test('Williamsburg detail stays within its always-resident budget without collapsed triangles', () => {
  assert.ok(index.length / 3 <= 12000)
  assert.equal(position.length, detail.length)
  assert.equal(position.length, tint.length)
  assert.ok(detail.every(Number.isFinite))
  const vertex = (i) => new Vector3().fromArray(position, 3 * index[i])
  for (let i = 0; i < index.length; i += 3) {
    const a = vertex(i),
      b = vertex(i + 1),
      c = vertex(i + 2)
    const area = b.sub(a).cross(c.sub(a)).length() / 2
    assert.ok(Number.isFinite(area) && area > 0)
  }
})
