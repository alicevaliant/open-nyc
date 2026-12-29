import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Matrix3, Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1073036.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1073036))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1073036)(m)
const { position, index, detail } = m.pack()
const [a, b] = spec.ring
const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3(x, position[i + 1] + 0.68, z).applyAxisAngle(new Vector3(0, 1, 0), angle))
}

function probe(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let nearest = Infinity, hit
  for (let i = 0; i < index.length; i += 3) {
    if (!ray.intersectTriangle(points[index[i]], points[index[i + 1]], points[index[i + 2]], false, p)) continue
    const d = p.distanceTo(ray.origin)
    if (d < nearest) {
      nearest = d
      hit = { x: p.x, y: p.y, z: p.z, kind: detail[3 * index[i] + 2] }
    }
  }
  return hit
}
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 40, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

// Map front-plane metres back to the original preview via the two diagonals.
function projection(corners, width, height) {
  const [a, b, c, d] = corners.map(([x, y]) => new Vector3(x, y, 1))
  const basis = new Matrix3().set(b.x, d.x, a.x, b.y, d.y, a.y, 1, 1, 1)
  const scale = c.applyMatrix3(basis.invert())
  a.multiplyScalar(-scale.z)
  b.multiplyScalar(scale.x).sub(a)
  d.multiplyScalar(scale.y).sub(a)
  return (x, y, u, v) => {
    const q = a.clone().addScaledVector(b, x / width).addScaledVector(d, 1 - y / height)
    assert.ok(Math.hypot(q.x / q.z - u, q.y / q.z - v) < 6, `missed ${u},${v}`)
  }
}

test('1073036 mesh limits its frontage projection, and has no collapsed triangles', () => {
  assert.ok(index.length < 36000)
  for (const p of points) assert.ok(p.z < 0.45 && p.y > -0.7)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

test('Fifth and 94th: upper tier and visible openings agree on both wall planes', () => {
  const { axes, levels, width, roundHeight } = spec.fit
  const p = spec.sources[0]
  for (const [side, span] of [12.3534, 26.1175].entries()) {
    const check = projection(p.controlsPx[side], span, 18.44)
    for (const [i, row] of p.marksPx[side].entries()) for (const [j, mark] of row.entries()) {
      if (!mark) continue
      const [l, h, r, y] = mark
      check(axes[side][j] - width / 2, levels[i][1], l, h)
      if (y) check(axes[side][j] + width / 2, levels[i][0], r, y)
    }
    if (side) for (const [j, point] of p.oculiPx.entries()) check(axes[side][j], roundHeight, ...point)
  }
})

test('Fifth: three cut oculi, shuttered openings, iron guards and no duplicate door', () => {
  for (const x of [2.368, 6.177, 9.986]) {
    near(front(x, 16.22).z, -0.236)
    assert.ok(front(x + 0.87, 16.22).z > 0.07)
    near(front(x, 3.02).z, -0.224)
    near(front(x, 12.41).z, -0.224)
    near(front(x + 0.917, 12.49).z, 0.089)
    near(front(x, 6.438).z, 0.105)
  }
  near(front(6.177, 1.04).z, 0.048)
})

test('94th: arched central entrance, balcony, basement grilles and seven circular openings', () => {
  const side = (x, y) => probe([15, y, -x], [-1, 0, 0])
  for (const x of [2.037, 5.711, 9.385, 13.059, 16.733, 20.406, 24.08]) {
    assert.equal(side(x, 16.22).kind, 9.375)
    assert.ok(side(x, 16.22).x < 12.13)
  }
  assert.ok(side(2.12, 0.53).x < 12.22)
  assert.ok(side(13.059, 4.32).x < 12.14)
  assert.ok(side(13.059, 4.89).x > 12.77)
  assert.ok(side(13.059, 5.964).x > 13.31)
})

test('Fifth: rear notch, setback decks, ridge and paired stacks', () => {
  assert.equal(top(8, 28), undefined)
  near(top(1, 28).y, 20.69)
  near(top(2, 18).y, 25.276)
  near(top(6.5, 10).y, 24.823)
  near(top(4.5, 11).y, 24.267)
  near(top(8.2, 7.45).y, 25.596)
  near(top(8.2, 18.36).y, 25.684)
  assert.ok(top(2, 8).y > 22.1 && top(2, 8).y < 22.3)
  assert.ok(top(7, 21).y > 21.74 && top(7, 21).y < 21.92)
})
