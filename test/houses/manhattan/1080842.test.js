import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFixture, packMatchedRing, rotatedPoints, meshProbe } from '../../../support/house-mesh.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1080842.json' with { type: 'json' }

const { match, feature } = loadHouseFixture(spec, studiesFor)
const { position, index, detail } = packMatchedRing(match, feature, 1080842)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 4) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 40, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('225 West 44th: stepped rear, low western strip and raised perimeter over flatter roof', () => {
  assert.ok(index.length < 36000 && position.every(Number.isFinite) && detail.every(Number.isFinite))
  near(top(8, 10).y, 21.96)
  near(top(8, 29).y, 20.73)
  near(top(21, 27).y, 25.16)
  near(top(-2, 14).y, 13.1)
  near(top(8, 2.82).y, 23.25)
  near(top(19, -3.8).y, 4.06)
  near(top(31.4, 10).y, 18.95)
  near(top(32.12, 10).y, 4.57)
})

test('street triplets, projecting keystones, arch soffits and corner entry sit in separate planes', () => {
  for (const x of [6.4, 7.92, 9.35, 13.03, 14.56, 16.07, 19.47, 21.07, 22.45]) {
    assert.equal(front(x, 16.55).kind, 9.375)
    near(front(x, 16.55).z, 0.065)
    near(front(x, 20.16).z, 0.37)
  }
  for (const x of [8.83, 13.4, 17.97]) {
    near(front(x, 7.16).z, 0.61)
    near(front(x, 6.47).z, 0.15)
  }
  const diagonal = probe([33, 5.55, 2.66], [-Math.SQRT1_2, 0, -Math.SQRT1_2])
  assert.ok(diagonal.x > 29.6 && diagonal.x < 29.8)
})

test('rounded hood follows the diagonal, with a low skirt and clear approach below', () => {
  const c = Math.SQRT1_2
  // Diagonal section two metres beyond the 3.74 m corner radius.
  const section = u => probe([26.6 + (5.74 + u) * c, 6, -3.74 + (5.74 - u) * c], [0, -1, 0])
  near(section(0).y, 4.09)
  for (const side of [-1, 1]) {
    near(section(0.66 * side).y, 3.97)
    near(section(1.17 * side).y, 3.62)
    assert.equal(section(1.45 * side), undefined)
  }
  const approach = y => probe([33, y, 2.66], [-c, 0, -c])
  near(approach(3).x, 26.6 + (3.74 + 3.12) * c)
  near(approach(2.5).x, 26.6 + (3.74 + 0.32) * c)
})

test('separate warm lenses below both flat runs and recessed glazing between the alley jambs', () => {
  const alley = meshProbe(rotatedPoints(position, spec.ring.slice(3)), index, detail)
  for (const [cast, x, z, height] of [[probe, 8.43, 3.94, 3.4], [alley, 4.19, 2.38, 3.57]]) {
    const lamp = cast([x, 1, z], [0, 1, 0])
    assert.equal(lamp.kind, 9)
    near(lamp.y, height)
    const soffit = cast([x + 0.2, 1, z], [0, 1, 0])
    assert.equal(soffit.kind, 0)
    near(soffit.y, height + 0.09)
  }
  const bay = x => alley([x, 1.28, 2], [0, 0, -1])
  near(bay(4.55).z, 0.56)
  near(bay(5.07).z, 0.28)
  assert.equal(bay(5.07).kind, 9.375)
})
