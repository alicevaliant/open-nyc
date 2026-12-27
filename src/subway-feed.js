import { readTrains, locateTrains } from './trains.js'

const groups = ['numbered', 'bdfm', 'ace', 'nqrw', 'jz', 'g', 'l']
const date = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  timeZoneName: 'short',
})

export function feedStatus(timestamp, now, live, partial) {
  if (!timestamp) return 'Train reports unavailable'
  const kind = !live
    ? 'Snapshot · not live'
    : now - timestamp > 60 || timestamp > now + 30
      ? 'Delayed · may not be live'
      : 'Live feed'
  return `${kind} · ${date.format(timestamp * 1000)}${partial ? ' · partial' : ''}`
}

// Local coordinate links must never trigger an upstream request, even on
// a server with a live relay. Don't blend old sample trains into a live feed.
export function subscribe(network, localOnly, onChange) {
  const controller = new AbortController()
  const { signal } = controller
  let live = false,
    feeds = [],
    timer,
    refreshing = false,
    last = 0
  async function request(path) {
    const r = await fetch(new URL('subway/' + path, document.baseURI), {
      signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]),
    })
    if (!r.ok) throw Error('Feed unavailable')
    return r
  }
  async function refresh() {
    if (refreshing || document.hidden || signal.aborted) return
    refreshing = true
    const results = await Promise.allSettled(
      groups.map(async (group) => {
        const r = await request(`${live ? 'live' : 'sample'}/${group}.pb`)
        const feed = readTrains(new Uint8Array(await r.arrayBuffer()))
        if (!feed.timestamp) throw Error('Missing report time')
        return feed
      }),
    )
    refreshing = false
    if (signal.aborted) return
    feeds = results.filter((r) => r.status === 'fulfilled').map((r) => r.value)
    last = Date.now()
    tick()
  }
  function tick() {
    clearTimeout(timer)
    if (signal.aborted || document.hidden) return
    const now = Date.now() / 1000
    const timestamp = feeds.length ? Math.min(...feeds.map((f) => f.timestamp)) : 0
    const trains = feeds.flatMap((f) => locateTrains(network, f, live ? now : f.timestamp))
    onChange(trains, feedStatus(timestamp, now, live, feeds.length !== groups.length))
    if (live) {
      if (Date.now() - last >= 25000) refresh()
      else timer = setTimeout(tick, 1000)
    }
  }
  async function start() {
    if (!localOnly) {
      try {
        live = (await (await request('config.json')).json()).live === true
      } catch {}
    }
    if (signal.aborted) return
    document.addEventListener(
      'visibilitychange',
      () => {
        if (!last) refresh()
        else tick()
      },
      { signal },
    )
    refresh()
  }
  start()
  return () => {
    controller.abort()
    clearTimeout(timer)
  }
}
