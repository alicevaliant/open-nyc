// MTA station metadata lists daytime routes. GTFS shapes also include express
// variants and three distinct shuttles. Group only for display, not routing.
const variants = { '6X': '6', '7X': '7', FX: 'F', GS: 'S', FS: 'S', H: 'S' }
export const canonicalRoute = (route) => variants[route] ?? route

const families = [
  ['123', '#c92836'],
  ['456', '#007a47'],
  ['7', '#a72b99'],
  ['ACE', '#0057a8'],
  ['BDFM', '#ff7626'],
  ['G', '#72bf44'],
  ['JZ', '#875000'],
  ['L', '#a7a9ac'],
  ['NQRW', '#fccc0a'],
  ['S', '#616569'],
]
const colors = new Map(families.flatMap(([group, color]) => [...group].map((r) => [r, color])))
export const routeColor = (route) => colors.get(canonicalRoute(route)) ?? '#374856'
export const routeInk = (route) => ('BDFMGLNQRW'.includes(canonicalRoute(route)) ? '#111111' : '#ffffff')

export function routesFor(routes) {
  return [...new Set(routes.split(/\s+/).filter(Boolean).map(canonicalRoute))]
}

export function allRoutes(network) {
  const routes = new Set(network.segments.map(([route]) => canonicalRoute(route)))
  return [...routes].sort((a, b) => a.localeCompare(b))
}
