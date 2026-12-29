import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1022577.js'
import spec from '../surveys/1022577.json' with { type: 'json' }

const mesh = new Batch()
draw(mesh, spec)
const { position, index, detail } = mesh.pack()
// Recover the study frame from packed city vertices. Positive z is into the lot.
const [[a, b], [c, d]] = spec.ring, span = Math.hypot(c - a, d - b)
const u = (c - a) / span, v = (d - b) / span, points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (a * TILE) / 4096, z = position[i + 2] - (b * TILE) / 4096
  points.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, v * x - u * z))
}

function probe(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let hit, distance = Infinity
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const d = ray.origin.distanceTo(p)
    if (d < distance) {
      hit = { x: p.x, depth: p.z, height: p.y, kind: detail[a * 3 + 2] }
      distance = d
    }
  }
  return hit
}
const front = (x, h) => probe([x, h, -5], [0, 0, 1])
const top = (x, d) => probe([x, 150, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('West 42nd: the narrow shaft, pitched crown and lower rear plates', () => {
  assert.ok(index.length <= 36000 && position.every(Number.isFinite))
  for (const [x,d,y] of [[1.26,6.1,90.5], [3.2,14,113.7], [6.03,13,126.24],
    [9.03,17.25,127.24], [7,36,42.61], [23,40,44.4], [23,50,44.5], [14,52,48.03], [22,60,39.9]])
    near(top(x,d).height,y)
  assert.equal(top(21,20),undefined)
  assert.equal(top(4,61),undefined)
})

test('West 42nd: generated shop remains below seven shafts; deep, barred side opening', () => {
  const base = front(5,2.25)
  assert.ok(base.kind > 1.18 && base.kind < 1.25)
  for (const x of [1.36,3.02,5.48,7.44,9.4,11.78,13.44]) {
    assert.equal(front(x,23.72).kind,9.375)
    near(front(x,82.7).depth,-0.096)
  }
  near(front(4.16,66).depth,-0.74)
  near(front(7.5,96).depth,1.15)
  const side = (d,y) => probe([-3,y,d],[1,0,0])
  assert.equal(side(6.4,48.12).kind,9.375)
  assert.equal(side(6.4,37).kind,0)
  assert.equal(side(16,34).kind,0)
  near(side(16,34).x,1)
  near(side(16,27.85).x,0.16)
})
