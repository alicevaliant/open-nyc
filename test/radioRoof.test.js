import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, features, buildLayers } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { radioRoof } from '../src/radioRoof.js'

const { building } = decode(
  gunzipSync(readFileSync(new URL('../public/harbor/14-4825-6161.gz', import.meta.url))),
)
const feature = [...features(building)].find((f) => f.id === 2481652922)
const ring = feature
  .loadGeometry()[0]
  .map(({ x, y }) => [(1 + x / feature.extent) * TILE, (1 + y / feature.extent) * TILE])
const { position, detail, index, tint, buildings } = radioRoof()

test('The overlay sits on 87 Third, including the jog in the shared roofline', () => {
  const layers = { building: { length: 1, feature: () => feature } }
  const [, , mid] = buildLayers(layers, 4825, 6161, () => ({
    bin: 3329450,
    height: 17.4,
    floors: 4,
    year: 1910,
  }))
  const roof = Math.max(...mid.position.filter((_, i) => i % 3 === 1))
  assert.equal(roof, 18)
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i],
      y = position[i + 1],
      z = position[i + 2]
    let inside = false,
      distance = Infinity
    for (let j = 1; j < ring.length; j++) {
      const [a, b] = ring[j - 1],
        [c, d] = ring[j]
      const dx = c - a,
        dz = d - b
      if (b > z !== d > z && x < a + (dx * (z - b)) / dz) inside = !inside
      const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)))
      distance = Math.min(distance, Math.hypot(x - a - t * dx, z - b - t * dz))
    }
    assert.ok(y >= roof && y < roof + 4.3)
    assert.ok(inside || (distance < 0.08 && y <= roof + 0.69), `off roof at ${x}, ${y}, ${z}`)
  }
  for (const [x, z] of ring)
    assert.ok(
      position.some(
        (v, i) =>
          i % 3 === 0 && Math.hypot(v - x, position[i + 2] - z) < 0.003 && position[i + 1] === roof,
      ),
    )
})

test('The historical dipole spans roughly 60 feet, without a second selectable building', () => {
  assert.equal(buildings.length, 0)
  assert.equal(tint.length, position.length)
  assert.equal(detail.length, position.length)
  assert.ok(index.length / 3 <= 5600 && index.every((i) => 3 * i < position.length))
  const span = []
  const [x, z] = ring[5],
    [u, v] = ring[0]
  const length = Math.hypot(u - x, v - z)
  for (let i = 0; i < position.length; i += 3) {
    if (position[i + 1] <= 21) continue
    span.push(((position[i] - x) * (u - x) + (position[i + 2] - z) * (v - z)) / length)
  }
  const feet = (Math.max(...span) - Math.min(...span)) / 0.3048
  assert.ok(feet >= 60 && feet < 64, 'allow two short end supports beyond the wire')
})
