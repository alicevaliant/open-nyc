import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { footprintIndex, tileMatcher } from '../src/records.js'
import { modeledFront } from '../src/front-masks.js'
import { stride, eye } from '../src/walk.js'
import { walkSurface } from '../src/blocks.js'
import { villageDetail } from '../src/village-detail.js'
import survey from '../surveys/village-detail.json' with { type: 'json' }

const read = (path) => gunzipSync(readFileSync(new URL(`../public/${path}.gz`, import.meta.url)))
const m = new Batch()
villageDetail(m)
const mesh = m.pack()
const unit = TILE / 4096

test('48–52 Eighth Avenue match both map copies, including the clipped frontage of No. 50', () => {
  const bins = new Set(survey.row.walls.map((w) => w.bin))
  const rows = JSON.parse(read('records/nyc')).filter(([bin]) => bins.has(bin))
  const { cells } = footprintIndex(rows)
  for (const tx of [4823, 4824]) {
    const layers = decode(read(`harbor/14-${tx}-6158`))
    const match = tileMatcher(cells, tx, 6158)
    for (const wall of survey.row.walls.filter((w) => w.tile[0] === tx)) {
      const feature = [...features(layers.building)].find((f) => f.id === wall.feature)
      const ring = feature.loadGeometry().find((r) => {
        const grid = r.slice(0, -1).map(({ x, y }) => [x + (tx - 4824) * 4096, y - 8192])
        return (
          grid.length === wall.ring.length &&
          grid.every(([x, z], i) => x === wall.ring[i][0] && z === wall.ring[i][1])
        )
      })
      assert.ok(ring, wall.address)
      const record = match(feature, [ring])
      assert.equal(record.bin, wall.bin)
      assert.equal(record.height, wall.height)
      const [[x, z], [X, Z]] = wall.ring
        .slice(wall.bin === 1011065 ? 2 : 1)
        .map((p) => p.map((k) => k * unit))
      assert.ok(modeledFront((x + X) / 2, (z + Z) / 2))
      if (tx === 4823) continue
      const length = Math.hypot(X - x, Z - z)
      let roof = -Infinity,
        panes = 0
      for (let k = 0; k < mesh.position.length; k += 3) {
        const u = mesh.position[k] - x,
          v = mesh.position[k + 2] - z
        const along = (u * (X - x) + v * (Z - z)) / length,
          depth = (u * (Z - z) - v * (X - x)) / length
        if (along < 0.003 || along > length - 0.003 || depth < 0 || depth > 0.5) continue
        // At the kink between 50 and 52 a projecting cornice crosses the lot line.
        // Measure the wall plane rather than the outer lip.
        if (depth < 0.07) roof = Math.max(roof, mesh.position[k + 1])
        if (Math.abs(mesh.detail[k + 2] - 9.42) < 0.001) panes++
      }
      assert.ok(Math.abs(roof - record.height) < 0.002)
      assert.equal(panes, 6 * 4) // Six upper sashes, four vertices per reflective pane.
    }
  }
})

test('park gates and northern notch stay flush; the Jane refuge leaves the crossing open', () => {
  assert.ok(mesh.position.every(Number.isFinite))
  assert.ok(mesh.index.length / 3 < 12000)
  assert.equal(mesh.buildings.length, 0)
  const floor = walkSurface('village', mesh)
  for (const [x, z] of [
    [89.4, -2801.37],
    [78.2, -2787.74],
    [102, -2788.5],
    [86.45, -2770.3],
  ])
    assert.ok(Math.abs(floor(x, z, -2) + 0.68) < 0.025, `${x},${z}`)
  assert.ok(floor(88, -2781.2, -2) > -0.5)
  assert.ok(floor(2, -2701, -2) > -0.5)
  assert.equal(floor(8.15, -2701, -2), -2)
})

test('cross the drawn Jackson Square fence away from the gate without climbing it', () => {
  const floor = walkSurface('villageDetail', mesh)
  const solid = walkSurface('villageDetail', { ...mesh, walkIndex: mesh.index })
  const x = 83
  const path = (x, z) => floor(x, z, -0.68)
  assert.ok(
    Array.from({ length: 41 }, (_, i) => solid(x, -2770.5 + i / 100, -0.68)).some((h) => h > 0.4),
  )
  for (const direction of [-1, 1]) {
    const p = { x, z: -2770.3 + direction * 0.6, y: eye - 0.68, yaw: 0 }
    stride(p, path, direction, 0, 1.2)
    assert.ok(Math.abs(p.z - (-2770.3 - direction * 0.6)) < 1e-6)
    assert.ok(Math.abs(p.y - eye + 0.68) < 0.03)
  }
})
