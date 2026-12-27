// node scripts/neighborhoods.js [directory of cached Forestry Tree Points JSON]
// node scripts/neighborhoods.js --manhattan  (offline: Midtown and Downtown frontages only)
// node scripts/neighborhoods.js --districts  (offline: Bushwick, Ridgewood and Harlem frontages)
// Shop names: © OpenStreetMap contributors (ODbL), from bundled OpenFreeMap tiles.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { project, clamp, TILE, ORIGIN } from '../src/geo.js'
import { decode, features, buildLayers } from '../src/tiles.js'
import { footprintIndex, tileMatcher, recordAt } from '../src/records.js'
import { wallStyle } from '../src/facades.js'
import { streetNames } from '../src/wayfinding.js'
import { indexSurface } from '../src/surfaces.js'
import { uptown, reserved, neighborhood } from '../src/uptown.js'
import { validBin } from '../src/roofs.js'
import {
  manhattan,
  villageDisk,
  villageLocation,
  villageRadius as radius,
} from '../src/manhattan-region.js'
import { districtAt, districtCells } from '../src/district-areas.js'
import { side } from '../src/detail-cells.js'
import bundled from '../src/local-tiles.json' with { type: 'json' }

const expand = process.argv[2] === '--districts'
if (process.argv[2]?.startsWith('--') && process.argv[2] !== '--manhattan' && !expand)
  throw Error('Expected --manhattan, --districts or a cached Forestry Tree Points directory')

const read = (name) => JSON.parse(gunzipSync(readFileSync(`public/records/${name}.gz`)))
const nyc = read('nyc')
const { cells, rows } = footprintIndex(
  expand ? nyc.concat(read('districts')).sort((a, b) => a[0] - b[0]) : nyc,
)
const buildings = new Map(rows.map((r) => [r[0], r]))
const uses = new Map(read('uses'))
const exteriors = new Map(read('exteriors').map((row) => [row[0], row]))
const places = {
  village: villageLocation,
  broadway: [-73.92746, 40.69237],
}
const round = (n) => Math.round(n * 100) / 100
const businesses = new Set(
  'bar beer bank shop cafe restaurant fast_food ice_cream pharmacy grocery theatre cinema laundry books clothing bakery hairdresser music lodging florist'.split(
    ' ',
  ),
)
async function trees(key, lon, lat) {
  if (process.argv[2]) return JSON.parse(readFileSync(`${process.argv[2]}/${key}.json`))
  const query = new URLSearchParams({
    $select: 'location,dbh,objectid',
    $where: `tpstructure='Full' and within_box(location,${lat + 0.0038},${lon - 0.005},${lat - 0.0038},${lon + 0.005})`,
    $order: 'objectid',
    $limit: '5000',
  })
  const res = await fetch('https://data.cityofnewyork.us/resource/hn5i-inap.json?' + query)
  if (!res.ok) throw Error(res.statusText)
  return res.json()
}
// Keep one indexing pass and one set of wall candidates per z14 tile.
// The vector buffer supplies cross-boundary walls. Owner is the POI, not the sign.
const output = {},
  seen = new Set()
const extra = new Set([
  'clothing_store',
  'alcohol_shop',
  'butcher',
  'bicycle',
  'art_gallery',
  'veterinary',
])
function fit(key, nearby, tiles, prior = []) {
  const strict = key === 'manhattan' || key === 'districts'
  const district = key === 'uptown' || strict
  const names = []
  const points = new Map(),
    batches = [],
    roads = []
  for (const [i, j] of tiles) {
    const tx = ORIGIN[0] + i,
      ty = ORIGIN[1] + j
    const layers = decode(gunzipSync(readFileSync(`public/harbor/14-${tx}-${ty}.gz`)))
    for (const f of features(layers.poi)) {
      const { class: kind, level, layer, indoor } = f.properties
      const name = strict ? f.properties.name?.trim() : f.properties.name
      // A mall tenant or rooftop bar may map very close to a street wall.
      if (strict && (level || layer || indoor || /\brooftop\b/i.test(name))) continue
      if (
        !name ||
        !/\p{Letter}/u.test(name) ||
        ['area', 'Bleecker', 'Wonderville'].includes(name) ||
        name.length > 38 ||
        (!businesses.has(kind) && !(district && extra.has(kind)))
      )
        continue
      const [a, b] = f.bbox(),
        x = (i + a / f.extent) * TILE,
        z = (j + b / f.extent) * TILE
      if (
        district &&
        (a < 0 || b < 0 || a >= f.extent || b >= f.extent || seen.has(f.id) || reserved(x, z))
      )
        continue
      if (nearby(x, z)) points.set(f.id, { x, z, name, kind })
    }
    const data = streetNames(layers, tx, ty)
    for (let i = 0; i < data.segments.length; i += 6) {
      const [x, z, a, b, k, kind] = data.segments.subarray(i, i + 6)
      if (!kind) names.push({ x, z, u: a - x, v: b - z, name: data.names[k] })
    }
    const tile = buildLayers(layers, tx, ty, tileMatcher(cells, tx, ty), exteriors, uses)
    roads.push(...tile[0].roads)
    batches.push(...tile)
  }
  const walls = [],
    surfaces = []
  for (const { position: p, index, detail, buildings: registry } of batches) {
    surfaces.push(indexSurface(p, index))
    let row = 0
    for (let k = 0; k < index.length; k += 3) {
      const a = index[k] * 3,
        x = p[a],
        z = p[a + 2]
      if (p[a + 1] >= 0 || detail[a + 2] < 1 || detail[a + 2] >= 2.5 || !nearby(x, z)) continue
      const u = p[a + 3] - x,
        v = p[a + 5] - z,
        len = Math.hypot(u, v),
        dx = u / len,
        dz = v / len
      // Never paste a storefront across a stoop, lobby, blank wall or the bespoke strip.
      if (
        len < 4.4 ||
        p[a + 7] < 3.65 ||
        !['shop', 'loft', 'glass'].includes(wallStyle(detail[a + 2]).style)
      )
        continue
      if (reserved(x + u / 2, z + v / 2)) continue
      if (Math.hypot(x + u / 2 - 6447.21, z + v / 2 - 2392.19) < 0.2) continue
      while (row < registry.length && registry[row + 3] <= k) row += 5
      const bin = registry[row + 2] <= k ? registry[row + 4] : 0
      walls.push({ x, z, len, dx, dz, bin })
    }
  }
  const ground = (x, z) => surfaces.reduce((h, s) => s(x, z, h), -2)
  // Across from 1186, use the photographed / licensed door numbers instead
  // of snapping a point to the nearest available wall across Broadway.
  const signs =
    key === 'broadway'
      ? [
          [6455.1, 2369.3, -2.49, 7.12, "Rafy's Home Appliances", 'shop'],
          [6461, 2373.9, -2.49, 7.12, "Marthita's", 'bar'],
          [6467.1, 2378.4, -2.52, 7.12, 'El Monumento', 'restaurant'],
        ]
      : []
  for (const [id, { x, z, name, kind }] of points) {
    if (district) seen.add(id)
    if (signs.some((s) => s[4] === name && Math.hypot(s[0] - x, s[1] - z) < 25)) continue
    let best = 11,
      slot
    for (const w of walls) {
      // City Diner occupies the Broadway end of the Cornwall, not its blank
      // W 90th St wall. See Commons: File:The_Cornwall_(55466790305).jpg.
      if (id === 18210159591 && (w.bin !== 1033555 || w.dz < 0.8)) continue
      if ((x - w.x) * w.dz - (z - w.z) * w.dx > 2) continue
      const { len, dx, dz } = w,
        width = Math.min(len - 0.6, clamp(name.length * 0.38 + 1, 4, 7.5))
      const margin = width / 2 + 0.25
      const t = clamp((x - w.x) * dx + (z - w.z) * dz, margin, len - margin)
      const a = w.x + t * dx,
        b = w.z + t * dz,
        d = Math.hypot(a - x, b - z)
      if (
        d >= best ||
        (district && reserved(a, b)) ||
        [0, -1, 1].some(
          (i) =>
            ground(a + dx * i * width * 0.49 + dz * 0.65, b + dz * i * width * 0.49 - dx * 0.65) > 0,
        )
      )
        continue
      slot = [
        round(a),
        round(b),
        Math.round(Math.atan2(dz, dx) * 10000) / 10000,
        round(width),
        name,
        kind,
      ]
      best = d
    }
    if (!slot || (strict && !nearby(slot[0], slot[1]))) continue
    const occupied = ([a, b, , w, n]) => {
      const distance = Math.hypot(a - slot[0], b - slot[1])
      return (
        distance < (w + slot[3]) / 2 + 0.18 ||
        (strict && distance < 25 && n.toLowerCase() === name.toLowerCase())
      )
    }
    if (!prior.some(occupied) && !signs.some(occupied)) signs.push(slot)
  }
  // Group the fitted walls by NYC tax block and the street they actually
  // face (a corner shop may have its postal address on the cross street).
  const shops = signs.map((sign) => {
    const [x, z, angle] = sign,
      dx = Math.cos(angle),
      dz = Math.sin(angle)
    // MVT sometimes merges multiple buildings of equal height. Prefer
    // the unique footprint immediately behind this door, not the whole ring.
    const inward = [1.5, 3, 5]
      .map((d) => recordAt(cells, { x: x - d * dz, z: z + d * dx }))
      .find((r) => r?.bin)
    // Preserve earlier walks' fallback IDs; for new areas insist that the
    // exact sign has an unambiguous building behind it.
    let owner = inward?.bin
    if (!owner && !strict)
      owner = walls.find(
        (w) =>
          w.dx * dx + w.dz * dz > 0.999 &&
          Math.abs((x - w.x) * dz - (z - w.z) * dx) < 0.1 &&
          Math.hypot(x - w.x, z - w.z) + Math.hypot(x - w.x - w.dx * w.len, z - w.z - w.dz * w.len) <
            w.len + 0.1,
      )?.bin
    const [bin, bbl, , , , address] = buildings.get(owner) || []
    let street,
      distance = 36
    for (const r of names) {
      const dot = dx * r.u + dz * r.v
      if (Math.abs(dot) < 0.85 * Math.hypot(r.u, r.v)) continue
      const t = clamp(((x - r.x) * dx + (z - r.z) * dz) / dot, 0, 1)
      const u = r.x + t * r.u - x,
        v = r.z + t * r.v - z
      if (u * dz - v * dx > 0 && Math.hypot(u, v) < distance) {
        street = r.name
        distance = Math.hypot(u, v)
      }
    }
    return { sign, bin, address, block: bbl ? String(Math.floor(bbl / 10000)) : undefined, street }
  })
  return { shops, ground, roads }
}
function save(key, shops) {
  mkdirSync(`city/${key}`, { recursive: true })
  writeFileSync(
    `city/${key}/frontages.json`,
    '[\n' + shops.map((s) => '  ' + JSON.stringify(s)).join(',\n') + '\n]\n',
  )
}
async function walk(key, [lon, lat]) {
  const center = project(lon, lat)
  const nearby = (x, z) => Math.hypot(x - center.x, z - center.z) < radius
  const tiles = []
  for (let i = Math.floor((center.x - radius) / TILE); i <= Math.floor((center.x + radius) / TILE); i++)
    for (
      let j = Math.floor((center.z - radius) / TILE);
      j <= Math.floor((center.z + radius) / TILE);
      j++
    )
      tiles.push([i, j])
  const { shops, ground, roads } = fit(key, nearby, tiles)
  save(key, shops)
  const plants = []
  const streets = []
  for (let k = 0; k < roads.length; k += 6) {
    const [x, z, a, b, w] = roads.slice(k, k + 5)
    streets.push({ x, z, u: a - x, v: b - z, w })
  }
  const el = project(-73.927507, 40.692604)
  for (const row of await trees(key, lon, lat)) {
    let { x, z } = project(...row.location.coordinates)
    x = round(x)
    z = round(z)
    if (!nearby(x, z) || plants.some(([a, b]) => (a - x) ** 2 + (b - z) ** 2 < 6.25)) continue
    const h = ground(x, z)
    if (h > -0.6 || (key === 'broadway' && Math.abs((x - el.x) * 0.6 - (z - el.z) * 0.8) < 11.5))
      continue
    if (key === 'village' && (Math.hypot(x - 545, z + 1878) < 17 || Math.hypot(x - 574, z + 1924) < 12))
      continue
    let curb = Infinity
    for (const { x: a, z: b, u, v, w } of streets) {
      const t = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v), 0, 1)
      curb = Math.min(curb, Math.hypot(x - a - t * u, z - b - t * v) - w)
    }
    if (curb < 0.6) continue
    plants.push([x, z, round(h), Math.round(clamp(4 + Math.sqrt(Number(row.dbh) || 5) * 2.25, 6, 21))])
  }
  console.log(key, shops.length, plants.length)
  output[key] = { x: round(center.x), z: round(center.z), radius, plants }
}

// Keep the original village disk and hand-modeled fronts (Grand Central,
// NYSE) clear even when an adjacent POI snaps across a boundary.
function available(x, z) {
  return (
    manhattan(x, z) &&
    !villageDisk(x, z) &&
    Math.hypot(x - 2220.88, z + 4263.44) > 70 &&
    Math.hypot(x + 601.725, z - 793.625) > 25
  )
}

// Derive z14 coverage from the survey, including cells with just a sliver
// inside the boundary. A missing source tile should fail the refresh.
function districtTiles() {
  const perTile = TILE / side
  const tiles = new Set()
  for (const key of Object.values(districtCells).flat()) {
    const [i, j] = key.split(',').map(Number)
    const x = ORIGIN[0] + Math.floor(i / perTile)
    const y = ORIGIN[1] + Math.floor(j / perTile)
    tiles.add(`${x},${y}`)
  }
  return [...tiles].sort()
}

function frontages() {
  // Reserve all prior slots, even hidden ones so a review can be reverted.
  // Never use a survey's own output to generate its next pass.
  const earlier = ['village', 'ues', 'uws', 'harlem']
  if (expand) earlier.push('broadway', 'midtown', 'downtown')
  const occupied = earlier.flatMap((area) =>
    JSON.parse(readFileSync(`city/${area}/frontages.json`)).map((s) => s.sign),
  )
  const key = expand ? 'districts' : 'manhattan'
  const nearby = expand ? districtAt : available
  const owner = expand ? districtAt : manhattan
  const districts = expand ? { bushwick: [], ridgewood: [], harlem: [] } : { midtown: [], downtown: [] }
  for (const tile of expand ? districtTiles() : bundled) {
    const [x, y] = tile.split(',').map(Number)
    if (!expand && (x < 4823 || x > 4826 || y < 6156 || y > 6160)) continue
    const i = x - ORIGIN[0],
      j = y - ORIGIN[1]
    // Allow for the POI's search radius and duplicate-name check at seams.
    const prior = occupied.filter(
      ([a, b]) =>
        a > i * TILE - 40 && a < (i + 1) * TILE + 40 && b > j * TILE - 40 && b < (j + 1) * TILE + 40,
    )
    const { shops } = fit(key, nearby, [[i, j]], prior)
    for (const shop of shops) {
      const { sign, bin, block, street } = shop
      const area = owner(...sign)
      const borough = area === 'bushwick' ? 3 : area === 'ridgewood' ? 4 : 1
      if (
        !validBin(bin) ||
        Math.floor(bin / 1000000) !== borough ||
        [1016278, 1035381, 1078981].includes(bin) || // Flatiron, Grand Central, NYSE
        !/^\d{6}$/.test(block) ||
        Number(block[0]) !== borough ||
        !street
      )
        continue
      districts[area].push(shop)
      occupied.push(sign)
    }
  }
  for (const [area, shops] of Object.entries(districts)) {
    const directory = area === 'harlem' ? 'harlem-north' : area
    save(directory, shops)
    console.log(directory, shops.length, 'frontages')
  }
}

if (expand || process.argv[2] === '--manhattan') frontages()
else {
  for (const [key, coordinates] of Object.entries(places)) await walk(key, coordinates)
  const uptownShops = []
  for (const tile of bundled) {
    const [x, y] = tile.split(',').map(Number)
    if (x < 4824 || x > 4827 || y < 6153 || y > 6157) continue
    const prior = uptownShops.map((s) => s.sign)
    const { shops } = fit('uptown', uptown, [[x - ORIGIN[0], y - ORIGIN[1]]], prior)
    uptownShops.push(...shops.filter((s) => s.block?.startsWith('1')))
  }
  for (const [area, shops] of Map.groupBy(uptownShops, (s) => neighborhood(...s.sign))) save(area, shops)
  console.log('Uptown total', uptownShops.length)
  writeFileSync('src/neighborhoods.json', JSON.stringify(output) + '\n')
}
