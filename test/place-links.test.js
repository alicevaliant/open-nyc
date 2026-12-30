import assert from 'node:assert/strict'
import test from 'node:test'
import { fitted } from '../src/storefronts.js'
import { areas } from '../src/neighborhoods.js'
import { properties } from '../src/park-directory.js'
import { linkedPlace, placeLink } from '../src/ui/links.js'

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
