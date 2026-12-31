import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Vector3,
} from 'three'
import { applySelection, markBuilding } from '../src/block.js'
import { cameraFrustum, districts } from '../src/culling.js'
import { partition } from '../src/districts.js'
import { TILE } from '../src/geo.js'
import { pickBuilding } from '../src/pick.js'
import { Batch, buildTile } from '../src/tiles.js'

const center = { x: 0, y: 0 }
const wallBin = 1000123,
  farBin = 1000456

function eye(x = 0, y = 1.75, z = 0, down = 0) {
  const camera = new PerspectiveCamera(44, 1, 0.14, 10000)
  camera.position.set(x, y, z)
  camera.lookAt(x, y - down, z - 1)
  camera.updateMatrixWorld()
  return camera
}

function mesh(batch) {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(batch.position, 3))
  geometry.setAttribute('detail', new BufferAttribute(batch.detail, 3))
  geometry.setIndex(new BufferAttribute(batch.index, 1))
  geometry.userData.buildings = batch.buildings
  return new Mesh(geometry, new MeshBasicMaterial({ side: DoubleSide }))
}

function walls(...entries) {
  const b = new Batch()
  for (const [z, bin] of entries) {
    const first = b.indices.length
    b.quad(
      ...[
        [-8, 0],
        [8, 0],
        [8, 14],
        [-8, 14],
      ].map(([x, y]) => b.vertex(x, y, z, 0)),
    )
    // Registry anchor is inside the footprint, not on the tapped wall.
    b.buildings.unshift(0, z - 5, first, b.indices.length, bin)
  }
  return mesh(b.pack())
}

test('walking taps use world hit coordinates, not anchors, and stop at 130 m', () => {
  const facade = walls([-28, wallBin])
  facade.position.set(20, 0, -10)
  facade.updateMatrixWorld()
  const camera = eye(20)
  const tap = new Vector3(23, 1.75, -38).project(camera)
  const match = pickBuilding(camera, tap, [facade])
  assert.equal(match.bin, wallBin)
  assert.ok(Math.abs(match.x - 23) < 1e-8)
  assert.ok(Math.abs(match.z + 38) < 1e-8)
  assert.equal(pickBuilding(camera, { x: 1, y: 1 }, [facade]), null)
  assert.equal(pickBuilding(eye(), center, [walls([-130, wallBin])])?.bin, wallBin)
  assert.equal(pickBuilding(eye(), center, [walls([-131, wallBin])]), null)
})

test('the closest visible surface wins, including BIN zero and unregistered ground', () => {
  const camera = eye()
  const rear = walls([-44, farBin])
  const unmatched = walls([-15, 0])
  const fixture = walls([-6, wallBin])
  delete fixture.geometry.userData.buildings
  rear.add(fixture)
  assert.deepEqual(pickBuilding(camera, center, [rear, fixture, unmatched]), {
    bin: 0,
    x: 0,
    z: -15,
    part: { geometry: unmatched.geometry.id, slot: 0 },
  })
  unmatched.visible = false
  assert.equal(pickBuilding(camera, center, [rear, fixture, unmatched])?.bin, farBin)

  const b = new Batch()
  b.flat(
    [
      [-5, -6],
      [5, -6],
      [5, -20],
      [-5, -20],
    ],
    1.2,
    0,
  )
  const ground = mesh(b.pack())
  const down = eye(0, 1.75, 0, 0.05)
  const lowWall = walls([-20, wallBin])
  assert.equal(pickBuilding(down, center, [lowWall])?.bin, wallBin)
  assert.equal(pickBuilding(down, center, [lowWall, ground]), null)

  // The same triangle surface with a registry entry is a pickable roof.
  ground.geometry.userData.buildings = new Float32Array([0, -13, 0, 6, farBin])
  assert.equal(pickBuilding(down, center, [lowWall, ground])?.bin, farBin)
})

test('respects current draw groups, index masking, and survey geometry', () => {
  const camera = eye()
  const base = walls([-12, wallBin], [-35, farBin])
  const g = base.geometry
  base.material = [base.material]
  g.addGroup(6, 6, 0)
  assert.equal(pickBuilding(camera, center, [base])?.bin, farBin)
  g.addGroup(0, 6, 0)
  assert.equal(pickBuilding(camera, center, [base])?.bin, wallBin)

  applySelection(g, { x: 0, z: -12 }, new Map([[wallBin, {}]]))
  assert.equal(pickBuilding(camera, center, [base])?.bin, farBin)
  const survey = walls([-19, wallBin])
  assert.deepEqual(pickBuilding(camera, center, [base, survey]), { bin: wallBin, x: 0, z: -19 })
  survey.material.visible = false
  assert.equal(pickBuilding(camera, center, [base, survey])?.bin, farBin)
  applySelection(g, null)
  g.setDrawRange(6, 6)
  assert.equal(pickBuilding(camera, center, [base])?.bin, farBin)
  g.setDrawRange(0, Infinity)
  assert.equal(pickBuilding(camera, center, [base])?.bin, wallBin)
})

test('can tap a district-culled street view of a dense bundled tile', (t) => {
  const data = gunzipSync(readFileSync(new URL('../public/harbor/14-4824-6157.gz', import.meta.url)))
  const objects = buildTile(data, 4824, 6157, () => ({ bin: wallBin })).map((batch) => {
    partition(batch, 0, -3 * TILE)
    const object = mesh(batch)
    districts(object, batch.ranges)
    return object
  })
  assert.ok(objects.reduce((total, o) => total + o.geometry.index.count / 3, 0) > 90000)
  const camera = eye(100, 1.75, -4250)
  const frustum = cameraFrustum()(camera)
  for (const o of objects) o.userData.cull?.(frustum, camera.position)
  const start = performance.now()
  for (let i = 0; i < 12; i++) {
    const hit = pickBuilding(camera, center, objects)
    assert.equal(hit.bin, wallBin)
    assert.equal(hit.x, 100)
    assert.ok(Math.abs(hit.z - -4261.1814) < 0.01)
  }
  t.diagnostic(
    `12 picks on a dense tile: ${(performance.now() - start).toFixed(1)} ms (includes cold bounds)`,
  )
})

test('flight sees distant walls through active districts only and keeps the render groups', () => {
  const facade = walls([-320, wallBin], [-460, farBin])
  districts(facade, [0, 6, 12])
  const camera = eye()
  const pick = () => pickBuilding(camera, center, [facade], Infinity)
  facade.userData.cull({ intersectsBox: (box) => box.min.z < -400 })
  const groups = facade.geometry.groups
  assert.equal(pick()?.bin, farBin)
  assert.equal(facade.geometry.groups, groups)
  camera.far = 410
  assert.equal(pick(), null)
  facade.userData.cull({ intersectsBox: () => true })
  assert.equal(pick()?.bin, wallBin)
  facade.visible = false
  assert.equal(pick(), null)
})

test('unmatched parts and new filings cannot mark another building with the same number', () => {
  const a = walls([-10, 0], [-20, 0]),
    b = walls([-30, 0])
  const hit = pickBuilding(eye(), center, [a, b])
  const detail = a.geometry.attributes.detail.array
  detail[2] = 1.123456
  const before = detail.slice()
  markBuilding(a.geometry, hit)
  markBuilding(b.geometry, hit)
  assert.ok(detail[2] > 10)
  assert.equal(detail[14], before[14])
  assert.equal(b.geometry.userData.marked, undefined)
  markBuilding(a.geometry, null)
  assert.deepEqual(detail, before)
  const old = walls([-10, wallBin]),
    next = walls([-8, wallBin])
  next.geometry.userData.record = { bin: wallBin }
  const filing = pickBuilding(eye(), center, [old, next])
  for (const obj of [old, next]) markBuilding(obj.geometry, filing)
  assert.equal(old.geometry.userData.marked, undefined)
  assert.ok(next.geometry.userData.marked.size)
})
