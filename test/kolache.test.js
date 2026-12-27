import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { unlisted, TILE } from '../src/geo.js'
import { kolache } from '../src/kolache.js'
import { layout } from '../src/road-layout.js'
import { indexSurface } from '../src/surfaces.js'
import { buildLayers, decode, features } from '../src/tiles.js'
import { landing } from '../src/walk.js'

const tile = decode(
  gunzipSync(readFileSync(new URL('../public/harbor/14-4827-6160.gz', import.meta.url))),
)
const building = [...features(tile.building)].find((f) => f.id === 33647440)
const ring = building.loadGeometry().find((r) => r[0].x === 3234 && r[0].y === 1533)
const [side, corner, left] = ring.slice(-3)
const scale = TILE / building.extent
const x0 = 3 * TILE + corner.x * scale,
  z0 = corner.y * scale
const dx = (corner.x - left.x) / corner.dist(left),
  dz = (corner.y - left.y) / corner.dist(left)
const model = kolache()

test('321 Starr wraps both edges; the tall hall stays back from the low shop roof', () => {
  const { index, position, detail, tint } = model
  assert.ok(index.length / 3 <= 18000)
  assert.ok(index.every((i) => i * 3 < position.length))
  assert.equal(detail.length, position.length)
  assert.equal(tint.length, position.length)
  let bulbs = 0,
    west = 0,
    north = 0,
    hall = 0
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - x0,
      z = position[i + 2] - z0
    const a = x * dx + z * dz,
      h = position[i + 1] + 0.68,
      out = z * dx - x * dz
    assert.ok(a >= -corner.dist(left) * scale - 0.001 && a < 1.4)
    assert.ok(out >= -corner.dist(side) * scale - 0.01 && out < 1.21)
    assert.ok(h >= -0.351 && h < 15)
    if (h < 2.2) assert.ok(a < 1.05 && out < 1, 'keep the walking lane clear')
    if (h > 12) {
      assert.ok(a < -14 && out < -10)
      hall++
    }
    if (a < -65 && out > 0.1) west++
    if (out < -24 && a > 0.2) north++
    if (detail[i + 2] === 9 && a > -15 && a < -8 && out > 0.7) {
      assert.ok(h > 2.5 && h < 3.2)
      bulbs++
    }
  }
  assert.ok(bulbs && west && north && hall)
})

test('Kings Kolache stop lands on actual paving and looks into Unit F, not the corner unit', () => {
  const place = unlisted.find((p) => p.walk === 'kolache')
  const [{ roads }, near] = buildLayers(tile, 4827, 6160, () => null)
  const { paving } = layout([roads], place)
  const surfaces = [near, model, paving].map((m) => indexSurface(m.position, m.index))
  const surface = (x, z) => Math.max(...surfaces.map((sample) => sample(x, z)))
  const camera = landing([roads], place, surface)
  assert.equal(camera.x, place.x)
  assert.equal(camera.z, place.z)
  assert.ok(Math.abs(camera.y - 1) < 0.01)
  const x = camera.x - x0,
    z = camera.z - z0
  const d = z * dx - x * dz
  assert.ok(d > 2 && d < 6)
  const vx = Math.sin(camera.yaw),
    vz = -Math.cos(camera.yaw)
  const dist = d / (vx * dz - vz * dx)
  assert.ok(dist > 0 && dist < 7)
  // Ground plan: Starr Wines occupies roughly the first eight metres.
  const center = (x + vx * dist) * dx + (z + vz * dist) * dz
  assert.ok(Math.abs(center + 11.55) < 0.7)
  const shell = surfaces[0](x0 + center * dx + 2 * dz, z0 + center * dz - 2 * dx)
  assert.ok(Math.abs(shell - 4.68) < 0.01)
  for (let a = -16; a < -7; a += 0.25) {
    const h = surface(x0 + a * dx - 2 * dz, z0 + a * dz + 2 * dx)
    assert.ok(Math.abs(h + 0.68) < 0.01)
  }
})
