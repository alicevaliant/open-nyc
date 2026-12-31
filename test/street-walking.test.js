import assert from 'node:assert/strict'
import test from 'node:test'
import { eye, landing, sightline, stride } from '../src/walk.js'

const east = Math.PI / 2
const sidewalk = -0.68

test('a shop sightline prefers the first full sidewalk footprint over road and gutter', () => {
  const streetView = { entry: true, shop: true, yaw: east, pitch: -0.12 }
  const target = { x: 0, z: 0, streetView }
  // The first metre reaches the curb but one foot is still on the road.
  const p = landing([], target, (x) => (x < 0.9 ? -0.86 : sidewalk))
  assert.equal(p.x, 1.7)
  assert.equal(p.y, sidewalk + eye)
  assert.equal(p.yaw, streetView.yaw)
  assert.equal(p.pitch, streetView.pitch)
  // Keep the original clear viewpoint if none of the closer steps are paved.
  assert.equal(landing([], target, (x) => (x < 0.9 ? -0.86 : 4)).x, 0)
})

const road = [[-70, 0, 70, 0, 5, 0]]
const target = { x: 0, z: 6.65, yaw: east }

test('a thin wall inside the landing margin cannot pin the walker in place', () => {
  const surface = (_, z) => (Math.abs(z - 6.93) < 0.1 ? 2 : sidewalk)
  const p = landing(road, target, surface)
  const start = p.x
  stride(p, surface, 1, 0, 0.03)
  assert.ok(p.x > start)
})

test('a cart between the near and far curb probes does not block the opening walk', () => {
  const surface = (x, z) => (x > 3 && x < 5.5 && z > 6 && z < 7.3 ? 2.32 : sidewalk)
  const p = landing(road, target, surface)
  const start = p.x
  for (let i = 0; i < 8; i++) stride(p, surface, 1, 0, 1)
  assert.ok(p.x - start > 7.5)
})

test('tap landings check the exact point between quarter-metre probes', () => {
  const p = { x: 0, z: 0, y: sidewalk + eye }
  const ray = { x: 0, z: -1.125, y: -eye }
  for (const gap of [null, -5, 10]) {
    const surface = (_, z) => (z < -1.04 && z > -1.21 ? gap : sidewalk)
    assert.equal(sightline(p, ray, surface), null)
  }
  assert.equal(sightline(p, ray, () => sidewalk).at(-1).z, -1.125)
})

test('a diagonal tap cannot finish with a shoulder in the corner of a parked car', () => {
  const d = 1.125 / Math.SQRT2
  const p = { x: -d, z: d, y: sidewalk + eye }
  const car = (x, z) => (x > 0.27 && z > -0.01 ? 0.62 : sidewalk)
  assert.equal(sightline(p, { x: d, z: -d, y: -eye }, car), null)
})
