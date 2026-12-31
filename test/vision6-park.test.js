import assert from 'node:assert/strict'
import test from 'node:test'
import { parkFinish } from '../src/park-finish.js'

test('pale trail flecks approach the pixel average without resampling the path', () => {
  assert.equal(parkFinish.match(/\bnoise\(/g).length, 5)
  assert.equal(parkFinish.match(/\btexture\w*\(/g).length, 1)
  const [, start] = parkFinish.match(/spread=max\(0\.,px-([.\d]+)\)/)
  const [, low, high] = parkFinish.match(/smoothstep\(\.21-([.\d]+)\*spread,\.36\+([.\d]+)\*spread,pebble\)/)
  function smooth(a, b, x) {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)
  }
  // A slice of value noise rising from mid-grey to white, 96 cells/m.
  const pebble = (x) => 0.5 * smooth(0, 1, x)
  const point = (x) => smooth(0.21, 0.36, pebble(x))
  const spread = Math.max(0, 0.008 - Number(start))
  let before = 0,
    after = 0
  for (let i = 0; i <= 100; i++) {
    const x = i / 100
    let average = 0
    for (let j = 0; j < 32; j++) average += point(x + 0.008 * 96 * ((j + 0.5) / 32 - 0.5)) / 32
    before += (point(x) - average) ** 2
    after += (smooth(0.21 - low * spread, 0.36 + high * spread, pebble(x)) - average) ** 2
  }
  assert.ok(after < before * 0.6)
})
