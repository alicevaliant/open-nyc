import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { Batch, features } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/3043654.json' with { type: 'json' }

const tile = loadHouseTile(spec.tile.join('-'))
const select = studiesFor(spec.tile.join(','))
const batch = new Batch()
let matches = 0
for (const feature of features(tile.building)) {
  if (feature.id !== spec.feature) continue
  for (const ring of feature.loadGeometry()) {
    const draw = select(feature, [ring], spec.bin)
    if (!draw) continue
    assert.equal(select(feature, [ring], 0), undefined)
    draw(batch)
    matches++
  }
}
const { index, position, detail } = batch.pack()
const [[x, z], [r, s]] = spec.ring
const length = Math.hypot(r - x, s - z), u = (r - x) / length, v = (s - z) / length
const vertices = []
for (let i = 0; i < position.length; i += 3) {
  const dx = position[i] - x * TILE / 4096, dz = position[i + 2] - z * TILE / 4096
  vertices.push(new Vector3(dx * u + dz * v, position[i + 1] + 0.68, dz * u - dx * v))
}

test('3043654: unique tile match, sound triangles within the individual budget', () => {
  assert.equal(matches, 1)
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(vertices, index, 1e-9, 'collapsed triangle')
})

const hit = meshProbe(vertices, index, detail, (p, kind) => ({ y: p.y, out: p.z, kind }))
const top = (x, d) => hit([x, 50, -d], [0, -1, 0]).y
const front = (x, y) => hit([x, y, 7], [0, 0, -1])
function near(actual, expected, eps = 0.01) {
  assert.ok(Math.abs(actual - expected) < eps, `${actual} vs ${expected}`)
}

test('Lafayette: belfry, turret, nave pitch, stairs and carved openings', () => {
  near(top(-2.78,1.21),33.88)
  near(top(11.58,2.06),17.28)
  near(top(4.47,13),20,0.05)
  near(top(1,13),16.55,0.13)
  near(top(4.4,-1.45),1.98)
  near(front(4.83,4.2).out,-0.65)
  assert.equal(front(7.52,11.24).kind,9.375)
  assert.equal(front(4.62,10.26).kind,9.375)
})

test('Lafayette: the two visible stair sills rise around the first fold', () => {
  // Probe each wall along its own normal. The front bay is off-centre.
  const a = spec.ring[1], b = spec.ring[2]
  const w = length * TILE / 4096, dx = b[0] - a[0], dz = b[1] - a[1]
  const span = Math.hypot(dx,dz), c = (dx*u + dz*v)/span, t = (dz*u - dx*v)/span
  function corner(y) {
    const x = span * TILE / 8192
    const p = hit([w + c*x - t,y,t*x + c], [t,0,-c])
    return (p.out - t*x)/c
  }
  near(front(12,4.27).out,0.19)
  near(front(12,4.6).out,0.025)
  near(corner(4.6),0)
  near(corner(5.09),0.19)
  near(corner(5.4),0.025)
  near(front(12,8.11).out,0.19)
  near(corner(8.11),0.19)
  near(front(12,9.65).out,0.025)
  near(front(11.4,9.65).out,0.135)
  near(corner(9.65),0.025)
})

test('Lafayette: eight recessed panes around the central eye, not one sheet of glass', () => {
  near(front(4.6,14.25).out,0.065)
  near(front(4.6,14.76).out,0.175)
  for (let i = 0; i < 8; i++) {
    const a = (i + 0.5)*Math.PI/4, x = 4.6 + 0.95*Math.cos(a), y = 14.25 + 0.95*Math.sin(a)
    near(front(x,y).out,0.065)
    near(front(x+0.33,y).out,0.175)
  }
  near(front(4.6,12.65).out,0.018)
})
