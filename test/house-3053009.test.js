import { test } from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, inwardPoints, assertTriangleAreas, depthHit } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import { draw } from '../src/house-3053009.js'
import spec from '../surveys/3053009.json' with { type: 'json' }

test('only the matched building part selects the 3053009 reconstruction', () => {
  const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
  const tile = decode(gunzipSync(readFileSync(file)))
  const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
  const study = studiesFor(spec.tile.join(','))
  const matches = feature.loadGeometry().filter((ring) => study(feature, [ring], 3053009))
  assert.equal(matches.length, 1)
  assert.equal(study(feature, matches, 3053009 + 1), undefined)
  assert.equal(study(feature, [[...matches[0]].reverse()], 3053009), undefined)
})

const { position, index, detail } = packHouse(draw, spec)
const points = inwardPoints(position, spec.ring)
function hit(x, y, d, up = false) {
  return depthHit(points, index, detail, [x, y, d], up ? [0, -1, 0] : [0, 0, 1])
}
const top = (x, d) => hit(x, 30, d, true)?.y
function near(value, expected) {
  assert.ok(Math.abs(value - expected) < 0.005, `${value} vs ${expected}`)
}

test('packed geometry stays finite, nondegenerate and within the individual mesh budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length / 3 < 12000)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('Macon: paired sash, two barred arches and arcade across the central plane', () => {
  for (const x of [8, 12.95]) {
    for (const h of [5.8, 9]) {
      near(hit(x, h, -3).d, -0.15)
      for (const dx of [-0.52, 0.52]) assert.equal(hit(x + dx, h, -3).kind, 9.375)
    }
  }
  for (const x of [11.95, 13.91]) near(hit(x, 2, -3).d, -0.09)
  for (let i = 0; i < 8; i++) assert.equal(hit(6.44 + i * 1.18, 13.79, -3).kind, 9.375)
  near(hit(8, 15.31, -3).d, -0.45)
})

test('plate, twin raised cores, turrets and mapped open notches', () => {
  for (const d of [7, 54]) near(top(11, d), 18)
  for (const d of [16, 46.4]) near(top(10, d), 20.75)
  for (const [x, d] of [[2.37, 2.43], [19.22, 2.52], [18.96, 26.53]]) near(top(x, d), 21.84)
  for (const d of [20, 31, 42]) assert.equal(top(4, d), undefined)
})
