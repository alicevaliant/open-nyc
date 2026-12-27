import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { boerum } from '../src/boerum.js'
import { TILE } from '../src/geo.js'
import { decode, features } from '../src/tiles.js'

// The full block is in the buffer of the eastern tile. Multiple polygons
// share an ID, so identify each exposed edge by its corner as well.
const tile = new URL('../public/harbor/14-4825-6161.gz', import.meta.url)
const { building } = decode(gunzipSync(readFileSync(tile)))
function wall(id, x, z, roof) {
  const feature = [...features(building)].find((f) => f.id === id)
  const ring = feature.loadGeometry().find((r) => r.some((p) => p.x === x && p.y === z))
  const i = ring.findIndex((p) => p.x === x && p.y === z)
  const start = ring[i],
    end = ring[i ? i - 1 : ring.length - 2]
  const s = TILE / feature.extent,
    length = start.dist(end),
    u = (end.x - x) / length,
    v = (end.y - z) / length
  return {
    roof: roof ?? feature.properties.render_height,
    inside(X, Z) {
      const a = X - TILE - x * s,
        b = Z - TILE - z * s
      const along = a * u + b * v,
        out = b * u - a * v
      return along >= -0.001 && along <= length * s + 0.001 && out >= -0.005 && out <= 0.691
    },
  }
}

test('Boerum skins only the neighboring shells, staying inside the street-edge depth and mesh budgets', () => {
  const walls = [
    wall(2418205450, 58, 3330, 12.8), // 83 Third; low shells use NYC record heights
    wall(93919370, 29, 3387, 14.7),
    wall(93919370, 19, 3406, 14.7), // 93 Third
    wall(32628530, 62, 3428), // 303 Bergen
    wall(32628540, 81, 3286),
    wall(32628540, 129, 3310),
    wall(32628540, 84, 3286), // 306 Dean
    wall(2418205420, -21, 3384),
    wall(2418205420, -14, 3369), // 96 and 88 Third
    wall(106204290, 0, 3445),
    wall(106204290, 90, 3491), // 316 Bergen
  ]
  const { position, detail, tint, index, buildings } = boerum()
  assert.equal(buildings.length, 0)
  assert.ok(index.length / 3 <= 12000)
  assert.equal(position.length, tint.length)
  assert.equal(position.length, detail.length)
  assert.ok(index.every((i) => i * 3 < position.length))
  const high = new Set(),
    low = new Set()
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i],
      y = position[i + 1],
      z = position[i + 2]
    const match = walls.find((w) => w.inside(x, z) && y >= -1.121 && y <= w.roof + 0.021)
    assert.ok(match, `outside neighboring walls at ${x},${y},${z}`)
    if (y >= match.roof - 0.2) high.add(match)
    if (y < 0) low.add(match)
  }
  assert.equal(high.size, walls.length)
  assert.equal(low.size, walls.length)
})

test('83 Third has two five-window upper stories over the storefront', () => {
  const slate = wall(2418205450, 58, 3330)
  const { position, detail } = boerum()
  const lights = [new Set(), new Set()]
  for (let i = 0; i < position.length; i += 3) {
    if (detail[i + 2] < 9.2 || position[i + 1] < 3.5 || !slate.inside(position[i], position[i + 2]))
      continue
    // Both vertical jambs of every pane must be distinct.
    lights[position[i + 1] > 7.5 ? 1 : 0].add(position[i])
  }
  assert.deepEqual(
    lights.map((row) => row.size),
    [10, 10],
  )
})
