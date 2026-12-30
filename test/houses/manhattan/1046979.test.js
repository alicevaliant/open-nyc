import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/manhattan/1046979.js'
import spec from '../../../surveys/1046979.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
const points = []
const [[x0, z0], [x1, z1]] = spec.ring
const span = Math.hypot(x1 - x0, z1 - z0)
const u = (x1 - x0) / span, v = (z1 - z0) / span
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - x0 * TILE / 4096
  const z = position[i + 2] - z0 * TILE / 4096
  points.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, u * z - v * x))
}

function probe(origin, dir) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...dir))
  const p = new Vector3()
  let best = Infinity, hit
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const d = ray.origin.distanceToSquared(p)
    if (d >= best) continue
    best = d
    hit = { y: p.y, z: p.z, kind: detail[3 * a + 2] }
  }
  return hit
}
const front = (x, y) => probe([x, y, 5], [0, 0, -1])
const above = (x, z, y = 50) => probe([x, y, z], [0, -1, 0])
const near = (v, expected) => assert.ok(Math.abs(v - expected) < 0.003, `${v} vs ${expected}`)

test('Heavenly Rest: two stepped towers frame a recessed tracery window on Fifth Avenue', () => {
  for (const [x,z] of [[-1.974,1.56],[10.78,1.94]]) {
    for (const side of [-1,1]) {
      const slot = x + side * 0.788
      near(front(slot, 21.1).z, z - 0.155)
      near(front(slot + 0.384, 21.1).z, z - 0.115)
    }
    near(above(x,0).y, 28.77)
  }
  near(front(4.35, 18.16).z, -1.219)
  near(front(4.35, 19.73).z, -1.031)
  near(front(4.35, 21.8).z, 0)
  near(front(4.35 + 0.592, 12).z, -0.932)
  near(above(4.35,-1.3).y,28.54)
})

test('East 90th: three pointed side lights below the high longitudinal roof', () => {
  const north = (d,y) => probe([-10,y,-d],[1,0,0])
  for (const d of [19.38,27.75,36.12]) {
    assert.ok(north(d + 0.58,12).kind > 9)
    assert.ok(north(d,19.78).kind > 9)
    assert.equal(north(d,20.56).kind, 0)
  }
  for (const d of [8.37,15.98,24.46,32.86,41.42]) assert.equal(north(d,14).kind,0)
  near(above(5,-30).y,26.15)
  near(above(-3.95,-30).y,22.72)
  for (const [depth,height] of [[6,5.33],[23,9.08],[42,4.86],[53,20.56],[60,24.14]]) {
    near(above(17,-depth).y,height)
  }
  near(above(-3.95,-54).y,10.01)
  assert.equal(above(22,-60), undefined)
  assert.ok(index.length / 3 <= 12000 && position.every(Number.isFinite))
})
