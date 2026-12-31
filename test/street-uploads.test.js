import assert from 'node:assert/strict'
import test from 'node:test'
import { BufferAttribute, BufferGeometry, Mesh, Vector3 } from 'three'
import { applySelection } from '../src/block.js'
import { shell } from '../src/shell.js'

const eye = new Vector3(0, 2, 0)

function surfaces() {
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(36), 3))
  g.setIndex(Array.from({ length: 12 }, (_, i) => i))
  const proxy = shell(new Mesh(g), 12)
  function show(...groups) {
    g.clearGroups()
    for (const [start, count] of groups) g.addGroup(start, count)
    proxy.update(eye)
  }
  show([0, 9])
  const draw = proxy.mesh.geometry
  // Three creates the full buffer before calling onUpload on the first draw.
  draw.index.onUploadCallback()
  return { g, draw, show }
}

test('only changed indices upload; shrinking and reusing an intact tail need no transfer', () => {
  const { g, draw, show } = surfaces()
  const index = draw.index
  g.index.array[4] = 0
  g.index.needsUpdate = true
  show([0, 9])
  assert.deepEqual(index.updateRanges, [{ start: 4, count: 1 }])
  index.onUploadCallback()
  const version = index.version
  draw.computeBoundingSphere()
  g.attributes.position.needsUpdate = true
  show([0, 9])
  assert.equal(draw.boundingSphere, null)
  show([0, 3])
  assert.equal(draw.drawRange.count, 3)
  show([0, 9])
  assert.equal(draw.drawRange.count, 9)
  assert.equal(index.version, version)
  assert.deepEqual(index.updateRanges, [])
})

test('pending uploads survive skipped draws, including changes past a temporary draw end', () => {
  const { draw, show } = surfaces()
  const index = draw.index
  show([0, 3], [6, 3])
  assert.deepEqual(index.updateRanges, [{ start: 3, count: 3 }])
  show()
  show([0, 3], [6, 6])
  assert.deepEqual(index.updateRanges, [{ start: 3, count: 6 }])
  show([0, 3])
  assert.deepEqual(index.updateRanges, [{ start: 3, count: 6 }])
  index.onUploadCallback()
  show([0, 3], [6, 6])
  assert.deepEqual(index.updateRanges, [])
  assert.deepEqual([...index.array.slice(0, 9)], [0, 1, 2, 6, 7, 8, 9, 10, 11])
})

test('partial study spans honor live masks and never simplify walls inside a model', () => {
  const g = new BufferGeometry(),
    vertices = [],
    indices = []
  // Seven identical distant back walls: surface, placeholder, four study quads, ordinary.
  for (let i = 0; i < 28; i += 4) {
    vertices.push(-10, -2, -500, 10, -2, -500, 10, 20, -500, -10, 20, -500)
    indices.push(i, i + 1, i + 2, i + 2, i + 3, i)
  }
  g.setAttribute('position', new BufferAttribute(new Float32Array(vertices), 3))
  g.setIndex(indices)
  g.userData.buildings = [0, -500, 6, 36, 42]
  g.userData.studies = [{ slot: 0, count: 6 }]
  g.addGroup(0, 15)
  g.addGroup(18, 6)
  g.addGroup(27, 15)
  const proxy = shell(new Mesh(g), 6)
  function visible() {
    proxy.update(eye)
    const { index, drawRange } = proxy.mesh.geometry
    return [...index.array.slice(0, drawRange.count)]
  }
  const base = [...indices.slice(0, 6), 0, 0, 0, 0, 0, 0]
  const study = [...base, ...indices.slice(12, 15), ...indices.slice(18, 24), ...indices.slice(27, 36)]
  applySelection(g, null)
  assert.deepEqual(visible(), study)
  applySelection(g, { x: 0, z: -500 }, new Map([[42, {}]]), true, null)
  assert.deepEqual(visible(), base)
  applySelection(g, null)
  assert.deepEqual(visible(), study)
})
