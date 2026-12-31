import { TILE } from './geo.js'

// Keep every footprint contiguous, including disconnected sections of a BIN.
// Reorder the index once in the worker, not the vertices or the registry.
// Draw intervals follow a 16x16 Morton grid so adjacent cells often coalesce.
export function partition(batch, x0, z0) {
  const { index, buildings, position } = batch
  if (buildings.length >= 5 * 48 || index.length >= 3 * 256) {
    const cells = Array.from({ length: 256 }, () => [])
    function spread(d) {
      const k = Math.max(0, Math.min(15, Math.floor((16 * d) / TILE)))
      return (k & 1) | ((k & 2) << 1) | ((k & 4) << 2) | ((k & 8) << 3)
    }
    const sorted = new index.constructor(index.length)
    let cursor = 0,
      last = 0
    function copy(start, end) {
      for (let k = start; k < end; k++) sorted[cursor++] = index[k]
    }
    // Keep the unregistered surface prefix separate so collision and wall
    // picking can distinguish ground from buildings. Sort by the first vertex;
    // the visibility test uses the bounds of all three, even across cells.
    const surfaces = Array.from({ length: 256 }, () => [])
    function ground(end) {
      for (let j = last; j < end; j += 3) {
        const v = index[j] * 3
        surfaces[spread(position[v] - x0) | (spread(position[v + 2] - z0) << 1)].push(j)
      }
    }
    for (let i = 0; i < buildings.length; i += 5) {
      ground(buildings[i + 2])
      last = buildings[i + 3]
      const cell = spread(buildings[i] - x0) | (spread(buildings[i + 1] - z0) << 1)
      cells[cell].push(i)
    }
    ground(index.length)
    const ranges = [0]
    for (const cell of surfaces) {
      if (!cell.length) continue
      for (const offset of cell) copy(offset, offset + 3)
      ranges.push(cursor)
    }
    batch.surfaceEnd = cursor
    // A single detailed building can outweigh the rest of its cell. Give it
    // its own visibility bounds, preserving triangle order and all BIN slots.
    function boundary() {
      if (ranges.at(-1) !== cursor) ranges.push(cursor)
    }
    for (const cell of cells) {
      if (!cell.length) continue
      for (const i of cell) {
        const dense = buildings[i + 3] - buildings[i + 2] >= 3 * 512
        if (dense) boundary()
        const start = cursor
        copy(buildings[i + 2], buildings[i + 3])
        buildings[i + 2] = start
        buildings[i + 3] = cursor
        if (dense) boundary()
      }
      boundary()
    }
    batch.ranges = new Uint32Array(ranges)
    batch.index = sorted
  }
  // 65535 is reserved for primitive restart in WebGL 2.
  if (position.length / 3 <= 65535) batch.index = new Uint16Array(batch.index)
}
