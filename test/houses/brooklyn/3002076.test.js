import assert from 'node:assert/strict'
import { packHouse } from '../../../support/house-mesh.js'
import test from 'node:test'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/brooklyn/3002076.js'
import spec from '../../../surveys/3002076.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
const points = []
// Independently recover the frontage plane and positive inward depth in metres.
const ux = 8, uz = 3, span = Math.hypot(ux, uz)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - 1759 * TILE / 4096, z = position[i + 2] - 4863 * TILE / 4096
  points.push(new Vector3((ux * x + uz * z) / span, position[i + 1] + 0.68, (uz * x - ux * z) / span))
}
function probe(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const hit = new Vector3()
  let result, best = Infinity
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, hit)) continue
    const distance = hit.distanceTo(ray.origin)
    if (distance >= best) continue
    best = distance
    result = { x: hit.x, h: hit.y, d: hit.z, kind: detail[a * 3 + 2] }
  }
  return result
}
const front = (x, h) => probe([x, h, -6], [0, 0, 1])
const top = (x, d) => probe([x, 38, d], [0, -1, 0])
const close = (v, expected) => assert.ok(Math.abs(v - expected) < 0.003, `${v} vs ${expected}`)

test('Remsen tower: measured deck inside the projecting lip, a pitched nave and a second peak', () => {
  close(top(2, 3).h, 30.38)
  close(top(2, -0.12).h, 31.28)
  close(top(18, 13.6).h, 19.59)
  close(top(18, 7).h, 14.9436)
  close(top(38.2, 3.38).h, 30.2)
  close(top(45, 28).h, 15.21)
  assert.ok(index.length / 3 < 12000)
  assert.ok(position.every(Number.isFinite))
})

test('Door set back under paired slits; open louvres above a narrow intermediate light', () => {
  const x = span * TILE / 8192
  close(front(x - 0.34, 1.1).d, 0.327)
  close(front(x, 3.1).d, 0.37)
  close(front(x, 3.6).d, 0)
  for (const dx of [-0.85, 0.85]) close(front(x + dx, 5.5).d, 0.18)
  close(front(x, 5.5).d, 0)
  close(front(x, 15).d, 0.22)
  close(front(x, 23).d, 0.074)
  close(front(x + 0.36, 23).d, 0.32)
  close(front(x + 0.36, 22.07).d, 0.09)
  close(front(x, 28.8).d, 0)
})
