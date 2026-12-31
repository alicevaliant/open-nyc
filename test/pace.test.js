import assert from 'node:assert/strict'
import test from 'node:test'
import { pacer, sizer, slot } from '../src/pace.js'
import { patches } from '../src/still.js'

const plate = { width: 960, height: 800 }
// A card that needs so many milliseconds for a million pixels, more of them on the ground than in the sky.
function develop(perMillion, exposures = 3, width = 1920, height = 1200) {
  const pace = pacer(),
    jobs = []
  let ms = 0,
    covered = 0
  for (let i = 0; i < exposures; i++)
    for (const { y, width: w, height: h } of patches(width, height, plate, () => pace.room('draw', 900000))) {
      covered += w * h
      ms += ((w * h) / 1e6) * perMillion * (y > height / 2 ? 1 : 0.04)
      if (!pace.spend('draw', w * h)) continue
      jobs.push(ms)
      pace.learn(Math.max(16.7, ms))
      ms = 0
    }
  if (ms) jobs.push(ms)
  assert.equal(covered, exposures * width * height, 'every pixel, every time')
  return jobs
}

test('a picture is cut to fit the card: never a long job on a weak one, few jobs on a strong one', () => {
  for (const perMillion of [300, 1500, 6000]) {
    const jobs = develop(perMillion)
    assert.ok(Math.max(...jobs) < 260, `${perMillion} ms a million: longest ${Math.max(...jobs).toFixed(0)} ms`)
  }
  const fast = develop(2)
  assert.ok(fast.length < 26, `${fast.length} jobs on a fast card`)
})

test('the pieces cover the picture once whatever size they come in', () => {
  let n = 0
  const seen = new Uint8Array(300 * 200)
  for (const { x, y, width, height } of patches(300, 200, { width: 128, height: 90 }, () => 900 + 700 * (n++ % 9)))
    for (let j = y; j < y + height; j++) for (let i = x; i < x + width; i++) seen[j * 300 + i]++
  assert.ok(seen.every((k) => k === 1))
})

test('frames shrink on a slow card, come back on a fast one, and never grow in one leap', () => {
  const full = 900000,
    run = (base, perMillion, ms) => {
      const ease = sizer()
      ease.learn(base + 0.036 * perMillion, 36000)
      let scale = 0
      for (let i = 0; i < 24; i++) {
        const next = ease.scale(full, ms)
        if (!i) assert.ok(next * next * full <= 6 * 36000 + 1 || next === 0.4, 'a careful first step')
        scale = next
        ease.learn(Math.max(16.7, base + ((scale * scale * full) / 1e6) * perMillion), scale * scale * full)
      }
      return { scale, took: base + ((scale * scale * full) / 1e6) * perMillion }
    }
  assert.equal(run(2, 5, 40).scale, 1)
  const slow = run(10, 160, 40)
  assert.ok(slow.scale < 0.6 && slow.took < 2 * slot, JSON.stringify(slow))
  // When it is the shapes that are slow, smaller pictures are no help.
  assert.ok(run(120, 60, 40).scale > 0.9)
})

test('standing still ends sharp, a step at a time, even after a frame that was held up', () => {
  const full = 900000
  function settle(perMillion, { first, patient } = {}) {
    const ease = sizer()
    let pixels = 36000,
      ms = first ?? 10 + (pixels / 1e6) * perMillion,
      scale = 0
    for (let i = 0; i < 6; i++) {
      ease.learn(ms, pixels)
      scale = ease.rest(full, patient)
      pixels = scale * scale * full
      ms = 10 + (pixels / 1e6) * perMillion
      assert.ok(patient || ms < 1500, `${perMillion} ms a million: ${ms.toFixed(0)} ms`)
    }
    return scale
  }
  assert.equal(settle(5), 1)
  assert.equal(settle(600), 1, 'a very weak card')
  assert.equal(settle(100, { first: 2100 }), 1, 'an isolated stall')
  assert.ok(settle(4000) < 0.6, 'a whole frame would take this one nearly four seconds')
  assert.equal(settle(4000, { patient: true }), 1, 'no graphics card at all')
})

test('interrupting a picture forgets outstanding work but keeps learned costs by kind', () => {
  const pace = pacer(100)
  for (const ms of [500, 16]) {
    assert.equal(pace.room('draw', 1000), 100)
    assert.equal(pace.spend('draw', 100), true)
    pace.learn(ms)
  }
  assert.equal(pace.room('draw', 1000), 200)
  assert.equal(pace.spend('draw', 150), false)
  assert.equal(pace.room('shade', 1000), 25)
  pace.reset()
  assert.equal(pace.room('draw', 1000), 200)
  assert.equal(pace.room('shade', 1000), 100)
  assert.equal(pace.spend('shade', 50), false)
})

test('fence jitter around the motion target does not resize the canvas every frame', () => {
  const ease = sizer()
  const full = 900000
  ease.learn(80, full)
  const scale = ease.scale(full, 40)
  assert.ok(scale < 1)
  for (let i = 0; i < 20; i++) {
    ease.learn(i % 2 ? 39.5 : 40.5, full * scale ** 2)
    assert.equal(ease.scale(full, 40), scale)
  }
  ease.learn(120, full * scale ** 2)
  assert.ok(ease.scale(full, 40) < scale, 'sustained pressure still lowers resolution')
})
