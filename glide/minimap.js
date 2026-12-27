import { ORIGIN, TILE, places, project, rad } from '../src/geo.js'
import { loadTile } from '../src/data.js'
import { decode, features } from '../src/tiles.js'

// North up: the game measures yaw clockwise from -z. Keep the same virtual
// dimensions on phones, with a fixed resolution independent of screen DPR.
const width = 220,
  height = 144
const tileSize = TILE * 8 // bundled zoom 11 vs. the game's zoom 14
const points = [
  ...places.filter((p) => !p.walk && p.slug !== 'parking'),
  ...[
    ['Flatiron', -73.9897, 40.7411],
    ['Union Sq', -73.9901, 40.7362],
    ['Washington Sq', -73.9975, 40.7307],
    ['Columbus Circle', -73.982, 40.7681],
    ['Rockefeller Center', -73.9787, 40.7587],
    ['Grand Central', -73.9772, 40.7527],
    ['Penn Station', -73.9935, 40.7506],
    ['Canal & Broadway', -74.0017, 40.7194],
    ['City Hall', -74.006, 40.7128],
    ['The Met', -73.9632, 40.7794],
    ['Apollo Theater', -73.95, 40.81],
  ].map(([name, lon, lat]) => ({ name, ...project(lon, lat) })),
]

export function heading(yaw) {
  const degrees = ((Math.round(yaw / rad) % 360) + 360) % 360
  const compass = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
  return `${compass[Math.round(degrees / 45) % 8]} ${String(degrees).padStart(3, '0')}°`
}

export function landmarks(p, scale) {
  return points
    .map(({ name, x, z }) => ({
      name,
      x: width / 2 + (x - p.x) * scale,
      y: height / 2 + (z - p.z) * scale,
      distance: Math.hypot(x - p.x, z - p.z),
    }))
    .sort((a, b) => a.distance - b.distance)
}

async function raster(x, y) {
  const base = new URL('.', document.baseURI).href
  const layers = decode(await loadTile(base, 11, x, y, true))
  const tile = document.createElement('canvas')
  tile.width = tile.height = 768
  const ctx = tile.getContext('2d')
  ctx.fillStyle = '#263b51'
  ctx.fillRect(0, 0, tile.width, tile.height)
  for (const key of ['landcover', 'water', 'transportation']) {
    for (const f of features(layers[key])) {
      const { class: kind, brunnel } = f.properties
      if (brunnel === 'tunnel' || ['rail', 'ferry', 'transit'].includes(kind)) continue
      const k = tile.width / f.extent
      ctx.beginPath()
      for (const ring of f.loadGeometry()) {
        ring.forEach(({ x, y }, i) => ctx[i ? 'lineTo' : 'moveTo'](x * k, y * k))
      }
      if (key === 'transportation') {
        ctx.strokeStyle = kind === 'motorway' ? '#b39779' : '#617793'
        ctx.lineWidth = kind === 'motorway' ? 1.7 : 1
        ctx.stroke()
      } else {
        ctx.fillStyle = key === 'water' ? '#10688a' : '#307569'
        ctx.fill('evenodd')
      }
    }
  }
  return tile
}

const shortNames = {
  'One World Trade Center': '1 WTC',
  'Brooklyn Bridge': 'Brooklyn Br.',
  'Empire State Building': 'Empire State',
  'Chrysler Building': 'Chrysler',
  'Rockefeller Center': 'Rockefeller',
}

function labels(ctx, nearby, compact) {
  // Keep text clear of the pilot, heading, scale and previously placed labels.
  const used = [
    [96, 59, 124, 85],
    compact ? [0, 0, 62, 42] : [0, 0, 38, 24],
    compact ? [168, 0, 220, 48] : [188, 0, 220, 30],
    compact ? [0, 98, 80, 144] : [0, 116, 50, 144],
  ]
  ctx.font = `700 ${compact ? 14 : 11}px Inter, sans-serif`
  ctx.lineJoin = 'round'
  ctx.strokeStyle = '#142439'
  ctx.lineWidth = 3
  for (const { x, y, name } of nearby) {
    if (x < 5 || y < 10 || x > width - 5 || y > height - 10) continue
    const label = shortNames[name] ?? name
    const w = ctx.measureText(label).width
    const left = [x + 7, x - w - 7].find(
      (l) =>
        l >= 4 &&
        l + w <= width - 4 &&
        !used.some(
          ([a, b, c, d]) => Math.min(l, x) < c + 4 && Math.max(l + w, x) > a - 4 && y < d + 9 && y > b - 9,
        ),
    )
    if (left === undefined) continue
    used.push([Math.min(left, x), y - 8, Math.max(left + w, x), y + 8])
    ctx.fillStyle = '#fff'
    ctx.strokeText(label, left, y + 4)
    ctx.fillText(label, left, y + 4)
    ctx.beginPath()
    ctx.arc(x, y, 2.5, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = '#ffcc84'
    ctx.fill()
  }
}

function createMap() {
  const canvas = document.querySelector('#radar')
  const ctx = canvas.getContext('2d')
  const toggle = document.querySelector('#range')
  const marker = document.querySelector('#pilot')
  const direction = document.querySelector('#heading')
  const location = document.querySelector('#nearby')
  const cache = new Map()
  const compact = matchMedia('(max-width: 720px), (max-height: 565px)')
  let scale = 0.05,
    player,
    last = -Infinity,
    x0,
    z0

  function draw() {
    const { x, z } = player
    x0 = x
    z0 = z
    const nearby = landmarks(player, scale)
    const { name, distance } = nearby[0]
    const range = distance < 1000 ? `${Math.round(distance)} m` : `${(distance / 1000).toFixed(1)} km`
    location.textContent = `${range} to ${name}`
    if (!ctx) return
    ctx.setTransform(2, 0, 0, 2, 0, 0)
    ctx.clearRect(0, 0, width, height)
    const side = tileSize * scale
    const left = ORIGIN[0] / 8 + x / tileSize - width / (2 * side)
    const top = ORIGIN[1] / 8 + z / tileSize - height / (2 * side)
    for (let i = Math.floor(left); i < left + width / side; i++) {
      for (let j = Math.floor(top); j < top + height / side; j++) {
        const key = `${i},${j}`
        let entry = cache.get(key)
        if (entry) cache.delete(key)
        else {
          if (cache.size >= 6) cache.delete(cache.keys().next().value)
          entry = {}
          raster(i, j).then(
            (tile) => {
              if (cache.get(key) !== entry) return
              entry.tile = tile
              draw() // the player may be idle, with no more scheduled frames
            },
            () => {
              /* retain landmarks if a local tile is unavailable */
            },
          )
        }
        cache.set(key, entry)
        if (entry.tile) ctx.drawImage(entry.tile, (i - left) * side, (j - top) * side, side + 0.5, side + 0.5)
      }
    }
    labels(ctx, nearby, compact.matches)
  }

  compact.addEventListener('change', draw)
  toggle.onclick = (event) => {
    if (event.detail) document.querySelector('#world').focus()
    const wide = scale === 0.05
    scale = wide ? 0.025 : 0.05
    toggle.setAttribute('aria-pressed', String(wide))
    document.querySelector('#scale').textContent = wide ? '1 km' : '500 m'
    draw()
  }
  return (p, now) => {
    marker.style.transform = `rotate(${p.yaw}rad)`
    const text = heading(p.yaw)
    if (direction.textContent !== text) direction.textContent = text
    const reset = player !== p
    player = p
    if (reset || (now - last >= 80 && Math.hypot(p.x - x0, p.z - z0) >= 2)) {
      draw()
      last = now
    }
  }
}

let update
export function updateMap(p, now) {
  update ??= createMap()
  update(p, now)
}
