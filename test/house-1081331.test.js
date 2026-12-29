import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { classifyRings } from '@mapbox/vector-tile'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import { indexSurface } from '../src/surfaces.js'
import spec from '../surveys/1081331.json' with { type: 'json' }

test('East 97th: five raised crosses, lower rear shoulders and stepped portal', () => {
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
  const at = indexSurface(local, index)
  const near = (x, z, h, tolerance = 0.08) =>
    assert.ok(Math.abs(at(x, z) - h) < tolerance, `${at(x, z)} instead of ${h}`)
  near(7.21, -11.42, 38.5)
  for (const [x, d] of spec.fit.outerDrums) near(x, -d, 30.04)
  near(7.5, -4.1, 19, 0.13)
  for (const x of [2, 12]) near(x, -20.8, 13.16)
  near(7.5, 1.06, 0.7375)
  near(7.5, 1.86, 0.295)
  assert.equal(at(7.5, 2.32, -2), -2)
})
