import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { Triangle, Vector3, Box3 } from 'three'
import { crossings } from '../src/bridges.js'
import { routeCamera } from '../src/flyby.js'
import { angle, constrain, rad } from '../src/geo.js'
import { indexSurface } from '../src/surfaces.js'
import { buildLayers, decode } from '../src/tiles.js'

const pose = (side, seconds) => routeCamera(side, seconds / 110)
for (const side of ['river', 'harbor']) {
  test(`${side} stays within flight limits and scrubs continuously through north`, () => {
    let last = pose(side, 0)
    assert.deepEqual(pose(side, -1), last)
    assert.deepEqual(pose(side, 111), pose(side, 110))
    for (let i = 1; i <= 1100; i++) {
      const v = pose(side, i / 10)
      const bounded = constrain({ ...v })
      assert.deepEqual({ ...bounded, yaw: v.yaw }, v)
      assert.ok(Math.hypot(v.x - last.x, v.z - last.z, v.y - last.y) < 8)
      assert.ok(Math.abs(v.yaw - last.yaw) < 0.045 && Math.abs(v.pitch - last.pitch) < 0.007)
      last = v
    }
  })
}

test('river flies over Williamsburg and beneath Manhattan and Brooklyn with room for the camera', () => {
  const spans = crossings()
  const triangle = new Triangle(),
    bounds = new Box3(),
    nearest = new Vector3()
  for (const [span, start, end, above] of [
    [2, 15, 25, true],
    [1, 47, 57, false],
    [0, 61, 71, false],
  ]) {
    const { position, index } = spans[span]
    // Bound each triangle against the sampled arc, including the sloping cables.
    const path = Array.from({ length: (end - start) * 10 + 1 }, (_, i) =>
      new Vector3().copy(pose('river', start + i / 10)),
    )
    const envelope = new Box3().setFromPoints(path).expandByScalar(30)
    let distance = Infinity,
      dy
    for (let i = 0; i < index.length; i += 3) {
      triangle.a.fromArray(position, index[i] * 3)
      triangle.b.fromArray(position, index[i + 1] * 3)
      triangle.c.fromArray(position, index[i + 2] * 3)
      bounds.setFromPoints([triangle.a, triangle.b, triangle.c])
      if (!bounds.intersectsBox(envelope)) continue
      for (const eye of path) {
        if (bounds.distanceToPoint(eye) > distance) continue
        const gap = triangle.closestPointToPoint(eye, nearest).distanceTo(eye)
        if (gap < distance) {
          distance = gap
          dy = eye.y - nearest.y
        }
      }
    }
    assert.ok(distance > 16 && distance < 29, `${span}: ${distance} m`)
    assert.equal(dy > 0, above)
  }
})

test('the harbor camera frames Liberty and the double-ended ferry, not just the shore', () => {
  for (const [time, x, z, y] of [
    [17, -3427.5, 2749, 70],
    [95, -497, 1720, 10],
  ]) {
    const p = pose('harbor', time),
      dx = x - p.x,
      dz = z - p.z
    const distance = Math.hypot(dx, dz)
    assert.ok(distance > 70 && distance < 110)
    assert.ok(Math.abs(angle(p.yaw - Math.atan2(dx, -dz))) < 7 * rad)
    assert.ok(Math.abs(p.pitch - Math.atan2(p.y - y, distance)) < 4 * rad)
  }
})

test('city heights do not lift the star fort up to the statue, and picking keeps its building record', () => {
  const tile = decode(
    gunzipSync(readFileSync(new URL('../public/harbor/14-4822-6161.gz', import.meta.url))),
  )
  const [m, ...rest] = buildLayers(tile, 4822, 6161, (f) =>
    f.id === 329654122 ? { height: 35, bin: 1234567 } : null,
  )
  const i = m.buildings.indexOf(1234567)
  assert.ok(i >= 4)
  const [x, z, start, end] = m.buildings.subarray(i - 4, i)
  assert.ok(end - start > 0 && end - start < 3 * 2200)
  const surface = indexSurface(m.position, m.index.subarray(start, end))
  assert.equal(surface(x, z), 47)
  assert.equal(surface(x, z + 16), 18)
  assert.equal(surface(x, z + 30), 10)
  for (const part of rest) assert.ok(!part.buildings.includes(1234567))
})
