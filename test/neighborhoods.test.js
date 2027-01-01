import test from 'node:test'
import assert from 'node:assert/strict'
import config from '../vite.config.js'
import { readFileSync } from 'node:fs'
import { areas, neighborhood, unpackAreas } from '../src/neighborhoods.js'
import { ORIGIN, TILE, constrain } from '../src/geo.js'
import { bundled } from '../src/data.js'

test('each of the 262 NYC planning targets has local ground and an aimed city view', () => {
  assert.equal(areas.length, 262)
  assert.equal(new Set(areas.map((a) => a.borough)).size, 5)
  for (const a of areas) {
    assert.equal(neighborhood(a.id.toLowerCase()), a)
    assert.ok(
      bundled(14, ORIGIN[0] + Math.floor(a.x / TILE), ORIGIN[1] + Math.floor(a.z / TILE)),
      a.name,
    )
    const { x, z, y, yaw, pitch } = a.view
    assert.ok(Math.abs(constrain({ ...a.view }).pitch - pitch) < 1e-6)
    const r = (y - 8) / Math.tan(pitch)
    assert.ok(Math.hypot(a.x - x - r * Math.sin(yaw), a.z - z + r * Math.cos(yaw)) < 0.01, a.name)
  }
  assert.equal(neighborhood('unknown'), undefined)
})

test('the built directory restores every ring exactly and skips finer coordinates', () => {
  const path = new URL('../src/boroughs.json', import.meta.url)
  const source = readFileSync(path, 'utf8')
  const plugin = config.plugins.find((p) => p.name === 'neighborhood-deltas')
  const packed = plugin.transform(source, path.pathname)
  assert.ok(packed.length < source.length * 0.75)
  const rows = JSON.parse(source)
  assert.deepEqual(unpackAreas(JSON.parse(packed)), rows)
  rows[0][7][0][0][0] += 0.001
  assert.equal(plugin.transform(JSON.stringify(rows), path.pathname), undefined)
  assert.equal(unpackAreas(rows), rows)
})
