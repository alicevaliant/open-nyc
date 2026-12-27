import assert from 'node:assert/strict'
import test from 'node:test'
import * as THREE from 'three'
import { parking } from '../src/parking.js'
import { bindBays, layout, maxProps } from '../src/road-layout.js'
import { Batch } from '../src/tiles.js'

const box = (x, z, w, d) => [
  [x, z],
  [x + w, z],
  [x + w, z + d],
  [x, z + d],
]

test('asphalt fills the measured outline, including narrow lots but excluding islands', () => {
  const main = new Batch(),
    near = new Batch()
  parking(main, near)
  assert.equal(main.pos.length, 0)
  main.vertex(0, 0, 0, 0)
  const lots = [[box(0, 0, 48, 37), box(3, 4, 8, 3).reverse()], [box(-50, 0, 42, 3)]]
  const cleared = []
  parking(main, near, lots, { triangles: (p, t) => cleared.push(t.length) })
  assert.equal(cleared.length, lots.length)
  const { position: p, index, detail } = main.pack()
  let area = 0,
    surface = 0
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = Array.from(index.subarray(i, i + 3), (j) => j * 3)
    assert.ok(a && b && c)
    assert.equal(detail[a + 2], -1)
    if ([a, b, c].some((j) => p[j + 1] < -2)) continue
    for (const j of [a, b, c]) assert.equal(p[j + 1], Math.fround(-0.807))
    surface += 3
    area += Math.abs((p[b] - p[a]) * (p[c + 2] - p[a + 2]) - (p[b + 2] - p[a + 2]) * (p[c] - p[a])) / 2
  }
  assert.equal(cleared[0] + cleared[1], surface)
  assert.equal(area, 48 * 37 - 8 * 3 + 42 * 3)
  assert.ok(near.indices.length > 0)
  for (let i = 0; i < near.pos.length; i += 3) assert.ok(near.pos[i] > 0, 'no detailing in the sliver')
})

test('outer and island faces extend below uneven grades and diverge at shared edges', () => {
  const main = new Batch()
  // Even a reversed neighbor or same-winding island should flare away from the asphalt.
  const lots = [[box(0, 0, 20, 20), box(5, 5, 10, 10)], [box(20, 0, 10, 20).reverse()]]
  parking(main, new Batch(), lots)
  const { position, index } = main.pack()
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3))
  geometry.setIndex(new THREE.BufferAttribute(index, 1))
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }))
  function across(x, y, z, dx, dz) {
    const start = new THREE.Vector3(x - dx, y, z - dz)
    return new THREE.Raycaster(start, new THREE.Vector3(dx, 0, dz), 0, 2).intersectObject(mesh)
  }
  // Probe from the exposed side just under the lip, at road and planting levels,
  // and below bare terrain. No gap or protrusion wider than a few centimetres.
  for (const y of [-0.81, -0.9, -1.35, -2.01]) {
    for (const [x, z, dx, dz] of [
      [0, 10, 1, 0],
      [30, 10, -1, 0],
      [10, 0, 0, 1],
      [10, 20, 0, -1],
      [5, 10, -1, 0],
      [15, 10, 1, 0],
      [10, 5, 0, -1],
      [10, 15, 0, 1],
    ]) {
      const [hit] = across(x, y, z, dx, dz)
      assert.ok(hit && hit.distance > 0.95 && hit.distance < 1, `edge ${x},${z} at ${y}`)
    }
    const hits = across(20, y, 10, 1, 0)
    assert.equal(hits.length, 2)
    assert.ok(hits[0].distance < 1 && hits[1].distance > 1)
  }
})

test('entire runs fit a rotated lot without bridging a thin notch or island', () => {
  const main = new Batch(),
    near = new Batch()
  near.vertex(0, 0, 0, 0)
  const lot = [
    [
      [0, 0],
      [31, 0],
      [31, 13],
      [31.3, 13],
      [31.3, 0],
      [56, 0],
      [56, 36],
      [0, 36],
    ],
    box(9, 1, 0.2, 32).reverse(),
  ]
  const rotate = ([x, z]) => [3214 + 0.8 * x - 0.6 * z, -8837 + 0.6 * x + 0.8 * z]
  parking(main, near, [lot.map((ring) => ring.map(rotate))])
  const { position: p, index } = near.pack()
  const heights = new Set(),
    roofs = new Set()
  for (let i = 0; i < index.length; i += 3) {
    const ids = Array.from(index.subarray(i, i + 3), (j) => j * 3)
    const xs = [],
      zs = []
    for (const j of ids) {
      assert.ok(j > 0)
      const x = p[j] - 3214,
        z = p[j + 2] + 8837
      xs.push(0.8 * x + 0.6 * z)
      zs.push(0.8 * z - 0.6 * x)
      heights.add(p[j + 1].toFixed(2))
      if (p[j + 1] > 0.6) roofs.add(near.colors.slice(j, j + 3).join())
    }
    const left = Math.min(...xs),
      right = Math.max(...xs),
      top = Math.min(...zs),
      bottom = Math.max(...zs)
    assert.ok(left > 0 && right < 56 && top > 0 && bottom < 36)
    assert.ok(left > 31.3 || right < 31 || top > 13)
    assert.ok(left > 9.2 || right < 9 || top > 33 || bottom < 1)
    const [a, b, c] = ids
    const edge = (j) => [0, 1, 2].map((k) => p[j + k] - p[a + k])
    const [x, y, z] = edge(b),
      [u, v, w] = edge(c)
    assert.ok(Math.hypot(y * w - z * v, z * u - x * w, x * v - y * u) > 1e-6)
  }
  assert.ok(heights.size >= 8 && roofs.size > 3, 'varied parked vehicles')
  assert.ok(
    near.colors.some(
      (r, i) => i % 3 === 0 && r === 24 && near.colors[i + 1] === 101 && near.colors[i + 2] === 172,
    ),
    'blue access bay',
  )
})

test('detail is deterministic and capped per tile, without starving later lots', () => {
  const lots = Array.from({ length: 154 }, (_, i) => [
    box((i % 14) * 100, Math.floor(i / 14) * 100, 90, 90),
  ])
  function draw() {
    const main = new Batch(),
      near = new Batch()
    parking(main, near, lots)
    // Per rectangular lot: two asphalt triangles, four side quads and eight vertices.
    assert.equal(main.indices.length, 30 * lots.length)
    assert.equal(main.pos.length, 24 * lots.length)
    assert.ok(near.indices.length <= 5120 * 3 && near.pos.length <= 9000 * 3)
    const seen = new Set()
    for (let i = 0; i < near.pos.length; i += 3)
      seen.add(Math.floor(near.pos[i] / 100) + 14 * Math.floor(near.pos[i + 2] / 100))
    assert.equal(seen.size, lots.length)
    return near.pack()
  }
  assert.deepEqual(draw(), draw())
})

test('nearby occupied bays share the fleet cap and disappear with their owning road buffer', () => {
  const slots = parking(new Batch(), new Batch(), [[box(0, 0, 95, 90)]])
  const roads = new Float32Array(),
    p = { x: 48, z: 45 }
  bindBays(roads, slots)
  const { items } = layout([roads], p)
  assert.ok(items.length > 15 && items.length <= 56 && items.length <= maxProps)
  for (const a of items) {
    assert.ok(a.bay && a.x > 0 && a.z > 0 && a.x < 95 && a.z < 90)
    for (const b of items) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) >= 2.6)
  }
  assert.deepEqual(layout([roads], { x: 290, z: 290 }).items, [])
  assert.deepEqual(layout([new Float32Array()], p).items, [])
})
