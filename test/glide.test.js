import assert from 'node:assert/strict'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import { TILE, ORIGIN } from '../src/geo.js'
import { Batch, buildTile } from '../src/tiles.js'
import { crossings } from '../src/bridges.js'
import { harbor } from '../src/landmarks.js'
import { spawn, starts, step, chase } from '../glide/flight.js'
import { indexSurface } from '../src/surfaces.js'
import { createRider } from '../glide/rider.js'
import { Vector3 } from 'three'

const idle = { steer: 0, forward: 0 }
const input = (p, keys = {}, g = () => 0, n = 1) => {
  for (let i = 0; i < n; i++) step(p, { ...idle, ...keys }, g, 0.05)
}

test('all game starts are supported by real local geometry', () => {
  for (const start of starts) {
    const { x, z, y } = start,
      tx = Math.floor(x / TILE) + ORIGIN[0],
      ty = Math.floor(z / TILE) + ORIGIN[1]
    const bytes = gunzipSync(readFileSync(`public/harbor/14-${tx}-${ty}.gz`))
    const meshes = [...buildTile(bytes, tx, ty), harbor(new Batch()), ...crossings()]
    const samples = meshes.map((m) => indexSurface(m.position, m.index))
    const h = samples.reduce((h, f) => f(x, z, h), -2)
    assert.ok(Math.abs(h - y) < 1, `${start.name}: ${h}`)
  }
})
test('jump, unfurl, steer, accelerate, dive, land and jump again', () => {
  const p = spawn(starts[0])
  input(p, { jump: true }, () => null)
  assert.equal(p.ready, false)
  input(p, { jump: true, held: true })
  assert.ok(p.vy > 40 && !p.grounded)
  input(p, { held: true }, undefined, 40)
  assert.ok(p.gliding && p.y > 20 && p.speed > 40)
  const yaw = p.yaw
  input(p, { steer: 1, held: true, boost: true }, undefined, 10)
  assert.ok(p.yaw > yaw && p.speed > 65)
  input(p)
  assert.ok(!p.gliding && p.vy < 0)
  input(p, {}, undefined, 55)
  assert.equal(p.y, 0)
  assert.ok(p.grounded)
  input(p, { jump: true })
  assert.ok(p.vy > 0)
})
test('fast motion hits a wall and a second jump kicks off without climbing through the roof', () => {
  const p = spawn({ ...starts[0], x: 0, z: 0, bearing: 0 }),
    wall = (_x, z) => (z < -10 ? 90 : 0)
  input(p, { jump: true }, wall)
  input(p, {}, wall, 15)
  assert.ok(p.wall > 0 && p.z >= -10 && p.y < 40)
  input(p, { jump: true }, wall)
  assert.ok(p.z > -10 && Math.cos(p.yaw) < 0)
  const c = chase(p, wall, 0.2, 1.5)
  assert.ok(c.z >= -10)
})
test('wing joints expand to flying span and fold when landing', () => {
  const r = createRider()
  const span = () =>
    r.tips[0].getWorldPosition(new Vector3()).distanceTo(r.tips[1].getWorldPosition(new Vector3()))
  const pose = (gliding) =>
    r.pose({ dt: 1, time: 2, grounded: !gliding, gliding, vy: 0, speed: 0, turn: 0 })
  pose(true)
  assert.ok(span() > 5)
  pose(false)
  assert.ok(span() < 1)
})
