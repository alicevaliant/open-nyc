import test from 'node:test'
import assert from 'node:assert/strict'
import { assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { Batch } from '../../../src/tiles.js'
import { draw } from '../../../src/houses/manhattan/1036163.js'
import spec from '../../../surveys/1036163.json' with { type: 'json' }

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

test('Saint Agnes: finite mesh, no zero-area faces, within budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length / 3 < 12000)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('Saint Agnes: pitched nave above unequal aisles and both end screens', () => {
  for (const [x, z, y] of [[3, 3, 16.17], [26, 4, 16.13], [3, 20, 13.4], [25, 20, 10.38],
    [7.35 + 7.09 / 2, 11, 17.88], [14.44, 17, 19.71], [18, 8, 17.8774], [14.44, -0.1, 21.87]]) {
    close(top(x, z).y, y)
  }
  assert.equal(top(28.7, 15), undefined)
  close(top(28.7, 28).y, 10.38)
})

test('Saint Agnes: three recessed gates with paired glazed leaves beneath different heads', () => {
  for (const x of [10.15, 14.44, 18.73]) {
    close(front(x + 0.4, 0.69).z, 0.23)
    for (const dx of [-0.43, 0.43]) assert.equal(front(x + dx, 1.62).kind, 9.375)
    if (x !== 14.44) assert.equal(front(x, 4.37).kind, 9.375)
  }
  close(front(14.85, 3.72).z, 0.23)
  close(front(14.5, 7.2).z, -0.2)
  close(front(12.24, 3.76).z, -0.39)
  close(front(14.43, 17.28).z, -0.14)
})

test('Saint Agnes: each gate has a short round order; the side lights interrupt the hoods', () => {
  for (const x of [8.55, 11.75, 12.93, 15.95, 17.13, 20.33]) {
    close(front(x, 1.46).z, -0.31) // plinth
    close(front(x, 3.64).z, -0.31)
    for (const dx of [-0.12, 0.12]) {
      const flank = front(x + dx, 3.64).z
      assert.ok(flank > -0.27 && flank < -0.24)
    }
    close(front(x, 5.29).z, -0.39) // capital
  }
  for (const x of [10.15, 18.73]) {
    close(front(x, 4.09).z, -0.035)
    assert.equal(front(x, 4.09).kind, 9.375)
    for (const sign of [-1, 1]) {
      close(front(x + sign * 0.53, 4.09).z, -0.25)
      close(front(x + sign * 0.53, 4.39).z, -0.14)
    }
  }
  close(front(14.44, 5.48).z, -0.29)
  close(front(14.44, 6.3).z, -0.025)
})
