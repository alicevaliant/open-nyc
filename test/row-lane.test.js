import assert from 'node:assert/strict'
import test from 'node:test'
import { Batch } from '../src/tiles.js'
import { indexSurface } from '../src/surfaces.js'
import { TILE } from '../src/geo.js'
import { rowLane } from '../src/row-lane.js'

const length = (Math.hypot(122.5, 68.5) * TILE) / 4096

function lane() {
  const m = new Batch()
  rowLane({
    length,
    face(points, color, kind = 0, light = 1) {
      const ids = points.map(([x, y, z]) => m.vertex(x, y, z, color, light, kind))
      for (let i = 1; i + 1 < ids.length; i++) m.indices.push(ids[0], ids[i], ids[i + 1])
    },
  })
  return m.pack()
}

function triangles({ position, index, tint }) {
  const out = []
  for (let k = 0; k < index.length; k += 3) {
    const [a, b, c] = [0, 1, 2].map((j) => position.slice(index[k + j] * 3, index[k + j] * 3 + 3))
    const v = index[k] * 3
    const xs = [a[0], b[0], c[0]]
    const zs = [a[2], b[2], c[2]]
    out.push({
      y: a[1],
      x0: Math.min(...xs),
      x1: Math.max(...xs),
      z: (Math.min(...zs) + Math.max(...zs)) / 2,
      area: Math.abs((b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0])) / 2,
      color: (tint[v] << 16) | (tint[v + 1] << 8) | tint[v + 2],
    })
  }
  return out
}

test('Sylvan paving stays finite, within budget and flush along the lane', () => {
  const p = lane()
  assert.ok(p.position.length > 0 && p.position.every(Number.isFinite) && p.detail.every(Number.isFinite))
  assert.ok(p.index.every((i) => i * 3 < p.position.length) && p.index.length / 3 <= 12500)
  const xs = triangles(p).flatMap((t) => [t.x0, t.x1])
  assert.ok(Math.abs(Math.min(...xs)) < 1e-3 && Math.abs(Math.max(...xs) - length) < 1e-3)
})

test('Sylvan curbs separate the 4.28 m road from the two raised walks', () => {
  const { position, index } = lane()
  const at = indexSurface(position, index)
  for (const x of [1, length - 1]) {
    for (const z of [-3, 3]) {
      assert.ok(at(x, z) > -0.68, 'end slabs sit above generic city paving')
      assert.ok(at(x, z) - at(x, 0) < 0.2, 'walkable rise')
    }
  }
  for (const k of [0.08, 0.27, 0.5, 0.73, 0.92]) {
    const x = k * length
    for (const z of [2.3, -2.3, 2.6, -2.6, 3, -3, 4, -4])
      assert.ok(Math.abs(at(x, z, -2) + 0.68) < 0.01, `sidewalk at (${x}, ${z})`)
    for (const z of [0, 1.2, -1.2, 2, -2])
      assert.ok(Math.abs(at(x, z, -2) + 0.83) < 0.03, `road at (${x}, ${z})`)
  }
})

test('Sylvan setts are individually modelled, varied and deterministic', () => {
  const a = lane()
  const setts = triangles(a).filter(
    (t) => Math.abs(t.y + 0.83) < 0.001 && t.area > 0.002 && t.area < 0.06 && Math.abs(t.z) <= 2.14,
  )
  assert.ok(setts.length >= 8000, `${setts.length} sett triangles`)
  assert.ok(new Set(setts.map((t) => t.color)).size >= 3)
  const r = (v) => Math.round(v * 1000) / 1000
  assert.ok(new Set(setts.map((t) => r(t.x0))).size >= 300)
  assert.ok(new Set(setts.map((t) => r(t.x1 - t.x0))).size >= 2)
  const b = lane()
  for (const k of ['position', 'index', 'tint', 'detail']) assert.deepEqual(a[k], b[k])
})
