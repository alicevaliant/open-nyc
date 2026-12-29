import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1001047.json' with { type: 'json' }

const file = new URL('../public/harbor/14-4823-6160.gz', import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const feature = [...features(tile.building)].find(f => f.id === 2780335952)
const select = studiesFor('4823,6160')
const rings = feature.loadGeometry()
const draw = select(feature, rings, 1001047)
const mesh = new Batch()
draw(mesh)
const { index, position, detail } = mesh.pack()
const points = []
const [a] = spec.ring
const span = Math.hypot(-6, 17)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push({ x: (-6*x + 17*z) / span, y: position[i + 1] + 0.68,
    out: (-17*x - 6*z) / span, kind: detail[i + 2] })
}

test('109 Washington: exact ground part, pitched roof and four separate landings', () => {
  assert.equal(rings.length, 1)
  assert.equal(feature.properties.render_min_height, 0)
  assert.equal(select(feature, rings, 1001046), undefined)
  assert.equal(select(feature, [rings[0].slice(1)], 1001047), undefined)
  assert.ok(index.length / 3 <= 12000 && position.every(Number.isFinite))
  const roof = points.filter(p => p.kind === 5)
  assert.equal(roof.length, 6)
  for (const p of roof) assert.ok(Math.abs(p.y - 18.53 - 0.05 * p.out) < 0.001)
  assert.ok(roof.some(p => p.out < -23.89))
  for (const y of [4.58, 7.98, 11.28, 14.49]) {
    for (const x of [1.93, 5.96]) {
      assert.ok(points.some(p => Math.hypot(p.x - x, p.y - y, p.out - 1.03) < 0.001))
    }
  }
  assert.ok(points.every(p => p.out < 0.001 || p.y >= 4.21))
})

test('109 Washington: sixteen packed sash centres fit the 500 × 667 wall reading', () => {
  const observed = [
    [115,456], [171,454], [234,448], [303,440],
    [123,345], [178,339], [239,337], [303,327],
    [129,245], [184,234], [243,224], [302,212],
    [137,155], [190,143], [245,130], [301,115],
  ]
  const windows = points.filter(p => p.kind === 9.375)
  assert.equal(windows.length, 64)
  for (const [i, [u, v]] of observed.entries()) {
    const pane = windows.slice(i * 4, i * 4 + 4)
    const x = pane.reduce((s, p) => s + p.x, 0) / 4
    const y = pane.reduce((s, p) => s + p.y, 0) / 4
    // Wall-plane transform from the four photo anchors, not a camera pose.
    const d = 1 - 0.01662555*x + 0.01176207*y
    const px = (27.76845*x + 3.83597*y + 67.11725) / d
    const py = (-9.24482*x - 30.3681*y + 663.41334) / d
    assert.ok(Math.hypot(px - u, py - v) < 6)
  }
})
