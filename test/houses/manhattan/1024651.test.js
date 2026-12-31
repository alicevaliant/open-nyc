import test from 'node:test'
import assert from 'node:assert/strict'
import { assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { Batch } from '../../../src/tiles.js'
import { draw } from '../../../src/houses/manhattan/1024651.js'
import spec from '../../../surveys/1024651.json' with { type: 'json' }

const mesh = new Batch()
draw(mesh, spec)
const { position, index, detail } = mesh.pack()
const points = []
const [[a, b], [c, d]] = spec.ring
const length = Math.hypot(c - a, d - b), u = (c - a) / length, v = (d - b) / length
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a * TILE / 4096, z = position[i + 2] - b * TILE / 4096
  points.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, v * x - u * z))
}

const probe = meshProbe(points, index, detail)
const front = (x, h) => probe([x, h, -5], [0, 0, 1])
const top = (x, depth) => probe([x, 65, depth], [0, -1, 0])
const close = (a, b) => assert.ok(Math.abs(a - b) < 0.003, `${a} vs ${b}`)

test('208 West 41st Street: finite mesh, no zero-area faces, within budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length / 3 < 12000)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('West 41st Street: flat-topped pitched hall, higher west volume and conic cap', () => {
  close(top(10, 3).y, 14.16)
  close(top(10, 14).y, 17.8)
  close(top(18, 24).y, 14.16)
  assert.ok(top(10, 6).y > 16.68 && top(10, 6).y < 16.9)
  assert.ok(top(12, 20).y > 16.8 && top(12, 20).y < 17)
  close(top(25, 3).y, 22.83)
  close(top(29, 8).y, 25.7)
  assert.ok(top(24.3, 23.25).y > 33.7)
  assert.equal(top(17, 28), undefined)
  close(top(24, 28).y, 17.22)
})

test('41st Street entrance: four recessed bays, deep canopy and two openwork rail heights', () => {
  for (const x of [6.42, 10.3, 14.38, 18.19]) {
    close(front(x, 1.41).z, 0.215)
    assert.equal(front(x, 1.41).kind, 9.375)
    close(front(x, 3.72).z, -3.8)
    close(front(x, 5.49).z, -1.81)
    close(front(x, 9.8).z, -1.81)
    close(top(x, -3.4).y, 4.24)
    close(top(x, -1.4).y, 12.53)
  }
  close(front(14.32, 7.93).z, -1.03)
  close(front(4.51, 7.34).z, 0)
  assert.equal(top(10, -3.95), undefined)
  assert.equal(top(21, -1.4), undefined)
})

test('Night canopy: separate lamps along the edge, four returns and the pendants', () => {
  for (let i = 0; i < 40; i++) {
    const x = 5.3 + i * 0.373
    const lamp = front(x, 3.085)
    close(lamp.z, -3.78)
    assert.equal(lamp.kind, 9)
    if (i < 39) assert.notEqual(front(x + 0.18, 3.085)?.kind, 9)
  }
  for (const x of [5.26, 10.36, 14.94, 19.9]) {
    for (let i = 0; i < 11; i++) {
      const lamp = probe([x, 1.7, -0.21 - 0.33 * i], [0, 1, 0])
      close(lamp.y, 2.98)
      assert.equal(lamp.kind, 9)
    }
  }
  for (const x of [6.87, 10.62, 14.65]) assert.equal(front(x, 2.89).kind, 9)
  for (const x of [14.32, 18.02]) assert.equal(front(x, 7.93).kind, 9)
  assert.equal(front(10, 3.72).kind, 0)
})

test('Upper landing clears the stair but retains its street edge and brick backdrop', () => {
  const up = (x, y, out) => probe([x, y, -out], [0, 1, 0]).y
  for (let i = 0; i < 20; i++) {
    const x = 15.66 - (i + 0.5) * 0.244
    const tread = 4.34 + (i + 1) * 0.2165
    close(probe([x, tread + 0.1, -1.12], [0, -1, 0]).y, tread)
    assert.ok(up(x, tread + 0.01, 1.12) - tread > 2)
  }
  close(up(11.6, 7.5, 0.2), 8.43)
  close(up(11.6, 7.5, 1.57), 8.43)
  assert.equal(probe([12.4, 6.7, -0.22], [0, 0, 1]).kind, 0.125)
})

test('Pierced gallery upright has a through bore and staggered crossed straps', () => {
  const x = 9.0375
  close(front(x + 0.095, 6.34).z, -1.761)
  assert.ok(front(x + 0.047, 6.34).z > -1.6)
  close(probe([x, 6.34, -1.748], [1, 0, 0]).x - x, 0.079)
  close(front(x, 6.485).z, -1.736)
  close(probe([x, 6.485, -1.6], [0, 0, -1]).z, -1.72)
})
