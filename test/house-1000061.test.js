import { test } from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, inwardPoints, depthHit } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import { draw } from '../src/house-1000061.js'
import spec from '../surveys/1000061.json' with { type: 'json' }

test('only the matched building part selects the 1000061 reconstruction', () => {
  const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
  const tile = decode(gunzipSync(readFileSync(file)))
  const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
  const study = studiesFor(spec.tile.join(','))
  const matches = feature.loadGeometry().filter((ring) => study(feature, [ring], 1000061))
  assert.equal(matches.length, 1)
  assert.equal(study(feature, matches, 1000061 + 1), undefined)
  assert.equal(study(feature, [[...matches[0]].reverse()], 1000061), undefined)
})

const { position, index, detail } = packHouse(draw, spec)
const points = inwardPoints(position, spec.ring)
function hit(x, y, d, up = false) {
  return depthHit(points, index, detail, [x, y, d], up ? [0, -1, 0] : [0, 0, 1])
}
const top = (x, d) => hit(x, 120, d, true)?.y
function near(value, expected) {
  assert.ok(Math.abs(value - expected) < 0.005, `${value} vs ${expected}`)
}

test('Rector Place: five stacks and two deep corner slots read separately', () => {
  for (const i of [0, 9, 21]) {
    const y = 4.5 + i * 2.99
    for (const x of [3.6, 7, 10.93, 14, 18.1]) {
      const glass = hit(x, y + 1, -3)
      near(glass.d, 0.143)
      assert.equal(glass.kind, 9.375)
    }
    near(hit(1, y + 1, -3).d, 0.91)
    near(hit(20.9, y + 1, -3).d, 0.91)
    near(hit(10.58, y - 0.31, -3).d, -0.022)
    near(hit(5.65, y + 0.67, -3).d, 0)
  }
})

test('Rector Place: terrace, roof step, two high flanks and equipment', () => {
  assert.ok(index.length <= 36000 && position.every(Number.isFinite))
  near(top(-10, 15), 34.85)
  near(top(25, 22), 34.85)
  near(top(7, 3), 71.5)
  near(top(7, 5), 74.05)
  near(top(-2, 8), 77.1)
  near(top(24, 10), 77.1)
  near(top(11, 13), 81.1)
  near(top(11, 10), 84.35)
  assert.equal(top(10, 24), undefined)
})
