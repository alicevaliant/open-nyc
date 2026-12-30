import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { classifyRings } from '@mapbox/vector-tile'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1019795.json' with { type: 'json' }

const tile = decode(gunzipSync(readFileSync(new URL('../public/harbor/14-4825-6158.gz', import.meta.url))))
const part = [...features(tile.building)].find(f => f.id === 2481431050)
const select = studiesFor('4825,6158')
const groups = classifyRings(part.loadGeometry()).filter(g => select(part, g, 1019795))
assert.equal(groups.length, 1)
const [rings] = groups
const batch = new Batch()
select(part, rings, 1019795)(batch)
const { index, position, detail } = batch.pack()
const points = [], span = Math.hypot(23, 13)
for (let i = 0; i < position.length; i += 3) {
  const a = position[i] - 4353 * TILE / 4096, b = position[i + 2] + 6239 * TILE / 4096
  points.push({ x: (-23 * a - 13 * b) / span, y: position[i + 1] + .68,
    z: (13 * a - 23 * b) / span, kind: detail[i + 2] })
}

test('240 East 25th: one ground part with recesses, roof box and five projecting platforms', () => {
  assert.equal(part.properties.render_min_height, 0)
  assert.equal(select(part, rings, 1087525), undefined)
  assert.equal(select(part, [rings[0].slice(1)], 1019795), undefined)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length < 36000)
  const near = (x, y, z) => points.some(p => Math.hypot(x - p.x, y - p.y, z - p.z) < .015)
  assert.ok(near(3.07, 19.45, -7.45) && near(9.61, 19.45, -26.23))
  assert.ok(near(8.97, 21.9, -8.45) && near(0, 20.17, .61))
  for (const y of [4.36, 7.67, 10.71, 13.66, 16.81]) assert.ok(near(4.55, y, .98))
})

test('240 East 25th: sash heads align with the visible rows, without mirroring the cropped end', () => {
  const { projection: [a,b,c,d,e,f,g,h], heads } = spec.sources[0]
  const panes = points.filter(p => p.kind === 9.375 && p.y > 4)
  assert.equal(panes.length, 5 * 4 * 4)
  for (const [i, row] of heads.entries()) {
    for (const [j, [u, v]] of row.entries()) {
      const pane = panes.slice(4 * (4 * i + j), 4 * (4 * i + j + 1))
      const x = pane.reduce((sum, p) => sum + p.x, 0) / 4, y = Math.max(...pane.map(p => p.y))
      const t = g * x + h * y + 1
      assert.ok(Math.hypot((a*x + b*y + c)/t - u, (d*x + e*y + f)/t - v) < 4)
    }
  }
})
