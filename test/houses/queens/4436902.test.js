import test from 'node:test'
import assert from 'node:assert/strict'
import { meshProbe } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { Batch } from '../../../src/tiles.js'
import { draw } from '../../../src/houses/queens/4436902.js'
import spec from '../../../surveys/4436902.json' with { type: 'json' }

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


test('Trinity: five recessed lancets, dressed mullions, lantern and centre handrail', () => {
  for (let i = -2; i <= 2; i++) {
    const x = 5.456 + i * 0.64
    assert.equal(front(x, 8.36).kind, 9.375)
    near(front(x, 8.36).depth, 0.153)
    if (i !== 2) assert.equal(front(x + 0.30, 8.36).kind, 0)
  }
  assert.equal(front(5.53, 3.83).kind, 9.25)
  near(front(5.456, 0.74).depth, -1.652)
  near(top(6.1, -0.81).h, 0.5)
  near(top(6.1, -1.42).h, 0.25)
})

test('Trinity: six cusped rose petals and two open-centred flanking lights', () => {
  const x = 5.456
  for (let i = 0; i < 6; i++) {
    const a = Math.PI * (0.5 + i / 3), u = Math.cos(a), v = Math.sin(a)
    const petal = (r, w) => front(x + r * u - w * v, 11.46 + r * v + w * u)
    near(petal(0.515, 0).depth, 0.221)
    for (const side of [-0.1, 0.1]) {
      // Stone bites in from both sides between the two glazed lobes.
      assert.equal(petal(0.385, side).kind, 9.375)
      near(petal(0.515, side).depth, -0.016)
      assert.equal(petal(0.595, side).kind, 9.375)
    }
  }
  for (const cx of [x - 0.95, x + 0.95]) {
    near(front(cx, 10.752).depth, 0.221)
    near(front(cx + 0.22, 10.752).depth, 0.221)
    near(front(cx + 0.22, 10.872).depth, -0.029)
  }
})

test('Trinity: recessed doors behind the trumeau and stepped archivolts', () => {
  const x = 5.456
  near(front(x, 1.8).depth, -0.037)
  for (const s of [-1, 1]) {
    near(front(x + s * 0.4, 1.8).depth, 0.145)
    near(front(x + s * 1.17, 1.8).depth, -0.233)
    near(front(x + s * 1.5, 1.8).depth, -0.413)
    near(front(x + s * 0.1, 4.64).depth, 0.18)
  }
})

test('Trinity: twin crosses, pitched nave continuing through the transept, unequal annexes', () => {
  for (const x of [2.29, 8.62]) near(top(x, -0.34).h, 18.45)
  near(top(5.456, 0.09).h, 16.93)
  for (const d of [4, 16, 25, 32]) {
    const x = 5.456 + 0.00824 * d
    near(top(x, d).h, 14.455)
    if (d !== 25) near(top(x + 2, d).h, 12.295)
  }
  for (const x of [-1, 12]) near(top(x, 25.19 - 0.0073 * x).h, 13.39)
  near(top(-2, 33).h, 5.83)
  near(top(16, 33).h, 10.03)
  assert.ok(index.length <= 36000 && position.every(Number.isFinite))
})
