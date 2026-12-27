import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE, ORIGIN } from '../src/geo.js'
import { queensboroBridge } from '../src/queensboro-bridge.js'

// Same bridge axis used by the model: fitted to OSM carriageways
// 1989246312 / 1989246322 in tile 14-4826-6157.gz.
const X0 = 3678.7,
  Z0 = -5059.35,
  UX = 0.8672874844543376,
  UZ = 0.4978076127470001,
  NX = -UZ,
  NZ = UX
const toLocal = (x, z) => {
  const dx = x - X0,
    dz = z - Z0
  return [dx * UX + dz * UZ, dx * NX + dz * NZ]
}
const fromLocal = (s, t) => [X0 + UX * s + NX * t, Z0 + UZ * s + NZ * t]

const { position, detail, tint, index, buildings } = queensboroBridge(new Batch()).pack()

test('Queensboro Bridge is a finite, indexed, compact detail batch', () => {
  assert.ok(index.length / 3 <= 12000, 'triangle budget')
  assert.ok(index.length / 3 > 1000, 'substantial structure')
  assert.equal(index.length % 3, 0)
  assert.equal(buildings.length, 0)
  assert.equal(position.length, detail.length)
  assert.equal(position.length, tint.length)
  assert.ok(position.every(Number.isFinite))
  assert.ok(detail.every(Number.isFinite))
  assert.ok(index.every((i) => i >= 0 && i * 3 + 2 < position.length))
  // No collapsed or zero-area triangles.
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i] * 3,
      b = index[i + 1] * 3,
      c = index[i + 2] * 3
    const ux = position[b] - position[a],
      uy = position[b + 1] - position[a + 1],
      uz = position[b + 2] - position[a + 2]
    const vx = position[c] - position[a],
      vy = position[c + 1] - position[a + 1],
      vz = position[c + 2] - position[a + 2]
    const cx = uy * vz - uz * vy,
      cy = uz * vx - ux * vz,
      cz = ux * vy - uy * vx
    assert.ok(cx * cx + cy * cy + cz * cz > 1e-5, `degenerate triangle at ${i / 3}`)
  }
})

test('four tower crowns follow the documented main-span proportions', () => {
  // Highest vertices cluster over the four tower piers.
  const high = []
  for (let i = 0; i < position.length; i += 3)
    if (position[i + 1] >= 100) high.push(toLocal(position[i], position[i + 2]))
  high.sort((a, b) => a[0] - b[0])
  const clusters = []
  for (const p of high) {
    const last = clusters.at(-1)
    if (!last || p[0] - last.max > 15) clusters.push({ min: p[0], max: p[0], n: 1 })
    else {
      last.max = p[0]
      last.n++
    }
  }
  assert.equal(clusters.length, 4, 'four tower crowns')
  const centres = clusters.map((c) => (c.min + c.max) / 2)
  // Documented spans west to east: 143.1, 360.3, 192.0, 299.9, 139.9 m.
  const spans = [centres[1] - centres[0], centres[2] - centres[1], centres[3] - centres[2]]
  for (const [actual, expected] of [
    [spans[0], 360.3],
    [spans[1], 192.0],
    [spans[2], 299.9],
  ])
    assert.ok(Math.abs(actual - expected) < 0.8, `span ${actual} vs ${expected}`)
  assert.ok(Math.abs(centres[0] - 118) < 0.8, 'Manhattan river pier P1 station')
  const maxY = Math.max(...position.filter((_, i) => i % 3 === 1))
  assert.ok(Math.abs(maxY - 123.7) < 0.05, 'tower flagpole height')
  // Balcony deck reaches beyond the truss planes at about 101.5 m.
  let balcony = 0
  for (let i = 0; i < position.length; i += 3) {
    const [, t] = toLocal(position[i], position[i + 2])
    if (Math.abs(position[i + 1] - 101.5) < 0.3 && Math.abs(t) > 20) balcony++
  }
  assert.ok(balcony >= 16, 'balcony overhangs both sides')
})

test('tower piers align with the OpenFreeMap bridge corridor and carriageways', () => {
  const layers = decode(
    gunzipSync(readFileSync(new URL('../public/harbor/14-4826-6157.gz', import.meta.url))),
  )
  const transport = layers.transportation
  const byId = new Map([...features(transport)].map((f) => [f.id, f]))
  const conv = (p) => [
    (4826 - ORIGIN[0]) * TILE + (p.x * TILE) / 4096,
    (6157 - ORIGIN[1]) * TILE + (p.y * TILE) / 4096,
  ]
  const lineA = byId.get(1989246312).loadGeometry()[0].map(conv)
  const lineB = byId.get(1989246322).loadGeometry()[0].map(conv)
  const deck = byId.get(5009060082).loadGeometry()[0].map(conv)
  function segmentDistance(x, z, line) {
    let best = Infinity
    for (let i = 0; i < line.length - 1; i++) {
      const [x1, z1] = line[i],
        [x2, z2] = line[i + 1]
      const dx = x2 - x1,
        dz = z2 - z1
      const u = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / (dx * dx + dz * dz)))
      best = Math.min(best, Math.hypot(x - (x1 + u * dx), z - (z1 + u * dz)))
    }
    return best
  }
  // The axis centre points sit midway between the paired carriageways and
  // comfortably inside the mapped deck footprint.
  for (const s of [118, 300, 478.3, 670.3, 970.2, 1100]) {
    const [x, z] = fromLocal(s, 0)
    const da = segmentDistance(x, z, lineA),
      db = segmentDistance(x, z, lineB),
      dd = segmentDistance(x, z, deck)
    assert.ok(da > 2.5 && da < 5.8, `carriageway A at ${s}: ${da}`)
    assert.ok(db > 2.5 && db < 5.8, `carriageway B at ${s}: ${db}`)
    assert.ok(Math.abs(da - db) < 0.8, `axis centred at ${s}: ${da} / ${db}`)
    assert.ok(dd > 11 && dd < 19, `inside deck footprint at ${s}: ${dd}`)
  }
})

test('approaches descend to both shores with pedestrian rails and lamps', () => {
  let minX = Infinity,
    maxX = -Infinity,
    minY = Infinity,
    maxY = -Infinity,
    minZ = Infinity,
    maxZ = -Infinity,
    rail = 0,
    lamps = 0
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i],
      y = position[i + 1],
      z = position[i + 2]
    minX = Math.min(minX, x)
    maxX = Math.max(maxX, x)
    minY = Math.min(minY, y)
    maxY = Math.max(maxY, y)
    minZ = Math.min(minZ, z)
    maxZ = Math.max(maxZ, z)
    const [, t] = toLocal(x, z)
    if (y > 42.35 && y < 42.55 && Math.abs(Math.abs(t) - 15.35) < 0.12) rail++
    if (detail[i + 2] === 9) lamps++
    assert.ok(detail[i + 2] === 0 || detail[i + 2] === 9)
  }
  assert.ok(minX < 3400 && minZ < -5170, 'Manhattan approach reaches 60th Street')
  assert.ok(maxX > 5320 && maxZ > -4130, 'Queens approach reaches 27th Street')
  assert.ok(minY >= -2.01 && maxY <= 123.75, 'piers and flagpoles bound')
  assert.ok(rail > 100, 'continuous pedestrian railings')
  assert.ok(lamps >= 200 && lamps % 4 === 0, 'lamp lenses are luminous detail')
})

// Measure actual indexed edges in the station frame. On a sloping ramp,
// equal-height asphalt edges are the transverse sections (not rail tops).
const vertices = Array.from({ length: position.length / 3 }, (_, i) => {
  const j = i * 3
  const [s, t] = toLocal(position[j], position[j + 2])
  const color = (tint[j] << 16) | (tint[j + 1] << 8) | tint[j + 2]
  return { s, t, y: position[j + 1], color }
})
const sections = [],
  portals = [],
  asphalt = [],
  feet = [],
  columns = []
for (let i = 0; i < index.length; i += 3) {
  const top = vertices[index[i]].color
  const road = top === 0x4d5158 || top === 0x464b52
  if (road) asphalt.push([vertices[index[i]], vertices[index[i + 1]], vertices[index[i + 2]]])
  for (let j = 0; j < 3; j++) {
    const a = vertices[index[i + j]],
      b = vertices[index[i + ((j + 1) % 3)]]
    if (
      top === 0x46555e &&
      Math.abs(b.y - a.y - 5.7) < 0.001 &&
      Math.hypot(b.s - a.s, b.t - a.t) < 0.001
    )
      feet.push(a)
    if (top === 0x46555e && Math.min(a.y, b.y) === -1 && Math.hypot(b.s - a.s, b.t - a.t) < 0.001)
      columns.push(a.y > b.y ? a : b)
    if (a.y !== b.y) continue
    const width = Math.hypot(a.s - b.s, a.t - b.t)
    if (road) sections.push({ a, b, s: (a.s + b.s) / 2, t: (a.t + b.t) / 2, y: a.y, width })
    if (Math.abs(a.s - b.s) < 0.01 && a.y > 50 && a.y < 99 && width > 27) portals.push(a)
  }
}
const at = (s, t, tolerance = 0.01) => sections.filter((p) => Math.hypot(p.s - s, p.t - t) < tolerance)

test('both Manhattan ramp surfaces fit the mapped curves and rise from street grade into the upper deck', () => {
  const layers = decode(
    gunzipSync(readFileSync(new URL('../public/harbor/14-4825-6157.gz', import.meta.url))),
  )
  const ways = new Map([...features(layers.transportation)].map((f) => [f.id, f]))
  const line = (id) => {
    const f = ways.get(id)
    return f
      .loadGeometry()[0]
      .map((p) =>
        toLocal((4825 - ORIGIN[0] + p.x / f.extent) * TILE, (6157 - ORIGIN[1] + p.y / f.extent) * TILE),
      )
  }
  const join = at(-151.5, 1.15)[0]
  const rail = vertices.filter((v) => v.color === 0x5f7078)
  const north = line(5446167162).concat(line(5446167172).slice(1)).reverse()
  for (const path of [line(329472932), north]) {
    let last
    for (const [s, t] of path) {
      const p = at(s, t, 1)[0]
      assert.ok(p, `missing road at ${s}, ${t}`)
      assert.ok(p.width > 7 && p.width < 15, `bad width ${p.width}`)
      for (const edge of [p.a, p.b])
        assert.ok(
          rail.some((v) => Math.hypot(v.s - edge.s, v.t - edge.t, v.y - edge.y) < 0.02),
          `parapet detached from pavement at ${edge.s}, ${edge.t}`,
        )
      if (last) {
        const grade = (p.y - last.y) / Math.hypot(p.s - last.s, p.t - last.t)
        assert.ok(grade > 0 && grade < 0.11, `ramp grade ${grade}`)
      } else assert.ok(Math.abs(p.y + 0.9) < 0.1, 'touches tile street')
      last = p
    }
    assert.equal(last.y, join.y, 'no vertical step at the main deck')
    assert.ok(Math.abs(last.t - join.t) + last.width / 2 <= join.width / 2 + 0.01)
  }
})

test('upper forks and straight lower road remain connected at both anchorages and touch down in Queens', () => {
  for (const s of [-25.1, 1110.1]) {
    const levels = at(s, 0).map((p) => p.y)
    const lower = Math.min(...levels),
      upper = Math.max(...levels)
    assert.ok(levels.filter((y) => y === lower).length >= 2, 'lower roadway continues across anchor')
    assert.ok(levels.filter((y) => y === upper).length >= 2, 'upper roadway continues across anchor')
    assert.ok(upper - lower > 7, 'clearance between decks')
  }
  for (const [s, t] of [
    [1434.4, 0],
    [1733, 33.6],
    [1713.2, 119.1],
    [1491.6, 86.6],
  ]) {
    const fork = at(s, t)[0]
    const touches = (a, b) => Math.hypot(a.s - b.s, a.t - b.t, a.y - b.y) < 0.01
    for (const end of [fork.a, fork.b]) {
      assert.ok(
        sections.some(
          ({ a, b }) => (touches(a, end) && touches(b, fork)) || (touches(b, end) && touches(a, fork)),
        ),
        `branch must cover half the shared edge at ${s}, ${t}`,
      )
    }
  }
  for (const [s, t] of [
    [-265, 0],
    [1904, 0],
    [1490.5, 19.4],
    [1502.9, 19.1],
    [1565.4, 165.3],
    [2142, 362.5],
    [2162.4, 350.7],
  ])
    assert.ok(
      at(s, t).some((p) => Math.abs(p.y + 0.9) < 0.1),
      `street grade at ${s}, ${t}`,
    )
})

test('horizontal steel portals span both truss planes, including at every tower', () => {
  for (const s of [118, 478.3, 670.3, 970.2])
    for (const y of [56, 74, 94])
      assert.ok(
        portals.some((p) => Math.abs(p.s - s) < 4 && Math.abs(p.y - y) < 0.6),
        `portal at ${s}, ${y}`,
      )
  assert.ok(
    portals.some((p) => p.s > 200 && p.s < 400),
    'lateral bracing in West Channel',
  )
})

test('road triangles never fold over in plan and lamp posts meet their sloped decks', () => {
  const area = (a, b, c) => (b.s - a.s) * (c.t - a.t) - (b.t - a.t) * (c.s - a.s)
  for (const triangle of asphalt) assert.ok(area(...triangle) > 0, 'inverted or pinched roadway')
  // A column rising from the ground may meet its deck but must not
  // pierce another one on the way up, even at the stacked Queens turns.
  assert.ok(columns.length > 0)
  for (const p of columns) {
    for (const [a, b, c] of asphalt) {
      const total = area(a, b, c)
      const u = area(p, b, c) / total,
        v = area(p, c, a) / total,
        w = 1 - u - v
      if (Math.min(u, v, w) >= 0)
        assert.ok(p.y < a.y * u + b.y * v + c.y * w, `column in roadway at ${p.s}, ${p.t}`)
    }
  }
  // Two crossed plates per lamp. Allow for the pole radius at a panel seam.
  assert.equal(feet.length, vertices.filter((p) => p.color === 0xffe2a2).length / 2)
  for (const p of feet) {
    const grounded = asphalt.some(([a, b, c]) => {
      const total = area(a, b, c)
      const u = area(p, b, c) / total,
        v = area(p, c, a) / total,
        w = 1 - u - v
      return Math.min(u, v, w) >= -0.03 && Math.abs(p.y - (a.y * u + b.y * v + c.y * w)) < 0.04
    })
    assert.ok(grounded, `detached post at ${p.s}, ${p.t}`)
  }
})
