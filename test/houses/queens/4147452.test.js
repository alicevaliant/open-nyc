import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/queens/4147452.js'
import spec from '../../../surveys/4147452.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const points = []
const origin = spec.ring[14], end = spec.ring[3]
const dx = end[0] - origin[0], dz = end[1] - origin[1], span = Math.hypot(dx, dz)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - origin[0] * TILE / 4096, z = position[i + 2] - origin[1] * TILE / 4096
  points.push(new Vector3((x * dx + z * dz) / span, position[i + 1] + 0.68, (z * dx - x * dz) / span))
}
function probe(x, y, z, down = false) {
  const ray = new Ray(new Vector3(x, y, z), down ? new Vector3(0, -1, 0) : new Vector3(0, 0, -1))
  const hit = new Vector3()
  let value = -Infinity
  for (let i = 0; i < index.length; i += 3) {
    if (ray.intersectTriangle(points[index[i]], points[index[i+1]], points[index[i+2]], false, hit)) {
      value = Math.max(value, down ? hit.y : hit.z)
    }
  }
  return value
}
const top = (x, depth) => probe(x, 60, -depth, true)
const close = (a, b) => assert.ok(Math.abs(a - b) < 0.003, `${a} expected ${b}`)

test('Parsons: main roof, western shoulders and raised block are separate from the entrance canopy', () => {
  assert.ok(index.length / 3 < 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (const [x, d, h] of [[5, 24, 10.44], [3, 56, 10.44], [20, 46, 13.36],
    [16, 62, 7.31], [6, 66, 4.9], [2, -1.25, 4.66], [-1, 3, 4.66]]) close(top(x, d), h)
  assert.equal(top(3, -2.2), -Infinity)
  assert.equal(top(2, 67), -Infinity)
})

test('Canopy overhangs the recessed entry; both through-wall coolers sit above the glass strip', () => {
  close(probe(2.4, 1.6, 5), -0.57)
  close(probe(0.5, 1.6, 5), 1.37)
  close(probe(3.2, 4.2, 5), 2.09)
  close(probe(10.1, 5.1, 5), -0.11)
  for (const x of [8.98, 11.92]) assert.ok(probe(x, 5.1, 5) > 0.35)
  close(probe(6.15, 7, 5), 0)
  close(probe(6.8, 7, 5), 0.108)
})

test('The upper ribbon has three lights and stops short of the basement screen', () => {
  for (const x of [8.34, 10.95, 12.43]) close(probe(x, 5.1, 5), -0.11)
  for (const x of [9.58, 11.12]) close(probe(x, 5.1, 5), -0.027)
  close(probe(10.3, 4.85, 5), -0.045)
  close(probe(13, 5.1, 5), 0)
  close(probe(13, 1.1, -0.05), -0.17)
})

test('Screen uprights stand clear of the basement sashes; both vents are set into the painted course', () => {
  for (const x of [9.46, 11.08]) {
    close(probe(x, 1.08, 5), 0.04)
    close(probe(x, 1.08, -0.05), -0.087)
  }
  close(probe(10, 1.08, -0.05), -0.17)
  close(probe(10, 1.3, -0.05), -0.105)
  for (const x of [8.7, 11.85]) {
    close(probe(x, 3, 5), -0.11)
    close(probe(x, 2.826, 5), -0.055)
    close(probe(x, 2.6, 5), 0)
  }
  close(probe(10, 2.826, 5), 0)
})
