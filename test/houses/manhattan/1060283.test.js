import test from 'node:test'
import assert from 'node:assert/strict'
import { meshProbe } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { Batch } from '../../../src/tiles.js'
import { draw } from '../../../src/houses/manhattan/1060283.js'
import spec from '../../../surveys/1060283.json' with { type: 'json' }

const m = new Batch()
draw(m, spec)
const { position, detail, index } = m.pack(), vertices = []
const [ax, az] = spec.ring[0], [bx, bz] = spec.ring[1]
const span = Math.hypot(bx - ax, bz - az), u = (bx - ax) / span, v = (bz - az) / span
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (ax * TILE) / 4096, z = position[i + 2] - (az * TILE) / 4096
  vertices.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, v * x - u * z))
}

const probe = meshProbe(vertices, index, detail, (p, kind) => ({ h: p.y, depth: p.z, kind }))
const front = (x, y) => probe([x, y, -4], [0, 0, 1])
const top = (x, d) => probe([x, 42, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('221 West 138th: inset entrance and lights, paired shafts and pierced parapet', () => {
  assert.ok(position.every(Number.isFinite) && index.length < 36000)
  near(front(0.73, 3.23).depth, 0.31)
  for (const x of [1.6, 3.08, 4.25]) {
    for (const y of [7.16, 11.25]) {
      const p = front(x, y)
      near(p.depth, 0.17)
      assert.equal(p.kind, 9.375)
    }
  }
  near(front(3.74, 4.11).depth, 0.17)
  for (const x of [2.175, 3.795]) near(front(x, 7.61).depth, -0.212)
  assert.equal(front(1.51, 14.06), undefined)
  near(front(1.36, 14.06).depth, 0.045)
  near(top(4, -0.53).h, 1.86)
  near(top(0.97, -0.93).h, 1.96)
  near(top(0.97, -3.8).h, 1.96 / 11)
})

test('Cook house: roof falls toward the skew rear', () => {
  for (const d of [1.2, 7, 15.25]) near(top(3, d).h, 13.42837 - 0.030809 * d)
  assert.equal(top(6, 15), undefined)
  near(top(0.72, 0.2).h, 14.51)
})
