import { areas } from '../neighborhoods.js'

// A single finder: one scan in flight and only the latest keystroke waiting.
// Aborting a query must not cancel the shared first download.
let worker, timer, active, pending
let ready = false, retryAfter = 0

function fail() {
  clearTimeout(timer)
  worker?.terminate()
  worker = null
  ready = false
  retryAfter = Date.now() + 30000
  active?.finish([])
  pending?.finish([])
  active = pending = null
}

function send() {
  if (!ready || active || !pending) return
  active = pending
  pending = null
  timer = setTimeout(fail, 3000)
  try {
    worker.postMessage(active.query)
  } catch {
    fail()
  }
}

function start() {
  const source = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' })
  worker = source
  source.onerror = source.onmessageerror = () => {
    if (worker === source) fail()
  }
  source.onmessage = ({ data }) => {
    if (worker !== source) return
    clearTimeout(timer)
    if (!ready && data?.ready) ready = true
    else if (active && Array.isArray(data?.rows)) {
      active.finish(data.rows)
      active = null
    } else return fail()
    send()
  }
  timer = setTimeout(fail, 15000)
  source.postMessage({
    url: new URL('./data/names.gz', import.meta.url).href,
    areas: areas.map(({ name, borough }) => ({ name, borough })),
  })
}

export async function lookup(text, eye = { x: 0, z: 0 }, signal) {
  if (signal?.aborted || text.length > 200 || !text.trim() || Date.now() < retryAfter) return []
  return new Promise((resolve) => {
    const abort = () => {
      if (pending === request) pending = null
      request.finish([])
    }
    const request = {
      query: { text, eye: { x: eye.x, z: eye.z } },
      finish(rows) {
        signal?.removeEventListener('abort', abort)
        resolve(rows)
      },
    }
    signal?.addEventListener('abort', abort, { once: true })
    pending?.finish([])
    pending = request
    try {
      if (!worker) start()
      send()
    } catch {
      fail()
    }
  })
}
