import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Group, Vector3, Raycaster } from 'three'
import { railGraph } from '../src/rail.js'
import { clock, departures, rideLink, ridePose } from '../src/ride.js'
import { rideView } from '../src/ride-view.js'
import { wheelNoise, rideSound } from '../src/ride-sound.js'

const graph = railGraph(
  JSON.parse(gunzipSync(readFileSync(new URL('../public/subway/network.gz', import.meta.url)))),
)
const legs = [...graph.stops.keys()].flatMap((id) => departures(graph, id))

test('the ride directory covers every directed segment, preserving express and shuttle variants', () => {
  assert.equal(new Set(legs.map((l) => l.key)).size, graph.paths.size)
  assert.equal(new Set(legs.map((l) => l.from.id)).size, graph.stops.size)
  for (const { from, route, to, key, seconds } of legs) {
    assert.deepEqual(rideLink('#ride=' + key), {
      id: from.id,
      ride: `${from.id},${route},${to.id}`,
    })
    assert.ok(seconds > 0)
  }
  for (const hash of ['#platform=709', '#ride=709,7', '#ride=,7,710', '#ride=709,7,710/'])
    assert.equal(rideLink(hash), undefined)
  assert.equal(clock(90), '1:30')
  assert.equal(clock(5.5), '0:05')
})

test('rides start and finish at rest, seek monotonically, and never bounce with reduced motion', () => {
  for (const trip of legs) {
    assert.deepEqual(ridePose(trip, -1), { distance: 0, velocity: 0, lift: 0, roll: 0 })
    const end = ridePose(trip, trip.seconds + 1)
    assert.equal(end.distance, trip.length)
    assert.equal(end.velocity, 0)
    let prev = 0
    for (let i = 1; i < 20; i++) {
      const time = (trip.seconds * i) / 20,
        pose = ridePose(trip, time)
      assert.ok(pose.distance > prev && pose.distance < trip.length && pose.velocity > 0)
      assert.ok(Math.abs(pose.lift) < 0.04 && Math.abs(pose.roll) < 0.015)
      const still = ridePose(trip, time, true)
      assert.equal(Math.abs(still.roll) + Math.abs(still.lift), 0)
      assert.equal(still.distance, pose.distance)
      prev = pose.distance
    }
  }
  assert.ok(Math.abs(ridePose(legs[0], 19).lift) > 0)
})

test('seated camera has a clear opening on both sides, zooms in place, and reuses the station meshes', (t) => {
  const ctx = {
    fillText() {},
    fillRect() {},
    beginPath() {},
    arc() {},
    fill() {},
    save() {},
    restore() {},
    translate() {},
    rotate() {},
  }
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  t.after(() => delete globalThis.document)
  const scene = new Group(),
    cabin = rideView(scene, { night: { value: 0 }, dusk: { value: 0 } })
  const meshes = () => {
    const list = []
    scene.traverse((m) => {
      if (m.isMesh) list.push(m)
    })
    return list
  }
  const stock = meshes()
  assert.ok(stock.every((m) => m.layers.mask === 4))
  for (const id of ['709', 'L08', '635', '718', 'D43', 'R20']) {
    const trip = departures(graph, id)[0]
    cabin.enter(trip)
    for (const time of [0, trip.seconds / 2, trip.seconds]) {
      const pose = ridePose(trip, time),
        camera = cabin.draw(390 / 844, pose)
      assert.equal(camera.position.z, -pose.distance)
      scene.updateMatrixWorld(true)
      for (const side of [-1, 1]) {
        const ray = new Raycaster(
          camera.position,
          new Vector3(side, 0, 0),
          0,
          1.55 - side * camera.position.x,
        )
        ray.layers.set(2)
        assert.equal(ray.intersectObjects(stock, false).length, 0)
      }
      const p = camera.position.clone()
      cabin.move(20, 3, 0.4, 0.15)
      cabin.zoom(0.5)
      assert.deepEqual(cabin.draw(16 / 9, pose).position, p)
      assert.equal(camera.zoom, 2)
      cabin.reset()
      assert.equal(camera.zoom, 1)
    }
    cabin.hide()
  }
  assert.deepEqual(
    meshes().map((x) => x.id),
    stock.map((x) => x.id),
  )
})

test('wheel samples are bounded and paired, and missing browser audio is safe', () => {
  const data = wheelNoise(8000, () => 0.5)
  assert.equal(data.length, 32000)
  assert.ok(data.every((v) => Math.abs(v) < 1))
  const peak = (start) => Math.max(...data.slice(start, start + 120))
  assert.ok(peak(0) > peak(4700) * 2 && peak(1320) > peak(4700) * 2)
  const sound = rideSound()
  assert.equal(sound.start(), false)
  sound.update(9, 4)
  sound.stop()
  sound.close()
})
