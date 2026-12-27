import assert from 'node:assert/strict'
import test from 'node:test'
import { Group } from 'three'
import { shopfronts } from '../src/shopfronts.js'

const wall = [0, 0, 0, 5.4, 'Corner Cafe', 'cafe']

function render(signs) {
  const letters = []
  const ctx = {
    fillRect() {
      this.base = this.fillStyle
    },
    strokeRect() {},
    fillText(text) {
      letters.push([this.base, this.fillStyle, this.font, text])
    },
  }
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  try {
    const body = shopfronts(signs, (batch) => Object.assign(new Group(), { batch }))
    const [labels] = body.children
    return { ...body.batch, letters, labels, canvas: labels?.material.map.image }
  } finally {
    delete globalThis.document
  }
}

test('one label atlas per occupied cell, bounded for sparse and dense blocks', () => {
  assert.equal(render([]).labels, undefined)
  for (const [n, width, height] of [
    [1, 256, 64],
    [9, 1280, 128],
    [256, 2048, 2048],
  ]) {
    const { labels, canvas } = render(Array(n).fill(wall))
    assert.deepEqual([canvas.width, canvas.height], [width, height])
    assert.equal(labels.geometry.index.count, n * 6)
    assert.ok(labels.geometry.attributes.uv.array.every((v) => v > 0 && v < 1))
  }
  assert.throws(() => render(Array(257).fill(wall)), RangeError)
})

test('inserting a neighbor does not restyle an existing wall', () => {
  const first = render([wall])
  const second = render([[8, 5, 1.2, 7, 'General Store', 'shop'], wall])
  assert.deepEqual(second.letters[1], first.letters[0])
  for (const attr of ['position', 'detail', 'tint'])
    assert.deepEqual(second[attr].slice(-first[attr].length), first[attr])
})

function xAtHeight(position, height) {
  return position.filter((_, i) => i % 3 === 0 && Math.abs(position[i + 1] - height) < 0.001)
}

test('entry is on the requested side as seen from the street, including an even-bay wall', () => {
  for (const door of ['left', 'center', 'right']) {
    const { position } = render([[...wall, { door }]])
    // Looking toward +z, positive x is to the viewer’s left. Locate the threshold.
    const step = xAtHeight(position, -0.58)
    assert.equal(step.length, 2)
    const center = (step[0] + step[1]) / 2
    if (door === 'left') assert.ok(center > 1)
    if (door === 'right') assert.ok(center < -1)
    if (door === 'center') assert.ok(Math.abs(center) < 0.01)
  }
})

test('appliance displays leave the configured doorway clear', () => {
  for (const door of ['left', 'center', 'right']) {
    const { position } = render([[0, 0, 0, 7.12, "Rafy's Home Appliances", 'shop', { door }]])
    const threshold = xAtHeight(position, -0.58)
    const displays = xAtHeight(position, -0.64)
    assert.ok(displays.length > 0)
    for (let i = 0; i < displays.length; i += 2)
      assert.ok(displays[i] < threshold[1] || displays[i + 1] > threshold[0])
  }
})

test('canvas slopes below the sign, inset from both edges, in the selected colors', () => {
  const style = { base: '#123456', ink: '#fedcba' }
  const bare = render([[...wall, style]])
  assert.deepEqual(bare.letters[0].slice(0, 2), [style.base, style.ink])
  assert.deepEqual([...bare.tint.slice(0, 3)], [18, 52, 86])
  assert.ok(bare.position.every((v, i) => i % 3 !== 2 || v > -0.35))
  for (const awning of ['flat', 'striped']) {
    const { labels, position, tint } = render([[...wall, { ...style, awning }]])
    assert.deepEqual(
      labels.geometry.attributes.position.array,
      bare.labels.geometry.attributes.position.array,
    )
    const colors = new Set()
    for (let i = 0; i < position.length; i += 12) {
      const [x, y, z, X, , , , Y, Z] = position.subarray(i, i + 12)
      if (z > -1 || Z < -1) continue
      assert.ok(Math.max(Math.abs(x), Math.abs(X)) < wall[3] / 2)
      assert.ok(2 < y && y < Y && Y <= 2.55 && Z < -0.33)
      colors.add(tint.slice(i, i + 3).join(','))
    }
    const expected = ['18,52,86']
    if (awning === 'striped') expected.push('254,220,186')
    assert.deepEqual([...colors], expected)
  }
})
