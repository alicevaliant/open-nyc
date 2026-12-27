import keys from './canopy-tiles.json' with { type: 'json' }
import { loadBytes } from './data.js'
import { ORIGIN, TILE } from './geo.js'
const tiles = new Set(keys)
export function surveyed(x, z) {
  return tiles.has(`${ORIGIN[0] + Math.floor(x / TILE)},${ORIGIN[1] + Math.floor(z / TILE)}`)
}
export async function tileTrees(base, key) {
  if (!tiles.has(key)) return null
  try {
    const bytes = await loadBytes(new URL(`records/canopy/${key.replace(',', '-')}.gz`, base))
    return JSON.parse(new TextDecoder().decode(bytes))
  } catch (error) {
    console.warn('Street canopy unavailable', key, error)
    return null
  }
}
