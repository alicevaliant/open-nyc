import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFixture, packMatchedRing, rotatedPoints, meshProbe } from '../../../support/house-mesh.js'
import { features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1001242.json' with { type: 'json' }

const { tile, match, feature } = loadHouseFixture(spec, studiesFor)
const { position, index, detail } = packMatchedRing(match, feature, 1001242)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 150, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('Nassau: one ground part; no rebuilt inner block or mechanical stack', () => {
  assert.ok(index.length > 0 && index.length <= 3 * 12000)
  for (const part of features(tile.building)) {
    if ([3712509892,3712509902,3712509912,3712509922].includes(part.id)) {
      assert.equal(match(part,part.loadGeometry(),spec.bin),undefined)
    }
  }
  near(top(4,7).y,42.39)
  near(top(21,5).y,42.39)
  near(top(28,24).y,42.68)
  assert.ok(points.every(p => p.y < 43))
})

test('Nassau: cast profile, recessed panes, arched opening and curved corner', () => {
  const {levels,nassau} = spec.fit
  for (const x of nassau) {
    const glass = front(x + 0.25,levels[3] + 1)
    near(glass.z,-0.29)
    near(glass.kind,9.375)
    near(front(x,levels[5] - 0.1).z,0.6)
  }
  near(front(9.77,7.37).kind,9.375)
  near(front(10.8,7.37).z,0)
  assert.ok(front(0.43,23.8).z < -0.22)
})
