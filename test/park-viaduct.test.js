import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { BufferAttribute, BufferGeometry, Mesh, Scene } from 'three'
import { partition } from '../src/districts.js'
import { places, rad, TILE } from '../src/geo.js'
import { parkViaduct } from '../src/park-viaduct.js'
import { pedestrian } from '../src/pedestrian.js'
import { streets } from '../src/streets.js'
import { citySurface, indexSurface } from '../src/surfaces.js'
import { Batch, buildLayers, decode, features } from '../src/tiles.js'

const layers = decode(gunzipSync(readFileSync('public/harbor/14-4825-6157.gz')))
const batches = buildLayers(layers, 4825, 6157, () => null)
const target = places.find((p) => p.walk === 'grand-central')
const close = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)
const c = Math.cos(29.3 * rad), s = Math.sin(29.3 * rad)
const point = (x, d) => [2220.883 + x * c - d * s, -4263.443 + x * s + d * c]

function mesh(batch) {
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(batch.position, 3))
  g.setIndex(new BufferAttribute(batch.index, 1))
  g.userData.upperStart = batch.upperStart
  return new Mesh(g)
}
const parts = batches.map((batch) => {
  partition(batch, TILE, -3 * TILE)
  return mesh(batch)
})
const street = streets(new Scene(), undefined, mesh)
const view = {
  tileAt: () => parts,
  ground: () => 0,
  landmarks: mesh({ position: new Float32Array(), index: new Uint32Array() }),
  street,
  setWalking() {},
}
const roads = batches[0].roads
parts[0].userData.roads = roads
const sample = citySurface(view)

test('Grand Central drops in place; walk and tap west under Park, return and continue east', () => {
  const p = { ...target, y: 1 }
  const walker = pedestrian(view, p)
  assert.ok(walker.drop({ ...target, y: 1 }))
  close(p.x, target.x)
  close(p.z, target.z)
  close(p.y, 1)
  close(p.yaw, target.streetView.yaw)
  const yaw = 299 * rad
  p.yaw = yaw
  assert.ok(walker.path({ x: Math.sin(yaw), y: -1.68 / 30, z: -Math.cos(yaw) }))
  // In the flat model the 11th 1.3 m stride slides 0.126 m, then stalls.
  for (const [count, sign] of [[26, 1], [93, -1]]) {
    for (let i = 0; i < count; i++) {
      const { x, z } = p
      walker.move(sign, 0, 1.3 / 1.95, false)
      close(p.x, x + sign * 1.3 * Math.sin(yaw))
      close(p.z, z - sign * 1.3 * Math.cos(yaw))
      close(p.y, 1)
      street.update(p, [roads])
      if (i === 14 && sign === 1) {
        assert.ok(walker.restore({ ...p }))
        assert.equal(walker.restore({ ...p, y: p.y + 0.5 }), false)
      }
    }
  }
  assert.ok(p.x > 2301)
})

test('deck follows the ramp in both directions while street traffic, abutment and shell stay solid', () => {
  street.update({ ...target, y: 1 }, [roads])
  for (const [first, last, step] of [[168, 4, -0.25], [4, 168, 0.25]]) {
    let previous = step < 0 ? -0.86 : 6.7
    for (let d = first; d !== last; d += step) {
      const q = point(0.4, d)
      const h = sample(...q, previous)
      assert.ok(Math.abs(h - previous) < 0.04, `step at ${d}: ${previous} to ${h}`)
      close(h, sample(...q)) // flight uses the full surface
      previous = h
    }
  }
  for (const [d, h] of [[5, -0.68], [16, -0.86], [26.5, -0.68], [100, -0.86], [107, -0.68]]) {
    for (let x = -4; x <= 4; x++) {
      const q = point(x, d)
      close(sample(...q, -0.68), h)
      assert.ok(sample(...q) > 4.5)
    }
  }
  const car = street.cars.find((item) => {
    const [x, z] = point(3.8, 22.9)
    return Math.hypot(item.x - x, item.z - z) < 1
  })
  assert.ok(car)
  close(sample(car.x, car.z, -0.86), car.top)
  assert.ok(sample(...point(6.04, 16), 6.5) > 7) // cap of the east guard
  close(sample(...point(0, 45), -0.68), 4)
  close(sample(...point(0, 110), -0.68), -0.76)
  assert.ok(sample(...point(0, 112), -0.68) > 4)
})

test('an incomplete match keeps ordinary bridge heights and the same traffic network', () => {
  const source = [...features(layers.transportation)]
  const remaining = source.filter((f) => f.id !== 9889564752)
  const transportation = { length: remaining.length, feature: (i) => remaining[i] }
  const baseline = buildLayers({ transportation }, 4825, 6157, () => null)
  assert.deepEqual(baseline[0].roads, roads)
  assert.equal(baseline[0].upperStart, undefined)
  const ordinary = citySurface({ ...view, tileAt: () => baseline.map(mesh) })
  close(ordinary(...point(0, 26.5), -0.68), 1.5)
})

test('girders clear both streets and terminal forks join the original loop without a step', () => {
  const m = new Batch()
  const upperStart = parkViaduct(features(layers.transportation)).draw(m)
  const { index, position } = m.pack()
  assert.ok(index.length < 1000 * 3 && position.every(Number.isFinite))
  const top = indexSurface(position, index)
  // Invert y to find the lowest beam, not just the top of the roadway.
  const inverted = position.map((v, i) => i % 3 === 1 ? -v : v)
  const underside = indexSurface(inverted, index.filter((v) => v >= upperStart))
  for (const d of [9, 16, 23, 26.5, 29, 97, 100, 103]) {
    for (let x = -5; x <= 5.75; x += 0.25) {
      const bottom = -underside(...point(x, d))
      assert.ok(bottom > 3.5 && bottom < 6.5, `underside ${bottom} at ${x}, ${d}`)
    }
  }
  // Just inside the junctions with ways 3591809822 and 15286746862.
  close(top(...point(-33.565, -7.109)), 1.5)
  close(top(...point(52.977, -19.342)), 1.5)
})
