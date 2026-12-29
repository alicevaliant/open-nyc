import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Vector3 } from 'three'
import { TILE, unlisted } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import { indexSurface } from '../src/surfaces.js'
import spec from '../surveys/1036061.json' with { type: 'json' }

test('595 Madison Avenue: clock bay, gallery piers, paired upper lights and setback tower', () => {
  const [tx, ty] = spec.tile
  const file = new URL(`../public/harbor/14-${tx}-${ty}.gz`, import.meta.url)
  const tile = decode(gunzipSync(readFileSync(file)))
  const study = studiesFor(spec.tile.join(','))
  const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
  const rings = feature.loadGeometry()
  assert.equal(study(feature, rings, 0), undefined)
  const batch = new Batch()
  study(feature, rings, spec.bin)(batch)
  const { position, index, detail } = batch.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 3 * 12000)
  const stop = unlisted.find((s) => s.walk === 'bin-1036061')
  assert.equal(indexSurface(position, index)(stop.x, stop.z, -2), -2)

  const [[x0, z0], [x1, z1]] = spec.ring
  const length = Math.hypot(x1 - x0, z1 - z0)
  const u = (x1 - x0) / length, v = (z1 - z0) / length
  const local = position.slice(), points = []
  for (let i = 0; i < local.length; i += 3) {
    const x = position[i] - (x0 * TILE) / 4096, z = position[i + 2] - (z0 * TILE) / 4096
    const p = new Vector3(u * x + v * z, position[i + 1] + 0.68, v * x - u * z)
    points.push(p)
    p.toArray(local, i)
  }
  const roof = indexSurface(local, index)
  function front(x, y) {
    const ray = new Ray(new Vector3(x, y, -3), new Vector3(0, 0, 1))
    let depth = Infinity, kind
    const p = new Vector3()
    for (let i = 0; i < index.length; i += 3) {
      const a = index[i], b = index[i + 1], c = index[i + 2]
      if (ray.intersectTriangle(points[a], points[b], points[c], false, p) && p.z < depth) {
        depth = p.z
        kind = detail[3 * a + 2]
      }
    }
    return { depth, kind }
  }
  const close = (h, ref) => assert.ok(Math.abs(h - ref) < 0.025, `${h} vs ${ref}`)
  close(roof(19, 14), 150.24)
  close(roof(13, 9), 143.6)
  close(roof(41, 14), 65.67)
  close(roof(2, 4), 60.72)
  close(roof(1, 1), 53.44)
  assert.equal(front(1.2, 6).kind, 9.375)
  close(front(5.6, 6).depth, -0.24)
  close(front(20.2, 12.98).depth, -0.54)
  close(front(20.2, 11.96).depth, -0.71)
  assert.equal(front(8.1, 28.7).kind, 9.375)
  assert.equal(front(11.25, 81).kind, 9.375)
})
