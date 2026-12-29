import { panel } from './panel.js'

// Bays are seam positions (including both jambs), levels are pane tops.
// Glass and rail callbacks use zero-based column and row indices.
export function curtainGrid(f, { bays, levels, bottom, z, glass, rail, mullion }) {
  let y = bottom
  for (const [row, top] of levels.entries()) {
    for (let i = 0; i < bays.length - 1; i++) {
      panel(f, bays[i], y, bays[i + 1], top, z, glass(i, row), 9.375)
    }
    rail?.(top, row)
    y = top
  }
  const { half, back, front, color } = mullion
  for (const [i, x] of bays.entries()) {
    const w = typeof half === 'function' ? half(i) : half
    f.box(x - w, bottom, z + back, x + w, y, z + front, color)
  }
}
