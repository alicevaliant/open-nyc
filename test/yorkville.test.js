import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { Vector3 } from 'three'
import { TILE, ORIGIN } from '../src/geo.js'
import { indexSurface } from '../src/surfaces.js'
import { decode, features } from '../src/tiles.js'
import { yorkville } from '../src/yorkville.js'

const mesh = yorkville()

test('Yorkville Bank fits a single finite facade batch with night highlights', () => {
  const { index, position, detail, tint, buildings } = mesh
  assert.equal(buildings.length, 0) // The tile still owns the roof and building record.
  assert.equal(index.length % 3, 0)
  assert.ok(index.length < 20000 * 3)
  assert.equal(position.length, detail.length)
  assert.equal(position.length, tint.length)
  assert.ok(position.every(Number.isFinite))
  assert.ok(detail.every((v, i) => Number.isFinite(v) && (i % 3 !== 2 || v === 0 || v === 9)))
  assert.ok(detail.some((v, i) => i % 3 === 2 && v === 9))
  const point = (i) => new Vector3().fromArray(position, index[i] * 3)
  for (let i = 0; i < index.length; i += 3) {
    const a = point(i)
    const ab = point(i + 1).sub(a)
    const ac = point(i + 2).sub(a)
    assert.ok(ab.cross(ac).length() > 1e-6, `invalid or collapsed triangle ${i / 3}`)
  }
})

test('Both elevations follow the real bank edges without closing off either sidewalk', () => {
  const data = readFileSync(new URL('../public/harbor/14-4826-6156.gz', import.meta.url))
  const { building } = decode(gunzipSync(data))
  const bank = [...features(building)].find((f) => f.id === 35827030)
  // This feature groups many unrelated buildings. Locate just the corner at 1511.
  const ring = bank.loadGeometry().find((r) => r.some((p) => p.x === 1062 && p.y === 591))
  const i = ring.findIndex((p) => p.x === 1062 && p.y === 591)
  const scale = TILE / bank.extent
  const x = (4826 - ORIGIN[0]) * TILE + ring[i].x * scale
  const z = (6156 - ORIGIN[1]) * TILE + ring[i].y * scale
  const { position, index } = mesh
  const surface = indexSurface(position, index)
  const walls = [1, -1].map((s) => {
    const dx = (ring[i + s].x - ring[i].x) * scale,
      dz = (ring[i + s].y - ring[i].y) * scale
    const length = Math.hypot(dx, dz)
    function at(u, d) {
      return surface(x + (dx * u + s * dz * d) / length, z + (dz * u - s * dx * d) / length)
    }
    assert.ok(Math.abs(at(length * 0.5, 0.1) - bank.properties.render_height) < 0.01)
    assert.ok(at(3.37, 1.2) > 16) // corner window awning
    assert.equal(at(3.37, 1.45), -Infinity) // clear of the steps and fabric
    for (let u = 0; u < length; u += 0.5) assert.equal(at(u, 1.8), -Infinity)
    return (a, b) => {
      const u = (dx * a + dz * b) / length,
        d = (s * (dz * a - dx * b)) / length
      return d >= -0.001 && d < 1.65 && u >= -1.1 && u <= length + 0.001
    }
  })
  for (let i = 0; i < position.length; i += 3) {
    assert.ok(walls.some((onWall) => onWall(position[i] - x, position[i + 2] - z)))
    assert.ok(position[i + 1] <= bank.properties.render_height)
  }
})
