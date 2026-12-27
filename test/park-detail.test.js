import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { parkFixtures } from '../src/park-fixtures.js'
import { parkLandmarks } from '../src/park-landmarks.js'
import { readPark } from '../src/relief.js'
import { Batch } from '../src/tiles.js'

const url = new URL('../public/central-park.gz', import.meta.url)
const { ground } = readPark(gunzipSync(readFileSync(url)))

for (const [build, triangles, kibibytes] of [
  [parkLandmarks, 9_000, 350],
  [parkFixtures, 62_000, 1_960],
]) {
  test(`${build.name} retains a compact, nondegenerate mesh on surveyed terrain`, () => {
    const batch = new Batch()
    build(batch, ground)
    const { position, index, tint, detail } = batch.pack()
    assert.ok(index.length > 0 && index.length <= triangles * 3)
    assert.ok(
      position.byteLength + index.byteLength + tint.byteLength + detail.byteLength <= kibibytes * 1024,
    )
    for (let i = 0; i < index.length; i += 3) {
      const a = index[i] * 3,
        b = index[i + 1] * 3,
        c = index[i + 2] * 3
      const ux = position[b] - position[a],
        uy = position[b + 1] - position[a + 1],
        uz = position[b + 2] - position[a + 2]
      const vx = position[c] - position[a],
        vy = position[c + 1] - position[a + 1],
        vz = position[c + 2] - position[a + 2]
      assert.ok(Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) > 1e-6)
    }
  })
}
