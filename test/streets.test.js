import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Scene, Mesh, BufferGeometry, BufferAttribute } from 'three'
import { TILE } from '../src/geo.js'
import { buildTile } from '../src/tiles.js'
import { addRoad } from '../src/road-network.js'
import { layout, maxProps, fleet } from '../src/road-layout.js'
import { streets } from '../src/streets.js'
import { citySurface } from '../glide/surfaces.js'
import { spawn, starts, step } from '../glide/flight.js'

const batches = buildTile(gunzipSync(readFileSync('public/harbor/14-4824-6157.gz')), 4824, 6157)
const tiles = [batches[0].roads]
const fifth = { x: 1633.4, z: -3840.7, y: 15 }

test('buffered road belongs to one tile and reverse traffic retains its direction', () => {
  const out = []
  for (const x of [0, TILE]) addRoad(out, x, 0, TILE, 100, TILE, 200, 10, -1)
  assert.deepEqual(out, [TILE, 200, TILE, 100, 5, 1])
  out.length = 0
  addRoad(out, 0, 0, -50, 10, TILE + 20, 10, 14, 1)
  assert.equal(out.length, 6)
  assert.ok(Math.abs(out[0]) < 1e-6 && Math.abs(out[2] - TILE) < 1e-6)
})

test('Fifth & 34th has four signal arms, clear center, bounded and repeatable street detail', () => {
  const { paving, items } = layout(tiles, fifth)
  assert.deepEqual(items, layout(tiles, fifth).items)
  assert.ok(items.length <= maxProps && items.every((o) => o.dist > 10 && o.dist <= 175))
  for (const color of ['red', 'green'])
    assert.equal(items.filter((o) => o.dist < 14 && o.type === color).length, 2)
  for (const type of ['bin', 'lamp', 'hydrant', 'taxi', 'sedan'])
    assert.ok(
      items.some((o) => (fleet[o.type]?.[0] || o.type) === type),
      type,
    )
  assert.ok(paving.index.length > 1000 && paving.index.length < 36000)
  assert.ok(
    paving.position.every(Number.isFinite) && paving.index.every((k) => k < paving.position.length / 3),
  )
})

function mesh(batch) {
  const geo = new BufferGeometry()
  geo.setAttribute('position', new BufferAttribute(batch.position, 3))
  geo.setIndex(new BufferAttribute(batch.index, 1))
  return new Mesh(geo)
}
test('walk the crosswalk, land on a car, then retire the near detail at altitude', () => {
  const street = streets(new Scene(), undefined, mesh)
  const parts = batches.map(mesh)
  const surface = citySurface({
    street,
    tileAt: () => parts,
    ground: () => 0,
    landmarks: mesh({ position: new Float32Array(), index: new Uint32Array() }),
  })
  const p = spawn(starts.find((s) => s.street))
  street.update(p, tiles)
  assert.ok(Math.abs(surface(p.x, p.z) - p.y) < 0.01)
  const initial = street.paving
  let crossed = false
  for (let i = 0; i < 360; i++) {
    street.update(p, tiles)
    step(p, { forward: 1, steer: 0 }, surface, 0.05)
    assert.ok(p.grounded && p.y < 0)
    if (p.y < -0.8) crossed = true
  }
  assert.ok(crossed && p.y > -0.7 && p.z < fifth.z - 10)
  assert.notEqual(street.paving, initial)
  const car = street.cars[0]
  const falling = { ...p, x: car.x, z: car.z, y: car.top + 1, vy: -40, speed: 0, grounded: false }
  step(falling, { forward: 0, steer: 0 }, surface, 0.05)
  assert.ok(falling.grounded)
  assert.equal(falling.y, car.top)
  street.update({ ...p, y: 200 }, [])
  assert.ok(surface(car.x, car.z) < car.top - 1)
})
