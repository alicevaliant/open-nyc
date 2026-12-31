// Rebuild the local finder index after refreshing its sources:
//   node scripts/names.js <osm.tsv> <restaurants.csv>
// OSM: Overpass, named shops, amenities, offices and sights in NYC (ODbL 1.0). See scripts/names.overpassql.
// Restaurants: NYC Open Data 43nn-pn8j, one row per kitchen. Only those the map does not have.
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs'
import { gunzipSync, gzipSync } from 'node:zlib'
import { sources, catalog, reviewed } from './frontages.js'
import { project } from '../src/geo.js'
import { streetName } from '../src/address.js'
import { areas } from '../src/neighborhoods.js'
import { genericSign } from '../src/storefronts.js'
import { decode } from '../src/tiles.js'
import { streetNames } from '../src/wayfinding.js'
import { plain } from '../src/names/words.js'

const [, , osmFile, foodFile] = process.argv
if (!osmFile || !foodFile) throw Error('Usage: node scripts/names.js <osm.tsv> <restaurants.csv>')
const near = (a, b, r) => Math.abs(a.x - b.x) < r && Math.abs(a.z - b.z) < r && Math.hypot(a.x - b.x, a.z - b.z) < r

// ---- which neighbourhood a point is in
const boxes = areas.map((a, id) => {
  const rings = a.polygons.flat().map((r) => (Array.isArray(r[0]) ? r.flat() : r))
  let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity
  for (const ring of rings)
    for (let i = 0; i < ring.length; i += 2) {
      l = Math.min(l, ring[i]); r = Math.max(r, ring[i]); t = Math.min(t, ring[i + 1]); b = Math.max(b, ring[i + 1])
    }
  return { id, rings, l, t, r, b }
})
function areaOf({ x, z }) {
  for (const a of boxes) {
    if (x < a.l || x > a.r || z < a.t || z > a.b) continue
    let odd = false
    for (const g of a.rings)
      for (let i = 0, j = g.length - 2; i < g.length; j = i, i += 2)
        if (g[i + 1] > z !== g[j + 1] > z && x < g[i] + ((g[j] - g[i]) * (z - g[i + 1])) / (g[j + 1] - g[i + 1])) odd = !odd
    if (odd) return a.id
  }
  return -1
}

// ---- a grid to look neighbours up in
const cell = 100
function grid() {
  const m = new Map()
  const at = (x, z) => `${Math.floor(x / cell)},${Math.floor(z / cell)}`
  return {
    add(o) {
      const k = at(o.x, o.z)
      if (!m.has(k)) m.set(k, [])
      m.get(k).push(o)
    },
    *around(o) {
      for (const dx of [-cell, 0, cell]) for (const dz of [-cell, 0, cell]) yield* m.get(at(o.x + dx, o.z + dz)) ?? []
    },
  }
}

const words = { fast_food: 'fast food', ice_cream: 'ice cream', place_of_worship: 'worship', fire_station: 'firehouse', arts_centre: 'arts', community_centre: 'community center', social_facility: 'services', fitness_centre: 'gym', sports_centre: 'gym', hairdresser: 'hair', beauty: 'beauty', convenience: 'deli', clothes: 'clothing', clothing_store: 'clothing', alcohol: 'liquor', alcohol_shop: 'liquor', dry_cleaning: 'cleaners', car_repair: 'car repair', mobile_phone: 'phones', variety_store: 'variety', estate_agent: 'realty', doctors: 'doctor', theatre: 'theater', lodging: 'hotel', beer: 'bar', pub: 'bar', yes: 'shop', company: 'office' }
const word = (k) => words[k] ?? k.replaceAll('_', ' ')
const faiths = { christian: 'church', jewish: 'synagogue', muslim: 'mosque', hindu: 'temple', buddhist: 'temple', sikh: 'temple', taoist: 'temple' }

// ---- shops we draw: exact wall, exact facing
const all = [], here = grid()
const areasIn = sources('.'), signs = catalog(areasIn).signs, drawn = new Map(reviewed('.').signs.map((s) => [s[0] + ',' + s[1], s]))
for (const { sign: [x, z, angle], shop } of signs) {
  const now = drawn.get(x + ',' + z)
  if (!now || !genericSign([x, z])) continue
  const o = { name: now[4], key: plain(now[4]), kind: word(now[5] ?? 'shop'), x, z, angle, number: '', street: '', lot: shop.address }
  all.push(o)
  here.add(o)
}
const streetOf = new Map()
for (const { shops } of areasIn) for (const { sign, street } of shops) streetOf.set(sign[0] + ',' + sign[1], street)
for (const o of all) {
  o.street = streetOf.get(o.x + ',' + o.z) ?? ''
  // A corner building is numbered on one street and has shops on two.
  const [, n, rest] = /^(\d+[A-Z]?(?:-\d+)?)\s+(.*)$/.exec(o.lot ?? '') ?? []
  if (n && plain(rest) === plain(o.street)) o.number = n
}
const n0 = all.length

// ---- the rest of the map
let merged = 0, twice = 0
for (const line of readFileSync(osmFile, 'utf8').split(/\r?\n/)) {
  const c = line.split('\t')
  if (c.length < 14 || !c[4].trim()) continue
  const at = project(Number(c[3]), Number(c[2])), key = plain(c[4])
  if (!key) continue
  const kind = c.slice(5, 12).find(Boolean) ?? 'club'
  const [number, street] = [c[12], c[13]]
  let found
  for (const o of here.around(at)) if (o.key === key && near(o, at, o.angle == null ? 25 : 70)) { found = o; break }
  if (found) {
    found.angle == null ? twice++ : merged++
    if (street && number) { found.street = street; found.number = number }
    else if (street && !found.street) found.street = street
    continue
  }
  const o = { name: c[4].trim().replace(/\s+/g, ' '), key, kind: faiths[kind === 'place_of_worship' && c[14]] ?? word(kind), ...at, number, street }
  all.push(o)
  here.add(o)
}
const n1 = all.length

// ---- kitchens the map has not caught up with
const small = new Set(['of', 'the', 'and', 'a', 'on', 'in', 'at', 'by', 'de', 'la', 'el', 'y'])
const title = (s) => s.toLowerCase().replace(/[a-z0-9’'&.]+/g, (w, i) => (i && small.has(w) ? w : /^[^aeiouy0-9]{2,4}$/.test(w) && !/^(mr|mrs|st|dr|ltd|th|nd|rd)$/.test(w) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1)))
function* csv(text) {
  for (const line of text.split(/\r?\n/).slice(1)) {
    if (!line) continue
    const f = [...line.matchAll(/"((?:[^"]|"")*)"(?:,|$)/g)].map((m) => m[1].replaceAll('""', '"'))
    if (f.length >= 7) yield f
  }
}
// "East 45th Street", not "EAST   45 STREET"; "2nd Avenue", not "SECOND AVENUE".
const ordinal = { First: '1st', Second: '2nd', Third: '3rd', Fourth: '4th', Fifth: '5th', Sixth: '6th', Seventh: '7th', Eighth: '8th', Ninth: '9th', Tenth: '10th', Eleventh: '11th', Twelfth: '12th' }
const signed = (s) =>
  (streetName('- ' + s.replace(/\s+/g, ' ').trim()) ?? '')
    .slice(2)
    .replace(/\b(First|Second|Third|Fourth|Fifth|Sixth|Seventh|Eighth|Ninth|Tenth|Eleventh|Twelfth)(?= (?:Avenue|Street)\b)/, (w) => ordinal[w])
const alike = (a, b) => {
  if (a === b) return true
  const A = a.split(' '), B = b.split(' ')
  const [s, l] = A.length < B.length ? [A, B] : [B, A]
  const joined = l.join('')
  return s.filter((w) => l.includes(w) || (w.length > 4 && joined.includes(w))).length >= Math.max(1, 0.6 * s.length)
}
let known = 0, nowhere = 0
for (const [, dba, building, street, , lat, lon] of csv(readFileSync(foodFile, 'utf8'))) {
  if (!Number(lat) || !dba) { nowhere++; continue }
  const at = project(Number(lon), Number(lat)), key = plain(dba)
  let found = false
  for (const o of here.around(at)) if (near(o, at, 75) && alike(o.key, key)) { found = true; break }
  if (found) { known++; continue }
  const o = { name: title(dba.replace(/\s+/g, ' ').trim()), key, kind: 'restaurant', ...at, number: building, street: signed(street) }
  all.push(o)
  here.add(o)
}

// ---- crossings, from the street names on the bundled map
const crossings = [], met = new Map()
for (const file of readdirSync('public/harbor')) {
  const m = /^14-(\d+)-(\d+)\.gz$/.exec(file)
  if (!m) continue
  const { names, segments: s } = streetNames(decode(new Uint8Array(gunzipSync(readFileSync('public/harbor/' + file)))), Number(m[1]), Number(m[2]))
  const bins = new Map(), size = 60, seen = new Set()
  for (let i = 0; i < s.length; i += 6) {
    if (s[i + 5] !== 0) continue
    const x0 = Math.floor((Math.min(s[i], s[i + 2]) - 2) / size), x1 = Math.floor((Math.max(s[i], s[i + 2]) + 2) / size)
    const z0 = Math.floor((Math.min(s[i + 1], s[i + 3]) - 2) / size), z1 = Math.floor((Math.max(s[i + 1], s[i + 3]) + 2) / size)
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
      const k = x + ',' + z
      if (!bins.has(k)) bins.set(k, [])
      bins.get(k).push(i)
    }
  }
  for (const list of bins.values())
    for (let p = 0; p < list.length; p++)
      for (let q = 0; q < p; q++) {
        const i = list[p], j = list[q]
        if (s[i + 4] === s[j + 4]) continue
        const pair = i < j ? i + ':' + j : j + ':' + i
        if (seen.has(pair)) continue
        seen.add(pair)
        const ax = s[i], az = s[i + 1], bx = s[i + 2] - ax, bz = s[i + 3] - az, cx = s[j], cz = s[j + 1], dx = s[j + 2] - cx, dz = s[j + 3] - cz
        const det = bx * dz - bz * dx, la = Math.hypot(bx, bz), lb = Math.hypot(dx, dz)
        if (Math.abs(det) < 0.18 * la * lb) continue
        const t = ((cx - ax) * dz - (cz - az) * dx) / det, v = ((cx - ax) * bz - (cz - az) * bx) / det
        if (t < -2 / la || t > 1 + 2 / la || v < -2 / lb || v > 1 + 2 / lb) continue
        const at = { x: ax + bx * t, z: az + bz * t }
        const [a, b] = [names[s[i + 4]], names[s[j + 4]]].sort()
        const id = a + '|' + b
        if (!met.has(id)) met.set(id, [])
        if (met.get(id).some((o) => near(o, at, 60))) continue
        met.get(id).push(at)
        crossings.push({ a, b, ...at })
      }
}

// ---- the subway: one line per station however many platforms it has, at a stair on the street
const net = JSON.parse(gunzipSync(readFileSync('public/subway/network.gz'))), stations = []
for (const [id, [name, lon, lat, , routes]] of Object.entries(net.stations)) {
  const at = project(lon, lat)
  const doors = net.entrances.filter((e) => e[0] === id && String(e[3]).startsWith('Stair')).map((e) => project(e[1], e[2]))
  doors.sort((a, b) => Math.hypot(a.x - at.x, a.z - at.z) - Math.hypot(b.x - at.x, b.z - at.z))
  const same = stations.find((s) => s.name === name && near(s, at, 260))
  if (same) {
    for (const r of routes.split(/\s+/)) if (!same.routes.includes(r)) same.routes.push(r)
    same.door ??= doors[0]
    continue
  }
  stations.push({ id, name, routes: routes.split(/\s+/), ...at, door: doors[0] })
}

// ---- pack: columns, neighbours next to each other, tenths of a metre
const order = (o) => Math.floor(o.z / 400) * 1000 + (Math.floor(o.z / 400) & 1 ? -1 : 1) * Math.floor(o.x / 400)
all.sort((a, b) => order(a) - order(b) || a.x - b.x)
crossings.sort((a, b) => order(a) - order(b) || a.x - b.x)
const table = () => {
  const m = new Map(), list = []
  return { list, id: (v) => (m.has(v) || (m.set(v, list.length), list.push(v)), m.get(v)) }
}
const streets = table(), kinds = table()
streets.id('')
const delta = (list, f) => { let last = 0; return list.map((o) => { const v = Math.round(f(o)), d = v - last; last = v; return d }) }
// A couple of listings have a phone number in the house number field.
const houseNumber = (number) => /^\d{3}[-. ]\d{3}[-. ]\d{4}$/.test(number) ? '' : number
const out = {
  streets: streets.list,
  kinds: kinds.list,
  names: all.map((o) => o.name).join('\n'),
  numbers: all.map((o) => houseNumber(o.number || '')).join('\n'),
  kind: all.map((o) => kinds.id(o.kind)),
  street: all.map((o) => streets.id(o.street || '')),
  area: all.map((o) => areaOf(o) + 1),
  x: delta(all, (o) => o.x * 10),
  z: delta(all, (o) => o.z * 10),
  // Which way the wall faces, in thousandths of a radian. 0: we do not draw a sign for it.
  facing: all.map((o) => (o.angle == null ? 0 : Math.round(o.angle * 1000) + 4000)),
  stations: stations.map((s) => {
    const { x, z } = s.door ?? s
    return [s.name, s.routes.sort().join(' '), areaOf(s) + 1, Math.round(x * 10) / 10, Math.round(z * 10) / 10, s.id]
  }),
  crossings: {
    a: crossings.map((o) => streets.id(o.a)),
    b: crossings.map((o) => streets.id(o.b)),
    area: crossings.map((o) => areaOf(o) + 1),
    x: delta(crossings, (o) => o.x),
    z: delta(crossings, (o) => o.z),
  },
}
mkdirSync('src/names/data', { recursive: true })
const body = JSON.stringify(out), packed = gzipSync(body, { level: 9 })
writeFileSync('src/names/data/names.gz', packed)
console.log({ drawn: n0, matchedToMap: merged, duplicates: twice, fromMap: n1 - n0, restaurantsKnown: known, restaurantsAdded: all.length - n1, withoutPosition: nowhere, places: all.length, crossings: crossings.length, stations: stations.length, streets: streets.list.length, noArea: all.filter((o) => areaOf(o) < 0).length, KB: Math.round(body.length / 1024), gzKB: Math.round(packed.length / 1024) })
