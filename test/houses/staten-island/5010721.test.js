import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, outwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/staten-island/5010721.js'
import spec from '../../../surveys/5010721.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const points = outwardPoints(position, spec.ring)
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 40, -d], [0, -1, 0])
const west = (x, h) => cast([x, h, 8], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('5010721: packed survey stays finite and within street mesh budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})

test('Immanuel: a transverse ridge crosses the left gable; rear roofs step down', () => {
  for (const [x, d, h] of [[6, 8.2854, 13.157], [12.7072, 3, 10.858], [26.01, 4, 11.291],
    [26.095, 16, 9.338], [26, 23, 6.644], [9.428, 26, 6.875], [22, 40.578, 3.001]]) {
    const hit = roof(x, d)
    near(hit.h, h)
    assert.equal(hit.kind, 5)
  }
  assert.equal(roof(21, 29), undefined)
  assert.equal(roof(-2, 14), undefined)
  assert.equal(roof(16, 46), undefined)
})

test('Immanuel: cross, deep tower fan, triple window and approach', () => {
  near(west(18.19, 12.43).z, 2.42)
  near(west(18.41, 4.65).z, 1.92)
  near(west(17.27, 4.65).z, 2.31)
  near(roof(18.19, -0.33).h, 16.93)
  for (const x of [25.37, 26.3, 27.25]) {
    near(west(x, 3.44).z, 2.162)
    near(west(x + 0.28, 3.44).z, 2.15)
    assert.equal(west(x, 3.44).kind, 9.375)
  }
  near(roof(18.63, -3.04).h, 1.81)
  for (let i = 1; i <= 10; i++) near(roof(18.63, -3.38 - 0.29 * (i - 0.5)).h, 1.81 * (1 - i / 11) + 0.016)
  assert.equal(roof(18.63, -6.48), undefined)
})

test('Immanuel: three inset lights between the south gable posts and a taller center below crossed braces', () => {
  for (const x of [25.2, 26.22, 27.23]) {
    const pane = west(x, 8.35)
    near(pane.z, 2.22)
    assert.equal(pane.kind, 9.375)
  }
  for (const x of [25.65, 26.79]) near(west(x, 8.35).z, 2.45)
  for (const x of [25.2, 27.23]) near(west(x, 9.22).z, 2.465)
  assert.equal(west(26.22, 9.22).kind, 9.375)
  near(west(26.22, 8.6).z, 2.275)
  near(west(26.22, 9.68).z, 2.465)
  near(west(23.08, 8.12).z, 2.465)
  near(west(22.89, 8.02).z, 2.67)
  for (const x of [23.31, 29.12]) near(west(x, 6.22).z, 2.13)
})

test('Immanuel: shallow arch springs above the transom; stepped stone and projecting verge of south porch', () => {
  assert.equal(west(24.97, 5.71).kind, 9.375)
  near(west(26, 5.11).z, 2.27)
  near(west(26, 3.8).z, 2.202)
  near(west(29.79, 2.94).z, 2.59)
  near(west(29.37, 3.53).z, 2.69)
})
