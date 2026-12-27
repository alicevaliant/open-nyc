import { ORIGIN, TILE, project } from './geo.js'
import { loadBytes, loadTile } from './data.js'
import { decode, features } from './tiles.js'

const labels = [
  ['Manhattan', -73.988, 40.74],
  ['Brooklyn', -73.981, 40.687],
  ['Queens', -73.924, 40.754],
  ['Jersey City', -74.046, 40.717],
  ['Hoboken', -74.032, 40.744],
  ['The Bronx', -73.91, 40.837],
  ['Staten Island', -74.109, 40.623],
  ['Flushing', -73.83, 40.761],
  ['Harlem', -73.948, 40.81],
  ['Coney Island', -73.983, 40.576],
  ['Williamsburg', -73.95, 40.711],
  ['Central Park', -73.968, 40.783],
].map(([name, lon, lat]) => ({ name, ...project(lon, lat) }))

async function tile(x, y, localOnly) {
  const layers = decode(await loadTile(new URL('.', document.baseURI).href, 11, x, y, localOnly))
  const image = document.createElement('canvas')
  image.width = image.height = 384
  const ctx = image.getContext('2d')
  ctx.scale(0.5, 0.5)
  ctx.fillStyle = '#f1ecdf'
  ctx.fillRect(0, 0, 768, 768)
  for (const key of ['landcover', 'water', 'transportation']) {
    ctx.fillStyle = key === 'landcover' ? '#b3d99e' : '#87c7dd'
    for (const f of features(layers[key])) {
      const { class: type, brunnel } = f.properties
      if (brunnel === 'tunnel' || ['rail', 'transit', 'ferry'].includes(type)) continue
      ctx.beginPath()
      for (const ring of f.loadGeometry()) {
        ring.forEach(({ x, y }, i) =>
          ctx[i ? 'lineTo' : 'moveTo']((x * 768) / f.extent, (y * 768) / f.extent),
        )
      }
      if (key !== 'transportation') ctx.fill('evenodd')
      else {
        ctx.strokeStyle = type === 'motorway' ? '#dbbf91' : 'white'
        ctx.lineWidth = type === 'motorway' ? 3 : 2
        ctx.stroke()
      }
    }
  }
  return image
}

export function minimap(p, go, invalidate, localOnly = false) {
  const canvas = document.querySelector('#overview'),
    ctx = canvas.getContext('2d')
  const box = canvas.parentElement,
    cache = new Map()
  let scale,
    pending = 0
  document.querySelector('#expand').onclick = (e) => {
    const large = box.classList.toggle('large')
    e.currentTarget.setAttribute('aria-label', large ? 'Shrink map' : 'Expand map')
    invalidate()
  }
  canvas.onclick = (e) => {
    go(
      p.x + (e.offsetX - canvas.clientWidth / 2) / scale,
      p.z + (e.offsetY - canvas.clientHeight / 2) / scale,
    )
  }
  let parcels,
    loading = false
  return (site) => {
    if (site && !site.polygons && !loading) {
      loading = true
      loadBytes(new URL('records/parks.gz', document.baseURI))
        .then((data) => {
          parcels = new Map(
            JSON.parse(new TextDecoder().decode(data)).map(([id, , , rings]) => [id, rings]),
          )
          invalidate()
        })
        .catch(() => {})
    }
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (canvas.width !== 2 * w || canvas.height !== 2 * h) {
      canvas.width = 2 * w
      canvas.height = 2 * h
    }
    ctx.setTransform(2, 0, 0, 2, w, h)
    ctx.fillStyle = '#87c7dd'
    ctx.fillRect(-w / 2, -h / 2, w, h)
    const large = box.classList.contains('large')
    scale = large ? w / 29000 : 0.0145
    const side = 8 * TILE * scale
    const cx = (p.x / TILE + ORIGIN[0]) / 8,
      cy = (p.z / TILE + ORIGIN[1]) / 8
    for (let x = Math.floor(cx - w / 2 / side); x <= cx + w / 2 / side; x++) {
      for (let y = Math.floor(cy - h / 2 / side); y <= cy + h / 2 / side; y++) {
        const key = `${x},${y}`
        // Retain visible entries, including missing local tiles, when moving
        // across the edge of the region. Never revive an evicted request.
        let entry = cache.get(key)
        if (entry) cache.delete(key)
        else {
          if (pending >= 3) continue
          if (cache.size >= 24) cache.delete(cache.keys().next().value)
          entry = { image: null }
          pending++
          tile(x, y, localOnly)
            .then((image) => {
              entry.image = image
            })
            .catch(() => {
              /* Use the inset background for unavailable tiles. */
            })
            .finally(() => {
              pending--
              invalidate()
            })
        }
        cache.set(key, entry)
        const img = entry.image
        if (img)
          ctx.drawImage(
            img,
            Math.floor((x - cx) * side),
            Math.floor((y - cy) * side),
            Math.ceil(side) + 1,
            Math.ceil(side) + 1,
          )
      }
    }
    ctx.font = '650 10px Inter, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillStyle = '#425465'
    ctx.lineWidth = 2
    ctx.strokeStyle = '#fff9'
    for (const l of labels) {
      const u = (l.x - p.x) * scale,
        v = (l.z - p.z) * scale
      if (Math.abs(u) < w / 2 - 17 && Math.abs(v) < h / 2 - 6 && Math.hypot(u, v) > 28) {
        ctx.strokeText(l.name, u, v)
        ctx.fillText(l.name, u, v)
      }
    }
    if (site) {
      ctx.beginPath()
      for (const poly of site.polygons ?? parcels?.get(site.id) ?? [])
        for (const ring of poly) {
          for (let i = 0; i < ring.length; i += 2)
            ctx[i ? 'lineTo' : 'moveTo']((ring[i] - p.x) * scale, (ring[i + 1] - p.z) * scale)
          ctx.closePath()
        }
      ctx.fillStyle = '#19a36265'
      ctx.strokeStyle = '#126548'
      ctx.lineWidth = 1.6
      ctx.fill('evenodd')
      ctx.stroke()
      const x = (site.x - p.x) * scale,
        y = (site.z - p.z) * scale
      ctx.beginPath()
      ctx.arc(x, y, 4, 0, Math.PI * 2)
      ctx.fillStyle = '#147953'
      ctx.strokeStyle = 'white'
      ctx.fill()
      ctx.stroke()
    }
    ctx.rotate(p.yaw)
    const gradient = ctx.createLinearGradient(0, 0, 0, -58)
    gradient.addColorStop(0, '#ff5825aa')
    gradient.addColorStop(1, '#ff582500')
    ctx.fillStyle = gradient
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(43, -58)
    ctx.lineTo(-43, -58)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(0, -13)
    ctx.lineTo(9, 10)
    ctx.lineTo(0, 6)
    ctx.lineTo(-9, 10)
    ctx.closePath()
    ctx.lineJoin = 'round'
    ctx.lineWidth = 4
    ctx.strokeStyle = 'white'
    ctx.fillStyle = '#f45122'
    ctx.stroke()
    ctx.fill()
  }
}
