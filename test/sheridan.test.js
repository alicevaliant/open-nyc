import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { project, TILE } from '../src/geo.js'
import { layout } from '../src/road-layout.js'
import { sheridan, sheridanDoor, sheridanStair } from '../src/sheridan.js'
import { indexSurface } from '../src/surfaces.js'
import { Batch, buildTile } from '../src/tiles.js'

const read = (file) => gunzipSync(readFileSync(`public/${file}.gz`))
const m = new Batch()
sheridan(m)
const mesh = m.pack()
const stair = indexSurface(mesh.position, mesh.index)
// Metres along the rail from the station board, and out toward the curb.
const flights = [
  (s, d) => [68.99 - 0.98058 * s - 0.19612 * d, -2177.55 + 0.19612 * s - 0.98058 * d],
  (s, d) => [71.85 - 0.35898 * s + 0.93335 * d, -2174.73 + 0.93335 * s + 0.35898 * d],
]

test('only two of the five Christopher St–Stonewall stairs have fitted replacements', () => {
  const { stations, entrances } = JSON.parse(read('subway/network'))
  assert.equal(stations['133'][4], '1')
  const matches = entrances.filter(([, lon, lat]) => sheridanStair(project(lon, lat)))
  assert.deepEqual(matches, [
    ['133', -74.0031819, 40.7335094, 'Stair'],
    ['133', -74.0030886, 40.7334528, 'Stair'],
  ])
  assert.ok(mesh.position.every(Number.isFinite) && mesh.index.length < 6500 * 3)
  assert.equal(mesh.buildings.length, 0)
})

test('both boards face the corner; only the outboard posts carry globes', () => {
  for (const point of flights) {
    assert.ok(stair(...point(0, 0)) > 1.2)
    for (const s of [0, 5.61]) {
      assert.ok(stair(...point(s, 0.905)) > 2)
      assert.ok(stair(...point(s, -0.905)) < 0.6)
    }
    let previous = stair(...point(5.6, 0))
    for (let i = 0; i <= 10; i++) {
      const y = stair(...point(5.4 - 0.33 * i, 0))
      assert.ok(y > -0.68 && y < previous)
      previous = y
    }
  }
})

test('both flights stand on the sidewalk outside the shells and leave a clear curbside route', () => {
  const [base, near] = buildTile(read('harbor/14-4824-6158'), 4824, 6158)
  const { paving, items } = layout([base.roads], { x: 72, z: -2177 })
  const sidewalk = indexSurface(paving.position, paving.index)
  const buildings = indexSurface(near.position, near.index)
  for (const point of flights) {
    for (let s = -0.08; s <= 5.7; s += 0.18) {
      for (const d of [-1.02, 0, 1.02, 1.12, 1.62, 2.12]) {
        const [x, z] = point(s, d)
        assert.ok(Math.abs(sidewalk(x, z) + 0.68) < 0.02, `paving ${x}, ${z}`)
        assert.ok(buildings(x, z) < 0, `building ${x}, ${z}`)
        assert.ok(items.every((item) => Math.hypot(item.x - x, item.z - z) > 0.75))
        if (d > 1.1) assert.equal(stair(x, z), -Infinity)
      }
    }
  }
  const plaque = stair(70.99, -2176.75)
  assert.ok(plaque > sidewalk(70.99, -2176.75) && plaque < -0.66)
})

test('the nonstation doorway stays on the short return and clear of the stair enclosures', () => {
  const door = new Batch()
  sheridanDoor(door)
  assert.ok(door.pos.length > 0 && door.pos.every(Number.isFinite))
  const unit = TILE / 4096
  for (let i = 0; i < door.pos.length; i += 3) {
    const x = door.pos[i],
      z = door.pos[i + 2]
    const dx = x - 155.5 * unit,
      dz = z + 4807 * unit
    assert.ok(Math.abs(dx + 4 * dz) / Math.sqrt(17) <= 0.933)
    assert.ok((4 * dx - dz) / Math.sqrt(17) >= -0.001)
    assert.equal(stair(x, z), -Infinity)
  }
})
