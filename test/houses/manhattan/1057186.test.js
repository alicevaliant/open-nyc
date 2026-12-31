import test from 'node:test'
import assert from 'node:assert/strict'
import { assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { Batch } from '../../../src/tiles.js'
import { draw } from '../../../src/houses/manhattan/1057186.js'
import spec from '../../../surveys/1057186.json' with { type: 'json' }

const mesh = new Batch()
draw(mesh, spec)
const { position, index, detail } = mesh.pack()
// Recover the study frame from packed city vertices. Positive z is into the lot.
const [[a, b], , , [c, d]] = spec.ring, span = Math.hypot(c - a, d - b)
const u = (c - a) / span, v = (d - b) / span, points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (a * TILE) / 4096, z = position[i + 2] - (b * TILE) / 4096
  points.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, v * x - u * z))
}

const probe = meshProbe(points, index, detail, (p, kind) => ({ depth: p.z, height: p.y, kind }))
const front = (x, h) => probe([x, h, -3], [0, 0, 1])
const top = (x, d) => probe([x, 100, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('the packed survey mesh is finite, within budget and has nonzero face areas', () => {
  assert.ok(index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('316 West 103rd: bow ledge, raised rim and cap, then a draining roof with two higher patches', () => {
  for (const [x, d, h] of [[3.1, -0.8, 14.22], [5, 0.8, 18.28], [5, 1.4, 17.44],
    [5, 3.5, 18.29], [4, 8, 17.064], [3.3, 11, 18.74], [1, 14, 18.47], [6, 19, 16.382]]) {
    const hit = top(x, d)
    near(hit.height, h)
    assert.equal(hit.kind, 5)
  }
  assert.equal(top(4, 21.2), undefined)
})

test('three recessed arches below two tiers on the projecting bay', () => {
  for (const x of [1.37, 3.89, 6.47]) {
    near(front(x + 0.26, 3).depth, 0.19)
    assert.equal(front(x, 4.76).kind, 9.375)
    near(front(x + 0.46, 4.86).depth, 0)
  }
  for (const x of [2.45, 5.2]) for (const y of [7.62, 11.35]) {
    const hit = front(x, y)
    assert.equal(hit.kind, 9.375)
    assert.ok(hit.depth < -0.45 && hit.depth > -0.63)
  }
})

test('two divided lights cut into the setback, separated by banded wall rather than a rail', () => {
  for (const x of [3.65, 6.23]) {
    for (const u of [x - 0.35, x + 0.35]) {
      const glass = front(u, 15.18)
      assert.equal(glass.kind, 9.375)
      near(glass.depth, 0.76)
    }
    near(front(x, 15.18).depth, 0.644) // central divider
    near(front(x + 0.35, 16).depth, 0.565) // projecting head
  }
  for (const x of [1.7, 4.94, 7.35]) near(front(x, 15.18).depth, 0.61)
})

test('arcade frames return inside each round head above the recessed fans', () => {
  for (const x of [1.37, 3.89, 6.47]) {
    near(front(x, 4.84).depth, 0.19)
    near(front(x, 4.9).depth, 0.106)
    near(front(x, 4.95).depth, 0)
  }
})
