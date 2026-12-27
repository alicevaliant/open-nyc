import { bowWalk } from './park-landmarks.js'
import { parkIndex } from './relief.js'
import { indexSurface } from './surfaces.js'

// Build collision indices on the first walk, not on a flyover. An arcade
// can have a second floor: the approach height selects which one to sample.
export function parkWalk({ ground, surface }, batches) {
  const bridge = bowWalk(ground)
  const layers = batches.map(({ position, walkIndex, topIndex }) => {
    // Keep distant wall sectors out of both collision setup and queries.
    let west = Infinity,
      east = -Infinity,
      north = Infinity,
      south = -Infinity
    for (const index of walkIndex) {
      const x = position[index * 3],
        z = position[index * 3 + 2]
      west = Math.min(west, x)
      east = Math.max(east, x)
      north = Math.min(north, z)
      south = Math.max(south, z)
    }
    let floor, upper
    return (x, z, h, previous) => {
      if (!topIndex && (x < west || x > east || z < north || z > south)) return h
      floor ??= indexSurface(position, walkIndex)
      h = floor(x, z, h)
      if (topIndex && previous > 19.5) {
        upper ??= indexSurface(position, topIndex)
        h = upper(x, z, h)
      }
      return h
    }
  })
  return (x, z, h, previous) => {
    const i = parkIndex(x, z)
    if (i < 0 || !surface[i]) return h
    const terrain = ground(x, z)
    h = bridge(x, z, h)
    for (const layer of layers) h = layer(x, z, h, previous)
    if (surface[i] === 5 && h <= terrain + 0.01) return null
    return h
  }
}
