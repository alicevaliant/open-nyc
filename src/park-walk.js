import { bowWalk } from './park-landmarks.js'
import { parkIndex } from './relief.js'
import { indexSurface } from './surfaces.js'

// Build collision indices on the first walk, not on a flyover. An arcade
// can have a second floor: the approach height selects which one to sample.
export function parkWalk({ ground, surface }, batches) {
  const bridge = bowWalk(ground)
  const layers = batches.map(({ position, walkIndex, topIndex }) => {
    let floor, upper
    return (x, z, h, previous) => {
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
