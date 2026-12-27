import keys from './local-tiles.json' with { type: 'json' }
const detail = new Set(keys)
let template
async function remote() {
  const response = await fetch('https://tiles.openfreemap.org/planet', {
    signal: AbortSignal.timeout(10000),
  })
  if (!response.ok) throw Error(`Tile catalog: ${response.status}`)
  return (await response.json()).tiles[0]
}

export function bundled(z, x, y) {
  return z === 11 ? x >= 601 && x <= 605 && y >= 768 && y <= 772 : z === 14 && detail.has(`${x},${y}`)
}

export async function loadTile(base, z, x, y, localOnly = false) {
  let url = `${base}harbor/${z}-${x}-${y}.gz`
  if (!bundled(z, x, y)) {
    if (localOnly) throw Error('Outside local map coverage')
    template ??= remote().catch((error) => {
      template = null
      throw error
    })
    url = (await template).replace('{z}', z).replace('{x}', x).replace('{y}', y)
  }
  return loadBytes(url)
}

export async function loadBytes(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(15000) })
  if (!response.ok) throw Error(`Map data: ${response.status}`)
  const bytes = new Uint8Array(await response.arrayBuffer())
  if (bytes[0] === 31 && bytes[1] === 139) {
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
    return new Uint8Array(await new Response(stream).arrayBuffer())
  }
  return bytes
}
