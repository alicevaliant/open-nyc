import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import * as THREE from 'three'
import { places } from '../src/geo.js'
import { grove } from '../src/grove.js'
import { parkPoint, readPark } from '../src/relief.js'
import { terrainEye, terrainRange, terrainSectors } from '../src/terrain.js'
import { starts } from '../glide/flight.js'

const survey = readPark(gunzipSync(readFileSync(new URL('../public/central-park.gz', import.meta.url))))
const sectors = [...terrainSectors(survey)]
const cols = survey.cols

test('every LOD exactly tiles the strip and retains the full shared edge', () => {
  for (const sector of [sectors[0], sectors.at(-1)]) {
    const w = cols - 1,
      h = (sector.vEnd - sector.vStart) / 4
    assert.ok(sector.index instanceof Uint16Array)
    for (const { start, count } of sector.ranges) {
      let area = 0
      const edges = new Map()
      for (let k = start; k < start + count; k += 3) {
        const a = sector.index[k],
          b = sector.index[k + 1],
          c = sector.index[k + 2]
        assert.ok(a < cols * (h + 1) && b < cols * (h + 1) && c < cols * (h + 1))
        const x = a % cols,
          y = Math.floor(a / cols)
        const cross =
          ((b % cols) - x) * (Math.floor(c / cols) - y) - ((c % cols) - x) * (Math.floor(b / cols) - y)
        assert.ok(cross > 0)
        area += cross
        for (const [p, q] of [
          [a, b],
          [b, c],
          [c, a],
        ]) {
          const key = Math.min(p, q) * 65536 + Math.max(p, q)
          if (edges.has(key)) {
            assert.equal(edges.get(key), q - p)
            edges.delete(key)
          } else edges.set(key, p - q)
        }
      }
      assert.equal(area, 2 * w * h)
      assert.equal(edges.size, 2 * (w + h))
      for (const key of edges.keys()) {
        const a = Math.floor(key / 65536),
          b = key % 65536
        const x = a % cols,
          y = Math.floor(a / cols)
        assert.ok(
          ((y === 0 || y === h) && x < w && b - a === 1) || ((x === 0 || x === w) && b - a === cols),
        )
      }
    }
  }
  for (let i = 1; i < sectors.length; i++) {
    assert.deepEqual(
      sectors[i - 1].position.subarray(-cols * 3),
      sectors[i].position.subarray(0, cols * 3),
    )
    assert.deepEqual(sectors[i - 1].detail.subarray(-cols * 3), sectors[i].detail.subarray(0, cols * 3))
  }
})

test('terrain keeps 4 m indices for ground-level detail and falls back to base land cover in the distance', () => {
  const p = { ...parkPoint(300, 500), y: 19 }
  const eye = terrainEye(p)
  assert.equal(terrainRange(sectors[0], eye), sectors[0].ranges[0])
  assert.equal(terrainRange(sectors[1], eye), sectors[1].ranges[0])
  assert.equal(terrainRange(sectors[2], eye), sectors[2].ranges[1])
  assert.equal(terrainRange(sectors[3], eye), sectors[3].ranges[2])
  assert.equal(terrainRange(sectors.at(-1), eye), null)
  assert.deepEqual(sectors[0].index.subarray(0, 6), new Uint16Array([0, 1, cols + 1, cols + 1, cols, 0]))
})

test('park vista and street spawn send fewer triangles without extra draws or index storage', (t) => {
  const positions = sectors.map((s) => {
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(s.position, 3))
    geo.computeBoundingSphere()
    return geo.boundingSphere
  })
  const stored = [...new Set(sectors.map((s) => s.index))].reduce((sum, idx) => sum + idx.byteLength, 0)
  const previous = sectors.reduce((sum, s) => sum + s.ranges[0].count * 4, 0)
  assert.ok(stored < previous / 8)
  t.diagnostic(`Terrain index storage: ${previous} → ${stored} bytes`)
  const park = places.find((p) => p.slug === 'central-park').view
  const street = starts.find((p) => p.street)
  for (const [name, p] of [
    ['park vista', park],
    ['street spawn', { ...street, y: 1.5, yaw: (street.bearing * Math.PI) / 180, pitch: 0.135 }],
  ]) {
    const camera = new THREE.PerspectiveCamera(43, 16 / 9, 2, 10000)
    camera.position.set(p.x, p.y, p.z)
    camera.rotation.set(-p.pitch, -p.yaw, 0, 'YXZ')
    camera.updateMatrixWorld()
    const frustum = new THREE.Frustum().setFromProjectionMatrix(
      new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    const eye = terrainEye(p)
    let before = 0,
      after = 0,
      oldDraws = 0,
      newDraws = 0
    for (let i = 0; i < sectors.length; i++) {
      if (!frustum.intersectsSphere(positions[i])) continue
      oldDraws++
      before += sectors[i].ranges[0].count / 3
      const range = terrainRange(sectors[i], eye)
      if (range) {
        newDraws++
        after += range.count / 3
      }
    }
    t.diagnostic(`${name}: ${before} → ${after} triangles; ${oldDraws} → ${newDraws} draws`)
    assert.ok(after > 0 && after < before * 0.4)
    assert.ok(newDraws <= oldDraws)
  }
})

test('halving crown instances retains two cards for each tree', () => {
  const points = Array.from({ length: 4 }, (_, i) => ({ x: i * 50, y: 0, z: 0, height: 10 }))
  const stand = grove(points, new THREE.Texture(), {})
  const leaf = stand.children[1]
  const matrix = new THREE.Matrix4()
  assert.equal(leaf.count, 4 * points.length)
  leaf.count /= 2
  for (let i = 0; i < leaf.count; i++) {
    leaf.getMatrixAt(i, matrix)
    assert.ok(Math.abs(matrix.elements[12] - points[i % points.length].x) < 4)
    assert.equal(matrix.elements[13] > 7, i < points.length)
  }
})
