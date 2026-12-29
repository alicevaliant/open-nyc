import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Vector3 } from 'three'
import { TILE, unlisted } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1087769.json' with { type: 'json' }

const url = new URL('../public/harbor/14-4824-6158.gz', import.meta.url)
const tile = decode(gunzipSync(readFileSync(url)))
const match = studiesFor('4824,6158')
const batch = new Batch()
const ids = []
for (const f of features(tile.building)) {
  const draw = match(f, f.loadGeometry(), 1087769)
  if (!draw) continue
  ids.push(f.id)
  draw(batch)
}
const { position, index, detail } = batch.pack()
const [a, b] = spec.ring
const theta = Math.atan2(b[1] - a[1], b[0] - a[0])
const origin = new Vector3(a[0] * TILE / 4096, -0.68, a[1] * TILE / 4096)
const axis = new Vector3(0, 1, 0)
const local = v => v.sub(origin).applyAxisAngle(axis, theta)
const pts = Array.from({ length: position.length / 3 }, (_, i) => local(new Vector3().fromArray(position, 3 * i)))

function sample(start, direction = new Vector3(0, 0, -1)) {
  const ray = new Ray(start, direction)
  let first
  for (let i = 0; i < index.length; i += 3) {
    const p = ray.intersectTriangle(pts[index[i]], pts[index[i+1]], pts[index[i+2]], false, new Vector3())
    if (p && (!first || p.distanceTo(start) < first.p.distanceTo(start))) {
      first = { p, kind: detail[index[i] * 3 + 2] }
    }
  }
  return first
}

test('1087769 dispatch replaces the tower only and the view meets its west face', () => {
  assert.deepEqual(ids, [1609677382])
  assert.ok(index.length <= 36000 && position.every(Number.isFinite))
  const stop = unlisted.find(p => p.walk === 'bin-1087769')
  const { yaw, pitch, deck } = stop.streetView
  const eye = local(new Vector3(stop.x, deck + 1.68, stop.z))
  const dir = new Vector3(Math.sin(yaw), -Math.tan(pitch), -Math.cos(yaw)).normalize().applyAxisAngle(axis, theta)
  const { p } = sample(eye, dir)
  assert.ok(p.x > 0 && p.x < 15.39 && p.y > 23 && p.z >= -0.001)
  const top = sample(new Vector3(7, 210, -8), new Vector3(0, -1, 0))
  assert.equal(top.kind, 5)
  assert.ok(Math.abs(top.p.y - 189.07) < 0.002)
})

test('1087769 west glass, paired rails, isolated dark light and ribbed screen', () => {
  const west = (x, h) => sample(new Vector3(x, h, 1))
  assert.equal(west(2, 172).kind, 9.375)
  assert.ok(west(2, 173.97).p.z > 0.07)
  assert.ok(Math.abs(west(2, 173.24).p.z - 0.032) < 0.001)
  assert.equal(west(12.2, 181).kind, 0)
  assert.equal(west(10.9, 181).kind, 9.375)
  assert.ok(west(7.694, 187).p.z > 0.1)
  const levels = new Set(pts.filter(({ x, z }, i) => Math.abs(z) < 0.001 && x > 1 && x < 2 && detail[i*3+2] === 9.375).map(p => p.y))
  assert.equal(levels.size, spec.fit.seams.length)
  for (const [i, h] of [...levels].sort((l, r) => r - l).entries()) {
    const d = 189.07 - h
    const y = (44.4 + 3.81274 * d) / (1 - 0.00073841 * d)
    assert.ok(Math.abs(y - spec.fit.seams[i]) < 0.3)
  }
})
