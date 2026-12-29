// Keep workload predictable even on large or high-density displays.
export const maxTiles = 10
export const pixelBudget = 900000
export function pixelRatio(width, height, dpr) {
  return Math.min(
    dpr,
    1.25,
    Math.sqrt(pixelBudget / Math.max(1, width * height)),
    2048 / Math.max(width, height),
  )
}

// requestAnimationFrame only tells us the browser wants another frame, not
// whether the device has finished the last one. Allow one submission at a
// time, never block the main thread, and never retry after a graphics fault.
// A frame that needs two pictures returns the second as a function. It is submitted
// by itself, only once the first has finished: twice the work never queues at once.
export function frameLoop(canvas, draw, getGL) {
  let queued = false,
    dirty = false,
    stopped = false,
    rest = null
  let previous = -Infinity,
    fence = null,
    submitted = 0
  function stop(reason) {
    if (stopped) return
    stopped = true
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
    }
    if (rest) {
      const finish = rest
      rest = null
      finish()
    } else {
      if (!dirty) return
      if (t - previous < 1000 / 30 - 0.5) return queue()
      previous = t
      dirty = false
      const more = draw(t)
      if (typeof more === 'function') rest = more
    }
    if (stopped) return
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
  document.addEventListener('visibilitychange', request)
  canvas.addEventListener('webglcontextlost', (e) => {
    e.stopImmediatePropagation()
    stop('Graphics connection lost.')
  })
  return request
}
