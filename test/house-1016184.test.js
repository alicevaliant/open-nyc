import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { classifyRings } from '@mapbox/vector-tile'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import { indexSurface } from '../src/surfaces.js'
import spec from '../surveys/1016184.json' with { type: 'json' }

test('Goelet: three raised roof masses, two tanks and the Broadway turn', () => {
  const key = spec.tile.join('-')
  const path = new URL(`../public/harbor/14-${key}.gz`, import.meta.url)
  const { building } = decode(gunzipSync(readFileSync(path)))
  const site = [...features(building)].find(f => f.id === spec.feature)
  const get = studiesFor(spec.tile.join(','))
  const matches = classifyRings(site.loadGeometry()).filter(part => get(site, part, spec.bin))
  assert.equal(matches.length, 1)
  const [rings] = matches
  assert.equal(get(site, rings, -1), undefined)
  const mesh = new Batch()
  get(site, rings, spec.bin)(mesh)
  const { position, detail, index } = mesh.pack()
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  const [[x, z], [X, Z]] = spec.ring, span = Math.hypot(X - x, Z - z)
  const u = (X - x) / span, v = (Z - z) / span
  const local = position.slice()
  for (let i = 0; i < local.length; i += 3) {
    const a = position[i] - x * TILE / 4096, b = position[i + 2] - z * TILE / 4096
    local.set([u * a + v * b, position[i + 1] + 0.68, u * b - v * a], i)
  }
  // Four triplets on East 20th, three on Broadway and three singles at the turn.
  const sills = [12.32, 16.6, 20.9, 25.47, 29.16, 32.69, 36.32, 40.11]
  for (const sill of sills) {
    let corners = 0
    for (let i = 0; i < local.length; i += 3) {
      if (detail[i + 2] === 9.375 && Math.abs(local[i + 1] - sill) < 0.01) corners++
    }
    assert.equal(corners, 2 * 24)
  }
  const at = indexSurface(local, index)
  const near = (x, z, h, tolerance = 0.08) =>
    assert.ok(Math.abs(at(x, z) - h) < tolerance, `${at(x, z)} instead of ${h}`)
  near(11.87, -10.77, 54.79)
  near(7.62, -26.15, 54.17)
  near(16, -5, 43.57)
  near(2.1, -4.1, 46.01)
  near(25.91, -9.3, 47.74)
  near(23, -26, 46.38)
  assert.equal(at(3, -26, -2), -2)
  near(35.866, -1.484, 12.32, 0.15)
})
