import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFixture, packMatchedRing, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1000823.json' with { type: 'json' }

const { tile, match, feature } = loadHouseFixture(spec, studiesFor)
const { position, index, detail } = packMatchedRing(match, feature, 1000823)
const [a, , b] = spec.ring
const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3(x, position[i + 1] + 0.9, z).applyAxisAngle(new Vector3(0, 1, 0), angle))
}

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 60, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1000823 exact production ring: packed triangle budget and valid geometry', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
})

test('41 Broad: leave the upper stack generated; roof pitch meets a level support', () => {
  const upper = [...features(tile.building)].find(f => f.id === 3782915332)
  assert.equal(match(upper, upper.loadGeometry(), spec.bin), undefined)
  near(top(12, 0.8).y, 37.73)
  for (const d of [2, 3.5, 5.2, 6.5]) near(top(12, d).y, 40.114 + 0.7595 * d)
  near(top(12, 12).y, 46.9)
})

test('41 Broad: recessed windows and fluted order follow the bent frontage', () => {
  const { axes, rows, projection } = spec.fit
  for (const [i, ...mark] of spec.sources[0].marksPx) {
    const x = axes[i]
    for (const [j, y] of [rows[0][1], rows[1][1], rows[1][0]].entries()) {
      const [u, v, w] = projection.map(([l, r, t]) => l * x + r * y + t)
      assert.ok(Math.hypot(u / w - mark[j * 2], v / w - mark[j * 2 + 1]) < 7)
    }
  }
  for (const [i, x] of axes.entries()) {
    const station = x + 0.25
    const bow = 0.789766 * Math.min(station / 15.024205, (32.940072 - station) / 17.915867)
    for (const [y] of rows) {
      const pane = front(station, y + 0.45)
      near(pane.z, bow - (y >= 17.45 && y <= 24.4 ? 0.66 : 0.34))
      near(pane.kind, 9.375)
    }
    if (i !== 6) assert.ok(front((x + axes[i + 1]) / 2, 22).z > 1.4)
  }
  assert.ok(front(16, 8).z > 2.5)
})

test('41 Broad: raised window screens line up with the three visible centres', () => {
  const { axes, rows, projection } = spec.fit
  const centres = [[300, 419], [343, 395], [398, 368]]
  for (const [i, x] of axes.entries()) {
    const wall = front(x, 14).z
    const boss = front(x, rows[0][0] + 0.41)
    near(boss.z - wall, 0.15)
    near(front(x, rows[0][0] + 0.78).z - wall, 0.13)
    if (i < 4) continue
    const [px, py] = centres[i - 4]
    const [u, v, w] = projection.map(([l, r, t]) => l * boss.x + r * boss.y + t)
    assert.ok(Math.hypot(u / w - px, v / w - py) < 5)
  }
})

test('41 Broad: end piers project; the small south entry steps back behind its transom bar', () => {
  for (const x of [1, 32]) {
    const wall = front(x, 14).z
    near(front(x, 21).z - wall, 0.68)
    assert.ok(front(x, 27.9).z > front(x, 21).z)
  }
  const x = spec.fit.axes[6] + 0.4
  const bar = front(x, 2.96)
  near(bar.z - front(x, 3.5).z, 0.12)
  near(bar.z - front(x, 2).z, 0.22)
  near(front(x, 2).kind, 9.375)
})
