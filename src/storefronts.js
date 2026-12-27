import { places } from './geo.js'

// Keep the fitted signs in the cell data for trim clearance and light spill.
// Only the storefront renderer skips the slots now occupied by modeled façades.
const fronts = [
  ['reggio', 'Coffeehouse', 301.67, -1820.48, 2.1588, 'MacDougal Street'],
  ['generation', 'Record store', 398.98, -1661.75, -0.9936, 'Thompson Street'],
  ['bens', 'Pizzeria', 306.75, -1828.1, 2.1588, 'MacDougal Street'],
  ['mamouns', 'Falafel', 295.47, -1811.18, 2.1588, 'MacDougal Street'],
  ['kolache', 'Bakery', 7063.94, 643.76, 2.2296],
  ['wonderville', 'Arcade bar'],
  ['toms', 'Diner'],
]
export const storefronts = fronts.map(([walk, type, x, z, angle, street]) => ({
  stop: places.find((p) => p.walk === walk),
  type,
  x,
  z,
  street,
  hash: x == null ? null : `#walk=shop:${x},${z},${angle}`,
}))
export function genericSign([x, z]) {
  return !storefronts.some((s) => s.x === x && s.z === z)
}
