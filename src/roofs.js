import { project, rad } from './geo.js'

const layer =
  'https://tiles.arcgis.com/tiles/yG5s3afENB5iO9fj/arcgis/rest/services/3D_Buildings_Citywide/SceneServer/layers/0'

// I3S oriented boxes use Earth-centered axes, not map east/north. Approximate
// the address at the box center's altitude, then apply the inverse rotation.
function score({ center: [lon, lat], quaternion: [x, y, z, w], halfSize }, point) {
  const origin = project(lon, lat)
  const east = point.x - origin.x
  const north = origin.z - point.z
  const a = lon * rad
  const b = lat * rad
  const i = -Math.sin(a) * east - Math.cos(a) * Math.sin(b) * north
  const j = Math.cos(a) * east - Math.sin(a) * Math.sin(b) * north
  const k = Math.cos(b) * north
  const u = 2 * (z * j - y * k)
  const v = 2 * (x * k - z * i)
  const t = 2 * (y * i - x * j)
  const offset = [i + w * u + z * v - y * t, j + w * v + x * t - z * u, k + w * t + y * u - x * v]
  // Allow for tilted boxes, changes in terrain and curbside geocodes.
  const excess = Math.max(0, ...offset.map((d, axis) => Math.abs(d) - halfSize[axis]))
  return excess > 60 ? Infinity : excess + Math.hypot(east, north) / Math.hypot(...halfSize)
}

export function validBin(bin) {
  // Round millions are shared borough placeholders, not individual buildings.
  return Number.isInteger(bin) && bin > 1000000 && bin < 6000000 && bin % 1000000 !== 0
}

function decode(buffer, bins, [lon, lat]) {
  // This layer's geometry buffer 0: two counts, separate position, normal,
  // UV and RGBA streams (36 bytes/vertex total), uint64 IDs, inclusive face ranges.
  const [vertices, features] = new Uint32Array(buffer, 0, 2)
  if (features !== bins.length || buffer.byteLength !== 8 + vertices * 36 + features * 16) {
    throw Error('Unexpected NYC scene geometry')
  }
  const coords = new Float32Array(buffer, 8, vertices * 3)
  const ranges = new Uint32Array(buffer, 8 + vertices * 36 + features * 8)
  const models = new Map()
  for (let i = 0; i < features; i++) {
    const bin = bins[i]
    if (!validBin(bin)) continue
    const start = ranges[i * 2] * 9
    const end = (ranges[i * 2 + 1] + 1) * 9
    if (end > coords.length || start >= end) throw Error('Invalid NYC scene face range')
    // Keep the most detailed feature if the survey repeats a BIN.
    if (models.get(bin)?.positions.length >= end - start) continue
    const positions = new Float32Array(end - start)
    let low = Infinity
    let high = -Infinity
    for (let j = start; j < end; j += 3) {
      const { x, z } = project(lon + coords[j], lat + coords[j + 1])
      const y = coords[j + 2]
      low = Math.min(low, y)
      high = Math.max(high, y)
      positions[j - start] = x
      positions[j - start + 1] = y
      positions[j - start + 2] = z
    }
    for (let j = 1; j < positions.length; j += 3) positions[j] -= low
    if (high > low) models.set(bin, { positions, height: high - low })
  }
  return models
}

export async function loadRoof(lon, lat, bin, signal) {
  if (!validBin(bin)) return null
  const point = project(lon, lat)
  async function request(path, type = 'json') {
    signal?.throwIfAborted()
    const response = await fetch(`${layer}/${path}`, { signal })
    if (!response.ok) throw Error(`NYC scene: ${response.status}`)
    return response[type]()
  }

  // The legacy root gives all top-level boxes in one request. In this scene
  // index 0 is the root and resource IDs start at 0; descendants use page indices.
  const root = await request('nodes/root?f=json')
  const pages = new Map()
  async function node(index) {
    const page = Math.floor(index / 64)
    if (!pages.has(page)) {
      if (pages.size >= 6) return null
      pages.set(page, request(`nodepages/${page}?f=json`))
    }
    return (await pages.get(page)).nodes[index % 64]
  }

  // Only leaves carry full detail. Check small BIN arrays before requesting
  // even one geometry buffer, bounding work when several branches overlap.
  let remaining = 5
  async function search(children) {
    const ranked = children.filter(Boolean).map((child) => ({ child, rank: score(child.obb, point) }))
    for (const { child, rank } of ranked.sort((a, b) => a.rank - b.rank)) {
      if (!remaining || !Number.isFinite(rank)) break
      const tile = child.id == null ? child : await node(Number(child.id) + 1)
      if (!tile) continue
      if (tile.children?.length) {
        const result = await search(await Promise.all(tile.children.map(node)))
        if (result) return result
        continue
      }
      remaining--
      const { attribute, geometry } = tile.mesh
      const data = await request(`nodes/${attribute.resource}/attributes/f_1/0`, 'arrayBuffer')
      const bins = new Int32Array(data, 4)
      if (bins.length !== new Uint32Array(data, 0, 1)[0]) throw Error('Invalid NYC scene BINs')
      if (!bins.includes(bin)) continue
      const buffer = await request(`nodes/${geometry.resource}/geometries/0`, 'arrayBuffer')
      const neighbors = decode(buffer, bins, tile.obb.center)
      const model = neighbors.get(bin)
      if (!model) return null
      neighbors.delete(bin)
      return { ...model, neighbors }
    }
    return null
  }
  return search(root.children)
}
