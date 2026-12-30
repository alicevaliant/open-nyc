import {
  BufferGeometry,
  BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  DoubleSide,
  Raycaster,
  Vector3,
} from 'three'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { buildLayers, decode, features } from '../src/tiles.js'
import { nybg, nybgClearing } from '../src/nybg.js'
import { shellFor } from '../src/inventory.js'
import { walkSurface, streetCanopy } from '../src/blocks.js'
import { indexSurface } from '../src/surfaces.js'
import { landing, stride } from '../src/walk.js'
import { ORIGIN, places, TILE } from '../src/geo.js'

const harbor = (ty) =>
  decode(gunzipSync(readFileSync(new URL(`../public/harbor/14-4829-${ty}.gz`, import.meta.url))))
const tiles = [6150, 6151].map((ty) => {
  const layers = harbor(ty)
  return buildLayers(layers, 4829, ty, () => null, undefined, undefined, {
    replacement: shellFor(`4829,${ty}`),
  }).map((t) => indexSurface(t.position, t.index))
})
const tile = (x, z) => tiles[z < -9 * TILE ? 0 : 1].reduce((h, q) => q(x, z, h), -2)
const mesh = nybg(),
  walk = walkSurface('nybg', mesh),
  solid = indexSurface(mesh.position, mesh.index)
const sample = (x, z) => walk(x, z, tile(x, z))
const at = (u, v) => [
  10290.648 + u * 0.53766594 - v * 0.84315795,
  -16712.968 + u * 0.84315795 + v * 0.53766594,
]

test('All eleven NYBG houses replace only the glasshouse shells, retaining lily ponds and the nearby service building', () => {
  const { position, index, tint, detail, walkIndex } = mesh
  assert.equal(position.length, tint.length)
  assert.equal(detail.length, tint.length)
  assert.ok(index.length / 3 < 30000 && walkIndex.length < index.length)
  assert.ok(detail.some((n, i) => i % 3 === 2 && n === 9))
  for (const i of index) assert.ok(i * 3 + 2 < position.length)
  for (let i = 0; i < position.length; i += 3) {
    const [x, y, z] = position.subarray(i, i + 3)
    assert.ok(Math.abs(x - 10290) < 105 && Math.abs(z + 16713) < 112 && y >= -2 && y < 27)
  }
  assert.ok(solid(...at(0, 0)) > 26)
  for (const k of [-1, 1]) {
    for (const [u, v] of [
      [0, 0],
      [33, 0],
      [64, 0],
      [64, 24],
      [64, 44],
      [41, 44],
    ]) {
      const pt = at(k * u, v)
      assert.ok(nybgClearing(...pt))
      assert.ok(tile(...pt) < 0, `unremoved shell at ${k * u},${v}`)
      assert.ok(solid(...pt) > 7)
    }
    const [x, z] = at(k * 35, 21.4),
      [X, Z] = at(k * 106, 22)
    const trees = streetCanopy(
      k < 0 ? '4829,6150' : '4829,6151',
      new Float32Array([x, 0, z, 7, X, 0, Z, 8]),
    )
    assert.deepEqual(trees, new Float32Array([X, 0, Z, 8]))
    const pond = [x, z]
    assert.equal(tile(...pond), 0)
    assert.ok(sample(...at(k * 35, 14.2)) > 0)
  }
  for (const [u, v] of [
    [0, 75],
    [8, -63.2],
    [99, -32],
  ]) {
    const pt = at(u, v)
    assert.ok(!nybgClearing(...pt))
    assert.equal(sample(...pt), tile(...pt))
  }
  assert.ok(tile(...at(0, 75)) > 3)
})

test('Coping follows both packed pond outlines without filling the stepped corners', () => {
  const { water } = harbor(6150)
  for (const id of [3352219832, 3352220642]) {
    const pond = [...features(water)].find((f) => f.id === id)
    const ring = pond.loadGeometry()[0].map(({ x, y }) => [
      (4829 - ORIGIN[0] + x / pond.extent) * TILE,
      (6150 - ORIGIN[1] + y / pond.extent) * TILE,
    ])
    for (let i = 1; i < ring.length; i++) {
      const [x, z] = ring[i - 1],
        [X, Z] = ring[i],
        d = Math.hypot(X - x, Z - z)
      const point = (offset) => [
        (x + X) / 2 + (offset * (Z - z)) / d,
        (z + Z) / 2 - (offset * (X - x)) / d,
      ]
      assert.ok(Math.abs(sample(...point(0)) - 0.22) < 0.01)
      assert.ok(Math.abs(sample(...point(0.65)) + 0.78) < 0.01, `${id} turn ${i}: deck`)
      assert.equal(tile(...point(-0.65)), 0)
      assert.equal(sample(...point(-0.65)), 0, `${id} turn ${i}: water`)
    }
  }
})

test('NYBG landing frames the Palm House across the lily pond with clear sight to the dome', () => {
  const target = places.find((p) => p.walk === 'nybg')
  const p = landing([], target, sample)
  assert.equal(p.x, target.x)
  assert.equal(p.z, target.z)
  assert.ok(Math.abs(p.y - 0.9) < 0.01)
  for (let t = 0; t < 38; t += 0.1) {
    const x = p.x + t * Math.sin(p.yaw),
      z = p.z - t * Math.cos(p.yaw)
    assert.ok(solid(x, z, tile(x, z)) < p.y - t * Math.tan(p.pitch))
  }
})

// Include the visual triangles omitted by walkIndex: a traversable door
// should also be visually open at eye height under the conservatory dome.
const geometry = new BufferGeometry()
geometry.setAttribute('position', new BufferAttribute(mesh.position, 3))
geometry.setIndex(new BufferAttribute(mesh.index, 1))
const full = new Mesh(geometry, new MeshBasicMaterial({ side: DoubleSide }))
function route(path) {
  let [x, z] = at(...path[0])
  const p = { x, z, y: sample(x, z) + 1.68 }
  for (const [u, v] of path.slice(1)) {
    const [X, Z] = at(u, v),
      d = Math.hypot(X - p.x, Z - p.z)
    const eye = new Vector3(p.x, p.y, p.z)
    const ray = new Raycaster(eye, new Vector3(X - p.x, 0, Z - p.z).normalize(), 0, d)
    assert.equal(ray.intersectObject(full).length, 0, `visual obstruction toward ${u},${v}`)
    p.yaw = Math.atan2(X - p.x, p.z - Z)
    for (let i = 0; i < d; i += 0.25) stride(p, sample, 1, 0, Math.min(0.25, d - i))
    assert.ok(Math.hypot(X - p.x, Z - p.z) < 0.01, `blocked approaching ${u},${v}`)
  }
}

test('Planting clears both shoulders of the skew garden paths and the return to the service drive', () => {
  // Paved footway 1530082300, including narrow turns of all three loops.
  for (const [u, v, U, V] of [
    [18.84, -30.39, 10.82, -29.6],
    [20.66, -39.97, 15.14, -39.73],
    [32.98, -39.09, 28.71, -39.13],
    [45.35, -48.38, 51.25, -48.38],
  ]) {
    const d = Math.hypot(U - u, V - v)
    for (let i = 0; i <= d; i += 0.2) {
      for (const offset of [-0.8, 0, 0.8]) {
        const x = u + ((U - u) * i - (V - v) * offset) / d,
          z = v + ((V - v) * i + (U - u) * offset) / d
        const h = sample(...at(x, z))
        assert.ok(h > -0.91 && h < -0.77, `path shoulder at ${x},${z}: ${h}`)
      }
    }
  }
  for (const u of [-30, 30]) {
    route([[u, -60], [u, -63]])
    route([[u, -63], [u, -60]])
    assert.equal(sample(...at(u, -63)), tile(...at(u, -63)))
  }
})

test('Walk through both portals, around each lily pond and back onto mapped drives and paths', () => {
  const paths = [
    [
      [0, -46.1],
      [15.5, -45.4],
      [21, -44.6],
      [45.5, -44.5],
      [45, -41.1],
      [63, -39.8],
      [85, -39.3],
    ],
    [
      [0, -33.8],
      [19.5, -33.2],
      [18.8, -30.4],
      [10.8, -29.6],
      [10.6, -20.1],
    ],
    [
      [1, -63.2],
      [0, -30],
      [0, 17],
      [0, 48],
      [-1, 65],
    ],
    [
      [-88, -20.5],
      [85, -20.5],
      [85, 44],
      [95, 44],
    ],
  ]
  for (const k of [1, -1])
    paths.push([
      [0, 44],
      [17 * k, 44],
      [17 * k, 33],
      [42 * k, 33],
      [54 * k, 33],
      [54 * k, 9.3],
      [18 * k, 9.3],
      [17 * k, 33],
    ])
  for (const path of paths) {
    route(path)
    route(path.toReversed())
  }
})
