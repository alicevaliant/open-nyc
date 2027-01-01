import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { Batch, features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1026377.json' with { type: 'json' }

const { building } = loadHouseTile('4824-6157')
const feature = [...features(building)].find((f) => f.id === spec.feature)
const study = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matches = rings.map((ring) => study(feature, [ring], 1026377)).filter(Boolean)
assert.equal(matches.length, 1)
const m = new Batch()
matches[0](m)
const { position, index, detail } = m.pack()

// Convert the packed world mesh to metres along the street and into the lot.
const points = [], span = Math.hypot(-24, -14)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - 1999 * TILE / 4096, z = position[i + 2] + 11388 * TILE / 4096
  points.push(new Vector3((-24 * x - 14 * z) / span, position[i + 1] + 0.68,
    (-14 * x + 24 * z) / span))
}

const hit = meshProbe(points, index, detail, (p, kind) => ({ d: p.z, y: p.y, kind }))
const front = (x, h) => hit([x, h, -1], [0, 0, 1])
const top = (x, d) => hit([x, 24, d], [0, -1, 0])
const close = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} != ${b}`)

test('432 West 44th: double grid, pilaster caps and a recessed central tablet above the doors', () => {
  for (const x of [2.38, 10.14]) {
    close(front(x, 4.16).d, 0.23)
    assert.equal(front(x, 4.16).kind, 9.375)
    close(front(x, 6.02).d, -0.045)
  }
  close(front(2.26, 6.81).d, 0.23)
  close(front(2.032, 4.16).d, -0.022)
  for (const x of [0.48, 4.35, 8.18, 12.05]) {
    close(front(x, 6.4).d, -0.124)
    close(front(x, 7.79).d, -0.26)
  }
  for (const x of [5.5, 5.93, 6.55, 7.01]) {
    close(front(x, 3.6).d, 0.113)
    close(front(x, 4.56).d, 0.073)
  }
  close(front(6.32, 7.08).d, 0.031)
  close(front(6.84, 7.24).d, 0.078)
  close(hit([6.2, 4, -0.32], [0, -1, 0]).y, 2.28)
  close(top(6.2, -3.74).y, 0.19)
})

test('straps stand off the grilles and return to fixings on the brickwork', () => {
  for (const [l, r] of [[1.79, 3], [9.56, 10.71]]) {
    for (const y of [3.75, 4.69, 5.64]) {
      close(front((l + r) / 2, y).d, -0.044)
      for (const x of [l - 0.03, r + 0.03]) {
        close(front(x, y).d, -0.063)
        close(front(x, y - 0.04).d, 0)
      }
    }
  }
})

test('four pilaster necks flare toward the cap lips beneath the continuous brick frieze', () => {
  for (const x of [0.48, 4.35, 8.18, 12.05]) {
    close(front(x, 7.6).d, -0.16)
    close(front(x, 7.76).d, -0.224)
    close(front(x, 7.86).d, -0.287)
    close(front(x, 7.95).d, -0.093)
  }
  close(front(3.84, 7.6).d, 0)
  close(front(3.84, 7.86).d, -0.287)
  close(front(3.5, 7.86).d, 0)
})

test('fence has alternating tapered points above, open iron bows below', () => {
  const picket = 0.056 + 8 * 0.154
  const fence = (x, y) => hit([x, y, -4], [0, 0, 1])
  close(fence(picket, 1.2925).d, -3.513)
  close(fence(picket + 0.077, 1.16).d, -3.512)
  assert.ok(fence(picket + 0.077, 1.23).d > -1)
  for (const offset of [0.04, 0.114]) {
    close(fence(picket + offset, 1.022).d, -3.516)
    assert.ok(fence(picket + offset, 1.06).d > -1)
  }
})

test('each door row has four recessed fields with mitred lips and sloping head returns', () => {
  for (const [y, head] of [[2.8, 3.115], [3.7, 4.57], [5.1, 5.53]]) {
    for (const x of [5.53, 5.96, 6.53, 6.96]) {
      close(front(x, y).d, 0.113)
      close(front(x, head - 0.01).d, 0.073)
      close(front(x, head - 0.033).d, 0.093)
    }
    for (const x of [5.75, 6.75]) close(front(x, y).d, 0.094)
  }
})

test('paired basement glazing, landing rail returns and projecting tread caps', () => {
  for (const x of [1.95, 2.56]) assert.equal(front(x, 1.35).kind, 9.375)
  close(front(2.39, 1.35).d, 0.03)
  for (const x of [4.91, 7.65]) {
    const along = hit([x, 2.64, -0.23], [0, 0, 1])
    close(along.d, -0.196)
    close(top(x, -0.85).y, 2.978)
  }
  // Upper nose, riser beneath it and the tread below, clear of the rail.
  close(front(6.2, 2.25).d, -0.594)
  close(front(6.2, 2.13).d, -0.55)
  close(front(6.2, 2.06).d, -0.894)
})

test('both slopes follow the measured drifting ridge behind a taller front pediment', () => {
  for (const [x, d, y] of [[1.31, 4.3, 9.509], [9.4, 7.6, 10.185], [5.8, 13, 11.357],
    [6, 15, 11.457], [4, 6, 10.578]]) {
    const roof = top(x, d)
    close(roof.y, y)
    assert.equal(roof.kind, 5)
  }
  close(top(6.379, -0.33).y, 11.87)
  assert.equal(top(12.4, 16), undefined)
})

test('finite nondegenerate packed faces and furniture clear of the curb', () => {
  assert.ok(index.length < 30000)
  for (const p of points) assert.ok(p.z > -3.91 && p.y >= -0.601 && p.y < 11.88)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
  const faces = new Set()
  for (let i = 0; i < index.length; i += 3) {
    const key = Array.from(index.subarray(i, i + 3), j => points[j].toArray().join(',')).sort().join(';')
    assert.ok(!faces.has(key), `duplicate triangle ${i / 3}`)
    faces.add(key)
  }
})
