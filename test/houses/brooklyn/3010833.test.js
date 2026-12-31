import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, assertTriangleAreas, meshProbe, outwardPoints } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { Batch, features } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/3010833.json' with { type: 'json' }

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
const [[x, z], , [r, s]] = spec.ring
const length = Math.hypot(r - x, s - z), u = (r - x) / length, v = (s - z) / length
const vertices = []
for (let i = 0; i < position.length; i += 3) {
  const dx = position[i] - x * TILE / 4096, dz = position[i + 2] - z * TILE / 4096
  vertices.push(new Vector3(dx * u + dz * v, position[i + 1] + 0.68, dz * u - dx * v))
}

test('3010833: unique tile match, sound triangles within the individual budget', () => {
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

test('42nd Street: rising roofs, set-back doors, returned cornice and open portico', () => {
  near(top(6.53,25),22.49,0.05)
  near(top(2.6,25),20.85,0.1)
  near(top(7,7),16.77,0.09)
  near(top(7,2.2),11.21)
  near(top(7,15.2),19.44)
  for (const x of [1.27,2.49,5.19,8.6,11.27,12.56]) near(front(x,5.13).out,-0.245,0.018)
  assert.ok(front(4,4.19).out < -2.1)
  near(top(6.5,-1),1.657)
  near(front(6.85,10.71).out,0.056,0.04)
  assert.equal(front(6.41,4.15).kind,9.375)
  assert.equal(front(15.2,4.15).kind,9.375)
})

function wallHit(i) {
  const points = outwardPoints(position,[spec.ring[i],spec.ring[i+1]])
  const probe = meshProbe(points,index,detail)
  return (x,y) => probe([x,y,1],[0,0,-1])
}

test('42nd Street wing: three lights across, meeting rails and a shallow lower transom', () => {
  const wing = wallHit(3)
  for (const y of [4.15,5.94,8.32]) {
    for (const x of [1.18,1.58,1.98]) {
      assert.equal(wing(x,y).kind,9.375)
      near(wing(x,y).z,-0.18)
    }
    for (const x of [1.38,1.78]) assert.equal(wing(x,y).kind,0)
  }
  for (const y of [4.6,5.71,8.55]) assert.equal(wing(1.58,y).kind,0)
  near(wing(0.9,4.15).z,0.082)
  near(wing(0.7,4.15).z,0)
})

test('Fourth Avenue: the middle pair retains its projecting divider in both tiers', () => {
  const avenue = wallHit(4)
  for (const y of [4.15,8.1]) {
    near(avenue(7,y).z,0.1)
    for (const x of [3.85,6.74,7.26,10.1]) {
      assert.equal(avenue(x,y).kind,9.375)
      near(avenue(x,y).z,-0.18)
    }
  }
})
