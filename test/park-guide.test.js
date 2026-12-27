import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { guidePins } from '../src/park-guide.js'
import { parkPoint } from '../src/relief.js'

const columbus = { x: 1857, z: -6026 }
const circleWalk = { x: 1837.38, z: -6008.79 }

test('guide uses the transposed survey at the actual image aspect ratio', () => {
  const image = readFileSync(new URL('../public/park-guide.png', import.meta.url))
  const width = image.readUInt32BE(16),
    height = image.readUInt32BE(20)
  assert.equal(width * 864, height * 4136)
  const stops = [parkPoint(0, 0), parkPoint(864, 4136), parkPoint(216, 2068)]
  const [sw, ne, lawn] = guidePins(stops, width, height)
  assert.deepEqual([sw.x, sw.y], [0, 0])
  assert.ok(Math.hypot(ne.x - width, ne.y - height) < 1e-6)
  assert.ok(Math.hypot(lawn.x - width / 2, lawn.y - height / 4) < 1e-6)
})

test('Columbus Circle and the sidewalk just off the survey both fit in the southwest margin', () => {
  const [statue, walk] = guidePins([columbus, circleWalk], 712, 149)
  assert.ok(Math.hypot(statue.x, statue.y) < 2)
  assert.ok(walk.x < 0 && walk.y < 0 && Math.hypot(walk.x, walk.y) < 6)
})

test('separate touch targets survive crowded Literary Walk stops, even on a phone', () => {
  const stops = [
    columbus,
    circleWalk,
    { x: 2660.8, z: -6218.65 },
    { x: 2644.06, z: -6262.55 },
    { x: 2663.07, z: -6256.67 },
    { x: 2680.27, z: -6315.06 },
    ...Array.from({ length: 14 }, (_, i) => parkPoint(325, i * 310)),
  ]
  for (const width of [242, 262, 712]) {
    const height = (width * 864) / 4136
    const pins = guidePins(stops, width, height)
    assert.equal(pins.length, stops.length)
    for (const [i, p] of pins.entries()) {
      assert.ok(p.size >= 24 && p.left >= 0 && p.left <= width)
      assert.ok(p.top + p.size / 2 < 0 || p.top - p.size / 2 > height)
      for (const q of pins.slice(i + 1)) {
        assert.ok(Math.hypot(q.left - p.left, q.top - p.top) > (p.size + q.size) / 2)
      }
    }
  }
})
