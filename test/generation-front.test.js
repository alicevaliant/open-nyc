import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { generationFront } from '../src/generation-front.js'
import { TILE } from '../src/geo.js'
import { layout } from '../src/road-layout.js'
import { indexSurface } from '../src/surfaces.js'
import { buildLayers, decode, features } from '../src/tiles.js'

const fronts = JSON.parse(readFileSync(new URL('../city/village/frontages.json', import.meta.url)))
const [x, z, angle, width] = fronts.find((f) => f.sign[4] === 'Generation Records').sign
const u = -Math.cos(angle),
  v = -Math.sin(angle)
const model = generationFront()

test('Generation Records stays in its fitted bay, with a lit masthead, two displays and a numbered canopy', () => {
  const { position, detail, index, tint } = model
  assert.ok(index.length / 3 < 5500)
  assert.ok(index.every((i) => i * 3 < position.length))
  assert.equal(detail.length, position.length)
  assert.equal(tint.length, position.length)
  const lights = new Set()
  for (let i = 0; i < position.length; i += 3) {
    const X = position[i] - x,
      Z = position[i + 2] - z
    const right = X * u + Z * v,
      out = Z * u - X * v,
      h = position[i + 1] + 0.68
    assert.ok(Math.abs(right) <= width / 2 + 0.001)
    assert.ok(h >= -0.2 && h < 3.9 && out >= -0.06 && out < 1.62)
    if (out > 0.45) {
      assert.ok(h > 2.1 && Math.abs(right + 0.46) < 0.8, 'canopy must clear and span the entrance')
      if (detail[i + 2] === 9 && Math.abs(right + 0.46) < 0.3) lights.add('number')
    } else if (detail[i + 2] === 9) {
      if (h > 3) lights.add('name')
      else if (right < -1.3) lights.add('left')
      else if (right > 0.4) lights.add('right')
    }
  }
  assert.deepEqual(lights, new Set(['number', 'name', 'left', 'right']))
})

test('Thompson Street has a level approach across the shop and up to the canopy', () => {
  const tile = decode(
    gunzipSync(readFileSync(new URL('../public/harbor/14-4824-6159.gz', import.meta.url))),
  )
  const shell = [...features(tile.building)].find((f) => f.id === 33403970)
  const edge = shell
    .loadGeometry()
    .flat()
    .find((p) => p.x === 887 && p.y === 416)
  const offsetX = x - (edge.x * TILE) / shell.extent,
    offsetZ = z + TILE - (edge.y * TILE) / shell.extent
  assert.ok(Math.abs(offsetX * v - offsetZ * u) < 0.01, 'fit to the real Thompson wall')
  assert.ok(offsetX * u + offsetZ * v > width / 2, 'keep the left jamb inside the corner')
  const [{ roads }, near] = buildLayers(tile, 4824, 6159, () => null)
  const { paving } = layout([roads], { x, z })
  const surfaces = [near, model, paving].map((m) => indexSurface(m.position, m.index))
  for (const out of [1.75, 2.5, 3.5])
    for (let a = -3.5; a <= 3.5; a += 0.25) {
      const ground = Math.max(
        ...surfaces.map((sample) => sample(x + a * u - out * v, z + a * v + out * u)),
      )
      assert.ok(Math.abs(ground + 0.68) < 0.001)
    }
})
