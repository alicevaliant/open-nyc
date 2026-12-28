import { allRoutes, routesFor, routeColor, routeInk } from './metro-routes.js'
import { prepareLines, lineLayer } from './plan-lines.js'
import { boroughName, stationQuery } from './station-finder.js'
import { searchMap } from './plan-data.js'

export function subwayData(network) {
  const rows = Object.entries(network.stations).map(([id, [name, lon, lat, , routes, borough]]) => ({
    id,
    kind: 'subway',
    name,
    label: name + ' · ' + routes,
    point: [lat, lon],
    routes: routesFor(routes),
    borough: boroughName(borough),
  }))
  return { network, rows, routes: allRoutes(network) }
}

// Keep civic and exact place matches ahead of alternate stop-name spellings.
export function searchPlaces(rows, query, center) {
  const matches = searchMap(rows, query, center)
  const alias = stationQuery(query)
  if (matches.length === 6 || alias === query) return matches
  const stops = rows.filter((s) => s.kind === 'subway' && !matches.includes(s))
  return matches.concat(searchMap(stops, alias, center)).slice(0, 6)
}

// Resolve crowded complexes by distance to the tap, not the last dot painted.
export function stationAt(rows, map, tap) {
  let nearest,
    radius = map.getZoom() < 13 ? 7 : 15
  for (const row of rows) {
    const distance = tap.distanceTo(map.latLngToContainerPoint(row.point))
    if (distance < radius) {
      nearest = row
      radius = distance
    }
  }
  return nearest
}

export function subwayLayer(L, entry, focus, zoom) {
  // Network search is always available, but don't build lines until checked.
  entry.geometry ??= prepareLines(entry.network)
  entry.shown = focus ? entry.rows.filter((s) => s.routes.includes(focus)) : entry.rows
  entry.markers = L.layerGroup(
    entry.shown.map((s) =>
      L.circleMarker(s.point, {
        radius: 4,
        color: '#162434',
        weight: 1.8,
        fillColor: '#ffffff',
        fillOpacity: 1,
      }),
    ),
  )
  entry.lines = lineLayer(L, entry.geometry, focus, zoom)
  return L.layerGroup([entry.lines.group, entry.markers])
}

export function badge(route, tag = 'span') {
  const b = document.createElement(tag)
  b.className = 'plan-badge'
  b.textContent = route || 'All'
  if (route) {
    b.style.backgroundColor = routeColor(route)
    b.style.color = routeInk(route)
  }
  return b
}
