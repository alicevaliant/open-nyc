import assert from 'node:assert/strict'
import test from 'node:test'
import { motion } from '../src/keyboard.js'

test('A and D turn in place at the arrow rate, independent of forward movement', () => {
  const keys = new Set(['a'])
  const left = motion(keys, 0.1)
  assert.ok(left.turn < 0)
  assert.equal(left.forward, 0)
  assert.deepEqual(left, motion(new Set(['arrowleft']), 0.1))
  keys.add('d')
  assert.equal(motion(keys, 0.1).turn, 0)
  keys.delete('a')
  keys.add('w')
  assert.deepEqual(motion(keys, 0.1), { ...left, forward: 1, turn: -left.turn })
})

test('holding both aliases does not accelerate or stop the turn on releasing one', () => {
  const keys = new Set(['d', 'arrowright'])
  const both = motion(keys, 0.05)
  keys.delete('d')
  assert.equal(motion(keys, 0.1).turn, 2 * both.turn)
  keys.add('a')
  assert.equal(motion(keys, 0.1).turn, 0)
})

test('touch movement releases independently of keyboard flight', () => {
  const held = new Set(['forward'])
  assert.deepEqual(motion(held, 0.1), motion(new Set(['w']), 0.1))
  held.add('w')
  assert.equal(motion(held, 0.1).forward, 1)
  held.delete('forward')
  assert.equal(motion(held, 0.1).forward, 1)
  held.add('backward')
  assert.equal(motion(held, 0.1).forward, 0)
  held.delete('w')
  assert.equal(motion(held, 0.1).forward, -1)
  held.clear()
  assert.equal(motion(held, 0.1).forward, 0)
})
