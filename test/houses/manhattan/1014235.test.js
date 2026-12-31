import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, outwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1014235.js'
import spec from '../../../surveys/1014235.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const points = outwardPoints(position, spec.ring)
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 75, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.003, `${a} should be near ${b}`)

test('221 West 26th Street: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})

test('221 West 26th: lower front strip, deck and taller clusters retain both ends of the skew roof', () => {
  for (const [x, d, h] of [[10, 1, 15.815], [8, 5, 17.215], [27, 7, 20.215],
    [33, 14, 20.235], [32, 22, 19.91], [53, 7, 20.655], [57, 22, 20.575],
    [-0.08, 26, 17.215], [60.9, 28, 17.215]]) {
    near(roof(x, d).h, h)
    assert.equal(roof(x, d).kind, 5)
  }
  assert.equal(roof(61.16, 28), undefined)
  assert.equal(roof(30, 30.2), undefined)
})

test('221 West 26th: piers, ribbed fields, lights, recessed doors, rolling grille and stepped canopy', () => {
  for (const x of [11, 25, 36, 57]) {
    const { z } = front(x, 11)
    assert.ok(z >= 0.14 && z < 0.2)
  }
  for (const x of [18, 32, 48]) near(front(x, 11).z, 0)
  for (const x of [13.97, 21.67, 23.75]) near(front(x, 2).z, -0.19)
  for (const x of [17, 48, 57.61, 59.7]) {
    near(front(x, 1.8).z, -0.43)
    assert.equal(front(x, 1.8).kind, 9.375)
  }
  near(front(32, 0.19).z, -0.145)
  near(front(32, 0.24).z, -0.19)
  near(front(54, 3.81).z, 1.72)
  near(front(30, 4.03).z, 1.09)
  near(front(40.04, 4.9).z, 0.615)
})

test('221 West 26th: two inset grilles flank the portal; the taller grille has a plain dark head', () => {
  for (const [x, top, pitch, count] of [[38.1, 1.94, 0.11, 14], [46, 3.08, 0.1, 4], [51.5, 3.08, 0.1, 4]]) {
    for (let i = 0; i < count; i++) {
      const h = top - i * pitch
      near(front(x, h - 0.01).z, -0.04) // turned lip
      near(front(x, h + 0.0225).z, -0.115) // midway up the blade
      near(front(x, h + 0.06).z, -0.19) // gap to the backing
    }
  }
  near(front(38.1, 2.2).z, -0.19)
  for (const x of [46, 51.5]) {
    near(front(x, 2.65).z, 0)
    near(front(x, 3.35).z, 0)
  }
  near(front(46.96, 2.97).z, 0)
})

test('221 West 26th: shutter folds lie between guides; lamps reach out from stepped arms', () => {
  for (const x of [29.3, 35.14]) near(front(x, 1.012).z, -0.065)
  for (const h of [1.012, 1.095, 1.178]) {
    near(front(31, h).z, -0.145)
    near(front(31, h + 0.044).z, -0.19)
  }
  for (const x of [38.1, 40.04, 41.98]) {
    near(front(x, 4.52).z, 0.32)
    near(front(x, 4.71).z, 0.5)
    near(front(x, 4.83).z, 0.615)
  }
})
