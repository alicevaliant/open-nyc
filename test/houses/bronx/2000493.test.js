import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile } from '../../../support/house-mesh.js'
import { TILE } from '../../../src/geo.js'
import { Batch, features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/2000493.json' with { type: 'json' }

test('East 145th: one nave ridge, twin caps, three raised entrances and seven gallery lights', () => {
  const { building } = loadHouseTile('4827-6154')
  const feature = [...features(building)].find(f => f.id === spec.feature)
  const select = studiesFor('4827,6154')
  const rings = feature.loadGeometry().filter(r => select(feature, [r], 2000493))
  assert.equal(rings.length, 1)
  assert.equal(select(feature, rings, 2000494), undefined)
  const batch = new Batch()
  select(feature, rings, 2000493)(batch)
  const { index, position, detail } = batch.pack()
  assert.ok(index.length / 3 < 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  const local = position.slice()
  const [a, b] = spec.ring
  const t = Math.atan2(b[1] - a[1], b[0] - a[0]), u = Math.cos(t), v = Math.sin(t)
  const lights = []
  for (let i = 0; i < local.length; i += 3) {
    const x = position[i] - a[0] * TILE / 4096, z = position[i+2] - a[1] * TILE / 4096
    local.set([x*u+z*v, position[i+1]+0.68, z*u-x*v], i)
    if (detail[i+2] > 9.125) lights.push(local[i])
  }
  const at = indexSurface(local, index)
  const near = (value, expected) => assert.ok(Math.abs(value-expected) < 0.005, `${value} vs ${expected}`)
  near(at(6.037, -10), 14.43)
  near(at(2.037, -10), 10.566)
  near(at(10.037, -10), 10.566)
  for (const x of [1.31, 13.286]) near(at(x, -1.18), 20.60)
  for (const x of [4.188, 7.298, 10.408]) {
    near(at(x+0.42, 0.87), 1.08)
    near(at(x+0.42, 2.25), 0.18)
    // The handrails flank the centre run, leaving all three ascents clear.
    for (let i = 0; i < 5; i++) near(at(x, 1.08 + .277*i), .9 - .18*i)
  }
  for (const sign of [-1,1]) {
    for (const dx of [.9,3.8]) near(at(7.298+sign*dx, 1.53), 1.44)
    near(at(7.298+sign*1.555+.18, .68), 1.64)
  }
  // Probe from the gable toward each tower. The round vent sits behind its
  // rim and each blade slopes back to leave a gap before the next one.
  for (const [edge, inward] of [[2.62,1], [11.976,-1]]) {
    const side = local.slice(), faces = []
    for (let i = 0; i < local.length; i += 3) {
      side.set([local[i+2], (local[i]-edge)*inward, local[i+1]], i)
    }
    for (let i = 0; i < index.length; i += 3) {
      const tri = index.subarray(i, i+3)
      if (tri.every(v => side[3*v+1] < .4)) faces.push(...tri)
    }
    const depth = indexSurface(side, faces)
    near(depth(-1.18, 15.44), .012)
    near(depth(-1.18, 15.68), .055)
    near(depth(-1.18, 16.1), .09)
    for (let i = 0; i < 7; i++) {
      const y = 10.63+i*.28
      near(depth(-1.18, y+.06), .073)
      near(depth(-1.18, y+.24), .012)
    }
  }
  for (const x of [0.79, 3.71, 5.26, 6.81, 8.36, 9.91, 12.766]) {
    assert.ok(lights.some(a => Math.abs(x-a) < 0.003))
  }
})
