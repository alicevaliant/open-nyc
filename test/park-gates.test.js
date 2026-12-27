import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { BufferAttribute, BufferGeometry, Mesh } from 'three'
import { ORIGIN, TILE } from '../src/geo.js'
import { shellFor } from '../src/inventory.js'
import { liftBuildings, parkIndex, parkPoint, readPark } from '../src/relief.js'
import { citySurface } from '../src/surfaces.js'
import { buildLayers, decode } from '../src/tiles.js'
import { places } from '../src/geo.js'
import { parkWalk } from '../src/park-walk.js'
import { mallart } from '../src/mallart.js'
import { belvedere } from '../src/belvedere.js'
import { needle } from '../src/needle.js'
import { bethesda } from '../src/bethesda.js'
import { balto } from '../src/balto.js'
import { northgarden } from '../src/northgarden.js'
import { eye, landing, stride } from '../src/walk.js'

const load = (name) => gunzipSync(readFileSync(new URL(`../public/${name}.gz`, import.meta.url)))
const park = readPark(load('central-park'))
const tiles = new Map()

function mesh({ position, index, buildings }) {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(position, 3))
  geometry.setIndex(new BufferAttribute(index, 1))
  geometry.userData.buildings = buildings
  liftBuildings(geometry, park.ground)
  return new Mesh(geometry)
}

// Base walks, before nearby cars and street furniture stream in.
const surface = citySurface({
  ground: park.ground,
  street: {},
  landmarks: mesh({ position: new Float32Array(), index: new Uint32Array() }),
  tileAt(x, z) {
    const tx = ORIGIN[0] + Math.floor(x / TILE),
      ty = ORIGIN[1] + Math.floor(z / TILE),
      key = `${tx},${ty}`
    if (!tiles.has(key)) {
      const layers = decode(load(`harbor/14-${tx}-${ty}`))
      const batches = buildLayers(layers, tx, ty, () => null, undefined, undefined, {
        replacement: shellFor(key),
      })
      tiles.set(key, batches.map(mesh))
    }
    return tiles.get(key)
  },
})

// OpenFreeMap footway bends, in the survey's metre grid. Start on the
// city side, cross the edge of the park mask and continue up the path.
const gates = {
  'Columbus Circle': [
    [22.2, 59.1],
    [33.9, 72.4],
    [50, 113.4],
    [58.4, 126.3],
    [72.8, 164.8],
  ],
  'Central Park West': [
    [12, 588],
    [17.7, 588.1],
    [63.2, 591],
    [81.8, 594.6],
  ],
  'East 72nd Street': [
    [859, 1025.5],
    [812, 1026.8],
    [796, 1025.7],
    [782, 1023.1],
    [770.4, 1019.8],
  ],
  'Central Park North': [
    [563.4, 4132.5],
    [564.3, 4109.2],
    [566.1, 4105],
    [575.4, 4095.7],
    [583.8, 4089],
    [590.9, 4084.6],
    [597.6, 4082.7],
    [608.2, 4081.3],
  ],
  // On these bridges, a flat generic deck would leave a step above
  // the approach before disappearing into the rising survey terrain.
  'West 77th Street': [
    [16, 1451.8],
    [24, 1450.6],
    [62.4, 1433.6],
  ],
  'Frederick Douglass Circle': [
    [30.2, 4114.9],
    [46.7, 4098.2],
    [64.9, 4080.3],
  ],
  // This low section of the walk passes through level survey triangles
  // at zero elevation. It must not drop to the city paths underneath.
  'East 106th Street': [
    [851.6, 3814.1],
    [844.9, 3814],
    [832, 3816.7],
    [833, 3778.5],
    [831.5, 3737.3],
    [832, 3677.5],
    [832.8, 3640.7],
    [832.2, 3630.5],
    [830.8, 3625.6],
    [828.2, 3620],
    [824, 3614.6],
    [811.7, 3607.8],
    [802.5, 3605.8],
    [792.5, 3607],
  ],
}

function approach(p, goal) {
  const { x, z } = parkPoint(...goal)
  const distance = Math.hypot(x - p.x, z - p.z)
  p.yaw = Math.atan2(x - p.x, p.z - z)
  for (let d = 0; d < distance; d += 0.25) stride(p, surface, 1, 0, Math.min(0.25, distance - d))
  assert.ok(Math.hypot(x - p.x, z - p.z) < 0.01, `blocked approaching ${goal}`)
}

for (const [gate, route] of Object.entries(gates)) {
  test(`Walk into Central Park at ${gate} and back out`, () => {
    const { x, z } = parkPoint(...route[0])
    const city = surface(x, z)
    assert.equal(park.surface[parkIndex(x, z)], 0)
    assert.ok(city < 0)
    const p = { x, z, y: city + 1.68 }
    for (const goal of route.slice(1)) approach(p, goal)
    assert.equal(park.surface[parkIndex(p.x, p.z)], 6) // mapped footway
    const hill = park.ground(p.x, p.z)
    assert.ok(hill > 0 && Math.abs(p.y - 1.68 - hill) < 0.01)
    for (const goal of route.toReversed().slice(1)) approach(p, goal)
    assert.ok(Math.abs(p.y - 1.68 - city) < 0.01)
  })
}

test('all Central Park entries land on their own deck with terrain, tile shells and art combined', () => {
  const layers = [mallart, belvedere, bethesda, balto, northgarden, needle].map((build) =>
    build(park.ground),
  )
  const walk = parkWalk(park, layers)
  const stops = places.filter((s) => s.streetView?.garden)
  assert.equal(stops.length, 13)
  for (const stop of stops) {
    const p = landing([], stop, (x, z) => walk(x, z, surface(x, z)))
    assert.ok(p && Math.abs(p.y - eye - stop.streetView.deck) < 0.05, stop.name)
  }
})
