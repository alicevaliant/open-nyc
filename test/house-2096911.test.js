import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-2096911.js'
import spec from '../surveys/2096911.json' with { type: 'json' }

const mesh = new Batch()
draw(mesh, spec)
const { position, index, detail } = mesh.pack()
const [a,,,,,b] = spec.ring
const dx = b[0] - a[0], dz = b[1] - a[1], span = Math.hypot(dx, dz)
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096
  const z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3((dx*x + dz*z)/span, position[i + 1] + 0.68, (dz*x - dx*z)/span))
}

function hit(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let result, distance = Infinity
  for (let i = 0; i < index.length; i += 3) {
    const u = index[i], v = index[i + 1], w = index[i + 2]
    if (!ray.intersectTriangle(points[u], points[v], points[w], false, p)) continue
    const d = ray.origin.distanceTo(p)
    if (d >= distance) continue
    distance = d
    result = { depth: p.z, height: p.y, kind: detail[u * 3 + 2] }
  }
  return result
}
const front = (x, h) => hit([x, h, -11], [0, 0, 1])
const top = (x, d) => hit([x, 45, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.004, `${a} not near ${b}`)

test('Holy Cross: finite nondegenerate packed mesh inside the study budget', () => {
  assert.ok(index.length > 0 && index.length <= 3 * 12000)
  assert.ok(position.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

test('Soundview: concave edge of the high roof, curved low nave and cross', () => {
  for (const [x, depth, height] of [[3,10,3.86], [17.71,-5,3.86], [17.71,0,10.43],
    [17.71,10,11.42], [17.71,16,14.58], [17.71,24,25.04], [19.4,24,23.1], [34,12,3.86]]) {
    const measured = top(x,depth).height
    assert.ok(Math.abs(measured-height)<0.03, `${x} ${depth}: ${measured} vs ${height}`)
  }
  assert.equal(top(0,22), undefined)
  assert.equal(top(17.71,29), undefined)
})

test('twin recesses between brick piers, upper glass with pale divisions', () => {
  for (const x of [8.72,23.67]) {
    const wall = front(x,3.68).depth
    const door = front(x,1.36).depth
    assert.ok(door > wall+1.1 && door < wall+1.21)
    near(top(x,wall-1.58).height,0.17)
  }
  for (const x of [13.58,18.71]) assert.ok(front(x,1.76).depth < front(x,3.71).depth + 0.33)
  near(front(16.07,2.57).depth, -6.06)
  assert.equal(front(18.2,7.55).kind, 9.375)
  assert.equal(front(17.71,7.55).kind, 0)
  assert.ok(points.every(p => p.z > -8.2))
})
