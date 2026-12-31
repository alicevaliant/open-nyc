import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, meshProbe } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/manhattan/1016240.js'
import spec from '../../../surveys/1016240.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
const [a, b] = spec.ring
const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz)
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3((dx*x + dz*z)/len, position[i + 1] + 0.68, (dz*x - dx*z)/len))
}

const sample = meshProbe(points, index, detail, (p, kind) => ({ height: p.y, depth: p.z, kind }))
const top = (x, d) => sample([x, 80, d], [0, -1, 0]).height
const front = (x, y) => sample([x, y, -10], [0, 0, 1])
const close = (a, b) => assert.ok(Math.abs(a-b) < 0.003, `${a} vs ${b}`)

test('1016240: finite packed mesh, bounded relief and street clearance', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(index.every(i => i < points.length))
  assert.equal(sample([10, 80, -8], [0, -1, 0]), undefined)
})

test('153 Fifth: roof court, high returns and descending rear shelves', () => {
  close(top(8, 10), 22.93)
  close(top(3, 5), 30.5)
  close(top(17, 6), 30.65)
  close(top(2, 21), 28.5)
  close(top(9, 21), 10.54)
  close(top(15, 21), 6.34)
  close(top(9.53, -0.2), 30.036)
})

test('153 Fifth: tall recessed center lights, iron rails, balcony and modillion cornice', () => {
  for (const x of [5.83, 9.5, 13.17]) {
    for (const y of [7.8, 13, 16, 20.18]) {
      const hit = front(x, y)
      close(hit.depth, 0.22)
      assert.ok(hit.kind > 9.125)
    }
    close(front(x, 14.47).depth, -0.26)
  }
  close(front(8.93, 1.6).depth, 0.38)
  close(front(7.6, 9.97).depth, -0.63)
  close(front(12, 22.69).depth, -1.08)
})

test('153 Fifth: projected center balustrade, paired inner brackets and iron beam profiles', () => {
  for (const x of [8.3, 9.5, 10.7]) {
    close(front(x, 11.02).depth, -0.58)
    close(front(x - 0.35, 11.02).depth, -0.37)
    close(front(x + 0.35, 11.02).depth, -0.37)
  }
  for (const x of [8.87, 10.13]) close(front(x, 10.25).depth, -0.56)
  close(front(9.5, 10.55).depth, -0.69)
  close(front(5.83, 10.55).depth, -0.4)
  for (const x of [5.83, 9.5, 13.17]) {
    close(front(x, 14.17).depth, -0.19)
    close(front(x, 14.31).depth, -0.235)
    close(front(x - 0.61, 14.86).depth, -0.285)
    close(front(x + 0.61, 16.76).depth, -0.143)
  }
})
