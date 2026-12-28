import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { BufferAttribute, BufferGeometry, Mesh, Scene } from 'three'
import { places } from '../src/geo.js'
import { parkPoint } from '../src/relief.js'
import { streets } from '../src/streets.js'
import { citySurface } from '../src/surfaces.js'
import { buildTile } from '../src/tiles.js'
import { glide, landing, sightline, stride } from '../src/walk.js'

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} != ${b}`)
const player = (ground = -0.68) => ({ x: 0, y: ground + 1.68, z: 0, yaw: 0, pitch: 0.2 })

test('walk normalizes a diagonal without scaling up a partial analog input', () => {
  const p = player()
  let queries = 0
  const surface = () => (queries++, -0.68)
  stride(p, surface, 1, 1, 1.5)
  close(Math.hypot(p.x, p.z), 1.5)
  close(p.x, -p.z)
  close(p.y, 1)
  assert.equal(queries, 26)
  const q = player()
  q.yaw = Math.PI / 2
  stride(q, surface, 0.5, 0.25, 1)
  close(q.x, 0.5)
  close(q.z, 0.25)
  assert.equal(q.pitch, 0.2)
})

test('walk crosses rendered curbs and road foundations in either direction', () => {
  const p = player()
  const surface = (x) => (x < 0.6 ? -0.68 : x < 1.2 ? -0.86 : x < 1.8 ? -0.9 : x < 2.4 ? -1.02 : -2)
  for (let i = 0; i < 2; i++) stride(p, surface, 0, 1, 1.5)
  close(p.x, 3)
  close(p.y, -2 + 1.68)
  for (let i = 0; i < 2; i++) stride(p, surface, 0, -1, 1.5)
  close(p.x, 0)
  close(p.y, 1)
})

test('walk slides past a car without climbing it or touching its footprint', () => {
  const p = player(-0.86)
  const surface = (x, z) => (x >= 0.75 && z > -2 ? 0.62 : -0.86)
  stride(p, surface, 1, 1, 1.5)
  assert.ok(p.z < -1)
  assert.ok(p.x > 0 && p.x < 0.75 - 0.28)
  close(p.y, -0.86 + 1.68)
  stride(p, surface, 0, 1, 1.5)
  assert.ok(p.x < 0.75 - 0.28)
})

test('walk stops for unloaded ground, a thin wall, and a large drop', () => {
  for (const after of [() => null, (z) => (z < -0.78 ? -0.68 : 18), () => -5]) {
    const p = player()
    const surface = (_, z) => (z < -0.55 ? after(z) : -0.68)
    stride(p, surface, 1, 0, 1.5)
    assert.ok(p.z > -0.55)
    close(p.y, 1)
  }
  const missing = player()
  stride(missing, () => null, 1, 0, 1.5)
  assert.deepEqual(missing, player())
})

test('landing points along a street toward a nearby junction', () => {
  const tiles = [[-70, 0, 70, 0, 5, 0, 20, -50, 20, 50, 4, 0]]
  const p = landing(tiles, { x: 0, z: 0, yaw: -Math.PI / 2 }, () => -0.68)
  close(p.yaw, Math.PI / 2)
  close(p.y, 1)
  assert.ok(Math.abs(p.z) > 5 && p.x < 16)
})

test('landing searches only nearby non-park roads and caps collision queries', () => {
  const remote = [[-50, 200, 50, 200, 6, 0]]
  const { x, z } = parkPoint(432, 2000)
  const park = [[x - 50, z, x + 50, z, 6, 0]]
  const notCalled = () => assert.fail('do not query out-of-range roads or park roads')
  assert.equal(landing(remote, { x: 0, z: 0, yaw: 0 }, notCalled), null)
  assert.equal(landing(park, { x, z, yaw: 0 }, notCalled), null)
  const dense = Array.from({ length: 25 }, (_, i) => [-70, i * 4, 70, i * 4, 5, 0]).flat()
  let queries = 0
  assert.equal(
    landing([dense], { x: 0, z: 0, yaw: 0 }, () => (queries++, null)),
    null,
  )
  assert.equal(queries, 96)
})

function mesh(batch) {
  const geo = new BufferGeometry()
  geo.setAttribute('position', new BufferAttribute(batch.position, 3))
  geo.setIndex(new BufferAttribute(batch.index, 1))
  return new Mesh(geo)
}

test('land on actual sidewalks near Fifth & 34th and the Empire State Building', (t) => {
  const batches = buildTile(gunzipSync(readFileSync('public/harbor/14-4824-6157.gz')), 4824, 6157)
  const tiles = [batches[0].roads]
  const street = streets(new Scene(), undefined, mesh)
  const parts = batches.map(mesh)
  const surface = citySurface({
    street,
    tileAt: () => parts,
    ground: () => 0,
    landmarks: mesh({ position: new Float32Array(), index: new Uint32Array() }),
  })
  for (const name of ['Fifth Avenue & 34th Street', 'Empire State Building']) {
    const place = places.find((p) => p.name === name)
    const target = { x: place.x, z: place.z, yaw: place.view.yaw }
    if (name.startsWith('Empire')) assert.ok(surface(target.x, target.z) > 20)
    for (const altitude of [180, 1]) {
      street.update({ ...target, y: altitude }, tiles)
      let queries = 0
      const p = landing(tiles, target, (x, z) => (queries++, surface(x, z)))
      assert.ok(p, `${name} with detail ${altitude < 125}`)
      const distance = Math.hypot(p.x - target.x, p.z - target.z)
      assert.ok(distance < 60)
      close(surface(p.x, p.z), altitude > 125 ? -1.02 : -0.68)
      close(p.y, surface(p.x, p.z) + 1.68)
      assert.ok(queries <= 24)
      const start = { ...p }
      for (let i = 0; i < 8; i++) stride(p, surface, 1, 0, 1)
      const walked = Math.hypot(p.x - start.x, p.z - start.z)
      assert.ok(walked > 7.5)
      close(p.y, surface(p.x, p.z) + 1.68)
      t.diagnostic(
        `${name}, ${altitude > 125 ? 'base' : 'detail'}: ${distance.toFixed(1)}m, ${queries} samples, walked ${walked.toFixed(1)}m`,
      )
    }
  }
})

test('a ground click glides along the ray and preserves gaze at every frame rate', () => {
  const p = player(),
    initial = { ...p }
  const path = sightline(p, { x: 3, y: -1.68, z: -4 }, () => -0.68)
  assert.deepEqual(p, initial)
  const advance = glide(p, path, 100)
  assert.equal(advance(50), true)
  assert.deepEqual(p, initial)
  assert.equal(advance(240), true)
  assert.ok(p.x > 0 && p.x < 3)
  close(p.x * 4, -3 * p.z)
  const another = player(),
    direct = glide(another, path, 100)
  advance(270)
  direct(270)
  assert.deepEqual(another, p)
  assert.equal(advance(900), false)
  assert.equal(direct(Infinity), false)
  assert.deepEqual(another, p)
  close(p.x, 3)
  close(p.z, -4)
  close(p.y, initial.y)
  assert.equal(p.yaw, initial.yaw)
  assert.equal(p.pitch, initial.pitch)
})

test('ground taps reject sky, out-of-range ground, walls, water, ledges and unloaded edges', () => {
  const p = player(),
    ray = { x: 0, y: -1.68, z: -9 }
  for (const y of [1, 0, -0.01, -100]) {
    let count = 0
    assert.equal(
      sightline(p, { ...ray, y }, () => {
        count++
        return -0.68
      }),
      null,
    )
    assert.ok(count <= 640)
  }
  for (const h of [2, 0, -2, null])
    assert.equal(
      sightline(p, ray, (x, z) => (z < -2 && z > -2.4 ? h : -0.68)),
      null,
    )
  for (const h of [null, 3])
    assert.equal(
      sightline(p, ray, (x) => (x > 0.25 ? h : -0.68)),
      null,
    )
  assert.deepEqual(p, player())
})

test('steps carry the previous floor forward and arrive at standing height', () => {
  const p = player()
  const path = sightline(p, { x: 0, y: -0.15, z: -1 }, (x, z, previous) => {
    const grade = -0.68 + 0.18 * Math.floor(-z)
    return Math.abs(previous - grade) < 0.38 ? grade : null
  })
  assert.ok(path.length > 16)
  const target = path.at(-1)
  glide(p, path, 0)(Infinity)
  close(p.y, 1 + 0.18 * Math.floor(-p.z))
  close(p.y, target.y)
})

test('an occupied shop viewpoint moves toward the wall without changing the look direction', () => {
  const streetView = { entry: true, shop: true, yaw: Math.PI / 2, pitch: -0.12 }
  const target = { x: 10, z: 8, streetView }
  const open = landing([], target, () => -0.68)
  assert.equal(open.x, 10)
  const car = (x) => (x < 11.35 ? 1.2 : -0.68)
  const adjusted = landing([], target, car)
  close(adjusted.x, 11.7)
  close(adjusted.z, 8)
  assert.equal(adjusted.yaw, streetView.yaw)
  assert.equal(adjusted.pitch, streetView.pitch)
  assert.equal(landing([], target, () => 1.2), null)
  assert.equal(landing([], { ...target, streetView: { ...streetView, shop: false } }, car), null)
})
