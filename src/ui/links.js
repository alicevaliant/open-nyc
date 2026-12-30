import { fitted as storefronts } from '../storefronts.js'
import { tours } from '../flyby.js'
import { places, unlisted, constrain } from '../geo.js'
import { neighborhood } from '../neighborhoods.js'
import { property } from '../park-directory.js'
import { rideLink } from '../ride.js'

export function linkedPlace(hash, localOnly) {
  if (hash.startsWith('#tour=')) return tours.find((t) => t.tour === hash.slice(6))
  const shop = storefronts.find((s) => s.hash === hash)
  if (shop) return shop.stop
  if (!localOnly && hash.startsWith('#area=')) return neighborhood(hash.slice(6))
  if (!localOnly && hash.startsWith('#park=')) return property(hash.slice(6))
  // A shop link carries just the fitted wall frame, never contributor text.
  const match =
    /^#walk=shop:(-?\d{1,5}(?:\.\d{1,2})?),(-?\d{1,5}(?:\.\d{1,2})?),(-?\d(?:\.\d{1,4})?)$/.exec(
      hash,
    )
  if (match) {
    const [x, z, angle] = match.slice(1).map(Number)
    const yaw = angle + Math.PI,
      dx = Math.sin(yaw),
      dz = -Math.cos(yaw)
    const entry = constrain({ x: x - 5.6 * dx, z: z - 5.6 * dz, y: 1, yaw, pitch: -0.12 })
    return {
      walk: 'shop',
      x: entry.x,
      z: entry.z,
      streetView: { yaw, pitch: -0.12, entry: true, shop: true },
      view: { ...entry, y: 18, pitch: 1.1 },
    }
  }
  return [...places, ...unlisted].find(
    (l) =>
      (l.walk && hash === `#walk=${l.walk}`) ||
      (l.slug && hash === `#place=${l.slug}`),
  )
}

export function placeLink(place) {
  if (place.tour) return '#tour=' + place.tour
  if (place.walk) return '#walk=' + place.walk
  if (place.slug) return '#place=' + place.slug
  return place.id && (place.polygons ? '#area=' : '#park=') + place.id
}

export function mapLink(hash) {
  return /^#map=(streets|1898|1924|1951|1996|2024)$/.exec(hash)?.[1]
}

export function subwayLink(hash) {
  const trip = rideLink(hash)
  if (trip) return trip
  const cutaway = /^#subway=([A-Z0-9]+|union-square)$/.exec(hash)
  if (cutaway) return { id: cutaway[1], platform: false }
  const platform = /^#platform=([A-Z0-9]+)$/.exec(hash)
  if (platform) return { id: platform[1], platform: true }
}
