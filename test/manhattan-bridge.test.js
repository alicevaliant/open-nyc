import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  Raycaster,
  Vector3,
} from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { manhattanBridge } from '../src/manhattan-bridge.js'
import { indexSurface } from '../src/surfaces.js'

const batch = manhattanBridge(new Batch()).pack()
const { position, detail, index } = batch
const geometry = new BufferGeometry()
geometry.setAttribute('position', new BufferAttribute(position, 3))
geometry.setIndex(new BufferAttribute(index, 1))
const bridge = new Mesh(geometry, new MeshBasicMaterial({ side: DoubleSide }))

// Measure independently from the bundled pier polygons, not the modeled axis.
const tile = new URL('../public/harbor/14-4824-6160.gz', import.meta.url)
const layer = decode(gunzipSync(readFileSync(tile))).transportation
function pier(id) {
  const feature = [...features(layer)].find((f) => f.id === id)
  const [x, z, X, Z] = feature.bbox()
  return new Vector3((x + X) / 2, 0, (z + Z) / 2).multiplyScalar(TILE / feature.extent)
}
const west = pier(12553539972),
  east = pier(10166409442)
const along = east.clone().sub(west).normalize()
const across = new Vector3(-along.z, 0, along.x)
const middle = west.clone().lerp(east, 0.5)
const at = (s, b = 0) => middle.clone().addScaledVector(along, s).addScaledVector(across, b)

test('Manhattan Bridge is a finite, indexed detail batch with valid attributes', () => {
  const { tint, buildings } = batch
  assert.ok(index.length / 3 < 12000)
  assert.equal(index.length % 3, 0)
  assert.equal(buildings.length, 0)
  assert.equal(position.length, tint.length)
  assert.equal(position.length, detail.length)
  assert.ok(position.every(Number.isFinite))
  assert.ok(detail.every(Number.isFinite))
  assert.ok(index.every((i) => i * 3 + 2 < position.length))
  const vertex = (i) => new Vector3().fromArray(position, index[i] * 3)
  for (let i = 0; i < index.length; i += 3) {
    const a = vertex(i),
      b = vertex(i + 1),
      c = vertex(i + 2)
    assert.ok(b.sub(a).cross(c.sub(a)).lengthSq() > 1e-6, `collapsed triangle ${i / 3}`)
  }
})

test('four saddles per tower straddle an open arch directly over each surveyed pier', () => {
  for (const center of [west, east]) {
    function blocked(y, b, distance = 7) {
      const origin = center.clone().addScaledVector(along, -distance).addScaledVector(across, b)
      origin.y = y
      return new Raycaster(origin, along, 0, 2 * distance).intersectObject(bridge).length > 0
    }
    for (const b of [-15, -5.8, 5.8, 15]) {
      assert.ok(blocked(98, b, 3), `saddle ${b}`)
      assert.ok(blocked(103, b, 2), `globe ${b}`)
    }
    assert.equal(blocked(74, 0), false)
    assert.equal(blocked(94, 0), true)
    for (const b of [-10, 10]) assert.equal(blocked(48, b), false, 'upper traffic')
    assert.equal(blocked(42, 0), false, 'lower traffic')
    const high = []
    for (let i = 0; i < position.length; i += 3) {
      const p = new Vector3().fromArray(position, i).sub(center)
      if (p.y > 102 && Math.abs(p.dot(along)) < 40) high.push(p.dot(along))
    }
    assert.ok(Math.abs((Math.min(...high) + Math.max(...high)) / 2) < 0.6)
  }
})

test('four distinct suspension planes rise towards the saddles above the deck', () => {
  const surface = indexSurface(position, index)
  for (const s of [-120, 120]) {
    const height = (b) => {
      const { x, z } = at(s, b)
      return surface(x, z)
    }
    for (const b of [-15, -5.8, 5.8, 15]) assert.ok(height(b) > 60 && height(b) < 70)
    for (const b of [-10, 0, 10]) assert.ok(height(b) > 39 && height(b) < 50)
    for (const b of [-25, 25]) assert.equal(height(b), -Infinity, 'open river')
  }
})

test('continuous pavement from the suspended deck to lower and upper roadway termini', () => {
  // Sample only asphalt so that overhead arches don't mask gaps below.
  const pavement = index.filter((i) => detail[3 * i + 2] === -1)
  const road = indexSurface(position, pavement)
  // Primary ways 461792102 / 461792172 and 15789418622 / 461893052,
  // measured in 14/4824/{6159,6160}, including the Brooklyn split.
  for (const [end, lane] of [
    [-943, -12],
    [-943, 12],
    [-894, 0.9],
    [872, -2],
    [915, -13],
    [915, 9],
  ]) {
    const from = Math.abs(lane) > 5 ? Math.sign(lane) * 10.4 : 0
    let previous
    for (let d = 0; d < Math.abs(end); d++) {
      const { x, z } = at(Math.sign(end) * d, from + ((lane - from) * d) / Math.abs(end))
      const y = road(x, z)
      assert.ok(Number.isFinite(y), `gap at ${end}/${lane}, ${d} m`)
      if (d === 0) assert.ok(Math.abs(y - (from ? 49.6 : 42.6)) < 0.1)
      else assert.ok(Math.abs(y - previous) < 0.09, `stepped grade at ${end}/${lane}, ${d} m`)
      previous = y
    }
    assert.ok(previous > -1 && previous < -0.6, `street landing at ${end}/${lane}`)
  }
})

test('the shipping channel stays clear and both approaches stand on bents', () => {
  const up = new Vector3(0, 1, 0)
  const [hit] = new Raycaster(middle, up, 0, 50).intersectObject(bridge)
  assert.ok(Math.abs(hit.point.y - 41) < 0.05)
  for (const s of [-170, 0, 170]) {
    const start = at(s, -25)
    assert.equal(new Raycaster(start, across, 0, 50).intersectObject(bridge).length, 0)
  }
  for (const s of [-560, -638, 565, 640]) {
    const start = at(s, -20)
    start.y = 4
    const hits = new Raycaster(start, across, 0, 40).intersectObject(bridge)
    assert.ok(hits.some((hit) => hit.distance < 13))
    assert.ok(hits.some((hit) => hit.distance > 27))
  }
})

test('night lights use the luminous kind so they brighten after dark', () => {
  const kinds = new Set()
  for (let i = 0; i < detail.length; i += 3) kinds.add(detail[i + 2])
  assert.ok(kinds.has(9))
})
