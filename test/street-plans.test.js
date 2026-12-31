import assert from 'node:assert/strict'
import test from 'node:test'
import { centerPick } from '../src/plan-streets.js'

test('All NYC taps stay under the crosshair and Fly here sees the new center immediately', async (t) => {
  // Use Leaflet's real projection, maxBounds and pan behavior without painting tiles.
  function element() {
    return Object.assign(new EventTarget(), {
      style: {},
      className: '',
      clientWidth: 1024,
      clientHeight: 720,
      appendChild(child) {
        child.parentNode = this
      },
      removeChild() {},
      setAttribute() {},
    })
  }
  globalThis.window = Object.assign(new EventTarget(), {
    screen: {},
    getComputedStyle: () => ({ position: 'relative' }),
  })
  globalThis.document = Object.assign(new EventTarget(), {
    documentElement: element(),
    body: element(),
    createElement: element,
  })
  t.after(() => {
    delete globalThis.window
    delete globalThis.document
  })
  const { default: L } = await import('leaflet')
  const city = L.latLngBounds([40.49, -74.27], [40.93, -73.69])
  const container = element()
  const map = L.map(container, {
    minZoom: 8,
    maxZoom: 19,
    maxBounds: city,
    zoomControl: false,
    attributionControl: false,
    zoomAnimation: false,
  })
  for (const [width, height] of [
    [1024, 720],
    [390, 780],
  ]) {
    container.clientWidth = width
    container.clientHeight = height
    map.invalidateSize()
    map.fitBounds(city, { animate: false })
    const tap = map.layerPointToLatLng(map.latLngToLayerPoint([40.7765, -73.97145]))
    centerPick(map, tap)
    assert.equal(map.getZoom(), 12)
    assert.ok(map.getCenter().distanceTo(tap) < 0.01)
    centerPick(map, L.latLng(41, -74))
    assert.equal(map.getZoom(), 12)
    assert.ok(map.getCenter().distanceTo(tap) < 0.01)
    map.setZoom(14)
    const next = map.containerPointToLatLng([width / 2 + 100, height / 2])
    centerPick(map, next)
    assert.equal(map.getZoom(), 14)
    assert.ok(map.getCenter().distanceTo(next) < 0.01)
  }
  map.remove()
})
