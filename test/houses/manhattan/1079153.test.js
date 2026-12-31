import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile } from '../../../support/house-mesh.js'
import { classifyRings } from '@mapbox/vector-tile'
import { TILE } from '../../../src/geo.js'
import { Batch, features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1079153.json' with { type: 'json' }

function parts({ tile, feature, bin }) {
  const layers = loadHouseTile(tile.join('-'))
  const f = [...features(layers.building)].find(p => p.id === feature)
  const study = studiesFor(tile.join(','))
  return classifyRings(f.loadGeometry()).map(rings => study(f, rings, bin))
}

test('80 Chambers: fit the larger Broadway polygon only; its clipped copy adds no mesh', () => {
  const [small, front] = parts(spec)
  assert.equal(small, undefined)
  assert.equal(typeof front, 'function')
  const m = new Batch()
  parts(spec.bufferCopy)[0](m)
  assert.equal(m.indices.length, 0)
  assert.equal(parts({ ...spec.bufferCopy, bin: 0 })[0], undefined)
})

function broadwayMesh() {
  const m = new Batch()
  parts(spec)[1](m)
  const { position, detail, index } = m.pack()
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  const [a, b] = spec.ring
  const t = Math.atan2(b[1] - a[1], b[0] - a[0]), panes = []
  for (let i = 0; i < position.length; i += 3) {
    const dx = position[i] - a[0] * TILE / 4096, dz = position[i + 2] - a[1] * TILE / 4096
    const p = [dx * Math.cos(t) + dz * Math.sin(t), position[i + 1] + 0.68, dz * Math.cos(t) - dx * Math.sin(t)]
    position.set(p, i)
    if (detail[i + 2] === 9.375) panes.push(p)
  }
  return { at: indexSurface(position, index), panes }
}

test('80 Chambers: low L-shaped terrace and two groups of four recessed lights per tier', () => {
  const { at, panes } = broadwayMesh()
  assert.ok(Math.abs(at(5, -4) - 75.8) < 0.01)
  assert.ok(Math.abs(at(14, -12) - 75.8) < 0.01)
  assert.equal(at(5, -12, -2), -2)
  assert.equal(panes.length, 18 * 8 * 4)
  assert.ok(panes.every(([, , z]) => Math.abs(z + 0.155) < 0.001))
  for (const sill of [72.76, 43.762, 17.986]) {
    const row = panes.filter(([, y]) => Math.abs(y - sill) < 0.001).map(([x]) => x).sort((a, b) => a - b)
    assert.equal(row.length, 16)
    assert.ok(Math.abs(row[8] - row[7] - 1.36) < 0.001)
  }
})

test('80 Chambers: each opening has its own projecting sill, clear of the next', () => {
  const { at } = broadwayMesh()
  // Probe just beyond the coping. The highest hit is the top row of sills.
  const xs = spec.fit.centres
  for (const [i, x] of xs.entries()) {
    for (const edge of [x - 0.6, x + 0.6]) assert.ok(Math.abs(at(edge, 0.15) - 72.71) < 0.001)
    if (i > 0) assert.equal(at((xs[i - 1] + x) / 2, 0.15), -Infinity)
  }
})
