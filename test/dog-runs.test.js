import test from 'node:test'
import assert from 'node:assert/strict'
import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  Raycaster,
  Vector3,
} from 'three'
import { dogRuns, dogRunFences } from '../src/dog-runs.js'

const { position, index, detail, tint } = dogRuns()
const geometry = new BufferGeometry()
geometry.setAttribute('position', new BufferAttribute(position, 3))
geometry.setIndex(new BufferAttribute(index, 1))
const model = new Mesh(geometry, new MeshBasicMaterial({ side: DoubleSide }))

test('both dog runs fit a single bounded static detail batch', () => {
  assert.ok(index.length < 15000 * 3)
  assert.equal(position.length, tint.length)
  assert.equal(position.length, detail.length)
  assert.ok(position.every(Number.isFinite))
  assert.ok(index.every((i) => i * 3 < position.length))
})

test('granite sand covers the large and small OSM footprints at path level', () => {
  const areas = [0, 0]
  for (let i = 0; i < index.length; i += 3) {
    const a = 3 * index[i],
      b = 3 * index[i + 1],
      c = 3 * index[i + 2]
    if (detail[a + 2] !== -1) continue
    assert.ok(Math.abs(position[a + 1] + 0.84) < 0.001)
    const x = position[a],
      z = position[a + 2]
    areas[x < 500 ? 0 : 1] +=
      Math.abs((position[b] - x) * (position[c + 2] - z) - (position[c] - x) * (position[b + 2] - z)) / 2
  }
  assert.ok(Math.abs(areas[0] - 743) < 1)
  assert.ok(Math.abs(areas[1] - 135.6) < 1)
})

test('all three mapped entrances are visibly open with room beside their gate leaves', () => {
  // Center of gate, then a unit vector into the run from the joining path.
  for (const [x, z, dx, dz] of [
    [452.97, -1876.55, -0.1, 0.995],
    [445.59, -1860.51, 0.53, -0.85],
    [539.06, -1812.01, -0.5, 0.866],
  ]) {
    const direction = new Vector3(dx, 0, dz).normalize()
    for (const offset of [-0.46, 0, 0.46]) {
      const origin = new Vector3(x + dz * offset - dx, -0.765, z - dx * offset - dz)
      assert.equal(new Raycaster(origin, direction, 0, 2).intersectObject(model).length, 0)
    }
    for (const [[ax, az], [bx, bz]] of dogRunFences) {
      const u = bx - ax,
        v = bz - az
      const t = Math.max(0, Math.min(1, ((x - ax) * u + (z - az) * v) / (u * u + v * v)))
      assert.ok(Math.hypot(ax + u * t - x, az + v * t - z) > 0.74)
    }
  }
})

test('play groups in the small dog run are scaled down', () => {
  function height(x, z) {
    const ray = new Raycaster(new Vector3(x, 2, z), new Vector3(0, -1, 0))
    return ray.intersectObject(model)[0].point.y + 0.84
  }
  assert.ok(height(453.6, -1869.7) > 0.5)
  const small = height(536.25, -1808.3)
  assert.ok(small > 0.24 && small < 0.41)
})
