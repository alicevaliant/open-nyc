import assert from 'node:assert/strict'
import test from 'node:test'
import { pixelBudget, pixelRatio } from '../src/budget.js'
import { grades, remember, remembered } from '../src/grades.js'
import { filename } from '../src/picture.js'
import { nudge, pieces, stillPixels, stillSize } from '../src/still.js'

const screens = [
  [390, 844, 3],
  [1440, 900, 1],
  [3440, 1440, 1],
  [3840, 2160, 2],
]

test('a still covers every pixel once, in pieces no bigger than an ordinary frame', () => {
  for (const [w, h, dpr] of screens) {
    const { width, height } = stillSize(w, h, dpr)
    assert.ok(width * height <= stillPixels && Math.max(width, height) <= 4096)
    assert.ok(width >= w && Math.abs(width / height - w / h) < 0.01)
    const list = pieces(width, height)
    assert.equal(list.reduce((n, p) => n + p.width * p.height, 0), width * height)
    for (const p of list) {
      assert.ok(p.width * p.height <= pixelBudget && p.x + p.width <= width && p.y + p.height <= height)
      for (const q of list)
        if (p !== q)
          assert.ok(p.x + p.width <= q.x || q.x + q.width <= p.x || p.y + p.height <= q.y || q.y + q.height <= p.y)
    }
  }
  assert.ok(stillSize(1440, 900, 1, 2048).width <= 2048)
})

test('repeated drawings look at different places inside the same pixel', () => {
  assert.deepEqual(nudge(0), [0, 0])
  const seen = new Set()
  let [x, y] = [0, 0]
  for (let i = 1; i < 17; i++) {
    const [a, b] = nudge(i)
    assert.ok(Math.abs(a) <= 0.5 && Math.abs(b) <= 0.5)
    seen.add(`${a},${b}`)
    x += a / 16
    y += b / 16
  }
  assert.equal(seen.size, 16)
  assert.ok(Math.abs(x) < 0.06 && Math.abs(y) < 0.06)
})

test('Low does less than Standard, and nothing moves with more than Standard’s work', () => {
  const { low, standard } = grades
  assert.equal(standard.pixels, pixelBudget)
  assert.ok(low.pixels < standard.pixels && low.leaves < standard.leaves)
  assert.equal(low.reflections, false)
  assert.equal(standard.reflections, true)
  assert.equal(grades.high.still, 'drawn')
  assert.equal(grades.photoreal.still, 'lit')
  for (const [w, h, dpr] of screens) assert.ok(pixelRatio(w, h, dpr, low.pixels) < pixelRatio(w, h, dpr))
  for (const { pixels, leaves } of Object.values(grades))
    assert.ok(pixels <= standard.pixels && leaves <= standard.leaves)
})

test('a reload never comes back to a grade that develops pictures', () => {
  const kept = new Map(),
    store = () => ({ getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) })
  assert.equal(remembered(store), 'standard')
  for (const name of Object.keys(grades)) {
    remember(name, store)
    assert.equal(remembered(store), name === 'low' ? 'low' : 'standard')
  }
  const blocked = () => {
    throw new Error('storage is off')
  }
  remember('low', blocked)
  assert.equal(remembered(blocked), 'standard')
})

test('a picture is named for its place', () => {
  assert.equal(filename('María Hernández Park', 'rain', 'high'), 'open-nyc-maria-hernandez-park-rain-high.png')
  assert.equal(filename('Alma’s · 14th St', 'day', ''), 'open-nyc-almas-14th-st-day.png')
})
