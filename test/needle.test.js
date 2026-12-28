import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { rad } from '../src/geo.js'
import { needle, needleClearing } from '../src/needle.js'
import { readPark } from '../src/relief.js'
import { indexSurface } from '../src/surfaces.js'
import { landing, stride } from '../src/walk.js'

const { ground, trees } = readPark(
  gunzipSync(readFileSync(new URL('../public/central-park.gz', import.meta.url))),
)
const { position, index, tint, detail, walkIndex } = needle(ground)
const collision = indexSurface(position, walkIndex)
const surface = (x, z) => collision(x, z, ground(x, z))

// Centroids of the monument POIs in the installed vector tiles.
const sites = [
  {
    name: 'Needle',
    x: 3249.178,
    z: -7314.384,
    top: 23.63,
    plinth: 2.6,
    approach: [3265.06, -7312.71, 276, -27, 28.54],
    stop: 1.96, // through the low rails and up the steps to the plinth
  },
  {
    name: 'Hamilton',
    x: 3318.425,
    z: -7470.077,
    top: 4.7,
    plinth: 2.39,
    approach: [3324.62, -7466.5, 300, -9, 31.85],
    stop: 1.21,
  },
]

test('both monuments fit the near-detail budget and contain no collapsed triangles', () => {
  assert.ok(position.every(Number.isFinite))
  assert.ok(detail.every(Number.isFinite))
  assert.equal(detail.length, position.length)
  assert.equal(tint.length, position.length)
  assert.ok(index.length < 28000 * 3)
  assert.ok(walkIndex instanceof Uint32Array)
  assert.ok(walkIndex.length < index.length)
  assert.deepEqual(walkIndex, index.subarray(0, walkIndex.length))
  for (let i = 0; i < index.length; i += 3) {
    const a = 3 * index[i],
      b = 3 * index[i + 1],
      c = 3 * index[i + 2]
    const u = position[b] - position[a],
      v = position[b + 1] - position[a + 1],
      w = position[b + 2] - position[a + 2]
    const p = position[c] - position[a],
      q = position[c + 1] - position[a + 1],
      r = position[c + 2] - position[a + 2]
    assert.ok(Math.hypot(u * q - v * p, w * p - u * r, v * r - w * q) > 1e-8)
  }
})

test('only the misclassified peak of the monolith is removed', () => {
  const cut = trees.filter((t) => needleClearing(t.x, t.z))
  assert.equal(cut.length, 1)
  assert.ok(Math.abs(cut[0].height - sites[0].top) < 0.6)
})

for (const { name, x, z, top, plinth, approach, stop } of sites) {
  test(`${name}: sculpture rises from the mapped point, only the base blocks walking`, () => {
    let high = -Infinity
    for (let i = 0; i < position.length; i += 3)
      if (Math.hypot(position[i] - x, position[i + 2] - z) < 0.3) high = Math.max(high, position[i + 1])
    assert.ok(Math.abs(high - ground(x, z) - top) < 0.035)
    assert.ok(Math.abs(surface(x, z) - ground(x, z) - plinth) < 0.01)
  })
  test(`${name}: walk from the surveyed approach to the plinth`, () => {
    const [a, b, yaw, pitch, deck] = approach
    const eye = landing(
      [],
      { x: a, z: b, streetView: { entry: true, yaw: yaw * rad, pitch: pitch * rad, deck } },
      surface,
    )
    assert.ok(eye)
    assert.ok(Math.abs(eye.y - 1.68 - deck) < 0.01)
    for (let i = 0; i < 18; i++) stride(eye, surface, 1, 0, 1)
    assert.ok(Math.abs(Math.hypot(eye.x - x, eye.z - z) - stop) < 0.32)
  })
}
