import assert from 'node:assert/strict'
import test from 'node:test'
import { project } from '../src/geo.js'
import { loadRoof } from '../src/roofs.js'

const lon = -73.985656
const lat = 40.748441
const target = 1015862
const neighbor = 1083632

// Two triangles at different base elevations; the requested BIN comes second.
function geometry() {
  const data = new ArrayBuffer(8 + 36 * 6 + 16 * 2)
  new Uint32Array(data, 0, 2).set([6, 2])
  new Float32Array(data, 8, 18).set([
    0, 0, 7, 0.0001, 0, 7, 0, 0, 16, 0, 0, -2, 0.0001, 0.0001, -2, 0, 0, 18,
  ])
  new Uint32Array(data, data.byteLength - 16).set([0, 0, 1, 1])
  return data
}

function scene(t, signal, data = geometry()) {
  const obb = { center: [lon, lat, 26], halfSize: [20, 20, 20], quaternion: [0, 0, 0, 1] }
  const leaf = (resource) => ({ obb, mesh: { attribute: { resource }, geometry: { resource } } })
  const paths = []
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(options.signal, signal)
    const path = url.split('/layers/0/')[1]
    paths.push(path)
    switch (path) {
      case 'nodes/root?f=json':
        return Response.json({ children: [{ id: '63', obb }] })
      case 'nodepages/1?f=json':
        return Response.json({ nodes: [{ obb, children: [65, 66] }, leaf(64), leaf(65)] })
      case 'nodes/64/attributes/f_1/0':
        return new Response(new Int32Array([1, neighbor]))
      case 'nodes/65/attributes/f_1/0':
        return new Response(new Int32Array([2, neighbor, target]))
      case 'nodes/65/geometries/0':
        return new Response(data)
      default:
        assert.fail(`Unexpected request: ${path}`)
    }
  })
  return paths
}

test('overlapping leaf boxes use exact BIN, one geometry request, and independent ground levels', async (t) => {
  const { signal } = new AbortController()
  const paths = scene(t, signal)
  const { height, positions, neighbors } = await loadRoof(lon, lat, target, signal)
  assert.equal(paths.length, 5)
  const start = project(lon, lat)
  const end = project(lon + 0.0001, lat + 0.0001)
  assert.deepEqual(
    positions,
    Float32Array.of(start.x, 0, start.z, end.x, 0, end.z, start.x, 20, start.z),
  )
  assert.equal(height, 20)
  assert.deepEqual([...neighbors.keys()], [neighbor])
  assert.equal(neighbors.get(neighbor).height, 9)
  assert.equal(neighbors.get(neighbor).positions[1], 0)
})

test('a placeholder or missing BIN never triggers a geometry download', async (t) => {
  const paths = scene(t)
  assert.equal(await loadRoof(lon, lat, 1000000), null)
  assert.equal(paths.length, 0)
  assert.equal(await loadRoof(lon, lat, 1234567), null)
  assert.equal(paths.length, 4)
})

test('cancelled lookup does not start more requests', async (t) => {
  const signal = AbortSignal.abort()
  const paths = scene(t, signal)
  await assert.rejects(loadRoof(lon, lat, target, signal), { name: 'AbortError' })
  assert.equal(paths.length, 0)
})

test('reject out-of-bounds face ranges before allocating arrays', async (t) => {
  const buffer = geometry()
  new Uint32Array(buffer, buffer.byteLength - 4)[0] = 9999999
  scene(t, undefined, buffer)
  await assert.rejects(loadRoof(lon, lat, target), /face range/)
})
