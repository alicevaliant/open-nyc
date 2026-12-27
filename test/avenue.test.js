import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { parkPoint } from '../src/relief.js'
import { layout } from '../src/road-layout.js'
import { blocks } from '../src/road-network.js'
import { indexSurface } from '../src/surfaces.js'
import { buildTile } from '../src/tiles.js'

// Both mapped centerlines sit just inside the empty edge of the park survey.
for (const [name, tx, ty, u, v, oneWay] of [
  ['Central Park West', 4825, 6156, 4, 670, false],
  ['Fifth Avenue', 4826, 6155, 863, 3360, true],
]) {
  test(`${name} retains its curbs, markings and city-side approaches`, () => {
    const data = gunzipSync(readFileSync(`public/harbor/14-${tx}-${ty}.gz`))
    const tiles = [buildTile(data, tx, ty)[0].roads]
    const p = parkPoint(u, v)
    const { roads } = blocks(tiles, p)
    const road = roads[0]
    assert.ok(road.distance < 1 && road.w === 7)
    assert.equal(road.oneWay, oneWay)
    assert.ok(road.cuts.some(({ sides }) => sides === 1))
    const { position, index, detail } = layout(tiles, p).paving
    const height = indexSurface(position, index)
    assert.ok(Math.abs(height(p.x, p.z) + 0.86) < 0.03)
    for (const t of [-8, 8]) {
      const { x, z } = parkPoint(u + t, v)
      assert.ok(Math.abs(height(x, z) + 0.68) < 0.03)
    }
    assert.ok(detail.some((k, i) => i % 3 === 2 && k === -6 && detail[i - 2] === (oneWay ? 3 : 2)))
  })
}

test('the avenue margin does not admit roads running into or through park terrain', () => {
  const a = parkPoint(-1, 1700),
    b = parkPoint(180, 1700),
    c = parkPoint(180, 1900)
  const tiles = [[a.x, a.z, b.x, b.z, 7, 0, b.x, b.z, c.x, c.z, 7, 1]]
  for (const p of [a, b]) assert.equal(blocks(tiles, p).roads.length, 0)
})
