import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { TILE, unlisted } from '../../../src/geo.js'
import { Batch, features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1076680.json' with { type: 'json' }

function packed(site) {
  const key = site.tile.join(',')
  const tile = loadHouseTile(site.tile.join('-'))
  const part = [...features(tile.building)].find((f) => f.id === site.feature)
  const match = studiesFor(key)
  const rings = part.loadGeometry().filter((r) => match(part, [r], site.bin))
  assert.equal(rings.length, 1)
  assert.equal(match(part, rings, 0), undefined)
  assert.equal(match(part, [rings[0].slice(1)], site.bin), undefined)
  const mesh = new Batch()
  match(part, rings, site.bin)(mesh)
  return mesh.pack()
}

const { position, index, detail } = packed(spec)
const [a, b] = spec.ring
const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096
  const z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3(x, position[i + 1] + 0.68, z).applyAxisAngle(new Vector3(0, 1, 0), angle))
}

const probe = meshProbe(points, index, detail)
const top = (x, depth) => probe([x, 170, -depth], [0, -1, 0]).y
const close = (a, b) => assert.ok(Math.abs(a - b) < 0.006, `${a} vs ${b}`)

test('1076680: exact dispatch, packed mesh and walk clearance', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  const stop = unlisted.find((p) => p.walk === 'bin-1076680')
  assert.equal(indexSurface(position, index)(stop.x, stop.z, -2), -2)
  assertTriangleAreas(points, index, 1e-7, 'triangle')
})

test('1076680: podium, west setback, mechanical screen and cantilever', () => {
  assert.equal(packed(spec.clip).index.length, 0)
  close(top(22, 7), 5.77)
  close(top(29, 15), 33)
  close(top(25, 29), 38.4)
  close(top(59, 5), 13.56)
  close(top(60, 25), 26.35)
  const west = (x) => probe([x, 22, 1], [0, 0, -1])
  close(west(58.25).z, -11.54)
  close(west(57.62).z, -12.25)
  const south = (y) => probe([72, y, -22], [-1, 0, 0])
  close(south(25.8).x, 62.05)
  close(south(24.5).x, 61.48)
  assert.ok(south(24.5).kind > 9.125)
})

test('1076680: terrace clerestory and the opening below the sculpture shelf', () => {
  const west = (x, y) => probe([x, y, 1], [0, 0, -1])
  close(west(39, 4).z, 0.3) // pier at the left end of the glazing
  const pane = west(40.5, 4)
  assert.ok(pane.kind > 9.125)
  close(pane.z, 0.11)
  close(west(41.5, 4).z, 0.2)
  close(west(40.61, 8).z, -11.54) // tower blade visible through the recess
  close(west(40.61, 10.5).z, -3.88)
  close(top(40.61, 6), 10.92)
  close(top(50, 0), 6.87)
  const side = (depth) => probe([72, 8.25, -depth], [-1, 0, 0])
  close(side(13.65).x - side(13).x, 0.44) // outboard upright against the glass
})

test('1076680: fin tips, louver and reading bay corners in the October image', () => {
  const [cx, cd, ch, yaw, pitch, focal, roll] = spec.fit.camera
  const projected = points.map((pt) => {
    const x = pt.x - cx, d = -pt.z - cd, h = pt.y - ch
    const u = x * Math.cos(yaw) + d * Math.sin(yaw)
    const r = d * Math.cos(yaw) - x * Math.sin(yaw)
    const v = r * Math.sin(pitch) - h * Math.cos(pitch)
    const f = focal / (r * Math.cos(pitch) + h * Math.sin(pitch))
    return [400 + f * (u * Math.cos(roll) - v * Math.sin(roll)),
      300 + f * (u * Math.sin(roll) + v * Math.cos(roll))]
  })
  const terrace = [
    [37.6, 3.88, 10.92, 72, 379], // shelf lip
    [47.6, -0.27, 6.87, 90, 421], // parapet by the clerestory
  ]
  for (const [x, depth, height, u, v] of [...spec.fit.controls, ...terrace]) {
    const i = points.findIndex((pt) => Math.hypot(pt.x - x, pt.z + depth, pt.y - height) < 0.02)
    assert.ok(i >= 0, `missing control near ${u},${v}`)
    assert.ok(Math.hypot(projected[i][0] - u, projected[i][1] - v) < 6, `projection near ${u},${v}`)
  }
})
