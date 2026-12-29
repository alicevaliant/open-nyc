import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Matrix3, Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { draw } from '../src/house-1009848.js'
import spec from '../surveys/1009848.json' with { type: 'json' }

const m = new Batch()
draw(m, spec)
const { position, index, detail } = m.pack()
const points = []
// From the Barrow corner toward the garden, +z into the lot.
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] + 315 * TILE / 4096, z = position[i + 2] + 4344 * TILE / 4096
  points.push(new Vector3((5*x + 13*z) / Math.sqrt(194), position[i + 1] + 0.68,
    (13*x - 5*z) / Math.sqrt(194)))
}

function probe(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let nearest = Infinity, hit
  for (let i = 0; i < index.length; i += 3) {
    const a = points[index[i]], b = points[index[i+1]], c = points[index[i+2]]
    if (!ray.intersectTriangle(a, b, c, false, p)) continue
    const distance = p.distanceTo(ray.origin)
    if (distance < nearest) {
      nearest = distance
      hit = { x: p.x, y: p.y, d: p.z, kind: detail[3 * index[i] + 2] }
    }
  }
  return hit
}

function near(a, b, margin = 0.001) {
  assert.ok(Math.abs(a - b) < margin, `${a} is not within ${margin} of ${b}`)
}

const front = (x, y, z = -2) => probe([x, y, z], [0, 0, 1])
const top = (x, d) => probe([x, 20, d], [0, -1, 0])

test('41 Commerce is the Barrow end, not the other ring of the same map feature', () => {
  const file = new URL('../public/harbor/14-4823-6158.gz', import.meta.url)
  const tile = decode(gunzipSync(readFileSync(file)))
  const f = [...features(tile.building)].find((f) => f.id === spec.feature)
  assert.equal(f.properties.render_height, 12)
  const rings = f.loadGeometry().map((ring) => ring.slice(0, -1).reverse()
    .map(({ x, y }) => [x - 4096, y - 8192]))
  assert.ok(rings.some((ring) => ring.some(([x, z]) => x === -303 && z === -4311)), '39 Commerce is in this feature too')
  const r = rings.find((ring) => ring.some(([x, z]) => x === -315 && z === -4344))
  const i = r.findIndex(([x, z]) => x === -315 && z === -4344)
  assert.deepEqual([...r.slice(i), ...r.slice(0, i)], spec.ring)
  assert.equal(spec.bin, 1009848)
  assert.equal(top(8, 2), undefined)
})

// Map the unit square to the four photo controls. Find homogeneous corner
// scales that make the diagonals bisect: scaled B + D - A = C.
function projection(photo) {
  const [a, b, c, d] = photo.frontControlsPx.map(([x, y]) => new Vector3(x, y, 1))
  const basis = new Matrix3().set(b.x, d.x, a.x, b.y, d.y, a.y, 1, 1, 1)
  const scale = c.applyMatrix3(basis.invert())
  a.multiplyScalar(-scale.z)
  b.multiplyScalar(scale.x).sub(a)
  d.multiplyScalar(scale.y).sub(a)
  return (x, y, mark) => {
    if (!mark) return
    const q = a.clone().addScaledVector(b, x / 6.304).addScaledVector(d, 1 - y / 7.83)
    const error = Math.hypot(q.x / q.z - mark[0], q.y / q.z - mark[1])
    assert.ok(error < 3, `missed ${mark} by ${error} px`)
  }
}

test('Commerce apertures and the unused stone belt mark reproject in both obliques', () => {
  const { centers, levels, width } = spec.front
  for (const [photo, beltMark] of [[spec.photo, [281, 613]], [spec.checkPhoto, [678, 536]]]) {
    const check = projection(photo)
    for (const [i, marks] of photo.sillEndsAndHeadCentersPx.entries()) {
      if (!marks) continue
      const row = Math.floor(i / 3), x = centers[row][i % 3]
      const [y, h] = levels[row]
      check(x - width / 2, y, marks[0])
      check(x + width / 2, y, marks[1])
      check(x, h, marks[2])
    }
    check(6.304, 1.08, beltMark)
  }
})

test('six actual sash holes; upper garden bay steps toward the middle', () => {
  for (const [sill, centers] of [[1.79, [1.25, 3.17, 5.32]], [5.03, [1.25, 3.17, 5.05]]]) {
    for (const x of centers) {
      const light = front(x + 0.22, sill + 0.42)
      assert.ok(light.kind === 9.25 || light.kind === 9.375)
      near(light.d, 0.18)
      near(front(x - 0.22, sill + 1.35).d, 0.202)
      assert.ok(front(x, sill + 0.42).d < light.d)
      assert.ok(front(x, sill - 0.048).d < -0.07)
    }
  }
  near(front(5.62, 2.2).d, 0.18)
  near(front(5.62, 5.4).d, 0)
  assert.ok(front(5.32, 3.81).d < -0.10, 'raised centre tablet')
})

test('Barrow lights, basement grilles and garden recess remain distinct from street entry', () => {
  const barrow = (y, d) => probe([-1, y, d], [1, 0, 0])
  for (const y of [2.4, 5.3]) near(barrow(y, 5.09).x, 0.223, 0.002)
  near(barrow(0.48, 6.02).x, 0.095, 0.002) // iron
  near(barrow(0.48, 6.09).x, 0.241, 0.002) // glass
  near(barrow(2.4, 2).x, 0.017, 0.002)
  const garden = (d) => probe([8, 1.7, d], [-1, 0, 0])
  near(garden(6.55).x, 5.964, 0.002)
  near(garden(1.2).x, 6.314, 0.002)
  for (const x of [1.12, 3.05]) near(front(x, 0.39, -0.04).d, 0.19)
  near(front(5.32, 0.39).d, 0)
  near(front(4.403, 0.64).d, -0.994)
  assert.ok(front(5.32, 1.01).d > -0.1, 'stone belt but no fence at the right')
})

test('slope and raised profile, rather than the 12 m map roof or taller rear building', () => {
  for (const [x, d, h] of [[1, 1, 10.64], [5, 1, 10.78], [1, 6, 10.42], [5, 6, 10.56]]) {
    const p = top(x, d)
    assert.equal(p.kind, 5)
    near(p.y, h, 0.012)
  }
  near(top(3.06, 2.5).y, 12.72, 0.01)
  near(top(3.55, 2.5).y, 11.87, 0.01)
  near(top(0.35, 3.1).y, 11.45)
  near(top(1.05, -0.25).y, 7.83)
  for (const x of [1.79, 4.01]) assert.equal(front(x, 8.78).kind, 9.375)
  assert.ok(top(0.92, 0.25).y < 9.2)
})

test('garden gates are recessed from the plaster and clear the pavement', () => {
  const depths = [7.06, 9.29, 15.14].map((x) => front(x, 1.46).d + (x - 6.3) * 9 / 295)
  assert.ok(depths[0] > 0.1 && depths[2] > 0.1 && Math.abs(depths[1]) < 0.04)
  assert.equal(front(10, 2.65), undefined)
  near(top(6.5, -1.2).y, 0.007)
})

test('compact, nondegenerate mesh; low rail and planting clear the sidewalk path', () => {
  assert.ok(index.length < 8000 * 3)
  for (const { x, y, z } of points) {
    if (x > 5.72 && x < 7.5 && y < 0.02 && z > -2.4 && z < 0.19) continue
    if (x >= 6.76) {
      assert.ok(x < 15.91 && y > -0.05 && y < 2.47 && z > -0.48 && z < 0.34)
      continue
    }
    assert.ok(x > -0.39 && x < 6.76 && y > -0.66 && y < 12.77 && z > -1.06 && z < 7.74)
    if (z < -0.39) assert.ok(x > 0.3 && x < 4.5 && y < 1.65)
  }
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i+1]], points[index[i+2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})
