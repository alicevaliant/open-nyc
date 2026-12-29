import { places, unlisted } from './geo.js'

// Keep the fitted signs in the cell data for trim clearance and light spill.
// Only the storefront renderer skips the slots now occupied by modeled façades.
const fronts = [
  ['henrietta', 'Bar', -223.47, -1904.77, -1.4527, 'Hudson Street'],
  ['gingers', 'Bar', 1652.01, 4742.16, -1.0427, '5th Avenue'],
  ['stonewall', 'Bar', 147.75, -2206.96, 2.9765, 'Christopher Street'],
  ['cubbyhole', 'Bar', 13.81, -2635.07, 3.009, 'West 12th Street'],
  ['circo', 'Pastry shop', 6798.01, 1384.29, 0.666, 'Knickerbocker Avenue'],
  ['lemon', 'Produce', 7071.67, 1589.93, 0.6327, 'Knickerbocker Avenue'],
  ['nonna', 'Florist · historical', 8973.4, 665.34, -2.0702, 'Fresh Pond Road'],
  ['valentino', 'Market', 8995.53, 786.79, 1.1441, 'Fresh Pond Road'],

  ['reggio', 'Coffeehouse', 301.67, -1820.48, 2.1588, 'MacDougal Street'],
  // The older fitted slot here was named Cafe Fred on the return wall.
  ['strand', 'Bookstore', 1097.24, -2142.5, -2.6224, 'Broadway'],
  ['generation', 'Record store', 398.98, -1661.75, -0.9936, 'Thompson Street'],
  ['bens', 'Pizzeria', 306.75, -1828.1, 2.1588, 'MacDougal Street'],
  ['mamouns', 'Falafel', 295.47, -1811.18, 2.1588, 'MacDougal Street'],
  ['kolache', 'Bakery', 7063.94, 643.76, 2.2296],
  ['toms', 'Diner'],
]
export const fitted = fronts.map(([walk, type, x, z, angle, street]) => ({
  stop: [...places, ...unlisted].find((p) => p.walk === walk),
  type,
  x,
  z,
  street,
  hash: x == null ? null : `#walk=shop:${x},${z},${angle}`,
}))
export const storefronts = fitted.filter((s) => places.includes(s.stop))
export function genericSign([x, z]) {
  return !fitted.some((s) => s.x === x && s.z === z)
}
