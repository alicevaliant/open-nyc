import { test } from 'node:test'
import assert from 'node:assert/strict'
import { BufferAttribute, BufferGeometry, Mesh, Scene } from 'three'
import { layout, maxProps } from '../src/road-layout.js'
import { streets } from '../src/streets.js'

const p = { x: 0, y: 15, z: 0 }
const avenue = [-90, 0, 90, 0, 7, 0]
const tiles = [[...avenue, 0, 0, 0, 80, 5, 0]]
const hydrants = [[-20, 9, 'west']]
const curbs = [[[-50, 8], [-10, 8], [0, 8]]]

test('measured setback transfers to the drawn sidewalk, replacing nearby illustrative props', () => {
  const original = layout(tiles, p).items
  const fitted = layout(tiles, p, { hydrants, curbs }).items
  const west = fitted.find((o) => o.id === 'west')
  assert.deepEqual([west.type, west.x, west.y, west.z], ['hydrant', -20, -0.68, 8])
  assert.ok(original.some((o) => o.type === 'hydrant' && o.x < 0))
  assert.ok(!fitted.some((o) => o.type === 'hydrant' && o.x < 0 && !o.id))
  assert.ok(fitted.some((o) => o.type === 'hydrant' && !o.id), 'far corner still illustrated')
  assert.ok(fitted.every((o) => o === west || Math.hypot(o.x - west.x, o.z - west.z) > 1.85))
  const far = [[[30, 8], [70, 8]]]
  const fallback = layout(tiles, p, { hydrants, curbs: far }).items.find((o) => o.id === 'west')
  assert.equal(fallback.z, 7.68, 'a distant segment on the same line is not a curb match')
})

test('only the unbroken side of a T has pavement to support a fixture', () => {
  const input = [
    [0, -8, 'north'],
    [0, 8, 'south'],
    [-40, 20, 'off-road'],
    [0, -8, 'duplicate'],
  ]
  const { items } = layout(tiles, p, { hydrants: input })
  assert.deepEqual(items.filter((o) => o.id).map((o) => [o.id, o.x, o.z]), [['north', 0, -7.68]])
  assert.deepEqual(layout(tiles, p, { curbs, hydrants: [] }), layout(tiles, p))
})

test('mapped hydrants share the paving and instance caps', () => {
  const dense = Array.from({ length: 300 }, (_, i) => [i - 150, 8, String(i)])
  const { items, paving } = layout([[-200, 0, 200, 0, 7, 0]], p, { hydrants: dense })
  assert.equal(items.length, maxProps)
  assert.ok(paving.index.length < 36000)
  assert.ok(items.some((o) => o.id))
  assert.ok(items.every((o, i) => !i || items[i - 1].dist <= o.dist))
})

test('a new municipal snapshot refreshes a stationary view only once', () => {
  const street = streets(new Scene(), undefined, ({ position, index }) => {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(position, 3))
    geometry.setIndex(new BufferAttribute(index, 1))
    return new Mesh(geometry)
  })
  const snapshot = { hydrants, curbs }
  street.update(p, tiles)
  const initial = street.paving
  street.update(p, tiles, undefined, snapshot)
  const loaded = street.paving
  assert.notEqual(initial, loaded)
  street.update(p, tiles, undefined, snapshot)
  assert.equal(street.paving, loaded)
  street.update(p, tiles)
  assert.notEqual(street.paving, loaded)
})
