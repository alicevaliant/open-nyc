import test from 'node:test'
import assert from 'node:assert/strict'
import { inwardPoints, meshProbe } from '../../../support/house-mesh.js'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import spec from '../../../surveys/1051440.json' with { type: 'json' }

const mesh = new Batch()
drawStudy(mesh, spec)
const { position, index, detail } = mesh.pack()
// Recover the study frame from packed city vertices. Positive z is into the lot.
const points = inwardPoints(position, spec.ring)

const probe = meshProbe(points, index, detail, (p, kind) => ({ depth: p.z, height: p.y, kind }))
const front = (x, h) => probe([x, h, -3], [0, 0, 1])
const top = (x, d) => probe([x, 40, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('East 96th: steep apron, shallow upper roof, return and raised back', () => {
  assert.ok(index.length <= 36000 && position.every(Number.isFinite))
  for (const [x, d, h] of [[4, 3, 18.5992], [4, 6, 18.555], [8, 17, 21.515],
    [10, 14, 24.19], [1.8, 28, 21.515], [9, 28, 24.44], [6, 28, 27.525]]) {
    const hit = top(x, d)
    near(hit.height, h)
    assert.equal(hit.kind, 5)
  }
  assert.equal(top(2, 17), undefined)
  assert.equal(top(4.3, 23), undefined)
})

test('three capped dormers above two sash rows and an asymmetric entrance', () => {
  for (const x of [2.31, 5.88, 9.43]) {
    near(top(x, 0.19).height, 18.02)
    assert.equal(front(x + 0.23, 15.42).kind, 9.375)
  }
  for (const x of [2.37, 5.89, 9.38]) {
    for (const h of [6.4, 11.25]) {
      const pane = front(x + 0.25, h)
      assert.equal(pane.kind, 9.375)
      near(pane.depth, 0.16)
    }
  }
  near(front(2.37, 3.09).depth, 0.235)
  near(front(5.89, 4.25).depth, -0.938)
  near(front(9.38, 2.13).depth, -0.012)
})
