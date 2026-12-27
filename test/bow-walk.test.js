import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { BufferAttribute, BufferGeometry, DoubleSide, Mesh, Raycaster, Vector3 } from 'three'
import { project } from '../src/geo.js'
import { bowWalk, parkLandmarks } from '../src/park-landmarks.js'
import { parkWalk } from '../src/park-walk.js'
import { parkIndex, readPark } from '../src/relief.js'
import { Batch } from '../src/tiles.js'
import { stride } from '../src/walk.js'

const url = new URL('../public/central-park.gz', import.meta.url)
const { ground, surface } = readPark(gunzipSync(readFileSync(url)))
const bridge = bowWalk(ground)
const park = parkWalk({ ground, surface }, [])
const center = project(-73.9717707, 40.7757602)
const yaw = Math.atan2(23.08, -38.01)
function point(along, across = 0) {
  return [
    center.x + Math.sin(yaw) * along + Math.cos(yaw) * across,
    center.z - Math.cos(yaw) * along + Math.sin(yaw) * across,
  ]
}

function floor(x, z) {
  return park(x, z, ground(x, z))
}

test('stride crosses Bow Bridge from either path, including both masonry approaches', () => {
  assert.equal(surface[parkIndex(center.x, center.z)], 5)
  for (const dir of [-1, 1]) {
    const end = dir * 22.24
    const lip = ground(...point(end)) + 0.1
    assert.ok(Math.abs(bridge(...point(end, dir), 0) - lip) < 1e-6)
    for (const across of [-1.5, 0, 1.5]) {
      const [x, z] = point(-dir * 25, across)
      const p = { x, z, y: ground(x, z) + 1.68, yaw }
      for (let i = 1; i <= 40; i++) {
        stride(p, floor, dir, 0, 1.25)
        const [u, v] = point(dir * (1.25 * i - 25), across)
        assert.ok(Math.hypot(p.x - u, p.z - v) < 1e-6)
        assert.ok(Math.abs(p.y - 1.68 - floor(u, v)) < 1e-6)
      }
      assert.ok(Math.abs(p.y - ground(p.x, p.z) - 1.68) < 1e-6)
    }
  }
})

test('cast rails stop lateral steps; the adjacent lake stays closed', () => {
  for (const dir of [-1, 1]) {
    const p = { ...center, y: floor(center.x, center.z) + 1.68, yaw }
    for (let i = 0; i < 4; i++) stride(p, floor, 0, dir, 1.5)
    const distance = Math.hypot(p.x - center.x, p.z - center.z)
    assert.ok(distance > 1.8 && distance < 2.4)
    assert.equal(floor(...point(0, dir * 3)), null)
    assert.equal(bridge(...point(0, dir * 3), 0), 0)
    assert.equal(bridge(...point(dir * 23), 0), 0)
  }
  assert.equal(bridge(center.x, center.z, 100), 100)
})

test('walking heights meet planks, rails and posts within a centimetre', () => {
  const batch = new Batch()
  parkLandmarks(batch, ground)
  const { position, index } = batch.pack()
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(position, 3))
  geometry.setIndex(new BufferAttribute(index, 1))
  const mesh = new Mesh(geometry)
  mesh.material.side = DoubleSide
  for (const along of [-22.1, -20.5, -15, -9, 0, 8, 14.5, 15.5, 20, 22.1]) {
    for (const across of [-2.51, 0, 2.51]) {
      const [x, z] = point(along, across)
      const ray = new Raycaster(new Vector3(x, 40, z), new Vector3(0, -1, 0))
      const [hit] = ray.intersectObject(mesh)
      assert.ok(Math.abs(hit.point.y - floor(x, z)) < 0.01, `at ${along}, ${across}`)
    }
  }
})
