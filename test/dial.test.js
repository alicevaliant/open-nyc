import assert from 'node:assert/strict'
import test from 'node:test'
import { TILE } from '../src/geo.js'
import { minimap } from '../src/map.js'

function dial(t, point, tileAt, openPlan) {
  const calls = []
  const context = new Proxy(
    {},
    {
      get:
        (_, name) =>
        (...args) =>
          calls.push([name, ...args]),
    },
  )
  const canvas = { clientWidth: 104, getContext: () => context }
  globalThis.document = {
    querySelector: () => canvas,
    createElement: () => ({ getContext: () => context }),
  }
  globalThis.Path2D = class {
    points = []
    moveTo(x, y) {
      this.points.push([x, y])
    }
    lineTo(x, y) {
      this.points.push([x, y])
    }
    closePath() {}
  }
  t.after(() => {
    delete globalThis.document
    delete globalThis.Path2D
  })
  return { calls, canvas, draw: minimap(point, openPlan, tileAt) }
}

test('the dial opens the plan, never forwarding a pointer, key or flight command', (t) => {
  const opened = []
  const { canvas } = dial(
    t,
    {},
    () => null,
    (...args) => opened.push(args),
  )
  canvas.onclick({ offsetX: 77 })
  for (const [key, repeat] of [['Enter'], [' '], ['m'], [' ', true]]) {
    let prevented = false,
      stopped = false
    canvas.onkeydown({
      key,
      repeat,
      preventDefault() {
        prevented = true
      },
      stopPropagation() {
        stopped = true
      },
    })
    assert.equal(prevented, key !== 'm')
    assert.equal(stopped, key !== 'm')
  }
  assert.deepEqual(opened, [[], [], []])
})

test('heading-up streets use only resident tiles and reuse the crop across turns', (t) => {
  const p = { x: 510, z: 630, yaw: Math.PI / 2, y: 2 }
  let tile
  const { calls, draw } = dial(t, p, (x, z) => (x > 0 && x < TILE && z > 0 && z < TILE ? tile : null))
  draw()
  assert.equal(
    calls.some(([op]) => op === 'drawImage'),
    false,
  )
  assert.ok(calls.some(([op, text]) => op === 'fillText' && text === 'N'))
  assert.equal(calls.find(([op]) => op === 'rotate')[1], -p.yaw)
  tile = [
    {
      userData: { roads: [503, 600, 520, 690, 4, 0] },
      geometry: {
        userData: { buildings: [541, 618, 0, 3, 0] },
        index: { array: [0, 1, 2] },
        attributes: {
          position: { array: [540, 20, 610, 552, 20, 620, 540, 20, 624] },
          detail: { array: [] },
        },
      },
    },
  ]
  calls.length = 0
  draw()
  assert.ok(calls.some(([op, path]) => op === 'stroke' && path?.points[0]?.[0] === 503))
  assert.ok(calls.some(([op, path]) => op === 'fill' && path?.points[0]?.[0] === 540))
  const sheet = calls.find(([op]) => op === 'drawImage')[1]
  calls.length = 0
  p.yaw = 0
  p.x += 1
  draw()
  assert.ok(calls.some(([op, x, z]) => op === 'translate' && x === -p.x && z === -p.z))
  assert.equal(calls.find(([op]) => op === 'drawImage')[1], sheet)
  calls.length = 0
  p.y = 700
  draw()
  assert.equal(calls.find(([op]) => op === 'drawImage')[4], TILE)
  tile = undefined
  calls.length = 0
  draw()
  assert.equal(
    calls.some(([op]) => op === 'drawImage'),
    false,
  )
})
