import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, packHouse, assertTriangleAreas } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { classifyRings } from '@mapbox/vector-tile'
import { TILE } from '../../../src/geo.js'
import { Batch } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import { draw } from '../../../src/houses/bronx/2002870.js'
import spec from '../../../surveys/2002870.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
const [[x0, z0], [x1, z1]] = spec.ring
const span = Math.hypot(x1 - x0, z1 - z0), u = (x1 - x0) / span, v = (z1 - z0) / span
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - x0 * TILE / 4096, z = position[i + 2] - z0 * TILE / 4096
  points.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, u * z - v * x))
}

function probe(origin, dir) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...dir)), p = new Vector3()
  let distance = Infinity, hit
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const d = ray.origin.distanceToSquared(p)
    if (d < distance) {
      distance = d
      hit = { x: p.x, y: p.y, z: p.z, kind: detail[3 * a + 2] }
    }
  }
  return hit
}
const front = (x, y) => probe([x, y, 6], [0, 0, -1])
const above = (x, d) => probe([x, 22, -d], [0, -1, 0])
const near = (v, expected) => assert.ok(Math.abs(v - expected) < 0.003, `${v} vs ${expected}`)

test('All Hallows: only the exact street polygon selects the illustrated mesh', () => {
  const key = spec.tile.join('-'), study = studiesFor(spec.tile.join(','))
  const { building } = loadHouseTile(key)
  let matches = 0
  for (let i = 0; i < building.length; i++) {
    const f = building.feature(i)
    if (f.id !== spec.feature) continue
    for (const rings of classifyRings(f.loadGeometry())) {
      if (!study(f, rings, spec.bin)) continue
      matches++
      assert.equal(study(f, rings, 0), undefined)
      rings[0][1].x++
      assert.equal(study(f, rings, spec.bin), undefined)
    }
  }
  assert.equal(matches, 1)
  assert.ok(index.length / 3 < 12000)
  assert.ok(position.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-8)
})

test('E 164th: reveals, projecting side bays and raised blue entry', () => {
  for (const i of [-1,1]) {
    for (const dx of [5.32,7.61,11.27,14.64]) {
      const x = 16.4 + i * dx + 0.12
      near(front(x,3.54).z, -0.18)
      near(front(x,4.31).z, -0.18)
      near(front(x,10.51).z, -0.18)
      near(front(x,13.75).z, -0.18)
    }
    near(front(16.4 + i * 13.22,7.1).z, 0.791)
    near(front(16.4 + i * 13.22 + 0.11,7.1).z, 0.76)
    near(front(16.4 + i * 3.54,8.3).z, 0.31)
  }
  near(front(16.13,3.2).z, -0.48)
  near(above(16.4,-1).y, 1.6)
  near(above(16.4,-3.55).y, 0.16)
})

test('E 164th: oblique round lights sit behind both oriel cheeks', () => {
  for (const x of [3.18, 29.62]) {
    near(front(x+0.26,7.76).z, 0.76) // inside the round head
    near(front(x+0.56,7.76).z, 0.94) // brick at the same height
    for (const side of [-1,1]) {
      const normal = new Vector3(side*0.94,0,0.83).normalize()
      const center = new Vector3(x+side*1.195,7.43,0.47)
      const eye = center.addScaledVector(normal, 2)
      const cheek = dy => probe([eye.x,eye.y+dy,eye.z], [-normal.x,0,-normal.z])
      near(cheek(-0.5).z, 0.47)
      assert.ok(cheek(0.3).z > 0.47) // raised annulus
      near(cheek(0).z, 0.47 - normal.z * 0.13)
      assert.equal(cheek(0).kind, 9.25)
    }
  }
})

test('All Hallows: pale heads above glass, blind arch behind balustrade', () => {
  for (const x of [1.76, 11.08, 21.72, 31.04]) {
    assert.equal(front(x+0.12,13.65).kind, 9.375)
    assert.equal(front(x+0.12,14.12).kind, 0)
    near(front(x+0.12,14.12).z, -0.09)
  }
  near(front(16.4,14.12).z, -0.18)
  assert.equal(front(16.4,14.12).kind, 0)
  near(front(16.9,14.12).z, 0)
})

test('All Hallows: the figure has depth within the arched niche', () => {
  const shoulder = probe([17,7,-0.06], [-1,0,0])
  assert.ok(shoulder.x > 16.7 && shoulder.x < 16.85)
  near(front(16.4,8.12).z, -0.34) // shadow above the figure
})

test('All Hallows: the front and rear blocks sit above three lower roofs', () => {
  near(above(13,5).y, 15.35)
  near(above(8,25).y, 10.12)
  near(above(20,18).y, 1.77)
  near(above(27,18).y, 5.41)
  near(above(15,49).y, 14.93)
})

test('BIN 2002870: only the matched neighboring buffer yields no Illustrated vertices', () => {
  const study = studiesFor('4827,6152')
  const { building } = loadHouseTile('4827-6152')
  let matches = 0
  for (let i = 0; i < building.length; i++) {
    const f = building.feature(i)
    if (f.id !== 36607340) continue
    for (const rings of classifyRings(f.loadGeometry())) {
      const select = study(f, rings, spec.bin)
      if (!select) continue
      const mesh = new Batch()
      select(mesh)
      assert.equal(mesh.pack().index.length, 0)
      matches++
      rings[0][1].y++
      assert.equal(study(f, rings, spec.bin), undefined)
    }
  }
  assert.equal(matches, 1)
})
