import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { angle, constrain, interpolate, move, places, project, rad, TILE, visible } from '../src/geo.js'
import { bundled } from '../src/data.js'
import { buildTile, decode, Batch } from '../src/tiles.js'
import { harbor } from '../src/landmarks.js'

function tile(z, x, y) {
  return gunzipSync(readFileSync(new URL(`../public/harbor/${z}-${x}-${y}.gz`, import.meta.url)))
}

test('the view looks toward each destination, including one in every borough', () => {
  assert.equal(new Set(places.map((p) => p.borough)).size, 5)
  for (const { x, z, view } of places) {
    const bounded = constrain({ ...view })
    assert.ok(Math.abs(angle(bounded.yaw - view.yaw)) < 1e-10)
    assert.deepEqual({ ...bounded, yaw: view.yaw }, view)
    const p = move({ ...view }, Math.hypot(x - view.x, z - view.z), 0)
    assert.ok(Math.hypot(p.x - x, p.z - z) < 1e-6)
  }
})

test('projected tower lines up with the spire on the harbor tile', () => {
  const { x, z } = project(-74.013187, 40.713)
  assert.ok(Math.abs(x - (2366 / 4096 - 1) * TILE) < 1)
  assert.ok(Math.abs(z - (235 / 4096) * TILE) < 1)
})

test('turns use the short path over north and across the angle discontinuity', () => {
  const from = { ...places[0].view, yaw: 179 * rad }
  const to = { ...places[5].view, yaw: -179 * rad }
  const mid = interpolate(from, to, 0.5)
  assert.ok(Math.abs(Math.abs(mid.yaw) - Math.PI) < 1e-8)
  assert.ok(mid.y > from.y)
  const end = interpolate(from, to, 1)
  for (const key in to) assert.ok(Math.abs(end[key] - to[key]) < 1e-8)
})

test('flight stays over the metro area and within altitude limits', () => {
  const p = constrain({ x: 1e8, y: -250, z: -1e7, pitch: Math.PI, yaw: 0 })
  assert.deepEqual({ x: p.x, z: p.z }, project(-73.69, 40.93))
  assert.equal(p.y, 15)
  assert.ok(p.pitch < Math.PI / 2)
  assert.equal(constrain({ ...p, y: 2000 }).y, 1550)
})

test('looking straight down fetches nearby ground, not a whole horizon', () => {
  const p = { ...places[0].view, pitch: 88 * rad, y: 120 }
  const list = visible(p, 22 * rad, 1.7)
  assert.ok(list.length > 0 && list.length <= 4)
  assert.ok(list.some((t) => t.x === 4823 && t.y === 6161))
})

test('phone through widescreen opening views and the overview are local', () => {
  for (const ratio of [0.46, 1, 1.33, 1.78, 2.15]) {
    const fov = Math.max(43, Math.min(71, 52 / ratio))
    const view = visible(places[0].view, (fov * rad) / 2, ratio)
    assert.ok(view.some((t) => t.x === 4823 && t.y === 6160))
    for (const { x, y } of view) {
      assert.ok(bundled(14, x, y), `missing ${x},${y}`)
      assert.ok(decode(tile(14, x, y)).transportation)
    }
  }
  for (let x = 601; x <= 605; x++)
    for (let y = 768; y <= 772; y++) {
      assert.ok(bundled(11, x, y))
      assert.ok(Object.keys(decode(tile(11, x, y))).length)
    }
  assert.equal(bundled(14, 4824, 6157), true)
  assert.equal(bundled(14, 4831, 6157), true)
  assert.equal(bundled(14, 4832, 6157), true)
  assert.equal(bundled(14, 4838, 6157), false)
})

test('mesh indices and attributes are valid for the skyline, bridges and harbor', () => {
  const skyline = buildTile(tile(14, 4823, 6160), 4823, 6160)
  const bridges = buildTile(tile(14, 4824, 6160), 4824, 6160)
  for (const mesh of [...skyline, ...bridges, harbor(new Batch())]) {
    const { position, tint, detail, index } = mesh
    assert.ok(position.length > 0 && position.every(Number.isFinite))
    assert.ok(detail.every(Number.isFinite))
    assert.equal(tint.length, position.length)
    assert.equal(detail.length, position.length)
    assert.equal(index.length % 3, 0)
    assert.ok(index.every((i) => i < position.length / 3))
  }
  assert.ok(skyline[0].position.some((v, i) => i % 3 === 1 && v === 541))
})

test('the Third Avenue walk and rooftop share a return camera but keep distinct targets', () => {
  const stop = places.find((p) => p.walk === 'resistor')
  const flight = places.find((p) => p.slug === 'resistor-roof')
  assert.equal(flight.landing, stop)
  assert.deepEqual(stop.returnView, flight.view)
  const { yaw } = stop.streetView
  const toward = move({ ...stop, yaw }, Math.hypot(stop.x - 1870.8, stop.z - 3379.3), 0)
  assert.ok(Math.hypot(toward.x - 1870.8, toward.z - 3379.3) < 0.05)
  assert.ok(Math.hypot(flight.x - 1886.55, flight.z - 3385.84) < 0.01)
})
