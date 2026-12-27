import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Vector3 } from 'three'
import { shellFor } from '../src/inventory.js'
import { tileMatcher, footprintIndex } from '../src/records.js'
import { buildLayers, decode, features } from '../src/tiles.js'
import { flatiron } from '../src/flatiron.js'
import { indexSurface } from '../src/surfaces.js'

const { position, index, detail, tint } = flatiron()
const surface = indexSurface(position, index)

test('Flatiron fits one finite batch with luminous details', () => {
  assert.ok(index.length <= 18000 * 3)
  assert.equal(index.length % 3, 0)
  assert.equal(position.length, detail.length)
  assert.equal(position.length, tint.length)
  assert.ok(position.every(Number.isFinite))
  assert.ok(index.every((i) => i * 3 < position.length))
  assert.ok(detail.every((n, i) => Number.isFinite(n) && (i % 3 !== 2 || n === 0 || n === 9)))
  assert.ok(
    detail.some((n, i) => i % 3 === 2 && n === 9),
    'has luminous glazing',
  )
})

test('wedge footprint matches the mapped Flatiron including the rounded prow', () => {
  // Sample points clearly inside the footprint, near each corner.
  const interior = [
    [1184.5, -2999.4], // near SW
    [1206.1, -2984.5], // near SE
    [1207.9, -3041.5], // near prow west (inside the arc)
    [1211.1, -3043.7], // near prow tip
    [1213.8, -3042.8], // near prow east
  ]
  for (const [x, z] of interior) {
    const h = surface(x, z)
    assert.ok(h > 80, `interior point (${x},${z}) height ${h}`)
  }
  // The prow tip is the northernmost point: nothing north of it.
  assert.equal(surface(1211.6, -3046), -Infinity, 'nothing north of the prow tip')
  // Points well outside the wedge are empty.
  assert.equal(surface(1250, -3040), -Infinity)
  assert.equal(surface(1150, -2990), -Infinity)
})

const points = Array.from({ length: position.length / 3 }, (_, i) =>
  new Vector3().fromArray(position, i * 3),
)

test('no degenerate or coincident triangles even across separate Batch vertices', () => {
  const seen = new Set(),
    ab = new Vector3(),
    ac = new Vector3()
  for (let i = 0; i < index.length; i += 3) {
    const a = points[index[i]],
      b = points[index[i + 1]],
      c = points[index[i + 2]]
    assert.ok(ab.subVectors(b, a).cross(ac.subVectors(c, a)).lengthSq() > 1e-12)
    const key = [a, b, c]
      .map((v) => v.toArray().join(','))
      .sort()
      .join('|')
    assert.ok(!seen.has(key), `duplicate triangle ${i / 3}`)
    seen.add(key)
  }
})

// Same double-sided intersections as the renderer. Returning just *any* hit
// would pass when limestone masks every pane or even the far wall is visible.
function firstHit(origin, direction) {
  const ray = new Ray(origin, direction),
    p = new Vector3()
  let closest = Infinity,
    color
  for (let i = 0; i < index.length; i += 3) {
    const j = index[i],
      a = points[j],
      b = points[index[i + 1]],
      c = points[index[i + 2]]
    if (!ray.intersectTriangle(a, b, c, false, p)) continue
    const distance = p.distanceTo(origin)
    if (distance >= closest) continue
    closest = distance
    color = tint[j * 3] * 65536 + tint[j * 3 + 1] * 256 + tint[j * 3 + 2]
  }
  return { distance: closest, color }
}

test('outside-in rays hit the near shell from every direction', () => {
  for (let ang = 0; ang < 360; ang += 15) {
    const a = (ang * Math.PI) / 180
    const dir = new Vector3(Math.cos(a), 0, Math.sin(a))
    const origin = new Vector3(1200, 40, -3015).addScaledVector(dir, -100)
    assert.ok(firstHit(origin, dir).distance < 100, `ray at ${ang}° missed the near wall`)
  }
})

test('street, shaft, oriel and crown panes are visible outside all sides and round corners', () => {
  // Sight lines normal to mapped tile segments, independent of generated mesh.
  const corners = [
    [1206.62, -2983.96],
    [1185.35, -2995.73],
    [1183.99, -2998.89],
    [1208.43, -3042.79],
    [1211.6, -3044.15],
    [1214.31, -3043.25],
    [1215.22, -3040.53],
    [1209.33, -2985.77],
  ]
  for (const [i, [x, z]] of corners.entries()) {
    const [u, v] = corners[(i + 1) % corners.length]
    const dir = new Vector3(z - v, 0, u - x).normalize()
    const bays = [8, 1, 18, 1, 1, 1, 18, 1][i]
    for (const y of [1.5, 18.4, 30.8, 51.3, 63.6, 80.1]) {
      const t = bays === 1 ? 0.42 : (y === 1.5 ? 0.73 : 0.53) / bays
      const origin = new Vector3(x + (u - x) * t, y, z + (v - z) * t).addScaledVector(dir, -10)
      const hit = firstHit(origin, dir)
      assert.ok(
        hit.distance < 9.98 && (hit.color & 255) > hit.color >> 16,
        `no blue glazing on side ${i} at ${y} m: ${JSON.stringify(hit)}`,
      )
    }
    if (bays === 18) {
      const mid = new Vector3((x + u) / 2, 30.8, (z + v) / 2).addScaledVector(dir, -10)
      assert.ok(firstHit(mid, dir).distance < 9.2, 'oriel projects outward')
    }
  }
})

test('mapped wedge and inset roof produce one selectable BIN 1016278', () => {
  const load = (path) => gunzipSync(readFileSync(new URL(`../public/${path}.gz`, import.meta.url)))
  const { cells } = footprintIndex(JSON.parse(load('records/nyc')))
  const layer = decode(load('harbor/14-4824-6158')).building
  const parts = [...features(layer)].filter((f) => [2647688962, 7642375152].includes(f.id))
  assert.equal(parts.length, 2)
  const building = { length: parts.length, feature: (i) => parts[i] }
  const [main] = buildLayers({ building }, 4824, 6158, tileMatcher(cells, 4824, 6158), null, null, {
    replacement: shellFor('4824,6158'),
  })
  assert.equal(main.buildings.length, 5)
  assert.equal(main.buildings[4], 1016278)
  assert.equal(main.buildings[3] - main.buildings[2], index.length)
})
