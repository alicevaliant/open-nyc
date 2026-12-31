import test from 'node:test'
import assert from 'node:assert/strict'
import { meshProbe } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { Batch } from '../../../src/tiles.js'
import { draw } from '../../../src/houses/manhattan/1022679.js'
import spec from '../../../surveys/1022679.json' with { type: 'json' }

const m = new Batch()
draw(m, spec)
const { position, detail, index } = m.pack(), vertices = []
const [ax, az] = spec.ring[0], [bx, bz] = spec.ring[1]
const span = Math.hypot(bx - ax, bz - az), u = (bx - ax) / span, v = (bz - az) / span
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (ax * TILE) / 4096, z = position[i + 2] - (az * TILE) / 4096
  vertices.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, v * x - u * z))
}

const probe = meshProbe(vertices, index, detail, (p, kind) => ({ h: p.y, depth: p.z, kind }))
const front = (x, y) => probe([x, y, -4], [0, 0, 1])
const top = (x, d) => probe([x, 60, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('138 West 48th: six upper lights, recessed doors, canopy waves and fluted columns', () => {
  for (const center of [7.49, 10.88, 14.26]) {
    for (const dx of [-0.26, 0.26]) {
      const p = front(center + dx, 7.84)
      assert.equal(p.kind, 9.375)
      near(p.depth, 0.147)
    }
  }
  for (const x of [3.7, 7.96, 11.39, 14.77, 18.91]) near(front(x, 1.92).depth, 0.367)
  // Start inside the fascia rather than within its thickness.
  near(probe([5.68, 4.56, -3.9], [0, 0, 1]).depth, -0.79)
  near(probe([7.05, 5.12, -5], [0, 0, 1]).depth, -4.06)
  near(top(10.87, -2.72).h, 4.42)
  assert.equal(top(2.9, -2.72), undefined)
})

test('138 West 48th: changing width and stepped roofs above sidewalk datum', () => {
  near(top(8, 2).h, 13.14)
  near(top(8, 9).h, 14.66)
  near(top(4, 26).h, 20.87)
  near(top(11, 26).h, 22.99)
  assert.equal(top(22.4, 14), undefined)
  near(top(22.4, 24).h, 20.87)
  for (const z of [2, 9, 26]) {
    for (const dir of [-1, 1]) assert.ok(probe([11, 8, z], [dir, 0, 0]))
  }
  assert.ok(index.length / 3 <= 12000)
})

test('the wave crests and pendant edge return behind four lamp globes', () => {
  const inside = (x, h) => probe([x, h, -3], [0, 0, -1])
  for (const x of [5.16, 8.94, 12.72, 16.5]) {
    assert.equal(probe([x, 3.7, -5], [0, 0, 1]).kind, 9)
    const bottom = probe([x, 2, -4.14], [0, 1, 0])
    near(bottom.h, 3.48)
    assert.equal(bottom.kind, 9)
  }
  for (const x of [7.05, 10.83, 14.61]) {
    near(inside(x, 5.12).depth, -3.96)
    near(top(x, -4.01).h, 5.28)
    near(inside(x + 0.105, 3.96).depth, -4.04)
    assert.equal(inside(x, 3.96), undefined)
  }
})
