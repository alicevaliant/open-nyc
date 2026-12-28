import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { LinearFilter, LinearMipmapLinearFilter } from 'three'
import { readPark } from '../src/relief.js'
import { trailTexture } from '../src/park-finish.js'

const load = (name) => gunzipSync(readFileSync(new URL(`../public/${name}.gz`, import.meta.url)))
test('fine trail mask follows mapped paths and stays off the lake', () => {
  const { surface, width, length } = readPark(load('central-park'))
  const map = trailTexture(load('park-trails'), 4096)
  assert.ok(map.generateMipmaps)
  assert.equal(map.minFilter, LinearMipmapLinearFilter)
  assert.equal(map.magFilter, LinearFilter)
  const { height, data } = map.image
  assert.equal(map.image.width, width)
  let paths = 0,
    hit = 0,
    water = 0,
    wet = 0
  for (let i = 0; i < surface.length; i++) {
    const kind = surface[i]
    if (kind !== 5 && kind !== 6) continue
    const row = Math.floor(((Math.floor(i / width) + 0.5) * height) / length)
    const covered = data[row * width + (i % width)] > 120
    if (kind === 6) {
      paths++
      hit += covered
    } else {
      water++
      wet += covered
    }
  }
  assert.ok(hit > paths * 0.85)
  assert.ok(wet < water * 0.002)
})
test('limited textures average each pair of rows without bleeding into the next column', () => {
  const full = load('park-trails')
  const { width, height, data } = trailTexture(Uint8Array.from(full), 2048).image
  assert.equal(height, 2048)
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = y * 2 * width + x
      assert.equal(data[y * width + x], (full[i] + full[i + width]) >> 1)
    }
  assert.throws(() => trailTexture(new Uint8Array(8), 4096), /Invalid trail mask/)
})
