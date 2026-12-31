import { TILE } from './geo.js'

const ink = '#000000',
  lit = '#edecf2',
  you = '#c79fef'
const tau = 2 * Math.PI
const crop = 320
const streetRadius = 120

// Render a crop of the same tiles as the viewport. No separate tile requests,
// and no need to visit triangles again when the observer turns in place.
function raster(tile, x, z, side, close) {
  const image = document.createElement('canvas')
  image.width = image.height = close ? 576 : 384
  const g = image.getContext('2d')
  g.scale(image.width / side, image.height / side)
  g.translate(-x, -z)
  g.fillStyle = ink
  g.fillRect(x, z, side, side)
  const water = new Path2D(),
    green = new Path2D(),
    paths = new Path2D(),
    roofs = new Path2D()
  const right = x + side,
    bottom = z + side
  for (const { geometry } of tile) {
    const { buildings, original, studies } = geometry.userData
    const index = original ?? geometry.index.array
    const pos = geometry.attributes.position.array
    const detail = geometry.attributes.detail.array
    // Project with a consistent winding so overlapping footprints do not cancel.
    function triangle(path, i) {
      const a = 3 * index[i],
        b = 3 * index[i + 1],
        c = 3 * index[i + 2]
      const u = pos[a],
        U = pos[b],
        s = pos[c]
      if ((u < x && U < x && s < x) || (u > right && U > right && s > right)) return
      const v = pos[a + 2],
        V = pos[b + 2],
        t = pos[c + 2]
      if ((v < z && V < z && t < z) || (v > bottom && V > bottom && t > bottom)) return
      const area = (U - u) * (t - v) - (V - v) * (s - u)
      if (!area) return
      path.moveTo(u, v)
      path.lineTo(area > 0 ? U : s, area > 0 ? V : t)
      path.lineTo(area > 0 ? s : U, area > 0 ? t : V)
      path.closePath()
    }
    // The worker partitions ground ahead of the registered buildings. A
    // study's first span retains the tile footprint before detailed additions.
    let counts
    if (close && studies?.length) {
      counts = new Map()
      for (const { slot, count } of studies) counts.set(slot, count)
    }
    let end = index.length
    for (let i = 0; i < buildings.length; i += 5) {
      const first = buildings[i + 2]
      end = Math.min(end, first)
      if (!close) continue
      const count = counts?.get(i)
      const last = count === undefined ? buildings[i + 3] : first + count
      for (let j = first; j < last; j += 3) triangle(roofs, j)
    }
    for (let i = 0; i < end; i += 3) {
      const kind = detail[3 * index[i] + 2]
      if (kind === 3) triangle(water, i)
      else if (kind === 8) triangle(green, i)
      else if (close && kind <= -8) triangle(paths, i)
    }
  }
  g.fillStyle = g.strokeStyle = lit
  g.globalAlpha = 0.16
  g.fill(water)
  g.globalAlpha = 0.08
  g.fill(green)
  g.globalAlpha = 0.24
  g.fill(paths)
  const roads = tile[0].userData.roads
  const minor = new Path2D(),
    major = new Path2D()
  for (let i = 0; i < roads.length; i += 6) {
    const a = roads[i],
      b = roads[i + 1],
      c = roads[i + 2],
      d = roads[i + 3]
    if (
      Math.max(a, c) < x - 7 ||
      Math.min(a, c) > x + side + 7 ||
      Math.max(b, d) < z - 7 ||
      Math.min(b, d) > z + side + 7
    )
      continue
    const road = roads[i + 4] < 6 ? minor : major
    road.moveTo(a, b)
    road.lineTo(c, d)
  }
  g.lineCap = 'round'
  for (const [road, width] of [
    [minor, 8],
    [major, 14],
  ]) {
    g.globalAlpha = close ? 0.24 : 0.64
    g.lineWidth = width
    g.stroke(road)
    if (close) {
      g.globalAlpha = 0.5
      g.lineWidth = 0.85
      g.stroke(road)
    }
  }
  g.globalAlpha = 0.8
  g.fill(roofs)
  return { image, x, z, side, id: {} }
}

function visitTiles(tileAt, p, radius, visit) {
  let slot = 0
  for (let i = Math.floor((p.x - radius) / TILE); i <= (p.x + radius) / TILE; i++) {
    for (let j = Math.floor((p.z - radius) / TILE); j <= (p.z + radius) / TILE; j++) {
      const x = i * TILE,
        z = j * TILE
      visit(tileAt(x + TILE / 2, z + TILE / 2), slot++, x, z)
    }
  }
}

function streets(g, tileAt, cache, p, radius, slots) {
  const close = radius <= streetRadius
  visitTiles(tileAt, p, radius, (tile, slot, x, z) => {
    if (!tile) {
      slots[slot] = null
      return
    }
    let sheet = cache.get(tile)
    // One bitmap per resident tile: full tile aloft, padded crop on foot.
    const side = close ? crop : TILE
    const left = close ? p.x - side / 2 : x
    const top = close ? p.z - side / 2 : z
    const padding = crop / 2 - streetRadius
    if (
      !sheet ||
      sheet.side !== side ||
      Math.abs(sheet.x - left) > padding ||
      Math.abs(sheet.z - top) > padding
    ) {
      sheet = raster(tile, left, top, side, close)
      cache.set(tile, sheet)
    }
    slots[slot] = sheet.id
    g.save()
    g.beginPath()
    g.rect(x, z, TILE, TILE)
    g.clip()
    g.drawImage(sheet.image, sheet.x, sheet.z, side, side)
    g.restore()
  })
}

export function minimap(p, openPlan, tileAt) {
  const canvas = document.querySelector('#overview')
  const g = canvas.getContext('2d')
  const cache = new WeakMap()
  // Retain only sheet identities, not evicted tiles or their canvases.
  const slots = []
  let lastX, lastZ, lastYaw, lastRadius
  canvas.oncontextrestored = () => {
    lastRadius = undefined
  }
  canvas.onclick = () => openPlan()
  canvas.onkeydown = (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    event.stopPropagation()
    if (!event.repeat) openPlan()
  }
  function circle(r, color) {
    g.beginPath()
    g.arc(0, 0, r, 0, tau)
    g.fillStyle = color
    g.fill()
  }
  return () => {
    const w = canvas.clientWidth
    if (!w) return
    const radius = Math.max(97 * 0.8, Math.min(2200, p.y * 3))
    if (canvas.width !== 2 * w || canvas.height !== 2 * w) {
      canvas.width = canvas.height = 2 * w
    } else if (p.x === lastX && p.z === lastZ && p.yaw === lastYaw && radius === lastRadius) {
      // Tile arrivals, replacements and evictions can change a stationary dial.
      // null marks an empty slot; an uncached arrival has an undefined ID.
      let same = true
      visitTiles(tileAt, p, radius, (tile, slot) => {
        if ((tile ? cache.get(tile)?.id : null) !== slots[slot]) same = false
      })
      if (same) return
    }
    const r = w / 2
    g.setTransform(2, 0, 0, 2, w, w)
    g.clearRect(-r, -r, w, w)
    circle(r - 1, ink)
    g.save()
    g.rotate(-p.yaw)
    g.beginPath()
    g.arc(0, 0, r * 0.942, 0, tau)
    g.strokeStyle = lit
    g.stroke()
    g.fillStyle = lit
    g.save()
    for (let i = 0; i < 60; i++) {
      g.fillRect(-0.5, -r * 0.94, 1, (i % 5 === 0 ? 0.065 : 0.025) * r)
      g.rotate(tau / 60)
    }
    g.restore()
    g.font = `bold ${Math.max(9, Math.round(r * 0.13))}px sans-serif`
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillStyle = ink
    g.fillRect(-8, -r, 16, 17)
    g.fillStyle = lit
    g.fillText('N', 0, -r * 0.9)
    circle(r * 0.8, ink)
    g.clip()
    g.scale((r * 0.8) / radius, (r * 0.8) / radius)
    g.translate(-p.x, -p.z)
    streets(g, tileAt, cache, p, radius, slots)
    g.restore()

    const m = r * 0.27
    g.beginPath()
    g.moveTo(0, 0)
    g.arc(0, 0, m * 2, -Math.PI * 0.69, -Math.PI * 0.31)
    g.fillStyle = you
    g.globalAlpha = 0.36
    g.fill()
    g.globalAlpha = 1
    circle(m * 0.54, ink)
    circle(m * 0.32, you)
    g.beginPath()
    g.moveTo(-m * 0.24, -m * 0.62)
    g.lineTo(0, -m)
    g.lineTo(m * 0.24, -m * 0.62)
    g.fill()
    lastX = p.x
    lastZ = p.z
    lastYaw = p.yaw
    lastRadius = radius
  }
}
