import test from 'node:test'
import assert from 'node:assert/strict'
import { setImmediate } from 'node:timers/promises'
import { aerial } from '../src/aerial.js'
import { paint } from '../src/paint.js'
import { TILE } from '../src/geo.js'

test('private imagery has no loader and binds only blank texels', () => {
  // Node has no document. A local-only viewer must not need a readback canvas.
  const images = aerial(() => assert.fail('private imagery invalidated the view'), true)
  assert.deepEqual(images.update(), { loading: false, failed: false })
  const { atlas, pages, photoLevels } = images.uniforms
  assert.equal(atlas.value.image.data.byteLength, 4)
  assert.equal(pages.value.image.data.byteLength, 16)
  assert.equal(photoLevels.value, 0)

  const { sky, material } = paint(images)
  assert.ok(sky.renderOrder > 0, 'sky should follow opaque geometry')
  assert.equal(sky.material.transparent, false)
  assert.equal(sky.material.depthWrite, false)
  assert.equal(sky.material.depthTest, true)
  assert.match(sky.material.vertexShader, /gl_Position.z=gl_Position.w/)
  assert.match(sky.material.fragmentShader, /bank\(/)
  assert.doesNotMatch(material.fragmentShader, /bank\(|coverageMap|mist\(|fullFogDistance/)
  sky.geometry.dispose()
  sky.material.dispose()
  material.dispose()

  atlas.value.dispose()
  pages.value.dispose()
})

test('imagery exposes populated levels and drops levels after eviction', async (t) => {
  const data = new Uint8ClampedArray(256 * 256 * 4)
  const bitmap = { close() {} }
  globalThis.document = {
    createElement: () => ({
      getContext: () => ({ clearRect() {}, drawImage() {}, getImageData: () => ({ data }) }),
    }),
  }
  globalThis.createImageBitmap = async () => bitmap
  globalThis.innerHeight = 900
  t.after(() => {
    delete globalThis.document
    delete globalThis.innerHeight
    delete globalThis.createImageBitmap
  })
  t.mock.method(globalThis, 'fetch', async () => ({ ok: true, blob: async () => ({}) }))

  const images = aerial(() => {})
  const { atlas, pages, photoLevels } = images.uniforms
  const camera = { fov: 44, aspect: 4 / 3 }
  const p = { x: 0, y: 500, z: 0, yaw: 0, pitch: 0.9 }
  assert.equal(photoLevels.value, 0)
  assert.equal(images.update(p, camera, false, false).loading, true)
  await setImmediate()
  assert.notEqual(photoLevels.value & ~1, 0, 'settled view loads refined tiles')

  // Each traveling view loads only coarse tiles. After more than one cache
  // of disjoint views, the refined levels can no longer be sampled.
  for (let i = 1; i <= 24; i++) {
    images.update({ ...p, x: i * TILE * 5 }, camera, false, true)
    await setImmediate()
  }
  assert.equal(photoLevels.value, 1)
  assert.equal(atlas.value.image.depth, 48)
  atlas.value.dispose()
  pages.value.dispose()
})
