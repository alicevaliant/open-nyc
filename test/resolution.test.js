import test from 'node:test'
import assert from 'node:assert/strict'
import { pixelBudget, pixelRatio } from '../src/budget.js'
import { adaptiveResolution, renderSize } from '../src/resolution.js'

function frames(invalidate = () => {}) {
  const resolution = adaptiveResolution(invalidate)
  let now = 0
  return {
    draw(elapsed = 50, moving = true, poseChanged = false) {
      now += elapsed
      return resolution.sample(now, moving, poseChanged)
    },
    resetCadence: resolution.resetCadence,
  }
}

function drawMany(draw, count, interval, scale) {
  for (let i = 0; i < count; i++) assert.equal(draw(interval), scale)
}

test('steady cadence does not downscale, even when quantized to 25 fps', () => {
  for (const interval of [1000 / 30, 40]) {
    const { draw } = frames()
    drawMany(draw, 100, interval, 1)
  }
})

test('sustained slow motion steps down gradually to a 75% linear floor', () => {
  const { draw } = frames()
  assert.equal(draw(), 1)
  drawMany(draw, 20, 50, 1)
  assert.equal(draw(), 0.875)
  drawMany(draw, 20, 50, 0.875)
  assert.equal(draw(), 0.75)
  drawMany(draw, 150, 80, 0.75)
})

test('consistently very slow frames still count as pressure', () => {
  const { draw } = frames()
  drawMany(draw, 21, 300, 1)
  assert.equal(draw(300), 0.875)
})

test('sporadic hitches, long stalls, and resize warmup are not sustained pressure', () => {
  const { draw, resetCadence } = frames()
  for (let i = 0; i < 60; i++) assert.equal(draw(i % 6 === 0 ? 110 : 34), 1)
  for (let i = 0; i < 3; i++) {
    assert.equal(draw(1500), 1)
    drawMany(draw, 18, 50, 1)
  }
  assert.equal(draw(1500), 1)
  drawMany(draw, 20, 50, 1)
  resetCadence()
  drawMany(draw, 21, 50, 1)
  assert.equal(draw(), 0.875)
})

test('no resolution cycling within motion; idle restores the full budget and resets sampling', () => {
  const { draw } = frames()
  drawMany(draw, 21, 50, 1)
  assert.equal(draw(), 0.875)
  drawMany(draw, 120, 34, 0.875)
  assert.equal(draw(5000, false), 1)
  for (let i = 0; i < 30; i++) assert.equal(draw(50, false), 1)
  drawMany(draw, 21, 50, 1)
  assert.equal(draw(), 0.875)
  assert.equal(draw(34, false), 1)
})

test('pose-only motion requests one full-resolution idle draw after drag stops', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  let requested = 0
  const { draw } = frames(() => requested++)
  for (let i = 0; i < 21; i++) {
    assert.equal(draw(50, false, true), 1)
    t.mock.timers.tick(50)
  }
  assert.equal(draw(50, false, true), 0.875)
  t.mock.timers.tick(100)
  assert.equal(requested, 0)
  assert.equal(draw(100, false, true), 0.875)
  t.mock.timers.tick(100)
  assert.equal(requested, 0)
  t.mock.timers.tick(50)
  assert.equal(requested, 1)
  assert.equal(draw(150, false, false), 1)
  t.mock.timers.tick(1000)
  assert.equal(requested, 1)
})

test('a regular idle draw cancels an already scheduled drag refresh', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  let requested = 0
  const { draw } = frames(() => requested++)
  drawMany(draw, 21, 50, 1)
  assert.equal(draw(50, false, true), 0.875)
  assert.equal(draw(50, false, false), 1)
  t.mock.timers.tick(1000)
  assert.equal(requested, 0)
})

test('drawing-buffer dimensions retain the DPR, pixel, and side caps', () => {
  for (const [w, h, dpr] of [
    [390, 844, 1],
    [390, 844, 3],
    [3840, 2160, 3],
    [15360, 900, 3],
    [480, 8000, 3],
  ]) {
    const full = renderSize(w, h, dpr, 1)
    const ratio = pixelRatio(w, h, dpr)
    assert.deepEqual(full, { width: Math.floor(w * ratio), height: Math.floor(h * ratio) })
    for (const scale of [1, 0.875, 0.75]) {
      const { width, height } = renderSize(w, h, dpr, scale)
      assert.ok(width * height <= pixelBudget)
      assert.ok(width <= full.width && height <= full.height)
      assert.ok(Math.max(width, height) <= 2048)
      if (scale < 1) assert.ok(width * height < full.width * full.height)
    }
  }
})

test('a grade can tighten the ordinary pixel budget before motion scaling, never raise it', () => {
  const low = 360000
  assert.deepEqual(renderSize(1200, 1200, 2, 1, low), { width: 600, height: 600 })
  assert.deepEqual(renderSize(1200, 1200, 2, 0.75, low), { width: 450, height: 450 })
  assert.deepEqual(renderSize(3840, 2160, 2, 1, 2 * pixelBudget), renderSize(3840, 2160, 2, 1))
})
