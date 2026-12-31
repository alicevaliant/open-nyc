import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFixture, loadHouseTile, meshProbe, outwardPoints, packMatchedRing } from '../../../support/house-mesh.js'
import { classifyRings } from '@mapbox/vector-tile'
import { TILE } from '../../../src/geo.js'
import { Batch, features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1088533.json' with { type: 'json' }

function photo(x, y) {
  const d = 1 - 0.0073429 * x + 0.0066371 * y
  return [(2.7113 * x + 1.6775 * y + 133.23) / d, (661.51 - 4.6013 * x - 3.0701 * y) / d]
}

test('104 West 32nd: only the podium, with two roof levels and four courses on Sixth', () => {
  const tile = loadHouseTile('4824-6157')
  const match = studiesFor('4824,6157')
  const batch = new Batch()
  const selected = []
  for (const f of features(tile.building)) {
    for (const rings of classifyRings(f.loadGeometry())) {
      const draw = match(f, rings, spec.bin)
      if (draw) {
        selected.push(f.id)
        draw(batch)
      }
    }
  }
  assert.deepEqual(selected, [524889980])
  const { position, detail, index } = batch.pack()
  assert.ok(index.length < 36000 && position.every(Number.isFinite))
  const local = position.slice(), topEdges = [], span = Math.hypot(31, 55)
  for (let i = 0; i < position.length; i += 3) {
    const dx = position[i] - 2760 * TILE / 4096, dz = position[i + 2] + 8441 * TILE / 4096
    const x = (31 * dx - 55 * dz) / span, z = (55 * dx + 31 * dz) / span
    const y = position[i + 1] + 0.68
    local.set([x, y, z], i)
    assert.ok(y < 26.57 && z < 0.21)
    if (detail[i + 2] === 9.375 && z > 0.01 && x < 28.58) topEdges.push([x, y])
  }
  const roof = indexSurface(local, index)
  assert.ok(Math.abs(roof(23, -2) - 26.56) < 0.01)
  assert.ok(Math.abs(roof(-12, -37) - 19.69) < 0.01)
  assert.equal(roof(-12, -15, -2), -2)
  // Project the packed upper lights back to the 500 × 667 preview.
  const projected = topEdges.filter(([, y]) => Math.abs(y - 19.49) < 0.01).map(([x, y]) => photo(x, y))
  assert.equal(projected.length, 30)
  for (const [u, v] of [[147, 532], [180, 526], [228, 518], [265, 512]]) {
    assert.ok(projected.some(([x, y]) => Math.hypot(x - u, y - v) < 2))
  }
  for (const y of [5.06, 6.07, 10.85, 11.94, 14.55, 15.64, 18.27, 19.49]) {
    assert.ok(topEdges.some(([x, h]) => x < 0.01 && Math.abs(h - y) < 0.01))
  }
})

test('104 West 32nd: the two curtain sections meet at the post below the stepped cap', () => {
  const { match, feature } = loadHouseFixture(spec, studiesFor)
  const { position, detail, index } = packMatchedRing(match, feature, spec.bin)
  const probe = ring => meshProbe(outwardPoints(position, ring), index, detail)
  const front = probe(spec.ring)
  for (const hit of [front, probe(spec.ring.slice(1))]) {
    const depth = y => hit([6, y, 1], [0, 0, -1]).z
    // Both lips stand proud of the enamel; smoke glass sits farther back.
    assert.ok(depth(18.31) > depth(19) && depth(19.46) > depth(19))
    assert.ok(depth(19) > depth(21) + 0.04)
    assert.ok(depth(25.27) > depth(25.8) + 0.08 && depth(26.5) > depth(25.8) + 0.08)
  }
  const width = Math.hypot(31, 55) * TILE / 4096
  const joint = front([width + 1, 19, 1], [-1, 0, -1])
  assert.ok(joint.x > width + 0.18 && joint.z > 0.18)

  // The lower edge of the fascia catches a narrow highlight in the photo.
  for (const [x, u, v] of [[6, 170, 495], [25, 247, 476]]) {
    const { y } = front([x, 25, 0.16], [0, 1, 0])
    const [px, py] = photo(x, y)
    assert.ok(Math.hypot(px - u, py - v) < 2)
  }
})
