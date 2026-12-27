// MTA permits redistributing their unmodified feed from a non-MTA server.
// No API key, user coordinates, client headers or arbitrary upstream URLs.
const source = 'https://api-endpoint.mta.info/Dataservice/mtagtfsfeeds/nyct%2Fgtfs'
const groups = new Set(['numbered', 'ace', 'bdfm', 'g', 'jz', 'l', 'nqrw'])

export function relay(download = fetch, clock = Date.now) {
  const cache = new Map()
  async function load(group) {
    const response = await download(source + (group === 'numbered' ? '' : '-' + group), {
      signal: AbortSignal.timeout(8000),
    })
    if (!response.ok) throw Error('Feed unavailable')
    const bytes = new Uint8Array(await response.arrayBuffer())
    if (bytes[0] !== 10 || bytes.length > 4_000_000) throw Error('Invalid feed')
    return bytes
  }
  return async (req, res, next) => {
    if (req.url === '/subway/config.json') {
      res.setHeader('Content-Type', 'application/json')
      res.setHeader('Cache-Control', 'no-store')
      return res.end('{"live":true}')
    }
    const group = req.url?.match(/^\/subway\/live\/([a-z]+)\.pb$/)?.[1]
    if (req.method !== 'GET' || !groups.has(group)) return next()
    let entry = cache.get(group)
    if (!entry || clock() >= entry.until) {
      entry = { until: clock() + 20000, bytes: load(group) }
      cache.set(group, entry)
    }
    res.setHeader('Cache-Control', 'no-store')
    try {
      const data = await entry.bytes
      res.setHeader('Content-Type', 'application/x-protobuf')
      res.end(data)
    } catch {
      res.statusCode = 503
      res.end()
    }
  }
}
