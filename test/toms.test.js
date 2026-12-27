import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { TILE } from '../src/geo.js'
import { indexSurface } from '../src/surfaces.js'
import { decode, features } from '../src/tiles.js'
import { toms } from '../src/toms.js'

const { position, index, detail, tint } = toms()

test('Tom’s Restaurant is a single finite batch below the detail budget', () => {
  assert.equal(position.length, detail.length)
  assert.equal(position.length, tint.length)
  assert.ok(position.every(Number.isFinite))
  assert.ok(detail.every(Number.isFinite))
  assert.equal(index.length % 3, 0)
  assert.ok(index.length / 3 < 20000)
  assert.ok(index.every((i) => i * 3 < position.length))
})

test('Tom’s wraps the actual Broadway / W 112th corner and leaves the pavement open', () => {
  const file = new URL('../public/harbor/14-4825-6154.gz', import.meta.url)
  const { building } = decode(gunzipSync(readFileSync(file)))
  const shell = [...features(building)].find((f) => f.id === 36229520)
  const onCorner = (p) => p.x === 3069 && p.y === 2064
  const ring = shell.loadGeometry().find((r) => r.some(onCorner))
  const i = ring.findIndex(onCorner)
  const corner = ring[i]
  const x0 = TILE * (1 + corner.x / shell.extent),
    z0 = TILE * (-6 + corner.y / shell.extent)
  function along(p) {
    const d = p.dist(corner)
    return [(p.x - corner.x) / d, (p.y - corner.y) / d]
  }
  const [bx, bz] = along(ring[i + 1]),
    [sx, sz] = along(ring[i - 1])
  let broadway = 0,
    west112 = 0,
    lamps = 0
  for (let j = 0; j < position.length; j += 3) {
    const x = position[j] - x0,
      z = position[j + 2] - z0,
      h = position[j + 1] + 0.68
    const b = bx * x + bz * z,
      s = sx * x + sz * z
    const out = Math.max(x * bz - z * bx, z * sx - x * sz)
    assert.ok(
      out >= -0.002 && out < 0.55 && b <= 9.21 && s <= 5.86,
      'stays outside shell and clear of neighboring shops',
    )
    assert.ok(h > -0.25 && h < 4.11)
    if (detail[j + 2] !== 9) continue
    if (h > 3.2) {
      assert.ok(out > 0.47 && h < 4.04)
      if (b > 0) broadway++
      if (s > 0) west112++
    } else {
      assert.ok(h > 1.8 && h < 2.1)
      lamps++
    }
  }
  assert.ok(broadway > west112 && west112 > 100 && lamps > 0)
  const surface = indexSurface(position, index)
  for (const d of [0.56, 0.85, 1.5]) {
    assert.equal(surface(x0 + bx * 3.28 + bz * d, z0 + bz * 3.28 - bx * d), -Infinity)
  }
})
