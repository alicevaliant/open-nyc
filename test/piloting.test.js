import assert from 'node:assert/strict'
import test from 'node:test'
import { chase, spawn, step } from '../glide/flight.js'

const flat = () => 0
const idle = { steer: 0, forward: 0 }
const start = { x: 0, y: 0, z: 0, bearing: 0 }
const airborne = (bearing) => ({
  ...spawn({ ...start, bearing }),
  ready: true,
  grounded: false,
  y: 8,
  speed: 32,
})

function move(p, keys = {}, surface = flat, dt = 0.05) {
  step(p, { ...idle, ...keys }, surface, dt)
}

test('street walking responds within a frame and stops without coasting', () => {
  const p = spawn(start)
  move(p, { forward: 1, steer: 1 }, flat, 1 / 30)
  assert.ok(p.speed > 1 && p.yaw > 0.02)
  for (let i = 0; i < 8; i++) move(p, { forward: 1, steer: 1 })
  assert.ok(p.speed > 2.6 && p.speed <= 2.7)
  const { x, z, yaw } = p
  for (let i = 0; i < 6; i++) move(p)
  assert.ok(p.speed < 0.01)
  assert.ok(Math.hypot(p.x - x, p.z - z) < 0.14)
  assert.ok(p.yaw - yaw < 0.11)
})

test('ground speed stops on a head-on collision and recovers on reversing', () => {
  const p = spawn(start)
  const wall = (_x, z) => (z < -0.25 ? 10 : 0)
  for (let i = 0; i < 8; i++) move(p, { forward: 1 }, wall)
  assert.ok(p.grounded && p.z >= -0.25 && p.z < -0.24)
  assert.ok(p.speed < 0.3)
  const { z } = p
  move(p, { forward: -1 }, wall)
  assert.ok(p.z > z && p.speed < 0)
})

test('a car blocks walking from the street but supports a landing from above', () => {
  const car = (_x, z) => (z <= -0.25 && z >= -4.8 ? 1.6 : 0)
  const walker = spawn(start)
  for (let i = 0; i < 8; i++) move(walker, { forward: 1 }, car)
  assert.ok(walker.grounded && walker.y === 0 && walker.z > -0.25)
  const diver = { ...airborne(0), y: 2.2, z: -1, speed: 8, vy: -6 }
  move(diver, {}, car, 0.1)
  assert.ok(diver.grounded && diver.y === 1.6)
})

test('a glancing kick goes away from the wall, even after changing heading', () => {
  const p = airborne(36)
  const wall = (x) => (x >= 0.1 ? 20 : 0)
  move(p, {}, wall)
  assert.ok(p.wall > 0 && p.x < 0.1 && p.z < -1)
  const { x, z } = p
  p.yaw = 0.2 // A camera drag after the contact shouldn't redirect the kick.
  move(p, { jump: true }, wall)
  assert.ok(p.vy > 40 && p.x < x - 1 && Math.abs(p.z - z) < 0.01)
})

test('the edge of an unloaded tile is not a wall to kick from', () => {
  const p = airborne(36)
  const boundary = (x) => (x >= 0.1 ? null : 0)
  move(p, {}, boundary)
  assert.ok(p.x < 0.1 && p.z < -1)
  assert.equal(p.wall, 0)
  move(p, { jump: true }, boundary)
  assert.ok(p.vy < 0 && p.x < 0.1)
})

test('a clear capped catch-up takes one surface sample per substep', () => {
  const p = spawn(start)
  move(p, {}, flat, 0)
  let calls = 0
  move(p, { forward: 1 }, () => (calls++, 0), 3)
  assert.equal(calls, 22)
  assert.ok(-p.z < 2.7 * 0.15)
})

test('the chase camera retracts beside a wall or a parked car', () => {
  const p = spawn(start)
  const close = chase(p, (_x, z) => (z > 0.06 ? 25 : 0), 0, 1.75)
  assert.ok(close.z <= 0.06)
  const car = (_x, z) => (z >= 2.1 && z < 6.86 ? 1.6 : 0)
  const low = chase(p, car, -0.13, 1.75)
  assert.ok(low.z > 1.7 && low.z < 2.1)
  const high = chase(p, car, 0.3, 1.75)
  assert.equal(high.z, 6.3)
  const beyondArm = chase(p, (_x, z) => (z > 6.31 ? 25 : 0), 0, 1.75)
  assert.equal(beyondArm.z, 6.3)
})

test('glide deployment at the same speed does not jump the camera arm', () => {
  const p = { ...airborne(0), speed: 95 }
  let calls = 0
  const c = chase(p, (_x, z) => (calls++, z > 14.8 ? 99 : 0), 0, 0.5)
  assert.ok(c.z < 14.8 && calls <= 35)
  assert.equal(chase(p, flat, 0, 1.75).z, 9)
  p.gliding = true
  assert.equal(chase(p, flat, 0, 1.75).z, 9)
})

test('a dive carries momentum and reopening trades lost height for one short pull-up', () => {
  for (const fps of [10, 30, 60]) {
    const p = { ...airborne(0), y: 200, speed: 46, gliding: true, vy: -5.8 }
    for (let i = 0; i < 1.3 * fps; i++) move(p, {}, flat, 1 / fps)
    assert.ok(p.speed > 30 && p.vy < -50)
    for (let i = 0; i < fps / 2; i++) move(p, { held: true }, flat, 1 / fps)
    assert.ok(p.gliding && p.vy > 6 && p.speed > 60)
    assert.ok(p.y < 165 && p.clearance === p.y)
    for (let i = 0; i < 2 * fps; i++) move(p, { held: true }, flat, 1 / fps)
    assert.equal(p.flare, 0)
    assert.ok(p.gliding && p.vy < -5 && p.speed < 47)
    move(p)
    move(p, { held: true })
    assert.equal(p.flare, 0, 'tapping cannot farm lift')
  }
})

test('braking overrides boost, tightens turns and cannot pull through a landing', () => {
  const p = { ...airborne(0), speed: 95, gliding: true, vy: -6 }
  const keys = { steer: 1, forward: -1, boost: true, held: true }
  for (let i = 0; i < 5; i++) move(p, keys, flat, 0.1)
  assert.ok(p.speed < 18 && p.yaw > 0.85)
  p.vy = -55
  p.y = 0.2
  p.gliding = false
  move(p, keys)
  assert.ok(p.grounded && !p.gliding && p.clearance === 0 && p.flare === 0)
})

test('camera snaps clear of obstructions and finishes easing back with no idle work', () => {
  const p = spawn(start)
  let camera = chase(p, flat, 0.2, 1.5)
  const next = (surface) => (camera = chase(p, surface, 0.2, 1.5, camera, 1 / 30))
  next((x, z) => (z > 1 ? 35 : 0))
  assert.ok(camera.z < 1)
  const near = camera.z
  next(flat)
  assert.ok(camera.z > near && camera.z < 3 && camera.settling)
  for (let i = 0; i < 40; i++) next(flat)
  assert.equal(camera.z, 6.3)
  assert.equal(camera.settling, false)
})
