import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, outwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1034213.js'
import spec from '../../../surveys/1034213.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const points = outwardPoints(position, spec.ring)
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 80, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 3], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('12 West 44th Street: sound packed mesh and bounded trim', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 3 * 12000)
  assertTriangleAreas(points, index, 1e-9, 'degenerate face')
})

test('12 West 44th: six tiers of angled oriels and two triangular caps per bay', () => {
  for (const x of [3.256, 7.803, 12.35]) {
    for (const y of [12.53, 15.77, 19.01, 22.25, 25.49, 28.73]) {
      const pane = front(x, y + 0.51)
      assert.equal(pane.kind, 9.375)
      near(pane.z, 0.732)
      const side = front(x + 1.07, y + 0.51)
      assert.equal(side.kind, 9.375)
      assert.ok(side.z > 0.37 && side.z < 0.42)
    }
    near(front(x, 17.31).z, 0.9)
    near(front(x, 27.03).z, 0.9)
    near(front(x, 20.55).z, 0.763)
  }
})

test('12 West 44th: projecting cornice below steep roof, drop behind the ridge', () => {
  near(roof(6, -1.32).h, 35.13)
  near(roof(6, 0.42).h, 39.63)
  near(roof(6, 4).h, 45.6)
  near(roof(6, 8).h, 42.12)
  near(roof(6, 20).h, 47.43)
  assert.equal(roof(6, -1.8), undefined)
})
