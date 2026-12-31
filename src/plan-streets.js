import { classifyRings } from '@mapbox/vector-tile'
import { loadTile } from './data.js'
import { surface } from './greens.js'
import { decode, features } from './tiles.js'

const widths = {
  motorway: 14,
  trunk: 13,
  primary: 12,
  secondary: 11,
  tertiary: 9,
  minor: 7,
  service: 4,
  path: 1.8,
  pier: 6,
}
const building = '#dfdbd2'

// Keep paths in source-tile coordinates; each visible child paints only the
// features touching its crop. One full z14 tile spans 1,024 tiles at z19.
function shapes(layers, keys) {
  const result = []
  for (const key of keys) {
    for (const f of features(layers[key])) {
      const { class: type, brunnel, indoor } = f.properties
      const width = key === 'transportation' ? widths[type] : 0
      let color
      if (key === 'transportation') {
        if (f.type !== 2 || !width || indoor || brunnel === 'tunnel') continue
      } else if (f.type !== 3) continue
      else if (key === 'water') color = '#afd6e4'
      else if (key === 'building') color = building
      else if (surface(key, f.properties)) color = type === 'wood' ? '#bad8b2' : '#cfe5c3'
      else continue
      // A single building feature can hold hundreds of unrelated addresses.
      const lines = f.loadGeometry()
      for (const group of key === 'building' ? classifyRings(lines) : [lines]) {
        const path = new Path2D()
        let left = 256,
          top = 256,
          right = 0,
          bottom = 0
        for (const line of group) {
          line.forEach((p, i) => {
            const x = (p.x * 256) / f.extent,
              y = (p.y * 256) / f.extent
            left = Math.min(left, x)
            top = Math.min(top, y)
            right = Math.max(right, x)
            bottom = Math.max(bottom, y)
            if (i) path.lineTo(x, y)
            else path.moveTo(x, y)
          })
          if (color) path.closePath()
        }
        result.push({ path, color, width, left, right, top, bottom })
      }
    }
  }
  return result
}

function streetNames(layer) {
  const names = []
  for (const f of features(layer)) {
    const { class: type, name } = f.properties
    if (f.type !== 2 || !name || (widths[type] ?? 0) < 7 || /Tunnel$/.test(name)) continue
    const text = name
      .replace(/^West /, 'W ')
      .replace(/^East /, 'E ')
      .replace(/ Street$/, ' St')
      .replace(/ Avenue$/, ' Ave')
      .replace(/ Boulevard$/, ' Blvd')
    for (const line of f.loadGeometry())
      names.push({ text, line, extent: f.extent, width: widths[type] })
  }
  return names.sort((a, b) => b.width - a.width)
}

// Only use straight runs inside this canvas, so names never get cut at a
// seam. The small fixed label budget bounds collision checks even downtown.
function label(L, ctx, names, x, y, size, zoom) {
  const used = []
  ctx.font = `550 ${zoom >= 17 ? 13 : 11}px Inter, sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#526068'
  ctx.strokeStyle = '#fffffff2'
  ctx.lineWidth = 3
  const box = L.bounds([10, 10], [246, 246])
  for (const { text, line, extent } of names) {
    if (used.length >= 8) break
    if (used.some((p) => p.text === text)) continue
    let best,
      length = 0,
      prev
    for (const p of line) {
      const next = L.point((p.x * size) / extent - x, (p.y * size) / extent - y)
      const pair = prev && L.LineUtil.clipSegment(prev, next, box)
      prev = next
      if (!pair) continue
      const [a, b] = pair,
        d = a.distanceTo(b)
      if (d > length) {
        length = d
        best = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, angle: Math.atan((b.y - a.y) / (b.x - a.x)) }
      }
    }
    if (!best) continue
    const radius = ctx.measureText(text).width / 2 + 5
    if (
      length < radius * 2 ||
      used.some((p) => Math.hypot(p.x - best.x, p.y - best.y) < p.radius + radius)
    )
      continue
    used.push({ ...best, text, radius })
    ctx.save()
    ctx.translate(best.x, best.y)
    ctx.rotate(best.angle)
    ctx.strokeText(text, 0, 0)
    ctx.fillText(text, 0, 0)
    ctx.restore()
  }
}

function paint(L, canvas, tile, { x, y, z }, scale) {
  const ctx = canvas.getContext('2d'),
    size = 256 * scale
  x = (x % scale) * 256
  y = (y % scale) * 256
  ctx.scale(canvas.width / 256, canvas.width / 256)
  ctx.fillStyle = '#f5f1e7'
  ctx.fillRect(0, 0, 256, 256)
  ctx.lineJoin = ctx.lineCap = 'round'
  ctx.save()
  ctx.translate(-x, -y)
  ctx.scale(scale, scale)
  // Include strokes crossing a seam even when their centerline misses the crop.
  const margin = Math.max(2, scale + 1)
  const visible = (p) =>
    p.right * scale >= x - margin &&
    p.left * scale <= x + 256 + margin &&
    p.bottom * scale >= y - margin &&
    p.top * scale <= y + 256 + margin
  function fill(polygons) {
    for (const p of polygons) {
      if (!visible(p)) continue
      ctx.fillStyle = p.color
      ctx.fill(p.path, 'evenodd')
      if (p.color === building && z >= 17) {
        ctx.strokeStyle = '#cec8be'
        ctx.lineWidth = 0.7 / scale
        ctx.stroke(p.path)
      }
    }
  }
  fill((tile.land ??= shapes(tile.layers, ['park', 'landuse', 'landcover', 'water'])))
  if (z >= 16) fill((tile.blocks ??= shapes(tile.layers, ['building'])))
  tile.roads ??= shapes(tile.layers, ['transportation'])
  const roads = tile.roads.filter((p) => visible(p) && (p.width >= 6 || z >= 16))
  for (const casing of [true, false]) {
    ctx.strokeStyle = casing ? '#ddd8cd' : '#ffffff'
    for (const { path, width } of roads) {
      const pixels = Math.max((width * 2 ** (z - 14)) / 7, width / 8)
      ctx.lineWidth = (pixels + (casing ? 1 : 0)) / scale
      ctx.stroke(path)
    }
  }
  ctx.restore()
  if (z >= 15)
    label(L, ctx, (tile.names ??= streetNames(tile.layers.transportation_name)), x, y, size, z)
}

// Leaflet constrains the entire viewport to maxBounds. From All NYC a pan
// alone snaps back to the middle. Zoom only until the tap can stay centered.
export function centerPick(map, point) {
  const bounds = map.options.maxBounds
  if (!bounds.contains(point)) return
  const half = map.getSize().divideBy(2)
  let zoom = map.getZoom()
  while (zoom < map.getMaxZoom()) {
    const p = map.project(point, zoom)
    if (
      bounds.contains(map.unproject(p.subtract(half), zoom)) &&
      bounds.contains(map.unproject(p.add(half), zoom))
    )
      break
    zoom++
  }
  // Fly here reads getCenter() immediately, even on a quick second tap.
  map.setView(point, zoom, { animate: false })
}

export function streets(L, localOnly, onError, bounds) {
  const base = new URL('.', document.baseURI).href
  const layer = L.gridLayer({
    bounds,
    minNativeZoom: 11,
    noWrap: true,
    keepBuffer: 1,
    updateWhenIdle: true,
  })
  const cache = new Map(),
    cancelled = new WeakSet()
  layer.on('remove', () => cache.clear())
  layer.on('tileunload', ({ tile }) => cancelled.add(tile))
  layer.createTile = (coords, done) => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 256 * Math.min(window.devicePixelRatio || 1, 2)
    const z = coords.z < 14 ? 11 : 14,
      scale = 2 ** (coords.z - z)
    const x = Math.floor(coords.x / scale),
      y = Math.floor(coords.y / scale)
    const key = `${z}/${x}/${y}`
    const source =
      cache.get(key) ?? loadTile(base, z, x, y, localOnly).then((bytes) => ({ layers: decode(bytes) }))
    cache.delete(key)
    cache.set(key, source)
    if (cache.size > 16) cache.delete(cache.keys().next().value)
    async function draw() {
      try {
        const tile = await source
        if (cancelled.has(canvas)) return
        paint(L, canvas, tile, coords, scale)
      } catch (error) {
        if (cache.get(key) === source) cache.delete(key)
        if (cancelled.has(canvas)) return
        onError?.()
        onError = null
        return done(error, canvas)
      }
      done(null, canvas)
    }
    draw()
    return canvas
  }
  return layer
}
