import assert from 'node:assert/strict'
import test from 'node:test'
import { BufferAttribute, BufferGeometry, Mesh, Vector3 } from 'three'
import { shell } from '../src/shell.js'

function walls() {
  const g = new BufferGeometry()
  const p = [-10, -2, -500, 10, -2, -500, 10, 20, -500, -10, 20, -500]
  g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3))
  g.setIndex([0, 1, 2, 2, 3, 0, 0, 1, 2, 2, 3, 0])
  return g
}

test('wall classification survives group cuts but not source edits', () => {
  const g = walls(),
    proxy = shell(new Mesh(g)),
    eye = new Vector3(0, 2, 0)
  function show(...groups) {
    g.clearGroups()
    for (const [start, count] of groups) g.addGroup(start, count)
    proxy.update(eye)
    const { index, drawRange } = proxy.mesh.geometry
    return [...index.array.slice(drawRange.start, drawRange.start + drawRange.count)]
  }
  const pair = [0, 1, 2, 2, 3, 0]
  assert.deepEqual(show([1, 6]), [1, 2, 2, 3, 0, 0])
  assert.deepEqual(show([0, 12]), [])
  assert.deepEqual(show([0, 3], [3, 9]), pair)
  assert.deepEqual(show([0, 6]), [])
  eye.z = -480
  assert.deepEqual(show([0, 6]), pair)
  eye.z = 0
  assert.deepEqual(show([0, 6]), [])
  const position = g.attributes.position
  position.setY(0, 1)
  position.needsUpdate = true
  assert.deepEqual(show([0, 6]), pair)
  position.setY(0, -2)
  position.needsUpdate = true
  assert.deepEqual(show([0, 6]), [])
  g.index.array[3] = 0
  g.index.needsUpdate = true
  assert.deepEqual(show([0, 6]), [0, 1, 2, 0, 3, 0])
  g.index.array[3] = 2
  g.index.needsUpdate = true
  assert.deepEqual(show([0, 6]), [])
})

test('a retained pair does not skip a model mask at its second triangle', () => {
  const g = walls()
  g.userData.buildings = [0, -500, 0, 12, 42]
  g.userData.studies = [{ slot: 0, count: 3 }]
  g.userData.maskedModels = new Set([0])
  g.addGroup(0, 12)
  const proxy = shell(new Mesh(g))
  proxy.update(new Vector3(0, 2, -480))
  assert.equal(proxy.mesh.geometry.drawRange.count, 3)
})
