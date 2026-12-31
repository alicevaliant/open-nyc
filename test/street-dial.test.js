import assert from 'node:assert/strict'
import test from 'node:test'
import { TILE } from '../src/geo.js'
import { minimap } from '../src/map.js'

function tile() {
  return [
    {
      userData: { roads: [] },
      geometry: {
        userData: { buildings: [] },
        index: { array: [] },
        attributes: { position: { array: [] }, detail: { array: [] } },
      },
    },
  ]
}

test('a stationary dial wakes on tile changes, not pitch or clamped eye height', (t) => {
  const paint = []
  const noop = () => {}
  const context = new Proxy(
    { clearRect: () => paint.push('clear'), drawImage: (sheet) => paint.push(sheet.id) },
    { get: (target, key) => target[key] ?? noop },
  )
  const canvas = { clientWidth: 104, getContext: () => context }
  let sheets = 0
  globalThis.document = {
    querySelector: () => canvas,
    createElement: () => ({ id: ++sheets, getContext: () => context }),
  }
  globalThis.Path2D = class {}
  t.after(() => {
    delete globalThis.document
    delete globalThis.Path2D
  })

  const p = { x: 10, y: 2, z: TILE / 2, yaw: 0, pitch: 0 }
  let west, east
  const draw = minimap(p, noop, (x) => (x < 0 ? west : east))
  function expectPaint(...expected) {
    paint.length = 0
    draw()
    assert.deepEqual(paint, expected)
  }
  expectPaint('clear')
  expectPaint()
  west = tile()
  expectPaint('clear', 1)
  p.pitch = 0.2
  p.y = 4
  expectPaint()
  east = tile()
  expectPaint('clear', 1, 2)
  west = tile()
  expectPaint('clear', 3, 2)
  west = undefined
  expectPaint('clear', 2)
  expectPaint()
  canvas.clientWidth = 120
  expectPaint('clear', 2)
  canvas.oncontextrestored()
  expectPaint('clear', 2)
  p.yaw = 0.1
  expectPaint('clear', 2)
  p.y = 40
  expectPaint('clear', 2)
  p.x += 40
  expectPaint('clear', 2)
  p.x += 0.01
  expectPaint('clear', 4)
  east = undefined
  expectPaint('clear')
  expectPaint()
})
