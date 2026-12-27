import { project, rad, clamp, ORIGIN, TILE } from './geo.js'
import { validBin } from './roofs.js'
import { bundled } from './data.js'

export function localRoute(hash) {
  const params = new URLSearchParams(hash.replace(/^#/, ''))
  if (!params.has('lat') && !params.has('lon')) return null
  const decimal = /^-?\d+(?:\.\d+)?$/
  if (['lat', 'lon'].some((k) => params.getAll(k).length !== 1 || !decimal.test(params.get(k))))
    return { error: 'Invalid NYC coordinates' }
  const lat = Number(params.get('lat')),
    lon = Number(params.get('lon'))
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    lat < 40.49 ||
    lat > 40.93 ||
    lon < -74.27 ||
    lon > -73.69
  )
    return { error: 'Invalid NYC coordinates' }
  const { x, z } = project(lon, lat)
  if (!bundled(14, Math.floor(x / TILE) + ORIGIN[0], Math.floor(z / TILE) + ORIGIN[1]))
    return { error: 'Outside the bundled 3D map. Local mode stays offline.' }
  return { lat, lon, x, z, highlight: params.get('highlight') !== '0', address: 'Selected location' }
}

const title = (text) =>
  text
    ?.toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .replace(/\b(\d+)(St|Nd|Rd|Th)\b/g, (s) => s.toLowerCase())
export function streetName(text) {
  return title(text)?.replace(
    / (\d+) (Street|Avenue|Road|Drive|Place|Terrace|Lane|Boulevard)\b/,
    (_, digits, type) => {
      const n = Number(digits)
      const suffix =
        n % 100 >= 11 && n % 100 <= 13 ? 'th' : { 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th'
      return ` ${digits}${suffix} ${type}`
    },
  )
}
export function result(feature) {
  const [lon, lat] = feature.geometry.coordinates
  const { name, borough, neighbourhood, postalcode, addendum } = feature.properties
  const { bin, bbl } = addendum?.pad || {}
  return {
    lon,
    lat,
    ...project(lon, lat),
    address: streetName(name),
    borough,
    neighbourhood,
    postalcode,
    bin: validBin(Number(bin)) ? Number(bin) : 0,
    bbl: Number(bbl) || 0,
    highlight: true,
  }
}
export async function geosearch(text, complete, signal) {
  const query = new URLSearchParams({ text, size: '6' })
  const response = await fetch(
    `https://geosearch.planninglabs.nyc/v2/${complete ? 'search' : 'autocomplete'}?${query}`,
    { signal },
  )
  if (!response.ok) throw Error('GeoSearch unavailable')
  const { features } = await response.json()
  const distinct = new Map()
  for (const f of features) {
    const r = result(f)
    if (r.borough && r.address) distinct.set(r.address + r.borough + r.postalcode, r)
  }
  return Array.from(distinct.values())
}

export async function cityRows(id, select, params, signal) {
  const query = new URLSearchParams({ $select: select, ...params })
  const response = await fetch(`https://data.cityofnewyork.us/resource/${id}.json?${query}`, { signal })
  if (!response.ok) throw Error('NYC records unavailable')
  return response.json()
}
export async function profile(place, signal) {
  const [building, lot] = await Promise.all([
    place.bin
      ? cityRows(
          '5zhs-2jue',
          'name,height_roof,construction_year,bin,the_geom',
          { bin: place.bin },
          signal,
        ).catch(() => [])
      : [],
    place.bbl
      ? cityRows('64uk-42ks', 'numfloors,yearbuilt,numbldgs', { bbl: place.bbl }, signal).catch(() => [])
      : [],
  ])
  const record = building[0],
    parcel = Number(lot[0]?.numbldgs) === 1 ? lot[0] : null
  const floors = Number(parcel?.numfloors) || undefined
  const height = Number(record?.height_roof) * 0.3048
  return {
    ...place,
    name: record?.name,
    record,
    floors,
    height: height > 0 ? height : undefined,
    year: Number(record?.construction_year) || Number(parcel?.yearbuilt) || undefined,
  }
}

// Target a point partway up the structure. Keep it fixed through turn, tilt and zoom.
export function frameAddress(place) {
  const h = clamp(place.height || place.floors * 3.5 || 18, 6, 550)
  const pitch = h > 125 ? 36 * rad : 52 * rad
  const distance = Math.max(178, h * 2.18)
  return orbit(place, 24 * rad, pitch, distance)
}
export function orbit(place, yaw, pitch, distance) {
  pitch = clamp(pitch, 8 * rad, 86 * rad)
  const focus = (place.base || 0) + clamp((place.height || place.floors * 3.5 || 18) * 0.48, 3, 260)
  const rise = Math.sin(pitch)
  distance = clamp(distance, Math.max(30, (15 - focus) / rise), (1550 - focus) / rise)
  return {
    x: place.x - Math.sin(yaw) * distance * Math.cos(pitch),
    z: place.z + Math.cos(yaw) * distance * Math.cos(pitch),
    y: focus + distance * rise,
    yaw,
    pitch,
  }
}
