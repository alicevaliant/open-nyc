import assert from 'node:assert/strict'
import test from 'node:test'
import { BufferAttribute, BufferGeometry, Mesh, Vector3 } from 'three'
import { shell } from '../src/shell.js'

test('a paving gap and a clipped tail leave the middle of a large shell in place', () => {
  const g = new BufferGeometry()
  const n = 48000
  g.setAttribute('position', new BufferAttribute(new Float32Array(n * 3), 3))
  g.setIndex(new BufferAttribute(Uint32Array.from({ length: n }, (_, i) => i), 1))
  const proxy = shell(new Mesh(g), 12000)
  const { drawRange, index } = proxy.mesh.geometry
  const eye = new Vector3(0, 2, 0)
  const uploaded = new Uint32Array(n)
  function show(skip, trim) {
    g.clearGroups()
    g.addGroup(0, 6)
    g.addGroup(6 + skip, n - 12 - skip - trim)
    g.addGroup(n - 6, 6)
    proxy.update(eye)
    assert.equal(drawRange.start, skip)
    assert.equal(drawRange.count, n - skip - trim)
  }
  function upload() {
    for (const { start, count } of index.updateRanges)
      uploaded.set(index.array.subarray(start, start + count), start)
    index.onUploadCallback()
    let cursor = drawRange.start
    for (const { start, count } of g.groups)
      for (let i = start; i < start + count; i++) assert.equal(uploaded[cursor++], g.index.array[i])
  }
  show(0, 0)
  upload()
  show(300, 90)
  assert.deepEqual(index.updateRanges, [
    { start: 300, count: 6 },
    { start: n - 96, count: 6 },
  ])
  // Skip the upload, shrink to nothing, then move the start again. Both
  // pending ends must survive, including the tail beyond the empty draw.
  g.clearGroups()
  proxy.update(eye)
  assert.equal(drawRange.count, 0)
  show(600, 90)
  upload()
  // A source edit inside a long aligned run invalidates the cached overlap.
  g.index.array[21000] = 4
  g.index.needsUpdate = true
  show(600, 90)
  assert.deepEqual(index.updateRanges, [{ start: 21000, count: 1 }])
  upload()
  show(0, 0)
  upload()
})
