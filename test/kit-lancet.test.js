import { test } from 'node:test'
import assert from 'node:assert/strict'
import { lancetHalf } from '../src/kit/lancet.js'

test('bowed lancet closes a spandrel at the cusp and keeps recessed glass in segment order', () => {
  const faces = []
  const frame = { face: (...args) => faces.push(args) }
  const left = { x: 4, spring: 6, side: -1, radius: 2, rise: 4, segments: 2, bow: 0.5 }
  lancetHalf(frame, left, ({ spandrel, band, fan }, i) => {
    spandrel(10, 0, 0x996633, true)
    band(0, 0, 0, -0.25, i ? 0x443322 : 0x665544)
    fan(-0.25, 0x445566, 9.375, true)
  })
  const foot = [2, 6, 0], mid = [2.5, 8.5, 0], tip = [4, 10, 0]
  const a = [2, 6, -0.25], b = [2.5, 8.5, -0.25], c = [4, 10, -0.25], center = [4, 6, -0.25]
  assert.deepEqual(faces, [
    [[foot, mid, [2.5, 10, 0], [2, 10, 0]], 0x996633],
    [[foot, mid, b, a], 0x665544],
    [[a, b, center], 0x445566, 9.375],
    [[mid, tip, [2.5, 10, 0]], 0x996633],
    [[mid, tip, c, b], 0x443322],
    [[b, c, center], 0x445566, 9.375],
  ])
})

test('linear rise leaves wall above the cusp and runs flat courses across the band first', () => {
  const faces = []
  const frame = { face: points => faces.push(points) }
  const right = { x: 4, spring: 5, side: 1, radius: 1, rise: 2, segments: 2 }
  lancetHalf(frame, right, ({ spandrel, fan, course }) => {
    spandrel(8, 0.25, 0x996633)
    fan(-0.1, 0x445566)
    course(0, 0.5, 0.5, 0x887766)
  })
  const p = [4.75, 6, 0.5], q = [5.125, 6.25, 0.5]
  assert.deepEqual(faces, [
    [[5, 5, 0.25], [4.75, 6, 0.25], [4.75, 8, 0.25], [5, 8, 0.25]],
    [[4, 5, -0.1], [5, 5, -0.1], [4.75, 6, -0.1]],
    [[5, 5, 0.5], [5.5, 5, 0.5], q, p],
    [[4.75, 6, 0.25], [4, 7, 0.25], [4, 8, 0.25], [4.75, 8, 0.25]],
    [[4, 5, -0.1], [4.75, 6, -0.1], [4, 7, -0.1]],
    [p, q, [4, 7.5, 0.5], [4, 7, 0.5]],
  ])
})
