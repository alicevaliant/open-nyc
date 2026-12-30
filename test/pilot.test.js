import assert from 'node:assert/strict'
import test from 'node:test'
import { pilot } from '../src/pilot.js'
import { stride, eye } from '../src/walk.js'

// A pavement running north, with a wall across it 10 m on.
function street() {
  const p = { x: 0, y: eye - 0.68, z: 0, yaw: 0, pitch: 0 },
    surface = (x, z) => (z < -10 ? 12 : -0.68)
  const me = { p, foot: true, pending: false, photos: 0, come: async () => true }
  const hand = pilot({
    p,
    canvas: { toDataURL: () => `data:image/jpeg;base64,${++me.photos}` },
    walker: {
      move: (f, r, dt) => stride(p, surface, f, r, dt * 1.95),
      look() {},
      label: () => 'Suydam Street',
    },
    walking: () => me.foot,
    ready: () => true,
    wake: () => queueMicrotask(() => hand.drawn({ pending: me.pending, missing: 0 })),
    land: async () => (me.foot = me.pavement ?? true),
    come: (q) => me.come(q),
  })
  return Object.assign(me, { pilot: hand.api, frame: hand.frame })
}

test('walk as far as you ask, or as far as you can get', async () => {
  const { pilot, p } = street()
  const a = await pilot.walk(5)
  assert.ok(Math.abs(a.went - 5) < 1e-6 && !a.stopped)
  assert.ok(Math.abs(p.z + 5) < 1e-6 && Math.abs(p.x) < 1e-6)
  const b = await pilot.walk(20)
  assert.ok(b.stopped && b.went > 4 && b.went < 5, String(b.went))
  assert.ok(p.z > -10, 'not into the wall')
  const c = await pilot.walk(-3)
  assert.ok(!c.stopped && Math.abs(c.went - 3) < 1e-6 && c.heading === 0, 'backwards, still facing it')
})
test('turn, tilt and sense speak in degrees; the pose is all there is to keep', () => {
  const { pilot, p } = street()
  assert.equal(Math.round(pilot.turn(90).heading), 90)
  assert.equal(Math.round(pilot.turn(-180).heading), 270)
  assert.equal(Math.round(pilot.turn(450).heading), 0)
  const up = pilot.tilt(20)
  assert.ok(Math.abs(up.tilt - 20) < 1e-9 && p.pitch < 0)
  assert.equal(Math.round(pilot.tilt(500).tilt), 79)
  const { x, y, z, yaw, pitch, lat, lon, street: name } = pilot.sense()
  assert.deepEqual({ x, y, z, yaw, pitch }, { ...p })
  assert.ok(lat > 40 && lat < 41 && lon > -75 && lon < -73)
  assert.equal(name, 'Suydam Street')
})
test('no teleporting a step at a time, and no walking on air', async () => {
  const me = street()
  assert.throws(() => me.pilot.step('walk', 2))
  assert.throws(() => me.pilot.step('fly', 1))
  assert.throws(() => me.pilot.step('walk', NaN))
  for (const bad of [NaN, Infinity, -Infinity, '5']) await assert.rejects(me.pilot.walk(bad))
  me.foot = false
  assert.equal(me.pilot.sense(), null)
  assert.throws(() => me.pilot.turn(10))
  await assert.rejects(me.pilot.walk(1))
  await assert.rejects(me.pilot.look())
})
test('from the air you come down to a pavement, if there is one', async () => {
  const me = street()
  me.foot = false
  me.pavement = false
  assert.equal(await me.pilot.land(), null)
  me.pavement = true
  assert.equal((await me.pilot.land()).street, 'Suydam Street')
})
test('a look waits until everything in sight has arrived', async () => {
  const me = street()
  me.pending = true
  const first = me.pilot.look()
  const second = me.pilot.look()
  await me.frame()
  assert.equal(me.photos, 0)
  me.pending = false
  await me.frame()
  const [a, b] = await Promise.all([first, second])
  assert.ok(!me.pending && a.image.startsWith('data:image/jpeg') && a.street === 'Suydam Street')
  assert.equal(a.image, b.image)
})
test('resume takes a whole pose or nothing', async () => {
  const me = street(),
    asked = []
  me.come = async (q) => (asked.push(q), false)
  for (const bad of [null, {}, { x: 0, y: 1, z: 0, yaw: 0 }, { x: 0, y: 1, z: NaN, yaw: 0, pitch: 0 }])
    assert.equal(await me.pilot.resume(bad), false)
  assert.equal(asked.length, 0)
  assert.equal(await me.pilot.resume(me.pilot.sense()), false, 'the ground is not where it was')
  assert.equal(asked.length, 1)
  assert.deepEqual(asked, [me.p])
  assert.equal(me.pilot.go, undefined, 'only where there is a finder')
})
test('flying up during a pending picture cancels it, not the next one', async () => {
  const me = street()
  me.pending = true
  const photo = me.pilot.look()
  me.foot = false
  await assert.rejects(photo, /Not on foot/)
  me.foot = true
  me.pending = false
  assert.match((await me.pilot.look()).image, /^data:image\/jpeg/)
})
