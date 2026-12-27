import assert from 'node:assert/strict'
import test from 'node:test'
import { Vector3 } from 'three'
import { createRider } from '../glide/rider.js'

function rig() {
  const rider = createRider()
  const shoes = []
  // Each ankle is the leaf joint one shin-length below its parent.
  rider.root.traverse((node) => {
    if (node.isGroup && node.position.y === -0.44 && node.children.every((child) => child.isMesh))
      shoes.push(node)
  })
  assert.equal(shoes.length, 2)
  const point = new Vector3()
  function boots() {
    rider.root.updateMatrixWorld(true)
    return shoes.map((shoe) => {
      const mesh = shoe.children[0],
        positions = mesh.geometry.getAttribute('position')
      let sole = Infinity
      for (let i = 0; i < positions.count; i++) {
        point.fromBufferAttribute(positions, i).applyMatrix4(mesh.matrixWorld)
        sole = Math.min(sole, point.y)
      }
      return { sole, ankle: shoe.getWorldPosition(point).z }
    })
  }
  const dt = 1 / 30
  let time = 0
  function frame(input = {}) {
    time += dt
    rider.pose({ dt, time, grounded: true, gliding: false, speed: 0, vy: 0, turn: 0, ...input })
  }
  return { ...rider, boots, frame, dt, hips: rider.root.children[0] }
}

test('at 2.7 m/s, each boot alternates between a fixed ground contact and swing clearance', () => {
  const r = rig(),
    speed = 2.7
  let previous = r.boots()
  const planted = [0, 0],
    lifted = [0, 0]
  for (let i = 0; i < 180; i++) {
    r.root.position.z -= speed * r.dt
    r.frame({ speed })
    const boots = r.boots()
    if (i >= 60) {
      boots.forEach(({ sole, ankle }, j) => {
        assert.ok(sole >= -0.002, 'a boot should not sink through a level surface')
        if (Math.abs(sole) < 0.002 && Math.abs(ankle - previous[j].ankle) < 0.002) planted[j]++
        if (sole > 0.09) lifted[j]++
      })
      assert.ok(
        boots.some(({ sole }) => sole < 0.002),
        'walking keeps at least one boot planted',
      )
    }
    previous = boots
  }
  assert.ok(
    planted.every((count) => count > 25),
    'both boots hold their place during support',
  )
  assert.ok(
    lifted.every((count) => count > 20),
    'both boots rise during swing',
  )
})

test('the rider pushes off, compresses on firm contact and returns to a grounded stance', () => {
  const r = rig(),
    rest = r.hips.position.y
  r.frame({ grounded: false, speed: 17, vy: 45 })
  assert.ok(r.hips.position.y > rest + 0.02)
  for (let i = 0; i < 30; i++) r.frame({ grounded: false, gliding: true, speed: 44, vy: -32 })
  let crouch = rest
  for (let i = 0; i < 4; i++) {
    r.frame()
    crouch = Math.min(crouch, r.hips.position.y)
    assert.ok(r.boots().every(({ sole }) => Math.abs(sole) < 0.002))
  }
  assert.ok(crouch < rest - 0.18)
  for (let i = 0; i < 30; i++) r.frame()
  assert.ok(Math.abs(r.hips.position.y - rest) < 0.01)
})

test('the inside wing drops on either bank without collapsing the glider span', () => {
  for (const turn of [-1, 1]) {
    const r = rig()
    for (let i = 0; i < 45; i++) r.frame({ grounded: false, gliding: true, speed: 46, vy: -5.8, turn })
    const [left, right] = r.tips.map((tip) => tip.getWorldPosition(new Vector3()))
    assert.ok((left.y - right.y) * turn > 0.2)
    assert.ok(left.distanceTo(right) > 5)
  }
})

test('backing up reverses the stride so the planted boot stays still', () => {
  const r = rig()
  let previous = r.boots(), planted = 0
  for (let i = 0; i < 90; i++) {
    r.root.position.z += 2.7 * r.dt
    r.frame({ speed: -2.7 })
    const boots = r.boots()
    if (boots.some(({ sole, ankle }, j) => sole < 0.002 && Math.abs(ankle - previous[j].ankle) < 0.002))
      planted++
    previous = boots
  }
  assert.ok(planted > 45)
})

test('boost sweeps the wings aft, a roof levels the bank and reset clears the flight pose', () => {
  const r = rig()
  const fly = (speed, turn, clearance) => {
    for (let i = 0; i < 30; i++)
      r.frame({ grounded: false, gliding: true, speed, turn, clearance, vy: -6 })
    return r.tips[0].getWorldPosition(new Vector3())
  }
  const cruise = fly(46, 0, 50)
  assert.ok(fly(95, 0, 50).z > cruise.z + 0.4)
  fly(95, 1, 50)
  assert.ok(r.hips.rotation.z < -0.3)
  fly(95, 1, 0.05)
  assert.ok(Math.abs(r.hips.rotation.z) < 0.02)
  r.reset()
  assert.ok(r.tips.every((tip) => !tip.parent.visible))
  assert.ok(r.boots().every(({ sole }) => Math.abs(sole) < 0.002))
})
