import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import { indexSurface } from '../../../src/surfaces.js'
import { loadHouseFixture, meshProbe, outwardPoints, packMatchedRing } from '../../../support/house-mesh.js'
import spec from '../../../surveys/1034221.json' with { type: 'json' }

test('37 West 44th: three projecting bows, stepped roof and exact west buffer', () => {
  const feature = { id: spec.feature, extent: 4096, properties: { render_height: 31 } }
  const points = pairs => [pairs.map(([x,y]) => ({x,y}))]
  const batch = new Batch()
  const west = studiesFor('4824,6157')
  const clip = points([[4160,2050],[4125,2030],[4158,1971],[4160,1972],[4160,2050]])
  west(feature, clip, spec.bin)(batch)
  assert.equal(batch.indices.length, 0)
  assert.equal(west({...feature, id: 0}, clip, spec.bin), undefined)
  const full = points([[73,2055],[29,2030],[62,1971],[106,1995],[73,2055]])
  studiesFor('4825,6157')(feature, full, spec.bin)(batch)
  const { position, detail, index } = batch.pack()
  assert.ok(index.length <= 36000 && position.every(Number.isFinite) && detail.every(Number.isFinite))
  const k = TILE/4096, span = Math.hypot(44,25)
  const local = position.slice(), bows = new Set()
  for (let i=0; i<position.length; i+=3) {
    const x=position[i]-4125*k, z=position[i+2]+10258*k
    local.set([(44*x+25*z)/span,position[i+1]+0.68,(44*z-25*x)/span],i)
    if (detail[i+2] > 9.125 && local[i+2] > 1.34) bows.add(Math.round(local[i]*100))
  }
  assert.deepEqual([...bows], [315,765,1215])
  const height = indexSurface(local,index)
  for(const [x,z,h] of [[5.35,-2,20.15],[9,-9,26.12],[15,-16,29.53],[11.45,17.8,-2]]) {
    assert.ok(Math.abs(height(x,z,-2)-h) < 0.002, `roof or clearance at ${x},${z}`)
  }
})

test('37 West 44th: arched three-by-three bow fronts and nested gallery lights', () => {
  const { match, feature } = loadHouseFixture(spec, studiesFor)
  const { position, index, detail } = packMatchedRing(match, feature, spec.bin)
  const points = outwardPoints(position, spec.ring)
  const probe = meshProbe(points, index, detail)
  for (const x of [3.15, 7.65, 12.15]) {
    const front = (dx, y) => probe([x + dx, y, 3], [0, 0, -1])
    // The middle light stands proud of the flanking glass and rises above it.
    for (const y of [4.91, 5.44, 5.88]) {
      const centre = front(0, y)
      assert.ok(centre.kind > 9.125 && centre.z > 1.34)
      for (const sign of [-1, 1]) {
        const side = front(sign * 0.52, y)
        assert.ok(side.kind > 9.125 && side.z < centre.z - 0.05)
        assert.ok(front(sign * 0.26, y).z > centre.z)
      }
    }
    for (const y of [5.2, 5.68]) assert.ok(front(0, y).z > 1.37)
    assert.ok(front(0, 6.21).kind > 9.125 && front(0.61, 6.21).kind === 0)
    for (const sign of [-1, 1]) {
      assert.equal(front(sign * 0.35, 8.705).kind, 0)
      assert.ok(front(sign * 0.35, 8.56).kind > 9.125)
    }
    for (const y of [8.6, 9.1]) {
      assert.equal(front(0, y).kind, 0)
      assert.ok(front(0, y + 0.18).kind > 9.125)
    }
  }
})
