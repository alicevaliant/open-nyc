import test from 'node:test'
import assert from 'node:assert/strict'
import { assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { Batch } from '../../../src/tiles.js'
import { draw } from '../../../src/houses/manhattan/1047698.js'
import spec from '../../../surveys/1047698.json' with { type: 'json' }

const mesh = new Batch()
draw(mesh, spec)
const { position, index, detail } = mesh.pack()
const points = []
const [[a, b], [c, d]] = spec.ring
const length = Math.hypot(c - a, d - b), u = (c - a) / length, v = (d - b) / length
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a * TILE / 4096, z = position[i + 2] - b * TILE / 4096
  points.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, v * x - u * z))
}

const probe = meshProbe(points, index, detail)
const front = (x, h) => probe([x, h, -3], [0, 0, 1])
const top = (x, depth) => probe([x, 40, depth], [0, -1, 0])
const close = (a, b) => assert.ok(Math.abs(a - b) < 0.003, `${a} vs ${b}`)

test('1015 Park Avenue: finite mesh, no zero-area faces, within budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length / 3 < 12000)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('Park Avenue: deck returns after the court; front gable and raised inner cap are distinct', () => {
  for (const [x, d, h] of [[5, 6, 17.04], [5.5, 22, 17.04], [4.17, -0.03, 19.05], [4.14, 13, 20.68]]) {
    close(top(x, d).y, h)
  }
  assert.ok(top(6.51, 0.7).y < 15.75)
  assert.ok(top(6.51, 3).y > 16.95)
  assert.ok(top(1.7, 6).y < 16)
  assert.ok(top(2.5, 20).y < 16)
  assert.equal(top(2.35, 14), undefined)
  assert.equal(top(4.26, 16), undefined)
  assert.ok(top(6.09, 16).y > 16)
})

test('Park Avenue: barred lower openings, sash, balcony, fanlights and open arched slot', () => {
  for (const x of [2.28, 6.21]) {
    for (const y of [2.46, 6.41, 10.37]) {
      const hit = front(x + 0.14, y)
      close(hit.z, 0.148)
      assert.equal(hit.kind, 9.375)
    }
    close(front(x, 0.72).z, -0.14)
    close(front(x, 5.28).z, -1.01)
    assert.equal(front(x, 14.17).kind, 9.375)
  }
  close(front(4.16, 18.4).z, -0.05)
  assert.ok(front(4.16, 17.8).z > 10)
})

test('Park Avenue: paired quarter lights sit behind curved returns cut into the gable', () => {
  for (const [x, sign] of [[2.98, -1], [5.45, 1]]) {
    // A ray between two spokes passes through the brick plane to the glass.
    const glass = front(x + sign * 0.83, 14.25)
    assert.equal(glass.kind, 9.375)
    close(glass.z, 0.14)
    // At a different angle the radial line crosses the raised rim then brick.
    close(front(x + sign * 1.18, 14.28).z, -0.15)
    close(front(x + sign * 1.31, 14.28).z, 0)
    // A sideways ray behind the brick plane still hits the curved lining.
    const side = probe([x + sign * 0.82, 14.28, 0.045], [sign, 0, 0])
    close(Math.hypot(side.x - x, side.y - 13.78), 1.22)
  }
})

test('Park Avenue: upper sashes have a recessed inner frame and three columns of four lights', () => {
  for (const x of [2.28, 6.21]) {
    close(front(x + 0.72, 10.35).z, -0.082)
    close(front(x + 0.63, 10.35).z, 0.057)
    for (const y of [10.35, 10.94, 11.53, 12.11]) {
      for (const dx of [-0.41, 0, 0.41]) assert.equal(front(x + dx, y).kind, 9.375)
      for (const dx of [-0.2, 0.2]) close(front(x + dx, y).z, 0.069)
    }
    for (const y of [10.65, 11.24, 11.82]) close(front(x, y).z, 0.055)
  }
})
