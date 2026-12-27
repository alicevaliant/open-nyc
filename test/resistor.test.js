import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { TILE } from '../src/geo.js'
import { resistor } from '../src/resistor.js'
import { indexSurface } from '../src/surfaces.js'
import { decode, features } from '../src/tiles.js'

const tile = decode(
  gunzipSync(readFileSync(new URL('../public/harbor/14-4825-6161.gz', import.meta.url))),
)
const building = [...features(tile.building)].find((f) => f.id === 2481652922)
const [right, left] = building.loadGeometry()[0].slice(4, 6)
const scale = TILE / building.extent,
  width = right.dist(left) * scale
const x0 = TILE + ((right.x + left.x) * scale) / 2,
  z0 = TILE + ((right.y + left.y) * scale) / 2
const dx = ((right.x - left.x) * scale) / width,
  dz = ((right.y - left.y) * scale) / width
const { position, index, detail, tint } = resistor()

test('87 Third: west elevation fits the four-storey shell, leaving the roof to the roof model', () => {
  assert.ok(index.length / 3 < 8000)
  assert.ok(index.every((i) => i * 3 < position.length))
  assert.equal(position.length, detail.length)
  assert.equal(position.length, tint.length)
  let top = -Infinity,
    leftEdge = Infinity,
    rightEdge = -Infinity,
    lettering = 0
  const panes = new Set()
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - x0,
      z = position[i + 2] - z0,
      y = position[i + 1]
    const a = x * dx + z * dz,
      d = z * dx - x * dz
    assert.ok(d >= -0.001 && d < 1.2)
    top = Math.max(top, y)
    leftEdge = Math.min(leftEdge, a)
    rightEdge = Math.max(rightEdge, a)
    if (detail[i + 2] === 9 && Math.abs(a) < 2 && y > 3) lettering++
    if (detail[i + 2] > 9 && y > 5) panes.add(Math.round(a / 5))
  }
  assert.ok(Math.abs(leftEdge + width / 2) < 0.001 && Math.abs(rightEdge - width / 2) < 0.001)
  assert.equal(top, building.properties.render_height)
  assert.ok(lettering > 100)
  assert.deepEqual([...panes].sort(), [-1, 0, 1])
})

test('the Third Avenue walking lane clears both the loading dock and projecting ironwork', () => {
  const surface = indexSurface(position, index)
  for (let a = -8; a <= 8; a += 0.2) {
    const sample = (d) => surface(x0 + a * dx - d * dz, z0 + a * dz + d * dx)
    if (Math.abs(a) < 4) assert.ok(Number.isFinite(sample(0.85)))
    for (const d of [1.25, 2, 3]) assert.equal(sample(d), -Infinity)
  }
})
