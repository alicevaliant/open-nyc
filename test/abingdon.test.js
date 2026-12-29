import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE, ORIGIN } from '../src/geo.js'
import { indexSurface } from '../src/surfaces.js'
import { draw } from '../src/abingdon.js'
import spec from '../surveys/1011370.json' with { type: 'json' }

const unit = TILE / 4096,
  [a, b] = spec.ring
const width = Math.hypot(b[0] - a[0], b[1] - a[1])
const u = (b[0] - a[0]) / width,
  v = (b[1] - a[1]) / width
const m = new Batch()
draw(m, spec)
const { position, detail, index } = m.pack()

function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 0.001, `${actual} ≠ ${expected}`)
}

test('607 Hudson uses one complete ring of the multi-part 28 m feature', () => {
  assert.equal(spec.bin, 1011370)
  const [tx, ty] = spec.tile
  const path = new URL(`../public/harbor/14-${tx}-${ty}.gz`, import.meta.url)
  const tile = decode(gunzipSync(readFileSync(path)))
  const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
  assert.equal(feature.properties.render_height, 28)
  const parts = feature.loadGeometry().map((r) =>
    r
      .slice(0, -1)
      .reverse()
      .map(({ x, y }) => [x + (tx - ORIGIN[0]) * 4096, y + (ty - ORIGIN[1]) * 4096]),
  )
  assert.ok(parts.length > 1)
  assert.deepEqual(
    parts.find(([p]) => p[0] === a[0] && p[1] === a[1]),
    spec.ring,
  )
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length < 12000 * 3 && index.every((i) => i * 3 < position.length))
})

test('upper axes and course marks reproject to the Hudson photograph', () => {
  const p = spec.front
  const span = width * unit
  const t = (p.gradeY - 142) / (p.gradeY - p.parapetY)
  for (const [i, center] of p.centers.entries()) {
    const x = 246 - 4 * t + (center / span - 0.5) * (419 - 98 * t)
    assert.ok(Math.abs(x - p.upperAxesAtY142[i]) < 3)
  }
  for (const [i, bounds] of p.upper.entries()) {
    for (const [j, y] of bounds.entries()) {
      const ratio = (y * 419) / (24.96 * 321 + 98 * y)
      const py = p.gradeY - ratio * (p.gradeY - p.parapetY)
      assert.ok(Math.abs(py - p.upperSillHeadY[i][j]) < 1)
    }
  }
})

test('split roofs, setback and high core leave all three mapped courts uncovered', () => {
  const surface = indexSurface(position, index)
  const at = (west, south) => surface(b[0] * unit - west, b[1] * unit + south) + 0.68
  for (const [x, z, height] of [
    [4, 3, 22.65],
    [5, 10, 23.75],
    [43, 3, 22.65],
    [43, 13, 23.75],
    [12, 4, 26.81],
    [17, 13, 26.81],
    [28, 14, 26.81],
    [23, 5, 29.23],
    [25, 9, 29.73],
    [31, 10, 29.75],
  ])
    near(at(x, z), height)
  for (const x of [12, 23, 35]) assert.equal(at(x, 14), -Infinity)
})

test('six by five sash recesses, four arches and a deep entrance behind the portico', () => {
  // Rotate horizontal depth to the vertical so indexSurface reads the first
  // visible surface from across Hudson, not glass hidden by a solid wall.
  const local = new Float32Array(position.length)
  let max = -Infinity
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - a[0] * unit,
      z = position[i + 2] - a[1] * unit
    local[i] = u * x + v * z
    local[i + 1] = -v * x + u * z
    local[i + 2] = position[i + 1] + 0.68
    max = Math.max(max, local[i + 1])
  }
  const face = indexSurface(local, index)
  for (const x of [1.94, 4.24, 6.57, 8.89, 11.18, 13.5]) {
    for (const y of [7.1, 10.2, 13.4, 16.6, 20]) near(face(x, y), -0.16)
    near(face(x, 9.42), 0)
    if (x < 5 || x > 10) {
      near(face(x, 3.15), -0.16)
      near(face(x, 4.96), -0.17)
      assert.ok(face(x, 5.35) > 0.13)
    }
  }
  const mid = (width * unit) / 2
  near(face(mid + 0.18, 1.31), -0.45)
  near(face(mid, 5.29), 1.94)
  near(face(mid, 6.14), 1.59)
  for (const side of [-1, 1]) assert.ok(face(mid + side * 1.79, 2.3) > 1.65)
  near(max, 1.94)
  for (const kind of [9.25, 9.375]) assert.ok(detail.some((t, i) => i % 3 === 2 && t === kind))
})
