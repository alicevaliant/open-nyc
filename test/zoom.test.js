import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { PerspectiveCamera, Vector3 } from 'three'
import { places, rad } from '../src/geo.js'
import { readPark } from '../src/relief.js'
import { dolly, magnify, wheelDelta, wheelZoom } from '../src/zoom.js'

const flat = () => 0
function camera(p, aspect = 1.6) {
  const camera = new PerspectiveCamera(46, aspect, 2, 10000)
  camera.position.copy(p)
  camera.rotation.set(-p.pitch, -p.yaw, 0, 'YXZ')
  camera.updateMatrixWorld()
  return camera
}

test('off-center zoom holds the cursor on the same map point and reverses', () => {
  const start = places[0].view
  for (const aspect of [0.5, 1.6]) {
    const p = { ...start }
    const view = camera(p, aspect)
    const ray = new Vector3(-0.7, -0.6, 0).unproject(view).sub(view.position)
    const point = ray.multiplyScalar(-p.y / ray.y).add(view.position)
    dolly(p, view, flat, -0.7, -0.6, 0.5)
    assert.equal(p.y, start.y / 2)
    const projected = point.project(camera(p, aspect))
    assert.ok(Math.abs(projected.x + 0.7) < 1e-8 && Math.abs(projected.y + 0.6) < 1e-8)
    dolly(p, camera(p, aspect), flat, -0.7, -0.6, 2)
    for (const k in p) assert.ok(Math.abs(start[k] - p[k]) < 1e-8)
  }
})

test('zoom scales distance to raised Central Park ground, not sea level', () => {
  const data = readFileSync(new URL('../public/central-park.gz', import.meta.url))
  const { ground } = readPark(gunzipSync(data))
  const { x, z } = places.find((place) => place.slug === 'great-lawn')
  const p = { x, y: 110, z: z + 65, pitch: 50 * rad, yaw: 0 }
  const aim = new Vector3(x, ground(x, z), z)
  const cursor = aim.clone().project(camera(p))
  dolly(p, camera(p), ground, cursor.x, cursor.y, 0.5)
  assert.ok(Math.abs(p.y - (110 + aim.y) / 2) < 0.01)
  assert.ok(Math.abs(p.z - z - 32.5) < 0.01)
})

test('sky and horizon zoom always change altitude without unbounded drift', () => {
  for (const pitch of [0, -12 * rad, 0.00001, 88 * rad]) {
    const p = { x: 0, y: 200, z: 0, pitch, yaw: 0 }
    dolly(p, camera(p), flat, 0, 0, 0.8)
    assert.equal(p.y, 160)
    assert.ok(Math.abs(p.z) <= 160)
    dolly(p, camera(p), flat, 0.5, 1, 1.25)
    assert.equal(p.y, 200)
  }
})

test('repeated zoom at either height limit or terrain clearance cannot become a pan', () => {
  for (const [ground, scale, limit] of [
    [flat, 0.01, 15],
    [flat, 100, 1550],
    [() => 30, 0.01, 33],
  ]) {
    const p = { x: 0, y: 100, z: 0, pitch: 0.7, yaw: 0 }
    dolly(p, camera(p), ground, 0, 0, scale)
    assert.ok(Math.abs(p.y - limit) < 0.02)
    const stop = { ...p }
    dolly(p, camera(p), ground, 0, 0, scale)
    assert.ok(Math.hypot(p.x - stop.x, p.y - stop.y, p.z - stop.z) < 0.03)
  }
})

test('wheel units and trackpad pinch are normalized and extreme input is capped', () => {
  const notch = wheelDelta({ deltaY: -100, deltaMode: 0 })
  assert.ok(notch < -0.1 && notch > -0.25)
  assert.equal(wheelDelta({ deltaY: -16, ctrlKey: true }), notch)
  assert.ok(Math.abs(wheelDelta({ deltaY: -3, deltaMode: 1 }) - notch) < 0.01)
  assert.ok(wheelDelta({ deltaY: 1000, deltaMode: 2 }) <= 0.4)
})

test('easing settles to the same scale at different frame rates, reverses and cancels', () => {
  const wheel = wheelZoom()
  for (const fps of [15, 60, 120]) {
    wheel.add(-0.2)
    let scale = wheel.step(1 / fps)
    assert.ok(scale < 1 && scale > Math.exp(-0.2))
    for (let i = 0; wheel.active && i < fps; i++) scale *= wheel.step(1 / fps)
    assert.ok(Math.abs(scale - Math.exp(-0.2)) < 1e-10)
    assert.equal(wheel.active, false)
  }
  wheel.add(-0.25)
  wheel.add(0.05)
  assert.ok(wheel.step(1 / 60) > 1)
  wheel.stop()
  assert.equal(wheel.step(1 / 60), 1)
})

test('street lens magnifies the view and pick rays without moving the camera', () => {
  const c = camera({ ...places[0].view, y: 1.2 }),
    origin = c.position.clone(),
    fov = c.fov
  const target = new Vector3(0.2, 0.1, 0).unproject(c)
  magnify(c, 0.5)
  closeTo(target.clone().project(c).x, 0.4)
  magnify(c, 0.01)
  assert.equal(c.zoom, 4)
  magnify(c, 10)
  assert.equal(c.zoom, 1)
  closeTo(target.clone().project(c).x, 0.2)
  assert.deepEqual(c.position, origin)
  assert.equal(c.fov, fov)
  function closeTo(a, b) {
    assert.ok(Math.abs(a - b) < 1e-7)
  }
})
