import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, inwardPoints, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1024663.js'
import spec from '../../../surveys/1024663.json' with { type: 'json' }

const { position, index, detail, tint } = packHouse(draw, spec)
// Recover the study frame from packed city vertices. Positive z is into the lot.
const points = inwardPoints(position, spec.ring)

const probe = meshProbe(points, index, detail, (p, kind) => ({ depth: p.z, height: p.y, kind }))
const front = (x, h) => probe([x, h, -1], [0, 0, 1])
const top = (x, d) => probe([x, 120, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('42nd Street: three deep glazed strips between outer lights, divided arches and frieze', () => {
  assert.ok(index.length < 36000)
  for (const x of [7.72, 12.38, 17.04]) {
    near(front(x, 10.45).depth, 0.43)
    near(front(x, 12.92).depth, -0.12)
    near(front(x + 0.51, 14.6).depth, 0.32)
    near(front(x, 34.83).depth, 0.13)
    for (const y of [19.17, 34.83, 42.11, 61.22, 64.13]) {
      const pane = front(x - 0.44, y)
      near(pane.depth, 0.41)
      assert.equal(pane.kind, 9.375)
    }
    near(front(x + 0.31, 73.62).depth, 0.31)
  }
  for (const x of [2.68, 22.02]) {
    near(front(x, 23.14).depth, 0.23)
    near(front(x, 41.06).depth, 0)
  }
})

test('42nd Street: relief in six lunettes, inset spandrels and short lights above them', () => {
  for (const x of [7.72, 12.38, 17.04]) {
    for (const a of [x - 0.92, x + 0.92]) {
      near(front(a, 16.23).depth, -0.18)
      near(front(a + 0.42, 16.23).depth, -0.04)
    }
    for (const dx of [-0.42, 0.42]) {
      near(front(x + dx, 19.64).depth, 0.21)
      near(front(x + dx, 20.2).depth, 0.35)
      near(front(x + dx, 20.64).depth, 0.21)
      const transom = front(x + dx, 20.96)
      near(transom.depth, 0.41)
      assert.equal(transom.kind, 9.375)
      near(front(x + dx, 21.3).depth, 0.21)
    }
  }
  for (const x of [10.05, 14.71]) near(front(x, 12.1).depth, -0.06)
  for (const x of [5.39, 19.37]) near(front(x, 12.1).depth, 0)
})

test('42nd Street: shoulder at the measured plane, center stops at 82 m map seam', () => {
  for (const x of [2, 21.6]) {
    near(top(x, 4).height, 80.01)
    near(top(x, 25).height, 80.01)
    near(top(x, 0.1).height, 80.74)
  }
  near(top(12.4, 15).height - 0.68, 82)
  assert.equal(top(21, 31), undefined)
  assert.equal(top(12, -2.2), undefined)
})

test('42nd Street: pediment soffits, small frieze reliefs and deep paired frames', () => {
  for (const x of [2.68, 22.02]) {
    near(front(x, 8.3).depth, -0.16)
    for (const s of [-1, 1]) {
      near(front(x + s * 0.71, 8.34).depth, -0.4)
      near(probe([x + s * 0.71, 8.02, -0.25], [0, 1, 0]).height, 8.275)
    }
  }
  // Seven estimated repeats on each end; the central field stays plain.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const x = 12.38 + s * (3.27 + i * 0.56)
      near(front(x, 13.01).depth, -0.145)
      near(front(x + 0.18, 13.01).depth, -0.21)
      near(front(x + 0.28, 13.01).depth, -0.12)
    }
    near(front(12.38 + s * 2.71, 13.01).depth, -0.12)
  }
  for (const x of [7.72, 12.38, 17.04]) {
    for (const a of [x - 0.92, x + 0.92]) {
      near(front(a, 14.62).depth, 0.21)
      near(front(a - 0.75, 14.62).depth, 0.09)
      near(front(a - 0.53, 14.62).depth, 0.32)
    }
  }
})

test('42nd Street: tinted glass stays behind the mullions without added night lights', () => {
  function colorsAt(x, height) {
    const colors = []
    points.forEach((p, i) => {
      if (Math.abs(p.x - x) < 0.002 && Math.abs(p.y - height) < 0.002 && detail[3 * i + 2] === 9.375)
        colors.push((tint[3 * i] << 16) | (tint[3 * i + 1] << 8) | tint[3 * i + 2])
    })
    return colors
  }
  for (const x of [7.72, 12.38, 17.04]) {
    assert.equal(colorsAt(x - 1.87, 18.47).includes(0xf1cf8b), x === 7.72)
    assert.ok(colorsAt(x - 1.87, 33.76).includes(0xbec8c8))
    for (const dx of [-0.4, 0.4]) {
      assert.equal(front(x + dx, 18.32).kind, 9.375)
      assert.equal(front(x + dx, 33.56).kind, 9.375)
      assert.equal(front(x + dx, 34.1).kind, 9.375)
      near(front(x + dx, 33.56).depth, 0.41)
    }
    near(front(x, 33.56).depth, 0.13)
    near(front(x + 0.67, 33.56).depth, 0.28)
    near(front(x, 11.99).depth, 0.176)
    near(front(x, 11.8).depth, 0.43)
  }
})
