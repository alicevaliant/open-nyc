import { canonicalRoute, routesFor } from './metro-routes.js'

const boroughs = {
  M: 'Manhattan',
  Bx: 'Bronx',
  Bk: 'Brooklyn',
  Q: 'Queens',
  SI: 'Staten Island',
}

export function boroughName(code) {
  return boroughs[code] ?? code ?? ''
}

export function structureLabel(structure) {
  return structure === 'Subway' ? 'Underground' : structure || 'Structure unknown'
}

export function normalizeText(value) {
  return String(value ?? '')
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

// MTA names use “14 St” and “Times Sq”; allow the unabbreviated spellings too.
export function stationQuery(text) {
  return text
    .replace(/(\d+)(?:st|nd|rd|th)\b/gi, '$1')
    .replace(/\bsquare\b/gi, 'sq')
    .replace(/\bstreet\b/gi, 'st')
    .replace(/\bavenue\b/gi, 'av')
    .replace(/\bboulevard\b/gi, 'blvd')
}

export function stationRoutes(station) {
  return routesFor(station.routes ?? '')
}

export function servesAnyRoute(station, routes) {
  if (!routes?.length) return true
  const selected = new Set(routes.map(canonicalRoute).filter(Boolean))
  return stationRoutes(station).some((route) => selected.has(canonicalRoute(route)))
}

function rankStation(station, tokens, query) {
  if (!tokens.length) return 0
  const name = normalizeText(station.name)
  const id = normalizeText(station.id)
  if (name === query || id === query) return 0
  if (name.startsWith(query)) return 1
  if (tokens.every((token) => name.split(' ').some((word) => word.startsWith(token)))) return 2
  if (tokens.every((token) => name.includes(token))) return 3
  return 4
}

export function filterStations(stations, { query = '', routes = [] } = {}) {
  const selected = [...new Set(routes.map(canonicalRoute).filter(Boolean))]
  const normalized = normalizeText(stationQuery(query))
  const tokens = normalized ? normalized.split(' ') : []
  const ranked = []
  for (const station of stations) {
    if (!servesAnyRoute(station, selected)) continue
    const haystack = [
      normalizeText(station.name),
      normalizeText(station.id),
      ...stationRoutes(station).map(normalizeText),
      normalizeText(boroughName(station.borough)),
      normalizeText(station.borough),
      normalizeText(structureLabel(station.structure)),
    ].join(' ')
    if (tokens.some((token) => !haystack.includes(token))) continue
    ranked.push({ station, rank: rankStation(station, tokens, normalized) })
  }
  ranked.sort(
    (a, b) =>
      a.rank - b.rank ||
      a.station.name.localeCompare(b.station.name) ||
      a.station.id.localeCompare(b.station.id),
  )
  return ranked.map((entry) => entry.station)
}

export function finderResults(stations, { query = '', routes = [], selectedId = '', limit = 40 } = {}) {
  const matched = filterStations(stations, { query, routes })
  // The active cutaway stays in the header even if the query excludes it.
  return {
    rows: matched.slice(0, limit),
    total: matched.length,
    truncated: matched.length > limit,
    mismatch: !!selectedId && !matched.some((s) => s.id === selectedId),
  }
}

export function routeCounts(stations) {
  const counts = {}
  for (const station of stations)
    for (const route of stationRoutes(station)) counts[route] = (counts[route] ?? 0) + 1
  return counts
}

export function toggleRoute(routes, route) {
  const key = canonicalRoute(route)
  const next = new Set(routes.map(canonicalRoute).filter(Boolean))
  if (!key) return [...next].sort((a, b) => a.localeCompare(b))
  if (next.has(key)) next.delete(key)
  else next.add(key)
  return [...next].sort((a, b) => a.localeCompare(b))
}

export function stationInfo(station) {
  const routes = stationRoutes(station)
  const structure = structureLabel(station.structure)
  const borough = boroughName(station.borough)
  const entrances = station.entries?.length ?? 0
  const islands = station.islands ?? 1
  const parts = [structure, borough, `${entrances} mapped entrance${entrances === 1 ? '' : 's'}`]
  if (islands > 1) parts.push(`${islands} island platforms`)
  return {
    id: station.id,
    name: station.name,
    routes,
    structure,
    borough,
    entrances,
    islands,
    summary: parts.join(' · '),
  }
}
