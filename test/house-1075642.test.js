import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1075642.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1075642)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 60, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1075642: no collapsed, nonfinite or over-budget geometry', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('Islamic Cultural Center: darker paired leaves, recessed panel, stone pier and three gridded upper lights', () => {
  near(front(12, 1.2).z, 0.11)
  near(front(14, 1.2).z, 0.11)
  near(front(18, 3.4).z, 0.15)
  near(front(22, 8).z, 0.34)
  near(front(18, 5.67).z, 0.31)
  for (const x of [8.655, 14.435, 20.215]) {
    assert.equal(front(x + 1.8, 14).kind, 9.375)
    near(front(x + 1.8, 14).z, -4.474)
    near(front(x + 1.8, 15.6).z, -4.384)
  }
})

test('Islamic Cultural Center: low side projection, stepped octagon and spherical crown', () => {
  near(top(30, 14).y, 3.485)
  assert.equal(top(30, 5), undefined)
  near(top(2, 12).y, 10.96)
  near(top(6.5, 5.5).y, 17.90)
  near(top(8, 6.5).y, 18.87)
  near(top(14, 5).y, 19.83)
  const shoulder = top(19, 13.164)
  assert.ok(Math.abs(shoulder.y - 25.73) < 0.06)
  assert.ok(top(14.435, 13.164).y > 28.7)
})

test('Islamic Cultural Center: check the southwest roof steps, piers and glass against the corrected photograph', () => {
  const [X, out, H, phi, fx, fy, cx, cy] = spec.fit.camera
  const { controlsPx, marksPx } = spec.sources[0]
  const step = [[5.75,4.48,17.9], [23.12,4.48,17.9], [20.075,4.48,18.87], [17.325,4.48,19.83],
    [11.545,4.48,19.83], [8.795,4.48,18.87], [23.12,7.524,18.87], [23.12,10.274,19.83], [23.12,16.054,19.83],
    [27.4,0,11.9], [27.4,0,0], [22.8,0,11.8], [22.8,0,0]]
  const bays = [5.67, 11.09].flatMap(y => spec.fit.axes.slice(2).map(x => [x,-0.28,y]))
  const light = [[12.035,4.47,16.33], [16.835,4.47,16.33], [16.835,4.47,12.2], [12.035,4.47,12.2]]
  for (const [i,[x,d,y]] of [...step, ...bays, ...light].entries()) {
    const [u,v] = [...controlsPx, ...marksPx][i]
    const z = (X - x) * Math.sin(phi) + (d + out) * Math.cos(phi)
    const a = cx + fx * ((x - X) * Math.cos(phi) + (d + out) * Math.sin(phi)) / z
    assert.ok(Math.hypot(u - a, v - cy + fy * (y - H) / z) < 6, `control ${i}`)
  }
})
