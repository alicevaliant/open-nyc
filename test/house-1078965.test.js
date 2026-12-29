import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Matrix3, Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1078965.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1078965))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1078965)(m)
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

test('the packed shell and trim fit within the study budget', () => {
  assert.ok(index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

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
    assert.ok(Math.hypot(q.x / q.z - u, q.y / q.z - v) < 5, `missed ${u},${v}`)
  }
}

test('Pearl and Broad: each rectified upper axis and opening returns to the photograph', () => {
  const photo = spec.sources[0]
  const { pearl, broad, rows, cornice } = spec.fit
  const selected = [[[0, 2, 4], [0, 2, 4], [0, 4]], [[0, 3, 4], [0, 4], [0, 4]]]
  for (const [side, { width, axes }] of [pearl, broad].entries()) {
    const check = projection(photo.corniceToGradePx[side], side ? 11.8 : 17.47, cornice)
    axes.forEach((x, i) => check(x, rows[2][1], ...photo.upperAxesPx[side][i]))
    for (const [i, marks] of photo.openingCornersPx[side].entries()) {
      const [y, h] = rows[2 - i]
      selected[side][i].forEach((n, j) => {
        check(axes[n] - width / 2, h, ...marks[2 * j])
        check(axes[n] + width / 2, y, ...marks[2 * j + 1])
      })
    }
  }
})

test('Pearl: sash bays flank a projecting central portico and five treads', () => {
  for (const x of [2.8, 5.7, 11.81, 14.81]) {
    near(front(x + 0.1, 1.79).z, -0.2)
    near(front(x + 0.1, 8.99).z, -0.129)
    near(front(x + 0.1, 9.06).z, -0.16)
  }
  near(front(8.67, 2.2).z, -0.26)
  near(front(8.67, 4.45).z, 1.22)
  for (let i = 1; i <= 5; i++) {
    const tread = probe([8.67, 2, 1.07 + (i - 0.5) * 0.265], [0, -1, 0])
    near(tread.y, (6 - i) * 1.18 / 6 + 0.003)
  }
})

test('the two sloped fronts meet above the low rear court; a narrow tail follows the map notch', () => {
  near(top(8, 1).y, 11.1 + 3.94 / 3.45)
  near(top(16.2, 0.75).y, 16)
  near(top(8, 5).y, 15.04)
  near(top(13, 9).y, 15.04)
  near(top(8, 9).y, 7.52)
  near(top(2, 17).y, 10.87)
  assert.equal(top(5, 17), undefined)
})
