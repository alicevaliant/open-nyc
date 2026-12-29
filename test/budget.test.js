import test from 'node:test'
import assert from 'node:assert/strict'
import { pixelRatio, pixelBudget, frameLoop } from '../src/budget.js'

test('large, high DPI and ultrawide backbuffers stay bounded', () => {
  for (const [w, h] of [
    [390, 844],
    [1536, 1024],
    [3840, 2160],
    [15360, 900],
    [480, 8000],
  ]) {
    const r = pixelRatio(w, h, 3)
    assert.ok(Math.floor(w * r) * Math.floor(h * r) <= pixelBudget)
    assert.ok(Math.max(w, h) * r <= 2048)
  }
})
function scheduler(t) {
  const canvas = new EventTarget(),
    frames = [],
    drawn = [],
    alerts = []
  globalThis.document = Object.assign(new EventTarget(), {
    createElement: () => ({ style: {}, setAttribute() {}, append() {} }),
    body: { append: (a) => alerts.push(a) },
  })
  globalThis.requestAnimationFrame = (f) => frames.push(f)
  t.after(() => {
    delete globalThis.document
    delete globalThis.requestAnimationFrame
  })
  let now = 0,
    live = null
  t.mock.method(performance, 'now', () => now)
  const gl = {
    TIMEOUT_EXPIRED: 1,
    CONDITION_SATISFIED: 2,
    ALREADY_SIGNALED: 3,
    WAIT_FAILED: 4,
    SYNC_GPU_COMMANDS_COMPLETE: 5,
    result: 2,
    submitted: 0,
    isContextLost: () => false,
    fenceSync(type, flags) {
      assert.equal(type, this.SYNC_GPU_COMMANDS_COMPLETE)
      assert.equal(flags, 0)
      assert.equal(live, null, 'must not queue a second frame')
      return (live = {})
    },
    flush() {
      this.submitted++
    },
    clientWaitSync(sync, flags, timeout) {
      assert.equal(sync, live)
      assert.equal(flags, 0)
      assert.equal(timeout, 0)
      return this.result
    },
    deleteSync(sync) {
      assert.equal(sync, live)
      live = null
    },
  }
  const tick = (time) => {
    now = time
    frames.shift()(time)
  }
  let more
  const request = frameLoop(
    canvas,
    (time) => {
      drawn.push(time)
      return more
    },
    () => gl,
  )
  return { gl, request, tick, frames, alerts, drawn, canvas, second: (f) => (more = f) }
}
test('frames coalesce, limit cadence and stop permanently on context loss', (t) => {
  const { canvas, request, tick, frames, alerts, drawn } = scheduler(t)
  request()
  request()
  assert.equal(frames.length, 1)
  tick(0)
  request()
  tick(16)
  tick(34)
  assert.deepEqual(drawn, [0, 34])
  request()
  canvas.dispatchEvent(new Event('webglcontextlost'))
  tick(100)
  request()
  assert.equal(alerts.length, 1)
  assert.equal(frames.length, 0)
  assert.deepEqual(drawn, [0, 34])
})
test('busy GPU suppresses draws until completion; drains the last fence and goes idle', (t) => {
  const { gl, request, tick, frames, drawn } = scheduler(t)
  gl.result = gl.TIMEOUT_EXPIRED
  request()
  tick(0)
  for (let i = 1; i <= 40; i++) {
    request()
    request()
    tick(i * 40)
  }
  assert.equal(gl.submitted, 1)
  gl.result = gl.ALREADY_SIGNALED
  tick(1700)
  tick(1750)
  assert.deepEqual(drawn, [0, 1700])
  assert.equal(frames.length, 0)
})
for (const fault of ['stalled', 'wait failed', 'no fence'])
  test(`stop without retry: ${fault}`, (t) => {
    const { gl, request, tick, alerts, frames, drawn } = scheduler(t)
    if (fault === 'no fence') gl.fenceSync = () => null
    gl.result = fault === 'stalled' ? gl.TIMEOUT_EXPIRED : gl.WAIT_FAILED
    request()
    tick(0)
    request()
    if (frames.length) tick(2001)
    gl.result = gl.CONDITION_SATISFIED
    request()
    assert.equal(alerts.length, 1)
    assert.deepEqual(drawn, [0])
    assert.equal(frames.length, 0)
  })

test('a second picture waits for the first to finish, then goes out alone', (t) => {
  const { gl, request, tick, frames, drawn, second } = scheduler(t)
  const finished = []
  second(() => finished.push(performance.now()))
  gl.result = gl.TIMEOUT_EXPIRED
  request()
  tick(0)
  request() // still moving: the next frame is already wanted
  tick(16)
  tick(33)
  assert.deepEqual([gl.submitted, finished.length], [1, 0], 'held back while the device is busy')
  gl.result = gl.CONDITION_SATISFIED
  tick(50)
  assert.deepEqual([gl.submitted, finished], [2, [50]])
  tick(66)
  assert.deepEqual([drawn, gl.submitted], [[0, 66], 3], 'the request made in between survives')
  tick(83)
  tick(100)
  assert.deepEqual([drawn, finished, frames.length], [[0, 66], [50, 83], 0], 'then the loop goes idle')
})
