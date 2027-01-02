import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { Vector3 } from 'three'
import { assertTriangleAreas, depthHit } from '../support/house-mesh.js'
import { walkSurface } from '../src/blocks.js'
import { indexSurface } from '../src/surfaces.js'
import { places, TILE } from '../src/geo.js'
import { Batch, buildLayers, decode, features } from '../src/tiles.js'
import { plaza } from '../src/times-plaza.js'
import { monitor, eyeScreen } from '../src/times-screen.js'
import { campaign } from '../src/times-art.js'
import { lettering } from '../src/lettering.js'
import { times } from '../src/times.js'
import { sightline, stride } from '../src/walk.js'

const batch = times()
const { position, index, detail, tint } = batch
const tile = readFileSync(new URL('../public/harbor/14-4824-6157.gz', import.meta.url))
const buildings = [...features(decode(gunzipSync(tile)).building)]
const unit = TILE / 4096

test('the stone finish is confined to the top of the Duffy apron', () => {
  const corners = []
  for (let i = 0; i < detail.length; i += 3) {
    if (detail[i + 2] !== -10) continue
    assert.ok(Math.abs(position[i + 1] + 0.672) < 0.001)
    corners.push([position[i], position[i + 2]])
  }
  assert.equal(corners.length, 4)
  const sides = corners.map(([x, z], i) => {
    const [u, v] = corners[(i + 1) % corners.length]
    return Math.round(Math.hypot(x - u, z - v) * 10)
  })
  assert.deepEqual(sides, [128, 580, 128, 580])
})

test('folds, bevels and pointed ribbon ends have area after packing', () => {
  const points = Array.from({ length: position.length / 3 }, (_, i) =>
    new Vector3().fromArray(position, i * 3),
  )
  assertTriangleAreas(points, index, 1e-7, 'Times Square triangle')
})

test('Times Square fits one finite opaque batch with luminous artwork', () => {
  assert.ok(index.length > 0 && index.length < 20000 * 3)
  assert.equal(index.length % 3, 0)
  assert.ok(index.every((i) => i * 3 < position.length))
  assert.equal(position.length, tint.length)
  assert.equal(position.length, detail.length)
  assert.ok(position.every(Number.isFinite))
  assert.ok(
    detail.every(
      (v, i) =>
        Number.isFinite(v) &&
        (i % 3 !== 2 || v === -10 || v === 0 || v === 9 || v === monitor || v === 9.25 || v === 9.375),
    ),
  )
  for (let i = 0; i < position.length; i += 3) {
    if (position[i + 1] < 5.55) {
      const x = position[i],
        z = position[i + 2]
      const duffy = x > 1574 && x < 1615 && z > -5050 && z < -4980
      const westSeat = x > 1541 && x < 1546 && z > -4936 && z < -4924
      const eastSeat = x > 1561 && x < 1568 && z > -4953 && z < -4943
      const ticker = x > 1536 && x < 1549 && z > -4963 && z < -4940
      assert.ok(ticker || duffy || ((westSeat || eastSeat) && position[i + 1] < 0))
    }
  }
})

test('Uptown, downtown and both sides have lit screens flush to bundled OFM walls', () => {
  for (const [id, x0, y0] of [
    [2586192492, 3591, 1099],
    [1092857440, 3227, 1886],
    [2586461490, 3372, 1481],
    [2590643450, 3462, 1461],
  ]) {
    const shell = buildings.find((f) => f.id === id)
    assert.ok(!shell.properties.hide_3d)
    const start = (p) => p.x === x0 && p.y === y0
    const ring = shell.loadGeometry().find((points) => points.some(start))
    const { x, y } = ring[ring.findIndex(start) + 1]
    const dx = x0 - x,
      dz = y0 - y,
      length = Math.hypot(dx, dz)
    let count = 0,
      min = Infinity,
      max = -Infinity
    for (let i = 0; i < position.length; i += 3) {
      if (detail[i + 2] !== monitor || position[i + 1] > shell.properties.render_height) continue
      const a = position[i] - x * unit,
        b = position[i + 2] - (y - 12288) * unit
      const u = (a * dx + b * dz) / length,
        d = (b * dx - a * dz) / length
      if (u < 0 || u > length * unit || d < 0.7 || d > 1) continue
      min = Math.min(min, u)
      max = Math.max(max, u)
      count++
    }
    assert.ok(count > 100 && max - min > 0.9 * length * unit, `screen on ${id}`)
  }
})

test('46th Street: both corner prints and the two recessed or raised gantries meet their mounts', async () => {
  const houses = new Batch()
  for (const bin of [1022653, 1022660, 1024741]) {
    const { draw } = await import(`../src/houses/manhattan/${bin}.js`)
    const spec = JSON.parse(readFileSync(new URL(`../surveys/${bin}.json`, import.meta.url)))
    draw(houses, spec)
  }
  const { position, detail } = houses.pack()
  // Project the packed luminous vertices back into each street wall. In
  // particular, the upper Miller panel must not be on the rear party wall.
  function board([x, z], [u, v], depth, left, right, bottom, top) {
    const length = Math.hypot(u - x, v - z)
    const c = (u - x) / length, s = (v - z) / length
    const corners = new Set()
    for (let i = 0; i < position.length; i += 3) {
      if (detail[i + 2] !== monitor) continue
      const dx = position[i] - x * unit, dz = position[i + 2] - (z - 12288) * unit
      if (Math.abs(dz * c - dx * s - depth) > 0.002) continue
      for (const edge of [left, right])
        for (const y of [bottom, top])
          if (Math.abs(dx * c + dz * s - edge) < 0.002 && Math.abs(position[i + 1] - y) < 0.002)
            corners.add(`${edge},${y}`)
    }
    assert.equal(corners.size, 4, `board at ${x},${z} above ${bottom}`)
  }
  const side = Math.hypot(61, 34) * unit, center = Math.hypot(11, 43) * unit / 2
  const mid = 17 * unit / 2
  board([3527, 1340], [3519, 1355], 0.3, mid - 3.7, mid + 3.7, 5.6, 15.06)
  board([3588, 1374], [3527, 1340], 0.3, side - 7.86, side - 0.14, 5.6, 15.06)
  board([3559, 1282], [3546, 1306], 0.28, 0.31, 11.24, 6.92, 13.32)
  board([3559, 1282], [3546, 1306], 0.77, 0.45, Math.hypot(13, 24) * unit - 0.45, 17.4, 36.4)
  board([3451, 1199], [3462, 1156], -0.59, center - 8.5, center + 8.5, 17.58, 25.88)
})

test('46th Street: walk under projecting trim and lights, but keep the same surfaces in flight', async () => {
  for (const bin of [1022653, 1022660, 1024741, 1024749]) {
    const { draw } = await import(`../src/houses/manhattan/${bin}.js`)
    const spec = JSON.parse(readFileSync(new URL(`../surveys/${bin}.json`, import.meta.url)))
    const mesh = new Batch()
    draw(mesh, spec)
    const { position, index, overhangs } = mesh.pack()
    const sample = indexSurface(position, index, Infinity, overhangs)
    // Both corner buildings have a return on edge 3. The other two are mid-block.
    for (const edge of bin === 1022653 || bin === 1022660 ? [0, 3] : [0]) {
      const [x, z] = spec.ring[edge], [u, v] = spec.ring[(edge + 1) % 4]
      const span = Math.hypot(u - x, v - z), c = (u - x) / span, s = (v - z) / span
      let overhead = 0
      for (let along = 0.05; along < span * unit; along += 0.2) {
        for (const out of [0.15, 0.25, 0.3, 0.5, 0.7, 0.8, 1.5]) {
          const a = x * unit + c * along - s * out, b = z * unit + s * along + c * out
          assert.equal(sample(a, b, -0.68, -0.68), -0.68, `${bin} edge ${edge} at ${along}, ${out}`)
          if (sample(a, b) > 3) overhead++
        }
      }
      assert.ok(overhead > 0, `${bin} edge ${edge} has no overhang`)
    }
  }
})

test('Only the ticket booth ring is omitted; both lanes climb 27 risers to the back rail', () => {
  const booth = buildings.find((f) => f.id === 2586192400)
  const building = { length: 1, feature: () => booth }
  const layers = buildLayers({ building }, 4824, 6157, () => null)
  assert.equal(
    layers.reduce((n, layer) => n + layer.buildings.length / 5, 0),
    2,
  )
  const [r2, r1, l1, l2] = booth.loadGeometry().find(([p]) => p.x === 3557 && p.y === 1159)
  const query = walkSurface('times', batch)
  const shells = layers.map((layer) => indexSurface(layer.position, layer.index))
  const ground = (x, z) =>
    query(
      x,
      z,
      shells.reduce((h, sample) => sample(x, z, h), -1.05),
    )
  for (const t of [0.17, 0.71]) {
    const lerp = (a, b) => (a + t * (b - a)) * unit
    const x = lerp(l1.x, r1.x),
      z = lerp(l1.y, r1.y) - 3 * TILE
    const yaw = Math.atan2(lerp(l2.x, r2.x) - x, z + 3 * TILE - lerp(l2.y, r2.y))
    const p = { x: x - 3 * Math.sin(yaw), z: z + 3 * Math.cos(yaw), yaw }
    const start = ground(p.x, p.z) + 1.68
    p.y = start
    let last = p.y,
      steps = 0
    for (let i = 0; i < 80; i++) {
      stride(p, ground, 1, 0, 0.3)
      if (p.y > last + 0.1) steps++
      last = p.y
    }
    assert.equal(steps, 27)
    assert.ok(Math.abs(p.y - start - 4.9) < 0.01)
  }
})

test('Long Broadway seats stay on the flanks; both walk approaches are clear', () => {
  const surface = walkSurface('times', batch)
  for (const [x, z] of [
    [3410.5, 1395],
    [3457, 1355.5],
  ]) {
    const h = surface(x * unit, (z - 12288) * unit, -1.05)
    assert.ok(h > -0.15 && h < -0.13)
  }
  for (let i = 0; i < 45; i++) {
    const yaw = (22 * Math.PI) / 180
    assert.equal(surface(1546 + i * Math.sin(yaw), -4919 - i * Math.cos(yaw), -1.05), -1.05)
  }
  for (const [x, z, angle, grade] of [
    [1559, -4955, 25, -1.05],
    [1587, -4994, 21, -0.672],
    [1586.12, -5009.87, 29.5, -0.672],
  ]) {
    const yaw = (angle * Math.PI) / 180
    for (let t = 0; t < 12; t += 0.25)
      assert.ok(Math.abs(surface(x + t * Math.sin(yaw), z - t * Math.cos(yaw), -1.05) - grade) < 0.01)
  }
  for (const [x, z] of [
    [1587, -5005],
    [1591, -5004],
  ]) {
    assert.ok(Math.abs(surface(x, z, -1.05) + 0.672) < 0.01)
  }
})

test('The outdoor stage wraps 47th and the lit mast rises above the ball', () => {
  function luminous(x, z, y, r, kind = monitor) {
    for (let i = 0; i < position.length; i += 3) {
      if (detail[i + 2] !== kind) continue
      if (
        Math.hypot(position[i] - x * unit, position[i + 2] - (z - 12288) * unit, position[i + 1] - y) < r
      )
        return true
    }
    return false
  }
  for (const [x, z] of [
    [3652, 1208],
    [3609, 1185],
    [3579, 1245],
  ]) {
    assert.ok(luminous(x, z, 6.3, 0.12))
    assert.ok(luminous(x, z, 34.14, 0.12))
  }
  assert.ok(luminous(3230, 1912, 153.6, 0.2, 9))
})

test('Artwork stays in its bezel even on translated screens', () => {
  for (const [title, w, h] of [
    ['RAIL', 32.3, 13],
    ['VEIL', 17.7, 21.55],
    ['FIZZ', 17.62, 22.2],
  ]) {
    let vertices = 0
    function face(points) {
      assert.ok(points.length === 3 || points.length === 4)
      vertices += points.length
      for (const [x, y, d] of points)
        assert.ok(x >= 3 && x <= 3 + w && y >= 19 && y <= 19 + h && d > 0.77 && d < 1.2, title)
    }
    function panel(x, y, d, width, height) {
      face([
        [x - width / 2, y, d],
        [x + width / 2, y, d],
        [x + width / 2, y + height, d],
      ])
    }
    campaign({ face, panel }, 3 + w / 2, 19, w, h, title, lettering)
    assert.ok(vertices > 0 && vertices < 1500)
  }
})

test('plaza furniture has no stretched faces across the apron or suspended rails', () => {
  let panels = 0
  plaza(
    {
      face(points) {
        panels++
        for (const [x, y, z] of points) {
          assert.ok(Math.abs(x) < 6.4 && y < 4 && z >= -57 && z < 1.65)
          for (const [u, , v] of points) assert.ok(Math.hypot(x - u, z - v) < 3)
        }
      },
    },
    -0.672,
  )
  assert.ok(panels > 500)
})

test('the night mark is around the corner, hidden from the Red Steps', () => {
  const points = []
  eyeScreen(
    {
      face(vertices, color, kind) {
        assert.equal(kind, monitor)
        assert.equal(color, 0x83869e)
        points.push(...vertices)
      },
    },
    0,
    8,
    455,
  )
  const radii = points.map(([x, y]) => Math.hypot(x, y))
  close(Math.max(...radii), 395)
  close(Math.min(...radii), 97)
  close(Math.max(...points.map(([, y]) => y)), 250)
  const night = new Set(index.subarray(batch.dayCount))
  assert.equal(night.size, points.length)
  assert.ok(index.subarray(0, batch.dayCount).every((i) => !night.has(i)))
  const center = new Vector3(1608.202, 6.939, -5068.732)
  let width = 0
  for (let i = 0; i < position.length; i += 3) {
    const eye =
      detail[i + 2] === monitor && tint[i] === 131 && tint[i + 1] === 134 && tint[i + 2] === 158
    assert.equal(eye, night.has(i / 3))
    if (!eye) continue
    close(detail[i + 1], position[i + 1])
    const vertex = new Vector3().fromArray(position, i)
    assert.ok(vertex.distanceTo(center) < 0.18)
    width = Math.max(width, 2 * Math.hypot(vertex.x - center.x, vertex.z - center.z))
  }
  assert.ok(width > 0.33 && width < 0.35)

  // Test the opaque geometry, not just the direction of the starting camera.
  const mesh = Array.from({ length: position.length / 3 }, (_, i) =>
    new Vector3().fromArray(position, i * 3),
  )
  function visible(x, y, z) {
    const origin = new Vector3(x, y, z)
    const direction = center.clone().sub(origin).normalize().toArray()
    const hit = depthHit(mesh, index.subarray(0, batch.dayCount), detail, [x, y, z], direction)
    return !hit || hit.distance > origin.distanceTo(center)
  }
  assert.ok(visible(1599.85, 1.008, -5072.49))
  assert.ok(!visible(1586.12, 1.008, -5009.87))
  assert.ok(!visible(1596.41, 3.186, -5032.77))
  assert.ok(!visible(3529 * unit, 5.91, (1143 - 12288) * unit))
  function close(a, b) {
    assert.ok(Math.abs(a - b) < 1e-5)
  }
})

test('the Red Steps starting view has a clear ground target down the aisle', () => {
  const stop = places.find((s) => s.walk === 'duffy'),
    { yaw } = stop.streetView
  const floor = walkSurface('times', batch)
  const path = sightline(
    { ...stop, y: 1.68 - 0.672 },
    { x: Math.sin(yaw), z: -Math.cos(yaw), y: -1.68 / 12 },
    (x, z) => floor(x, z, -1.05),
  )
  assert.ok(path)
  assert.ok(Math.abs(Math.hypot(path.at(-1).x - stop.x, path.at(-1).z - stop.z) - 12) < 0.1)
})
