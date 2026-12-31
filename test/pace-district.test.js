import assert from 'node:assert/strict'
import test from 'node:test'
import { BufferGeometry, Float32BufferAttribute, Mesh, PerspectiveCamera, Vector3 } from 'three'
import { cameraFrustum, districts } from '../src/culling.js'

function fixture(ranges) {
  const g = new BufferGeometry()
  const positions = []
  for (const x of [-20, 0, 20]) positions.push(x, 0, 0, x, 0, 1, x, 1, 0)
  g.setAttribute('position', new Float32BufferAttribute(positions, 3))
  g.setIndex([0, 1, 2, 3, 4, 5, 6, 7, 8])
  const object = new Mesh(g)
  districts(object, ranges, 3)
  return { g, ...object.userData }
}

test('batch plane rejection matches per-box tests, including unpartitioned ends', () => {
  const camera = new PerspectiveCamera(60, 1.5, 0.14, 1000)
  const view = cameraFrustum()
  for (const ranges of [[0, 3, 6, 9], [3, 6]]) {
    const { g, cull } = fixture(ranges)
    function draw(frustum) {
      const seen = []
      cull(frustum, { hidden: (box) => seen.push(box.min.x) === 2 })
      return [seen, g.groups.map(({ start, count }) => [start, count])]
    }
    for (const z of [5, 50]) {
      camera.position.z = z
      for (let i = 0; i < 16; i++) {
        camera.rotation.y = (i * Math.PI) / 8
        const frustum = view(camera)
        const reference = { intersectsBox: (box) => frustum.intersectsBox(box) }
        assert.deepEqual(draw(frustum), draw(reference))
      }
    }
  }
})

test('blocker pruning retains the rounded reach boundary and refreshes after a lift', () => {
  const { g, blockers } = fixture([3, 6, 9])
  const eye = new Vector3(-165, 0, -(2 ** -19))
  // Squared distance exceeds 165² but the distance rounds to exactly 165.
  function nearby() {
    const hits = []
    blockers({ reach: 165, add: (_, start) => hits.push(start) }, eye)
    return hits
  }
  g.translate(0, 30, 0)
  assert.deepEqual(nearby(), [])
  g.translate(0, -30, 0)
  assert.deepEqual(nearby(), [3])
})
