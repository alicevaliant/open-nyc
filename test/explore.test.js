import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { places, project } from '../src/geo.js'
import { categories, exploreChoices, streetViews } from '../src/ui/explore.js'

test('Explore has four sets of six distinct map points and no camera links', () => {
  const points = new Set()
  assert.equal(categories.length, 4)
  for (const group of categories) {
    const rows = exploreChoices(group, '  ')
    assert.equal(rows.length, 6)
    for (const { category, point } of rows) {
      assert.equal(category, group.name)
      assert.deepEqual(Object.keys(point).sort(), ['x', 'z'])
      assert.ok(Number.isFinite(point.x) && Number.isFinite(point.z))
      points.add(`${point.x},${point.z}`)
    }
  }
  assert.equal(points.size, 24)
})

test('Explore searches across categories by name, borough and category', () => {
  const search = (text) => exploreChoices(categories[0], text).map((row) => row.name)
  assert.deepEqual(search('  MARIA hernandez '), ['María Hernández Park'])
  assert.deepEqual(search('Queens'), ['Flushing–Main Street', 'Gantry Plaza State Park'])
  assert.equal(search('train stations').length, 6)
  assert.deepEqual(search('Unknown place'), [])
})

test('station map points agree with the subway network', () => {
  const file = new URL('../public/subway/network.gz', import.meta.url)
  const { stations } = JSON.parse(gunzipSync(readFileSync(file)))
  for (const [id, name] of [[235, 'Atlantic'], [409, 'Burnside'], [701, 'Flushing']]) {
    const [, lon, lat] = stations[id]
    const [row] = exploreChoices(categories[0], name)
    assert.deepEqual(row.point, project(lon, lat))
  }
})

test('street views use published places and their original cameras', () => {
  assert.deepEqual(streetViews.map((p) => p.walk), ['fresh-pond', 'strand', 'sylvan'])
  assert.ok(streetViews.every((place) => places.includes(place) && place.streetView))
})
