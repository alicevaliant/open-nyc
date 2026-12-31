import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { Batch, features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1013717.json' with { type: 'json' }

const { building } = loadHouseTile('4824-6158')
const feature = [...features(building)].find((f) => f.id === spec.feature)
const study = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matches = rings.map((ring) => study(feature, [ring], 1013717)).filter(Boolean)
assert.equal(matches.length, 1)
const m = new Batch()
matches[0](m)
const { position, index, detail } = m.pack()

// Convert the packed world mesh to metres along the street and into the lot.
const points = [], span = Math.hypot(17, 9)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - 475 * TILE / 4096, z = position[i + 2] + 6267 * TILE / 4096
  points.push(new Vector3((17 * x + 9 * z) / span, position[i + 1] + 0.68,
    (9 * x - 17 * z) / span))
}

const hit = meshProbe(points, index, detail, (p, kind) => ({ d: p.z, y: p.y, kind }))
const front = (x, h) => hit([x, h, -1], [0, 0, 1])
const top = (x, d) => hit([x, 24, d], [0, -1, 0])
const close = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} != ${b}`)

test('241 West 14th: raised recessed door at left; paired lights below three ranks of sash', () => {
  close(front(1.43, 3.6).d, 0.45)
  close(front(0.55, 3.6).d, -0.294)
  for (const x of [4.26, 7.16]) close(front(x, 4.3).d, 0.2)
  for (const x of [1.52, 4.53, 7.42]) {
    for (const y of [7.41, 11.37, 14.92]) {
      const pane = front(x, y + 0.34)
      close(pane.d, 0.2)
      assert.equal(pane.kind, 9.375)
      close(front(x, y - 0.05).d, -0.159)
    }
  }
  close(top(1.49, -0.74).y, 2.11)
  close(top(1.49, -3.99).y, 2.11 / 11)
})

test('portal tablets, open hoops on the parlor rail and both out-turned stair feet', () => {
  for (const x of [1.07, 1.58, 2.09]) close(front(x, 6).d, -0.234)
  close(front(1.34, 6).d, -0.185)
  const pitch = (span * TILE / 4096 - 2.66) / 37
  for (let i = 0; i < 37; i++) {
    const x = 2.66 + (i + 0.5) * pitch
    const rail = (y) => hit([x, y, -1.4], [0, 0, 1])
    assert.ok(rail(2.53).d > -1)
    close(rail(2.53 + pitch * 0.42).d, -1.069)
  }
  for (const x of [0.31, 2.89]) {
    close(top(x, -4.15).y, 2.11 / 11 + 1.004)
    close(top(x, -3.98).y, 2.11 / 11)
  }
})

test('ridge is forward of centre, with two distinct rear heights across the notch', () => {
  for (const [x, d, h] of [[4, 2, 18.172], [6, 12, 18.438], [2, 20, 19.35],
    [7, 18, 14.815], [6, 19.3, 16.45]]) {
    const roof = top(x, d)
    assert.equal(roof.kind, 5)
    close(roof.y, h)
  }
  assert.equal(top(7, 20.9), undefined)
})

test('finite nondegenerate packed faces and furniture clear of the curb', () => {
  assert.ok(index.length < 30000)
  for (const p of points) assert.ok(p.z > -4.3 && p.y >= -0.601 && p.y < 19.36)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})
