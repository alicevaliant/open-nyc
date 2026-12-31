import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { classifyRings } from '@mapbox/vector-tile'
import { TILE } from '../../../src/geo.js'
import { Batch, features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1000809.json' with { type: 'json' }

function build(tile, id) {
  const layer = loadHouseTile(tile.join('-')).building
  const f = [...features(layer)].find(f => f.id === id)
  const match = studiesFor(tile.join(','))
  const groups = classifyRings(f.loadGeometry()).filter(g => match(f, g, spec.bin))
  assert.equal(groups.length, 1)
  assert.equal(match(f, groups[0], 0), undefined)
  const batch = new Batch()
  match(f, groups[0], spec.bin)(batch)
  return batch.pack()
}
const { position, index, detail } = build(spec.tile, spec.feature)
const [a, b] = spec.ring
const theta = Math.atan2(b[1] - a[1], b[0] - a[0])
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3(x, position[i + 1] + .68, z).applyAxisAngle(new Vector3(0, 1, 0), theta))
}
function hit(x, y, z, dx, dy, dz) {
  const ray = new Ray(new Vector3(x, y, z), new Vector3(dx, dy, dz)), point = new Vector3()
  let distance = Infinity, nearest
  for (let i = 0; i < index.length; i += 3) {
    if (!ray.intersectTriangle(points[index[i]], points[index[i + 1]], points[index[i + 2]], false, point)) continue
    const d = point.distanceTo(ray.origin)
    if (d < distance) {
      distance = d
      nearest = { y: point.y, z: point.z, kind: detail[3 * index[i] + 2] }
    }
  }
  return nearest
}
const front = (x, y) => hit(x, y, 4, 0, 0, -1)
const roof = (x, d) => hit(x, 120, -d, 0, -1, 0).y
const near = (v, t) => assert.ok(Math.abs(v - t) < .01, `${v} vs ${t}`)

test('65 Broadway: open court in the H shell, separate bridge, infill and mechanical roofs', () => {
  assert.ok(index.length > 0 && index.length <= 36000 && position.every(Number.isFinite))
  for (const x of [4, 20]) near(roof(x, 6), 77.68)
  assert.equal(hit(13, 120, -1, 0, -1, 0), undefined)
  assert.equal(hit(13, 120, -60, 0, -1, 0), undefined)
  near(front(13, 26).z, -17.62)
  near(roof(13, 30), 77.68)
  const { tile, bin } = spec
  const layer = loadHouseTile(tile.join('-'))
  const other = new Set([3752030670, 3752030620, 3752030610, 3752030652])
  for (const f of features(layer.building)) if (other.delete(f.id)) {
    for (const g of classifyRings(f.loadGeometry())) assert.equal(studiesFor(tile.join(','))(f, g, bin), undefined)
  }
  assert.equal(other.size, 0)
})

test('65 Broadway: recessed glass in both stacks and deeper attic lights', () => {
  for (const x of [2.08, 4.76, 5.44, 7.96, 18.68, 20.45, 21.33, 23.1]) {
    for (let i = 0; i < 16; i++) assert.equal(front(x, 19 + i * 3.1875).kind, 9.375)
  }
  near(front(2.08, 19).z, -.258)
  near(front(1.8, 72).z, -.548)
  near(front(.28, 29).z, .29)
  near(front(4, 77.4).z, .72)
})

test('65 Broadway: three triplets across the mezzanine, with a split middle light in each', () => {
  // The common course spans the two wings at a slight angle to the first.
  const end = spec.ring[5]
  const turn = Math.atan2(end[1] - a[1], end[0] - a[0]) - theta
  const u = Math.cos(turn), v = Math.sin(turn)
  function across(x, y) {
    const p = hit(x * u - 4 * v, y, x * v + 4 * u, v, 0, -u)
    return { kind: p.kind, depth: (p.z - x * v) / u }
  }
  for (const centre of [4.4, 12, 19.6]) {
    for (const dx of [-2.2, -.35, .35, 2.2]) {
      const pane = across(centre + dx, 15.2)
      assert.equal(pane.kind, 9.375)
      near(pane.depth, .062)
    }
    near(across(centre, 15.2).depth, .17)
    near(across(centre + 1.2, 15.2).depth, .32)
    near(across(centre, 14.1).depth, .79)
  }
  near(front(13, 10).z, -17.62) // Arcade below still belongs to the map infill.
})
