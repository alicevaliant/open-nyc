import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, BufferAttribute, BufferGeometry, Mesh, PerspectiveCamera, Vector3 } from 'three'
import { streetShadows } from '../src/occlusion.js'
import { shell } from '../src/shell.js'
import { districts } from '../src/culling.js'
import { applySelection } from '../src/block.js'

function walls(...spans) {
  const vertices = [],
    indices = []
  for (const [x, X, z, base = -2, top = 22] of spans) {
    const i = vertices.length / 3
    vertices.push(x, base, z, X, base, z, X, top, z, x, top, z)
    indices.push(i, i + 1, i + 2, i + 2, i + 3, i)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(vertices), 3))
  g.setIndex(indices)
  return new Mesh(g)
}
function blocked(source) {
  const camera = new PerspectiveCamera(60, 1.5, 0.25, 10000)
  camera.position.set(0, 2, 0)
  const shadows = streetShadows(camera)
  shadows.add(source.geometry, 0, source.geometry.index.count)
  shadows.merge()
  return (z, top = 45, x = 0) =>
    shadows.hidden(new Box3(new Vector3(x - 5, -2, z - 5), new Vector3(x + 5, top, z + 5)))
}

test('only fully occluded districts disappear; nearby walls, rooflines and street gaps survive', () => {
  const hidden = blocked(walls([-10, 0, -20], [0, 10, -20]))
  assert.equal(hidden(-500), true)
  assert.equal(hidden(-500, 400), false)
  assert.equal(hidden(-500, 45, 250), false)
  assert.equal(hidden(-100), false)
  assert.equal(hidden(500), false)
  for (const parts of [
    [
      [-10, -0.01, -20],
      [0.01, 10, -20],
    ],
    [[-10, 10, -20, 1]],
    [[-10, 10, -0.1]],
    [[-10, 10, -180]],
  ]) {
    assert.equal(blocked(walls(...parts))(-500), false)
  }
  const high = new PerspectiveCamera()
  high.position.y = 550
  assert.equal(streetShadows(high), null)
})

test('a masked wall cannot occlude, and a resting camera sees the restored shell without a new buffer', () => {
  const source = walls([-10, 10, -20]),
    g = source.geometry
  g.userData.buildings = [0, -20, 0, 6, 1000001]
  const proxy = shell(source, 0),
    draw = proxy.mesh.geometry,
    eye = new Vector3(0, 2, 0)
  districts(source, [0, 6])
  source.userData.cull({ intersectsBox: () => true })
  const index = draw.index
  const original = g.index.array.slice()
  proxy.update(eye)
  const version = index.version
  proxy.update(eye)
  assert.equal(index.version, version)
  assert.equal(blocked(source)(-500), true)
  applySelection(g, { x: 0, z: 0 }, new Map([[1000001, {}]]))
  proxy.update(eye)
  assert.equal(blocked(source)(-500), false)
  assert.ok(index.array.every((i) => i === 0))
  applySelection(g, null)
  proxy.update(eye)
  assert.equal(index, draw.index)
  assert.deepEqual(index.array, original)
  assert.equal(blocked(source)(-500), true)
})

test('split groups keep distant survey faces in index order and respect live masks', () => {
  const back = [-10, 10, -500],
    front = [10, -10, -500]
  // Surface, empty buffer study, three base/model pairs, two ordinary walls.
  const source = walls(back, front, front, back, front, back, front, back, back, front)
  const g = source.geometry,
    original = g.index.array.slice()
  // Registry slots stay in source order when partition sorts the index.
  g.userData.buildings = [
    0, -500, 36, 48, 1000001,
    0, -500, 6, 12, 1000002,
    0, -500, 24, 36, 1000003,
    0, -500, 12, 24, 1000004,
    0, -500, 48, 60, 1000005,
  ]
  g.userData.studies = [0, 5, 10, 15].map((slot) => ({ slot, count: 6 }))
  const proxy = shell(source, 6),
    draw = proxy.mesh.geometry,
    eye = new Vector3(0, 2, 0)
  g.addGroup(0, 24, 0)
  g.addGroup(36, 24, 0) // Middle study culled.
  function check(count, ...quads) {
    const masked = g.index.array.slice()
    proxy.update(eye)
    assert.deepEqual(g.index.array, masked)
    // Ignore the zeroed triangles, not vertex zero on the surface.
    const visible = [],
      idx = draw.index.array
    assert.equal(draw.drawRange.count, count)
    for (let i = 0; i < draw.drawRange.count; i += 3)
      if (idx[i] || idx[i + 1] || idx[i + 2]) visible.push(idx[i], idx[i + 1], idx[i + 2])
    assert.deepEqual(visible, quads.flatMap((q) => [...original.slice(q * 6, q * 6 + 6)]))
  }
  applySelection(g, null, null, true)
  check(42, 0, 3, 7, 9)
  applySelection(g, null, null, false)
  check(30, 0, 1, 2, 6, 9)
  applySelection(g, { x: 0, z: -500 }, new Map([[1000001, {}]]), true, null)
  check(36, 0, 3, 9)
  applySelection(g, null)
  check(42, 0, 3, 7, 9)
  g.clearGroups()
  g.addGroup(0, 60, 0)
  check(54, 0, 3, 5, 7, 9)
})

test('distant shells retain front and elevated faces, then recover every face for a close pass', () => {
  const source = walls([-10, 10, -500], [10, -10, -480], [-10, 10, -500, 15, 50])
  const g = source.geometry,
    original = g.index.array.slice()
  const proxy = shell(source, 0),
    draw = proxy.mesh.geometry
  g.addGroup(0, 18, 0)
  proxy.update(new Vector3(0, 2, 0))
  assert.equal(draw.drawRange.count, 12)
  assert.deepEqual(draw.index.array.slice(0, 12), original.slice(6))
  g.clearGroups()
  proxy.update(new Vector3(0, 2, 0))
  assert.equal(draw.drawRange.count, 0)
  g.addGroup(0, 18, 0)
  proxy.update(new Vector3(0, 2, -470))
  assert.equal(draw.drawRange.count, 18)
  assert.deepEqual(draw.index.array, original)
  assert.deepEqual(g.index.array, original)
  assert.equal(draw.attributes.position, g.attributes.position)
})
