// Keep workload predictable even on large or high-density displays.
export const maxTiles = 10
export const pixelBudget = 900000
export function pixelRatio(width, height, dpr, budget = pixelBudget) {
  return Math.min(
    dpr,
    1.25,
    Math.sqrt(Math.min(budget, pixelBudget) / Math.max(1, width * height)),
    2048 / Math.max(width, height),
  )
}

// requestAnimationFrame only tells us the browser wants another frame, not
// whether the device has finished the last one. Allow one submission at a
// time, never block the main thread, and never retry after a graphics fault.
// A frame that needs two pictures returns the second as a function. It is submitted
// by itself, only once the first has finished: twice the work never queues at once.
// Continuations marked .idle are optional: drop them on any new request. Each
// receives the preceding submission's elapsed time. The next draw(t, spent)
// gets only the ordinary picture's cost (including both passes if wet).
export function frameLoop(canvas, draw, getGL) {
  let queued = false,
    dirty = false,
    stopped = false,
    rest = null
  let previous = -Infinity,
    fence = null,
    submitted = 0,
    took = 0,
    spent = 0,
    idle = false
  function stop(reason) {
    if (stopped) return
    stopped = true
    rest = null
    const message = document.createElement('div')
    message.setAttribute('role', 'alert')
    message.style.cssText =
      'position:fixed;inset:0;display:grid;place-content:center;background:#132338;color:white;font:16px system-ui;padding:32px;z-index:9999'
    message.textContent = `${reason} Rendering has stopped.`
    document.body.append(message)
  }
  function queue() {
    if (!stopped && !queued && !document.hidden) {
      queued = true
      requestAnimationFrame(tick)
    }
  }
  function tick(t) {
    queued = false
    if (stopped || document.hidden) return
    const gl = getGL()
    if (gl.isContextLost()) return stop('Graphics connection lost.')
    if (fence) {
      const result = gl.clientWaitSync(fence, 0, 0)
      if (result === gl.TIMEOUT_EXPIRED) {
        if (performance.now() - submitted > 2000) return stop('The last frame has not finished.')
        return queue()
      }
      if (result !== gl.ALREADY_SIGNALED && result !== gl.CONDITION_SATISFIED)
        return stop('Cannot check graphics progress.')
      gl.deleteSync(fence)
      fence = null
      took = performance.now() - submitted
      if (!idle) spent += took
    }
    if (dirty && rest?.idle) rest = null
    let more
    if (rest) {
      idle = !!rest.idle
      more = rest(took)
    } else {
      if (!dirty) return
      if (t - previous < 1000 / 30 - 0.5) return queue()
      previous = t
      dirty = false
      idle = false
      more = draw(t, spent)
      spent = 0
    }
    if (stopped) return
    rest = typeof more === 'function' ? more : null
    fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
    if (!fence) return stop('Cannot track graphics progress.')
    gl.flush()
    submitted = performance.now()
    queue()
  }
  function request() {
    dirty = true
    queue()
  }
  // A still may be offered after the ordinary frame has already drained.
  // Do not displace input, a wet second pass, or another still in progress.
  request.whenIdle = (step) => {
    if (stopped || dirty || rest || !step?.idle) return
    rest = step
    queue()
  }
  document.addEventListener('visibilitychange', request)
  canvas.addEventListener('webglcontextlost', (e) => {
    e.stopImmediatePropagation()
    stop('Graphics connection lost.')
  })
  return request
}
