import { TILE } from './geo.js'

// Keep every footprint contiguous, including disconnected sections of a BIN.
// Reorder the index once in the worker, not the vertices or the registry.
// Draw intervals follow a 16x16 Morton grid so adjacent cells often coalesce.
export function partition(batch, x0, z0) {
  const { index, buildings, position } = batch
  // 65535 is reserved for primitive restart in WebGL 2.
  const narrow = position.length / 3 <= 65535
  if (buildings.length >= 5 * 48 || index.length >= 3 * 256) {
    const cells = Array.from({ length: 256 }, () => [])
    function spread(d) {
      const k = Math.max(0, Math.min(15, Math.floor((16 * d) / TILE)))
      return (k & 1) | ((k & 2) << 1) | ((k & 4) << 2) | ((k & 8) << 3)
    }
    const sorted = narrow ? new Uint16Array(index.length) : new index.constructor(index.length)
    // The packed registry lists disjoint spans in input order. Its gaps
    // (including either end) become a separate prefix for picking and collision.
    let ground = index.length
    for (let i = 0; i < buildings.length; i += 5) {
      ground -= buildings[i + 3] - buildings[i + 2]
      const cell = spread(buildings[i] - x0) | (spread(buildings[i + 1] - z0) << 1)
      cells[cell].push(i)
    }
    const ranges = [0]
    let cursor = 0
    if (ground) {
      // One Morton key per ground triangle. Count by first vertex, then
      // scatter in input order; visibility still bounds all three vertices.
      const keys = new Uint8Array(ground / 3)
      const offsets = new Uint32Array(256)
      let n = 0
      for (let i = 0; i <= buildings.length; i += 5) {
        const start = i ? buildings[i - 2] : 0
        const end = i < buildings.length ? buildings[i + 2] : index.length
        for (let j = start; j < end; j += 3) {
          const v = index[j] * 3
          const cell = spread(position[v] - x0) | (spread(position[v + 2] - z0) << 1)
          keys[n++] = cell
          offsets[cell] += 3
        }
      }
      // Convert index counts into write offsets, skipping empty cells.
      for (let i = 0; i < offsets.length; i++) {
        const length = offsets[i]
        if (!length) continue
        offsets[i] = cursor
        cursor += length
        ranges.push(cursor)
      }
      n = 0
      for (let i = 0; i <= buildings.length; i += 5) {
        const start = i ? buildings[i - 2] : 0
        const end = i < buildings.length ? buildings[i + 2] : index.length
        for (let j = start; j < end; j += 3) {
          const cell = keys[n++]
          const k = offsets[cell]
          sorted[k] = index[j]
          sorted[k + 1] = index[j + 1]
          sorted[k + 2] = index[j + 2]
          offsets[cell] = k + 3
        }
      }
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
        const first = buildings[i + 2]
        const count = buildings[i + 3] - first
        const dense = count >= 3 * 512
        if (dense) boundary()
        // Bulk-copy heavy spans without creating a view for every small lot.
        if (dense && index.subarray) {
          sorted.set(index.subarray(first, first + count), cursor)
        } else {
          for (let j = 0; j < count; j++) sorted[cursor + j] = index[first + j]
        }
        buildings[i + 2] = cursor
        cursor += count
        buildings[i + 3] = cursor
        if (dense) boundary()
      }
      boundary()
    }
    batch.ranges = new Uint32Array(ranges)
    batch.index = sorted
  } else if (narrow) batch.index = new Uint16Array(index)
}
