import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { ace14, entrance, stairMouth } from '../src/ace14.js'
import { project } from '../src/geo.js'
import { layout } from '../src/road-layout.js'
import { indexSurface } from '../src/surfaces.js'
import { Batch, buildTile } from '../src/tiles.js'

const m = new Batch()
ace14(m)
const stair = indexSurface(m.pos, m.indices)
const unpack = (path) => gunzipSync(readFileSync('public/' + path))
// Approximate local street axes: east on W14, south on Eighth.
const near = (u, v) => [128.854 + 0.8774 * u - 0.4797 * v, -2849.954 + 0.4797 * u + 0.8774 * v]

test('the shared SE stair is the L01 entrance to the A31 complex', () => {
  const { stations, entrances } = JSON.parse(unpack('subway/network.gz'))
  assert.equal(stations[entrance.station][4], 'A C E')
  const matches = entrances.filter(([, lon, lat]) => {
    const { x, z } = project(lon, lat)
    return Math.hypot(stairMouth.x - x, stairMouth.z - z) < 0.1
  })
  assert.equal(matches.length, 1)
  assert.equal(matches[0][0], 'L01')
  assert.equal(matches[0][3], 'Stair')
  assert.ok(stair(entrance.x, entrance.z) > 0.4)
  assert.ok(m.pos.every(Number.isFinite) && m.indices.length < 3000 * 3)
})

test('two lamps mark the street rail and a solid, shallow flight recedes from the mouth', () => {
  for (const u of [-5.63, -0.03]) assert.ok(stair(...near(u, -0.82)) > 2)
  let last = -0.48
  for (let i = 0; i < 11; i++) {
    const y = stair(...near(-0.035 - i * 0.32, 0.12))
    assert.ok(y < last && y > -0.68)
    last = y
  }
})

test('both pavement laps leave a clear two-metre path past the globes and along Eighth', () => {
  const [{ roads }] = buildTile(unpack('harbor/14-4824-6158.gz'), 4824, 6158)
  const { paving, items } = layout([roads], stairMouth)
  const sidewalk = indexSurface(paving.position, paving.index)
  function clear(u, v) {
    const [x, z] = near(u, v)
    const y = Math.max(sidewalk(x, z), stair(x, z))
    assert.ok(y > -0.7 && y < -0.65, `ground ${y} at ${x},${z}`)
    assert.ok(items.every((p) => Math.hypot(p.x - x, p.z - z) > 0.45))
  }
  for (let t = 0; t <= 2; t += 0.25) {
    for (let u = -8; u <= 7; u += 0.25) clear(u, -1.65 - t)
    for (let v = -3; v <= 15; v += 0.25) clear(-7.25 - t, v)
  }
})
