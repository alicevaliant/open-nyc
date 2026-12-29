import { panel } from './panel.js'

// One rectangular pane with flat bars in the supplied order. Each layer gives
// a pane count (columns or rows), absolute depth and half-width by bar index.
// Use the fitted width for column spacing when it predates the corner math.
export function dividedLight(f, l, y, r, h, z, glass, { trim, bars, edges = true, width = r - l }) {
  panel(f, l, y, r, h, z, glass, 9.375)
  const first = edges ? 0 : 1
  for (const { columns, rows, z: depth, half } of bars) {
    const count = columns ?? rows
    const start = columns ? l : y, span = columns ? width : h - y
    for (let i = first; i <= count - first; i++) {
      const center = start + i * span / count
      const t = typeof half === 'function' ? half(i) : half
      if (columns) panel(f, center - t, y, center + t, h, depth, trim)
      else panel(f, l, center - t, r, center + t, depth, trim)
    }
  }
}
