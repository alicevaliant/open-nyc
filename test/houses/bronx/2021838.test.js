import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { Batch, features } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/2021838.json' with { type: 'json' }

const batch = new Batch()
const select = studiesFor(spec.tile.join(','))
const { building } = loadHouseTile(spec.tile.join('-'))
let matches = 0
for (const f of features(building)) {
  if (f.id !== spec.feature) continue
  for (const ring of f.loadGeometry()) {
    const draw = select(f, [ring], 2021838)
    if (!draw) continue
    assert.equal(select(f, [ring], 0), undefined)
    draw(batch)
    matches++
  }
}
const { position, detail, index } = batch.pack()
const [a, b] = spec.ring
const dx = b[0] - a[0], dz = b[1] - a[1], w = Math.hypot(dx, dz)
const vertices = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  vertices.push(new Vector3((dx * x + dz * z) / w, position[i + 1] + 0.68, (dz * x - dx * z) / w))
}

function hit(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let result, nearest = Infinity
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(vertices[a], vertices[b], vertices[c], false, p)) continue
    const distance = ray.origin.distanceTo(p)
    if (distance >= nearest) continue
    nearest = distance
    result = { x: p.x, d: p.z, y: p.y, kind: detail[a * 3 + 2] }
  }
  return result
}
const top = (x, d) => hit([x, 25, d], [0, -1, 0])
const front = (x, y) => hit([x, y, -6], [0, 0, 1])
function near(value, target) {
  assert.ok(Math.abs(value - target) < 0.004, `${value} vs ${target}`)
}

test('2021838 matches only its exact shell in the shared map feature', () => {
  assert.equal(matches, 1)
  assert.ok(index.length > 0 && index.length < 4000 * 3)
  assert.ok(position.every(Number.isFinite))
})

test('Soundview: three different ridges, a dropped center strip and three high patches', () => {
  for (const [x, d, h] of [[9, 13.381, 4.7], [23, 11.849, 4.094], [31, 9.713, 4.411]]) {
    const peak = top(x, d)
    near(peak.y, h)
    assert.equal(peak.kind, 5)
    for (const side of [-1, 1]) assert.ok(top(x, d + 5 * side).y < h - 0.2)
  }
  near(top(4.2, 17).y, 5.43)
  near(top(15, 17).y, 5.49)
  near(top(28, 14).y, 6.14)
  assert.equal(top(31, 21), undefined)
  assert.equal(top(16, 27.5), undefined)
})

test('the avenue cuts into a clear paved court with recessed glass behind both grilles', () => {
  near(top(23, 1).y, 0.193)
  near(top(23, 3).y, 0.284)
  assert.ok(top(21, 2).y > 0.9)
  for (const x of [21.5, 24.5]) assert.ok(front(x, 1.142).d < 0.3)
  const glass = front(23.25, 1.9)
  assert.ok(glass.d > 4.45 && glass.d < 4.58 && glass.kind > 9.2)
  const side = hit([22.5, 2, 2.71], [-1, 0, 0])
  assert.ok(side.kind > 9.3)
})

test('Soundview court: two screened recesses and vents behind the open ironwork', () => {
  const side = (d, y) => hit([22.5, y, d], [-1, 0, 0])
  for (const d of [0.86, 2.71]) {
    const glass = side(d, 2)
    assert.ok(glass.kind > 9.3)
    const screen = side(d, 2.04)
    near(screen.x - glass.x, 0.083)
    const vent = d + 0.914
    near(side(vent, 2.4).x - side(vent, 2).x, 0.146)
  }
  // Two thin rods with a clear view between them to the back wall.
  assert.ok(front(20.81, 2).d < 0.05)
  assert.ok(front(20.87, 2).d > 4)
  assert.ok(front(20.945, 2).d < 0.05)
})

test('right-hand book return, flag and raised metal ribs stand off the fitted stone face', () => {
  near(top(26.13, -0.4).y, 1.482)
  near(top(27.674, -1.31).y, 5.268)
  near(top(31, 0.35).y, 4.49)
  near(top(15, 0.13).y, 4.79)
  for (const x of [28.876, 29.367, 29.857]) {
    const rib = front(x, 3.87)
    assert.ok(front(x + 0.19, 3.87).d - rib.d > 0.05)
  }
})
