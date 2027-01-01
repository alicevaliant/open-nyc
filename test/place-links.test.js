import assert from 'node:assert/strict'
import test from 'node:test'
import { fitted } from '../src/storefronts.js'
import { areas } from '../src/neighborhoods.js'
import { properties } from '../src/park-directory.js'
import { linkedPlace, namedStop, placeLink } from '../src/ui/links.js'

test('the public entrance faces the red steps; explicit views and local addresses take priority', () => {
  const start = linkedPlace('', false)
  assert.equal(start.walk, 'duffy')
  assert.equal(start, linkedPlace('#walk=duffy', false))
  assert.equal(linkedPlace('#walk=shubert-alley', false).walk, 'shubert-alley')
  assert.equal(linkedPlace('', true), undefined)
  const harbor = linkedPlace('#place=lower-manhattan', false)
  assert.equal(harbor.name, 'Lower Manhattan')
  assert.equal(placeLink(harbor), '#place=lower-manhattan')
})

test('a fitted storefront resolves to its authored view before the generic shop parser', () => {
  for (const shop of fitted) {
    if (!shop.hash) continue
    assert.equal(linkedPlace(shop.hash, false), shop.stop)
    assert.equal(linkedPlace(placeLink(shop.stop), false), shop.stop)
  }
  const frame = '#walk=shop:1,-2,0'
  const place = linkedPlace(frame, false)
  assert.equal(place.streetView.shop, true)
  assert.equal(place.streetView.yaw, Math.PI)
  assert.equal(linkedPlace(frame + ',contributor', false), undefined)
})

test('directory links round-trip in city mode but do not open from a local-only view', () => {
  for (const place of [areas[0], properties[0]]) {
    const hash = placeLink(place)
    assert.equal(linkedPlace(hash, false), place)
    assert.equal(linkedPlace(hash, true), undefined)
  }
})

test('a finder hit with a mapped wall shares the direct shop landing, without adding a landmark', () => {
  const q = namedStop({ x: 1, z: -2, facing: 0, name: 'A shop' })
  const direct = linkedPlace('#walk=shop:1,-2,0', false)
  assert.deepEqual(q.streetView, direct.streetView)
  assert.deepEqual(q.view, direct.view)
  assert.deepEqual(q.lookAt, { x: 1, z: -2 })
  assert.equal(q.name, 'A shop')
})

test('a corner or an unmapped door is a target, not an assumed sidewalk entry', () => {
  for (const facing of [undefined, null]) {
    const stop = namedStop({ name: 'Corner', x: 300, z: -500, facing })
    assert.equal(stop.streetView, undefined)
    assert.deepEqual(stop.lookAt, { x: 300, z: -500 })
    assert.ok(Math.abs(stop.view.z - stop.view.y / Math.tan(stop.view.pitch) - stop.z) < 1e-8)
  }
})
