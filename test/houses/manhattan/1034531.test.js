import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, meshProbe } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/manhattan/1034531.js'
import spec from '../../../surveys/1034531.json' with { type: 'json' }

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

test('1034531: finite packed mesh, bounded relief and street clearance', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(index.every(i => i < points.length))
  assert.equal(sample([10, 80, -8], [0, -1, 0]), undefined)
})

test('Saint Thomas: raised bell-tower corners, pitched nave and lower side and rear roofs', () => {
  close(top(7, 5), 44.2)
  close(top(11.69, 0.43), 53.5)
  close(top(18.55, 23), 32.695)
  close(top(23, 51), 31.269)
  close(top(3, 18), 13.912)
  close(top(6, 48), 20.86)
  close(top(6, 60), 17.07)
  close(top(6, 72), 17.52)
})

test('Saint Thomas: steps rise into a recessed portal below a glazed rose; belfry slots flank a pier', () => {
  close(top(18, -5.1), 0.45)
  close(top(18, -4.1), 0.90)
  close(front(17.3, 2.6).depth, -1.41)
  close(front(17.1, 11.1).depth, -2.64)
  assert.ok(front(16.18, 22.67).kind > 9.125)
  close(front(20.1, 21.9).depth, -0.631)
  for (const x of [6.24, 8.79]) close(front(x, 34).depth, 0.585)
  close(front(7.49, 33.66).depth, -0.117)
})
