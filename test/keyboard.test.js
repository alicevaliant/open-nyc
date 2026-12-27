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
