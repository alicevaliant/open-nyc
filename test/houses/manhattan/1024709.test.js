import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { Batch, features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1024709.json' with { type: 'json' }

const { building } = loadHouseTile('4824-6157')
const feature = [...features(building)].find((f) => f.id === spec.feature)
const study = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matches = rings.map((ring) => study(feature, [ring], 1024709)).filter(Boolean)
assert.equal(matches.length, 1)
const m = new Batch()
matches[0](m)
const { position, index, detail } = m.pack()

// Convert the packed world mesh to metres along the street and into the lot.
const [[x0, z0], [x1, z1]] = spec.ring
const dx = x1 - x0, dz = z1 - z0, span = Math.hypot(dx, dz)
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - x0 * TILE / 4096, z = position[i + 2] - z0 * TILE / 4096
  points.push(new Vector3((dx * x + dz * z) / span, position[i + 1] + 0.68,
    (dz * x - dx * z) / span))
}

const hit = meshProbe(points, index, detail, (p, kind) => ({ x: p.x, d: p.z, y: p.y, kind }))
const front = (x, h) => hit([x, h, -5], [0, 0, 1])
const top = (x, d) => hit([x, 80, d], [0, -1, 0])
const close = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} != ${b}`)

test('West 44th: two round windows flank five high lights above a three-arch gallery', () => {
  for (const x of [7.1, 29.86]) {
    const oculus = front(x+0.25, 21.25)
    close(oculus.d, -0.046)
    assert.equal(oculus.kind, 9.375)
  }
  for (const x of [11.4, 14.95, 18.7, 22.15, 26]) {
    const light = front(x+0.25, 21.25)
    close(light.d, -0.153)
    assert.equal(light.kind, 9.375)
  }
  for (const x of [15.067, 19, 22.933]) {
    close(front(x, 12.68).d, -2.408)
    close(front(x+0.09, 7.83).d, 0)
    close(front(x, 8.15).d, -2.27)
  }
  close(front(11, 3.49).d, 0)
  close(front(31, 3.49).d, -4.132)
  close(front(19, 2.69).d, -0.074)
})

test('West 44th: the gallery has lined arch ribs, open side grilles and a stepped shelf', () => {
  // Trace within the projecting arch trim, rather than hitting its front face.
  for (const x of [15.067, 19, 22.933]) {
    close(hit([x+0.01,12.61,-2.38], [0,1,0]).y, 12.646)
    close(hit([x+0.01,12.78,-2.38], [0,-1,0]).y, 12.747)
  }
  const side = d => hit([12,7.5,-d], [1,0,0])
  close(side(0.1).x, 12.957)
  assert.equal(side(0.22), undefined)
  close(side(0.31).x, 13.074)
  for (const [y,d] of [[5.23,2.11], [5.6,2.35], [6.18,2.44], [6.3,2.365]])
    close(front(18.9,y).d, -d)
  for (const x of [7.1, 29.86]) close(hit([x+0.01,21.6,-0.11], [0,1,0]).y, 21.771)
})

test('West 44th: projected details stay between the party lines and leave the walk clear', () => {
  const width = span * TILE / 4096
  for (const p of points) {
    if (p.z < -0.001) assert.ok(p.x >= -0.001 && p.x <= width+0.001)
    assert.ok(p.z >= (p.y < 3.425 ? -0.238 : -4.133))
  }
})

test('West 44th: lowered roof well and stepped apron survive behind the high front edge', () => {
  for (const [x,z,y] of [[5, 0.3, 24], [2, 4, 21.57], [14, 12, 22.69], [21, 10, 19.72],
    [23.4, 19, 19.72], [23, 22, 22.69], [5, 25, 32.55], [33, 10, 25.49],
    [5, 29, 6.71], [17, 29, 13.28], [32, 29, 8.89]]) close(top(x,z).y, y)
  close(top(15, -1.2).y, 13.97)
  close(top(35, -3.2).y, 4.075)
  assert.equal(top(35, -4.3), undefined)
})

test('packed study stays finite, nondegenerate and within its triangle budget', () => {
  assert.ok(index.length <= 3 * 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})
