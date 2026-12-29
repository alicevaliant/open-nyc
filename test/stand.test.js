import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import { places, unlisted } from '../src/geo.js'
import { stands } from '../src/stand.js'

test('places to stand are distinct public street cameras in all five boroughs', () => {
  const walks = new Set()
  for (const { place, cue } of stands) {
    assert.ok(places.includes(place))
    assert.ok(place.walk && place.streetView.entry && !place.tour)
    assert.ok(!unlisted.some((p) => p.walk === place.walk))
    assert.equal(places.filter((p) => p.walk === place.walk).length, 1)
    assert.ok(cue.trim())
    walks.add(place.walk)
  }
  assert.equal(walks.size, stands.length)
  assert.equal(new Set(stands.map(({ place }) => place.borough)).size, 5)
  assert.deepEqual(
    readdirSync(new URL('../public/stand/', import.meta.url)).sort(),
    [...walks].map((walk) => `${walk}.webp`).sort(),
  )
})
