import assert from 'node:assert/strict'
import test from 'node:test'
import { Group } from 'three'
import { shopfronts } from '../src/shopfronts.js'

const wall = [0, 0, 0, 5.4, 'Corner Cafe', 'cafe']

function render(signs) {
  const letters = []
  const ctx = {
    fillRect(x, y, width) {
      if (width === 256) this.base = this.fillStyle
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

test('long lettering wraps within one label without dropping words', () => {
  const name = 'The Shop Around the Corner'
  const { letters, labels } = render([[...wall.slice(0, 4), name, 'shop']])
  assert.equal(letters.length, 2)
  assert.equal(
    letters
      .map((row) => row[3])
      .join(' ')
      .toUpperCase(),
    name.toUpperCase(),
  )
  assert.equal(labels.geometry.index.count, 6)
})

test('frame paint changes the surround without repainting the sign or fabric', () => {
  const style = { base: '#112233', ink: '#ffeedd', awning: 'flat' }
  const original = render([[...wall, style]])
  const green = render([[...wall, { ...style, frame: '#408060' }]])
  assert.deepEqual(green.letters, original.letters)
  for (const key of ['position', 'index', 'detail']) assert.deepEqual(green[key], original[key])
  assert.deepEqual([...green.tint.slice(0, 3)], [64, 128, 96])
  assert.deepEqual(render([[...wall, { ...style, frame: style.base }]]).tint, original.tint)
  for (let i = 0; i < green.position.length; i += 3) {
    if (green.position[i + 1] > 2.55 || green.position[i + 2] > 0.34)
      assert.deepEqual(green.tint.slice(i, i + 3), original.tint.slice(i, i + 3))
  }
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

test('fitted glass is recessed behind the jambs, sills and distinct displays by use', () => {
  const fixtures = new Set()
  for (const use of [
    'shop',
    'cafe',
    'bakery',
    'restaurant',
    'bar',
    'grocery',
    'hairdresser',
    'laundry',
    'clothing_store',
    'music',
    'art_gallery',
  ]) {
    const { position, tint } = render([[0, 0, 0, 4, 'Corner', use, { door: 'center', awning: 'none' }]])
    const display = []
    for (let i = 0; i < position.length; i += 3) {
      const [x, y, z] = position.subarray(i, i + 3)
      // Ignore the door, signage and shell. Compare the goods, not the awning or lettering.
      if (Math.abs(x) > 0.6 && y > -0.149 && y < 1.7 && -z > 0.19 && -z < 0.3)
        display.push(x, y, z, ...tint.subarray(i, i + 3))
    }
    assert.ok(display.length > 0, use)
    fixtures.add(display.join(','))
    // On the sill line each window runs from the glass to the front lip.
    const depths = position.filter((_, i) => i % 3 === 2 && Math.abs(position[i - 1] + 0.15) < 0.001)
    assert.ok(Math.max(...depths) - Math.min(...depths) > 0.17)
  }
  assert.equal(fixtures.size, 11)
})

test('a reviewed barrel fits above the chosen doorway and its guard stays on the window side', () => {
  for (const door of ['left', 'center', 'right']) {
    const { position } = render([[...wall, { door, canopy: 'round', rail: true }]])
    const [left, right] = xAtHeight(position, -0.58)
    const barrel = [],
      guard = []
    for (let i = 0; i < position.length; i += 3) {
      const [x, y, z] = position.subarray(i, i + 3)
      if (z < -1) {
        assert.ok(y > 1.9 && y < 2.55)
        barrel.push(x)
      }
      if (z < -0.6 && y < 1) guard.push(x)
    }
    assert.ok(Math.abs(Math.max(...barrel) + Math.min(...barrel) - left - right) < 0.001)
    assert.ok(new Set(barrel).size >= 7)
    assert.ok(guard.length > 0)
    assert.ok(Math.min(...guard) > left || Math.max(...guard) < right)
  }
})

test('only unstyled walls get generated shades; a review can always suppress them', () => {
  const projects = (sign) => render([sign]).position.some((v, i) => i % 3 === 2 && v < -1)
  assert.ok(projects(wall))
  assert.ok(!projects([...wall, { awning: 'none' }]))
  assert.ok(!projects([...wall, { base: '#112233' }]))
})

test('generic shop stock follows the trade, without guessing over a reviewed wall', () => {
  const stock = (name, kind, style) => {
    const { position, index, labels, tint } = render([[0, 0, 0, 4, name, kind, style]])
    assert.ok((index.length + labels.geometry.index.count) / 3 <= 160, name)
    const contents = []
    for (let i = 0; i < position.length; i += 3) {
      const [x, y, z] = position.subarray(i, i + 3)
      if (-z > 0.18 && -z < 0.29 && y <= 1.6 && y >= -0.151)
        contents.push(x, y, z, ...tint.subarray(i, i + 3))
    }
    return contents.join(',')
  }
  const shop = (name) => stock(name, 'shop')
  assert.equal(shop('Westside Deli'), shop('Grocery'))
  assert.equal(shop('Delivery'), shop('Corner'))
  assert.equal(shop('Nail & Spa'), shop('NAILS'))
  assert.equal(new Set(['Nails', 'Bodega', 'Corner'].map(shop)).size, 3)
  const laundry = ['Laundry', 'Dry Cleaning', 'Cleaners & Laundromat']
  assert.equal(new Set(laundry.map((name) => stock(name, 'laundry'))).size, 3)
  const goods = ['Wireless', 'Hardware', 'Tattoo', 'Thrift', 'Corner']
  assert.equal(new Set(goods.map(shop)).size, goods.length)
  const style = { base: '#242441' }
  for (const name of goods) assert.equal(stock(name, 'shop', style), stock('Corner', 'shop', style))
  assert.equal(stock('Nails', 'shop', style), stock('Corner', 'shop', style))
})

test('ordinary frontages stay within 160 triangles including labels and reviewed additions', () => {
  for (const kind of ['shop', 'grocery', 'cafe', 'bakery', 'ice_cream', 'restaurant', 'beer']) {
    for (const style of [
      { awning: 'striped' },
      { awning: 'striped', rail: true },
      { canopy: 'round', rail: true },
    ]) {
      const { index, position, labels } = render([[19, -2, -0.49, 7.5, 'Example', kind, style]])
      assert.ok(position.every(Number.isFinite))
      assert.ok((index.length + labels.geometry.index.count) / 3 <= 160, kind)
    }
  }
})

test('both sides of a projecting sign read left to right from the sidewalk, from one atlas entry', () => {
  const { index, labels, letters } = render([[3, 0, 0, 6, 'Market', 'shop']])
  const { position, uv } = labels.geometry.attributes
  assert.equal(letters.length, 1)
  assert.equal(position.count, 12)
  assert.ok((index.length + labels.geometry.index.count) / 3 <= 160)
  // At angle zero the wall faces -Z. On the right (+X) face the text runs towards -Z.
  assert.ok(position.getX(0) > position.getX(4))
  assert.ok(position.getZ(0) > position.getZ(1))
  assert.ok(position.getZ(4) < position.getZ(5))
  for (const first of [0, 4, 8]) assert.ok(uv.getX(first) < uv.getX(first + 1))
  for (let i = 0; i < 8; i++) assert.ok(position.getZ(i) < position.getZ(8) && position.getY(i) > 1.5)
})
