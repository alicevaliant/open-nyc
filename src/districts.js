import { TILE } from './geo.js'

// Keep every footprint contiguous, including disconnected sections of a BIN.
// Reorder the index once in the worker, not the vertices or the registry.
// Draw intervals follow a 4x4 Morton grid so adjacent cells often coalesce.
export function partition(batch, x0, z0) {
  const { index, buildings, position } = batch
  if (buildings.length >= 5 * 48) {
    const cells = Array.from({ length: 16 }, () => [])
    function spread(d) {
      const k = Math.max(0, Math.min(3, Math.floor((4 * d) / TILE)))
      return (k & 1) | ((k & 2) << 1)
    }
    const sorted = new index.constructor(index.length)
    let cursor = 0,
      last = 0
    function copy(start, end) {
      for (let k = start; k < end; k++) sorted[cursor++] = index[k]
    }
    for (let i = 0; i < buildings.length; i += 5) {
      // Unregistered triangles (roads, ground, water) remain one prefix.
      copy(last, buildings[i + 2])
      last = buildings[i + 3]
      const cell = spread(buildings[i] - x0) | (spread(buildings[i + 1] - z0) << 1)
      cells[cell].push(i)
    }
    copy(last, index.length)
    const ranges = [cursor]
    for (const cell of cells) {
      if (!cell.length) continue
      for (const i of cell) {
        const start = cursor
        copy(buildings[i + 2], buildings[i + 3])
        buildings[i + 2] = start
        buildings[i + 3] = cursor
      }
      ranges.push(cursor)
    }
    batch.ranges = new Uint32Array(ranges)
    batch.index = sorted
  }
  // 65535 is reserved for primitive restart in WebGL 2.
  if (position.length / 3 <= 65535) batch.index = new Uint16Array(batch.index)
}
