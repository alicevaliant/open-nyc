import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/manhattan/1038659.js'
import spec from '../../../surveys/1038659.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
const [a, b] = spec.ring, u = b[0] - a[0], v = b[1] - a[1], w = Math.hypot(u, v)
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3((u * x + v * z) / w, position[i + 1] + 0.68, (v * x - u * z) / w))
}
const cast = meshProbe(points, index, detail, (p, kind) => ({ depth: p.z, height: p.y, kind }))
const top = (x, d) => cast([x, 70, d], [0, -1, 0])
const front = (x, y) => cast([x, y, -8], [0, 0, 1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.004, `${a} vs ${b}`)

test('packed street study stays within budget without degenerate faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length < 3 * 12000)
  assertTriangleAreas(points, index, 1e-9, 'collapsed triangle')
})

test('320 East 43rd: apron, western block, raised roof and central skylight', () => {
  for (const [x, d, h] of [
    [3, 9, 48.03], [28, 46, 48.03], [6, 27, 59.18], [27, 37, 48.96],
    [23, 13, 50.16], [23, 20, 51.88], [17.5, 20, 53.59],
  ]) near(top(x, d).height, h)
  assert.equal(top(30, -1), undefined)
})

test('the glass corner is cut back behind both projecting office bands', () => {
  const atrium = front(36.73, 21.3)
  assert.equal(atrium.kind, 9.375)
  assert.ok(atrium.depth > 4.25 && atrium.depth < 4.4)
  const east = cast([65, 21.3, 12.5], [-1, 0, 0])
  assert.equal(east.kind, 9.375)
  for (const y of [40, 45]) {
    const suspended = front(36.73, y)
    assert.equal(suspended.kind, 9.375)
    assert.ok(suspended.depth > 0.1 && suspended.depth < 0.2)
  }
  near(front(51, 20).depth, 0)
  assert.equal(front(18, 18.4).kind, 9.375)
})
