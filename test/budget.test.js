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
    costs = [],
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
    (time, spent) => {
      drawn.push(time)
      costs.push(spent)
      return more
    },
    () => gl,
  )
  return { gl, request, tick, frames, alerts, drawn, costs, canvas, second: (f) => (more = f) }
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

test('an idle chain runs one piece per finished frame and is dropped when anything moves', (t) => {
  const { gl, request, tick, second, drawn } = scheduler(t)
  const done = []
  const step = () => {
    done.push(done.length)
    return done.length < 5 ? step : undefined
  }
  step.idle = true
  second(step)
  request()
  tick(0)
  tick(40)
  tick(41)
  assert.deepEqual(done, [0, 1])
  // Nothing starts while the last piece is unfinished.
  gl.result = gl.TIMEOUT_EXPIRED
  tick(42)
  assert.equal(done.length, 2)
  gl.result = gl.CONDITION_SATISFIED
  // A new frame wins, and the old chain never resumes.
  second(undefined)
  request()
  tick(80)
  assert.deepEqual(drawn, [0, 80])
  tick(120)
  assert.equal(done.length, 2)
})

test('a frame is told what the last one cost, both halves of it, and an idle step what the last step took', (t) => {
  const { gl, request, tick, second, costs } = scheduler(t)
  const steps = []
  const step = (took) => {
    steps.push(took)
    return steps.length < 3 ? step : undefined
  }
  step.idle = true
  second(() => step)
  gl.result = gl.TIMEOUT_EXPIRED
  request()
  tick(0)
  tick(60)
  gl.result = gl.CONDITION_SATISFIED
  tick(100) // the first half took 100, and the second goes out
  tick(140) // and that took 40
  tick(170)
  tick(210)
  assert.deepEqual(steps, [40, 30, 40])
  second(undefined)
  request()
  tick(260)
  assert.deepEqual(costs, [0, 140], 'what was done standing still is not a frame')
})

test('input during a wet pair preserves its completion but skips its idle follow-up', (t) => {
  const { request, tick, second, drawn, costs } = scheduler(t)
  let finishes = 0
  const idle = () => assert.fail('a stale still should never start')
  idle.idle = true
  second(() => {
    finishes++
    return idle
  })
  request()
  tick(0)
  second(undefined)
  request()
  tick(16)
  tick(24)
  assert.equal(finishes, 1)
  assert.deepEqual(drawn, [0], 'keep the 30 Hz cap')
  tick(34)
  assert.deepEqual(drawn, [0, 34])
  assert.deepEqual(costs, [0, 24], 'do not bill time spent waiting for cadence')
})

test('an unfinished idle step obeys the same two-second watchdog, even with input waiting', (t) => {
  const { gl, request, tick, second, alerts, drawn, frames } = scheduler(t)
  const step = () => step
  step.idle = true
  second(step)
  request()
  tick(0)
  tick(20)
  gl.result = gl.TIMEOUT_EXPIRED
  request()
  tick(2020)
  assert.equal(alerts.length, 0)
  tick(2021)
  gl.result = gl.CONDITION_SATISFIED
  request()
  assert.deepEqual(drawn, [0])
  assert.equal(gl.submitted, 2)
  assert.equal(alerts.length, 1)
  assert.equal(frames.length, 0)
})

test('a delayed idle offer wakes a drained loop without redrawing the ordinary picture', (t) => {
  const { gl, request, tick, drawn, costs, frames } = scheduler(t)
  request()
  tick(0)
  tick(16)
  assert.equal(frames.length, 0)
  const steps = []
  const step = (took) => {
    steps.push(took)
    if (steps.length < 2) return step
  }
  step.idle = true
  request.whenIdle(step)
  assert.equal(frames.length, 1)
  tick(250)
  tick(266)
  tick(282)
  assert.deepEqual(steps, [16, 16])
  assert.deepEqual(drawn, [0])
  assert.equal(gl.submitted, 3)
  assert.equal(frames.length, 0)
  request()
  tick(300)
  assert.deepEqual(costs, [0, 16])
})

test('delayed idle offers cannot replace wet completion, earlier work, input or a graphics stop', (t) => {
  const { canvas, gl, request, tick, second, drawn, frames } = scheduler(t)
  const stale = () => assert.fail('an obsolete idle offer ran')
  stale.idle = true
  let wet = 0,
    still = 0
  second(() => wet++)
  request()
  tick(0)
  request.whenIdle(stale)
  tick(250)
  assert.equal(wet, 1)
  const step = () => still++
  step.idle = true
  request.whenIdle(step)
  request.whenIdle(stale)
  gl.result = gl.TIMEOUT_EXPIRED
  tick(500)
  assert.equal(still, 0)
  gl.result = gl.CONDITION_SATISFIED
  tick(516)
  assert.equal(still, 1)
  second(undefined)
  request()
  request.whenIdle(stale)
  tick(532)
  request.whenIdle(stale)
  request()
  tick(580)
  tick(596)
  assert.deepEqual(drawn, [0, 532, 580])
  canvas.dispatchEvent(new Event('webglcontextlost'))
  request.whenIdle(stale)
  assert.equal(frames.length, 0)
})
