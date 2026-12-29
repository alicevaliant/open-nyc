import assert from 'node:assert/strict'
import test from 'node:test'
import { ORIGIN, TILE, project, rad } from '../src/geo.js'
import { districts, streetCanopy, streetTree, walkSurface } from '../src/blocks.js'
import { washington } from '../src/washington.js'
import { broadwayEl } from '../src/broadway-el.js'
import { wonderville } from '../src/wonderville.js'

const tileOf = (x, z) => `${ORIGIN[0] + Math.floor(x / TILE)},${ORIGIN[1] + Math.floor(z / TILE)}`
const tileBounds = (key) => {
  const [tx, ty] = key.split(',').map(Number)
  const x = (tx - ORIGIN[0]) * TILE,
    z = (ty - ORIGIN[1]) * TILE
  return { x, z, X: x + TILE, Z: z + TILE }
}

test('Village crown adjustments preserve the inventory and stop at the next trunk', () => {
  const tree = (x, z, height) => streetTree('4823,6158', Math.fround(x), -0.9, Math.fround(z), height)
  for (const [x, z, h] of [[-86.78, -1946.06, 12], [-143.52, -1962.52, 11], [-136.51, -1946.59, 11]]) {
    assert.deepEqual(tree(x, z, h), {
      x: Math.fround(x), y: -0.9, z: Math.fround(z), height: h, spread: 0.55,
    })
  }
  assert.equal(tree(-82.37, -1935.93, 11).spread, undefined)
})

const wells = washington().trees
const inventory = (area) =>
  area === districts.village
    ? area.plants.filter(([x, z]) => wells.every((t) => Math.hypot(x - t.x, z - t.z) >= 2.5))
    : area.plants
test('the eight planted fountain wells replace six overlapping district trees', () => {
  assert.equal(wells.length, 8)
  assert.equal(districts.village.plants.length - inventory(districts.village).length, 6)
  assert.ok(wells.every((p) => p.height > 10 && Math.abs(p.y + 0.755) < 0.01))
})

test('streetCanopy owns each remaining inventory plant in exactly one tile across boundaries', () => {
  for (const [name, area] of Object.entries(districts)) {
    const byTile = new Map()
    for (const plant of inventory(area)) {
      const key = tileOf(plant[0], plant[1])
      if (!byTile.has(key)) byTile.set(key, [])
      byTile.get(key).push(plant)
    }
    const seen = []
    for (const [key, expected] of byTile) {
      const { x, z, X, Z } = tileBounds(key)
      // A disk boundary crossing a tile boundary still leaves each plant in its own tile.
      const out = streetCanopy(key, new Float32Array(0))
      assert.equal(out.length, expected.length * 4, `${name} ${key} count`)
      for (let i = 0; i < expected.length; i++) {
        const [px, pz, py, ph] = expected[i]
        // Crown layout shared with grove: x, base y, z, height.
        assert.ok(Math.abs(out[i * 4] - px) < 1e-2, `${name} ${key} x`)
        assert.ok(Math.abs(out[i * 4 + 1] - py) < 1e-2, `${name} ${key} y`)
        assert.ok(Math.abs(out[i * 4 + 2] - pz) < 1e-2, `${name} ${key} z`)
        assert.ok(Math.abs(out[i * 4 + 3] - ph) < 1e-2, `${name} ${key} height`)
        assert.ok(out[i * 4] >= x && out[i * 4] < X, `${name} ${key} x in bounds`)
        assert.ok(out[i * 4 + 2] >= z && out[i * 4 + 2] < Z, `${name} ${key} z in bounds`)
        seen.push([px, pz, ph])
      }
    }
    const truth = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]
    const expectedAll = inventory(area)
      .map(([px, pz, , ph]) => [px, pz, ph])
      .sort(truth)
    assert.deepEqual(seen.sort(truth), expectedAll, `${name} plants partition once`)
  }
})

test('streetCanopy replaces estimated crowns inside a district disk only in the overlapping tile', () => {
  const area = districts.village
  const key = tileOf(area.x, area.z)
  const { X } = tileBounds(key)
  const inside = [area.x + 10, -1.2, area.z + 10, 9]
  const nearEdge = [area.x - 50, -0.9, area.z - 200, 7]
  const outside = [Math.min(X - 5, area.x + 700), -1.0, area.z, 12]
  const input = new Float32Array([...inside, ...nearEdge, ...outside])
  const out = streetCanopy(key, input)
  const owned = inventory(area).filter((p) => tileOf(p[0], p[1]) === key)
  assert.equal(out.length, (1 + owned.length) * 4)
  assert.deepEqual(Array.from(out.slice(0, 4)), Array.from(input.slice(8, 12)))
  // Estimated crowns in the disk are gone; they are replaced by owned inventory.
  for (let i = 0; i < out.length; i += 4) {
    const isOutside = Math.abs(out[i] - outside[0]) < 1e-2 && Math.abs(out[i + 2] - outside[2]) < 1e-2
    const isInside = Math.abs(out[i] - inside[0]) < 1e-2 && Math.abs(out[i + 2] - inside[2]) < 1e-2
    assert.ok(!isInside)
    if (!isOutside) {
      assert.ok((out[i] - area.x) ** 2 + (out[i + 2] - area.z) ** 2 <= area.radius ** 2)
    }
  }
  // A tile far from every district keeps its estimated crowns untouched.
  const farKey = '999999,999999'
  const far = new Float32Array([1, 2, 3, 4])
  assert.deepEqual(Array.from(streetCanopy(farKey, far)), [1, 2, 3, 4])
})

const batches = {
  washington: washington(),
  broadwayEl: broadwayEl(),
  wonderville: wonderville(),
}

test('washington arch leaves the passage open between solid marble piers', () => {
  const surface = walkSurface('washington', batches.washington)
  const a = project(-73.9971025, 40.7312347)
  const c = Math.cos(32.56 * rad),
    s = Math.sin(32.56 * rad)
  const at = (along, across, h = -Infinity) =>
    surface(a.x + c * along - s * across, a.z + s * along + c * across, h)
  for (const along of [-3, 0, 3])
    for (const across of [-2, 0, 2]) {
      const h = at(along, across)
      assert.notEqual(h, 3, `passage (${along},${across}) is not a pier`)
      assert.ok(Number.isFinite(h) && h < 0, `passage has a floor, got ${h}`)
    }
  for (const along of [-9, -6, 6, 9])
    for (const across of [-2, 0, 2]) assert.equal(at(along, across), 3, `pier (${along},${across})`)
  assert.notEqual(at(11, 0), 3)
  assert.notEqual(at(0, 4.4), 3)
})

test('broadway el is open under the tracks and platforms do not collide with walkers', () => {
  const surface = walkSurface('broadwayEl', batches.broadwayEl)
  const o = project(-73.927507, 40.692604)
  const at = (s, t, h = -0.68) => surface(o.x + 0.8 * s - 0.6 * t, o.z + 0.6 * s + 0.8 * t, h)
  // Track beds span the street overhead near height 9; the street below stays clear.
  for (const s of [-400, -136, -60, 0, 50, 200, 400])
    for (const t of [-4, 0, 4]) {
      const h = at(s, t)
      assert.ok(h < 1.65, `under el at s=${s}, t=${t}: ${h}`)
    }
  // Platforms sit at 9.7-13m over both sides of the station; their footprints stay overhead.
  for (const s of [-218, -200, -136, -100, -55])
    for (const t of [-9.4, -7.74, -6.1, 6.1, 7.74, 9.4]) {
      const h = at(s, t)
      assert.ok(h < 1.65, `under platform s=${s}, t=${t}: ${h}`)
    }
  // Street-level portal columns are solid to walkers on both sides of the street.
  for (const t of [-8.62, 8.62]) assert.ok(at(0, t - 0.16) > 0.8, `column t=${t}`)
})

test('wonderville leaves the sidewalk clear under the awning', () => {
  const surface = walkSurface('wonderville', batches.wonderville)
  const scale = TILE / 4096,
    length = Math.hypot(42, 31),
    x0 = (3 * 4096 + 1957) * scale,
    z0 = (4096 + 1189.5) * scale
  const at = (u, d, h = -0.9) =>
    surface(x0 + (31 * d - 42 * u) / length, z0 - (42 * d + 31 * u) / length, h)
  for (const u of [-9, -4, 0, 4, 9])
    for (const d of [0.8, 1.5, 2.5]) {
      const h = at(u, d)
      assert.ok(h < 1.65, `sidewalk u=${u}, d=${d}: ${h}`)
      assert.ok(h >= -0.9 - 1e-6, `keeps ground floor u=${u}, d=${d}: ${h}`)
    }
})
