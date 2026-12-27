import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { courts } from '../src/courts.js'
import { ORIGIN, TILE } from '../src/geo.js'
import { surface } from '../src/greens.js'
import { Batch, decode } from '../src/tiles.js'

const ground = surface('landuse', { class: 'pitch' }).y
const layer = (list) => ({ length: list.length, feature: (i) => list[i] })
const local = (x, y) =>
  decode(gunzipSync(readFileSync(new URL(`../public/harbor/14-${x}-${y}.gz`, import.meta.url))))

// Fake independent extents for the two layers. Each ring is in local meters.
function pitches(items) {
  const poi = [],
    landuse = []
  for (const [i, { x, z, sport, points }] of items.entries()) {
    landuse.push({
      type: 3,
      properties: { class: 'pitch' },
      id: i + 1,
      extent: TILE,
      loadGeometry: () => [[...points, points[0]].map(([x, y]) => ({ x, y }))],
    })
    poi.push({
      type: 1,
      properties: { class: 'pitch', subclass: sport },
      id: i + 1,
      extent: TILE * 2,
      loadGeometry: () => [[{ x: x * 2, y: z * 2 }]],
    })
  }
  return { landuse: layer(landuse), poi: layer(poi) }
}

function rectangle(x, z, sport, l, w) {
  const at = (u, v) => [x + u * 0.8 - v * 0.6, z + u * 0.6 + v * 0.8]
  return { x, z, sport, points: [at(-l, -w), at(-l, w), at(l, w), at(l, -w)] }
}

function render(items) {
  const m = new Batch()
  courts(m, pitches(items), ...ORIGIN)
  return m
}

test('Starr Playground follows measured orientation and grade; its centers can be excluded', () => {
  const layers = local(4827, 6160)
  const centers = [
    [7242.87, 462.33],
    [7256.68, 472.96],
  ]
  const m = new Batch()
  courts(m, layers, 4827, 6160, (x, z) => !centers.some(([a, b]) => Math.hypot(a - x, b - z) < 0.1))
  const { position, index } = m.pack()
  assert.ok(index.length > 0)
  let tall = 0
  const ends = new Set()
  for (let i = 0; i < position.length; i += 3) {
    const [x, y, z] = position.subarray(i, i + 3)
    assert.ok(y > ground && y < ground + 4.1)
    if (y > ground + 4) tall++
    const j = x < 7249.8 - (z - 467.64) * 0.78 ? 0 : 1
    const [a, b] = centers[j]
    const u = (x - a) * 0.615 - (z - b) * 0.789,
      v = (x - a) * 0.789 + (z - b) * 0.615
    assert.ok(Math.abs(u) < 13 && Math.abs(v) < 8.1)
    if (y > ground + 4) ends.add(`${j},${Math.sign(u)}`)
  }
  assert.ok(tall >= 8)
  assert.equal(ends.size, 4)
  const skip = new Batch()
  courts(skip, layers, 4827, 6160, () => true)
  assert.equal(skip.indices.length, 0)
})

test('inscribed court lines and fixtures use independent layer scales and stay inside rotated boundaries', () => {
  for (const [sport, l, w, h] of [
    ['tennis', 12, 5.5, 1.1],
    ['soccer', 52, 34, 2.4],
  ]) {
    const pitch = rectangle(155, 233, sport, l, w)
    const m = render([pitch])
    assert.deepEqual(render([pitch, pitch]).pack(), m.pack(), 'no duplicate surfaces')
    assert.ok(m.indices.length > 90)
    let high = 0
    for (let i = 0; i < m.pos.length; i += 3) {
      const x = m.pos[i] - 155,
        z = m.pos[i + 2] - 233
      assert.ok(Math.abs(0.8 * x + 0.6 * z) < l)
      assert.ok(Math.abs(0.8 * z - 0.6 * x) < w)
      high = Math.max(high, m.pos[i + 1] - ground)
    }
    assert.ok(high > h && high < h + 0.15)
  }
})

test('no guess for conflicting or absent IDs, skew, partial rings, multi-sport or half courts', () => {
  const valid = rectangle(200, 150, 'basketball', 13, 7)
  const layers = pitches([valid])
  layers.poi.feature(0).id = 2
  const m = new Batch()
  courts(m, layers, ...ORIGIN)
  courts(m, { landuse: layers.landuse }, ...ORIGIN)
  const open = pitches([valid])
  const ring = open.landuse.feature(0).loadGeometry()[0]
  ring.at(-1).x += 5
  open.landuse.feature(0).loadGeometry = () => [ring]
  courts(m, open, ...ORIGIN)
  assert.equal(m.indices.length, 0)
  const skew = structuredClone(valid)
  skew.points[0][0] += 3
  const bad = render([
    skew,
    { ...valid, x: 222 },
    { ...valid, sport: 'basketball;soccer' },
    { ...valid, sport: 'baseball' },
    rectangle(4, 150, 'basketball', 13, 7),
    rectangle(240, 150, 'basketball', 7, 7),
  ])
  assert.equal(bad.pos.length, 0)
})

test('a pitch inside the Central Park relief is left to the survey', () => {
  const item = rectangle(3231 - TILE, 5 * TILE - 7628, 'tennis', 12, 5.5)
  assert.ok(render([item]).indices.length)
  const m = new Batch()
  courts(m, pitches([item]), ORIGIN[0] + 1, ORIGIN[1] - 5)
  assert.equal(m.indices.length, 0)
})

test('a baseball fan fits chalk and a clay diamond against its unique right angle', () => {
  const points = [
    [100, 100],
    [160, 100],
    [157, 119],
    [143, 143],
    [119, 157],
    [100, 160],
  ]
  const m = render([{ x: 125, z: 125, sport: 'baseball', points }])
  assert.ok(m.indices.length >= 90)
  for (let i = 0; i < m.pos.length; i += 3) {
    const [x, y, z] = m.pos.slice(i, i + 3)
    assert.ok(x > 100 && z > 100 && Math.hypot(x - 100, z - 100) < 60)
    assert.ok(y > ground && y < surface('transportation', { class: 'path' }).y)
  }
})

test('dense tile adds only complete models and keeps existing near geometry intact', () => {
  const items = Array.from({ length: 96 }, (_, i) =>
    rectangle(100 + (i % 12) * 45, 100 + Math.floor(i / 12) * 45, 'basketball', 13, 7),
  )
  const m = new Batch()
  m.flat(
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
    0,
    0,
  )
  courts(m, pitches(items), ...ORIGIN)
  assert.deepEqual(m.indices.slice(0, 6), [0, 1, 2, 2, 3, 0])
  const added = m.indices.slice(6)
  assert.ok(added.length > 3600 * 3 && added.length <= 4000 * 3)
  assert.ok(added.every((v) => v >= 4 && v < m.pos.length / 3))
  const unit = render(items.slice(0, 20)).indices.length / 20
  assert.equal(added.length % unit, 0)
  const island = new Batch()
  courts(island, local(4827, 6155), 4827, 6155)
  assert.ok(island.indices.length > 3000 * 3 && island.indices.length <= 4000 * 3)
})
