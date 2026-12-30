import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const clay = 0xac7161, cap = 0xc48c79, reveal = 0x774e47, steel = 0x403d42

// Inset south and east ledges, then carry them around the chamfer. The
// independent tower through the middle stays in the underlying map.
const middle = [
  [3679.27, 5339.06], [3793, 5344.16], [3800.54, 5140.74], [3764.88, 5048],
  [3749.53, 5047.42], [3750.53, 5032.43], [3691.44, 5030.46],
  [3691.44, 5045.49], [3681.42, 5044.49], [3689, 5099],
]
const high = [
  [3682.55, 5335.89], [3789.82, 5340.7], [3797.21, 5141.3], [3761.28, 5047.88],
  [3749.53, 5047.42], [3750.53, 5032.43], [3691.44, 5030.46],
  [3691.44, 5045.49], [3681.42, 5044.49], [3692, 5099],
]

function wall({ face, box, length: w }, level, y, top, edge) {
  function panel(l, b, r, t, z, color, kind = 0) {
    face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], color, kind)
  }
  panel(0, y, w, top, 0, clay)
  box(0, top - 0.08, -0.24, w, top + 0.41, 0.05, clay)
  box(0, top + 0.41, -0.27, w, top + 0.53, 0.11, cap)
  if (w < 4.8) return
  const front = edge === 0
  const count = front ? [18, 15, 12][level] : Math.max(1, Math.round(w / 3.08) - 2)
  const pitch = w / (count + 2)
  function opening(x, b, t, width, wide, i) {
    const l = x - width / 2, r = x + width / 2
    const color = wide ? 0x31434b : (i % 3 === 1 ? 0x64808a : 0x54717d)
    panel(l, b, r, t, 0.032, steel)
    panel(l + 0.1, b + 0.11, r - 0.1, t - 0.12, 0.059, color, 9.375)
    if (edge > 1) return
    const depth = wide ? 0.43 : 0.24
    for (const p of [l, r]) {
      face([[p, b, 0], [p, b, depth], [p, t, depth], [p, t, 0]], reveal)
    }
    face([[l, t, 0], [r, t, 0], [r, t, depth], [l, t, depth]], reveal)
    if (wide) {
      for (let j = 1; j < 6; j++) {
        const u = l + j * width / 6
        panel(u - 0.052, b, u + 0.052, t, 0.12, steel)
      }
      for (const h of [2.8, 5.6]) panel(l, h, r, h + 0.12, 0.13, steel)
      box(l - 0.2, t, 0, r + 0.2, t + 0.28, depth + 0.12, reveal)
    } else {
      panel(l, b + 0.25, r, b + 0.32, 0.1, steel)
      box(l - 0.09, b - 0.14, 0, r + 0.09, b, depth + 0.055, cap)
    }
  }
  if (!level) {
    const n = front ? 5 : Math.max(1, Math.round(w / 12))
    for (let i = 0; i < n; i++) opening((i + 0.5) * w / n, 0.05, 7.55, 0.68 * w / n, true, i)
    box(0, 8.13, 0, w, 8.38, 0.18, cap)
  }
  const rows = [[11.65, 16.2, 20.75], [27.45, 31], [36.65]][level]
  for (let i = 0; i < count; i++) {
    const x = pitch * (i + 1.5)
    if (level === 2 && front && i % 4 > 1) {
      if (i % 4 === 2) panel(x - 0.7, 35.82, x + pitch + 0.7, 37.87, 0.06, reveal)
      continue
    }
    for (const h of rows) {
      const half = h === 27.45 || level === 2 ? 0.95 : 1.34
      opening(x, h - half, h + half, Math.min(pitch * 0.6, 1.76), false, i)
    }
    if (edge <= 1 && i > 0) {
      const u = x - pitch / 2
      box(u - 0.27, level ? y + 0.08 : 8.38, 0, u + 0.27, top - 0.21, 0.24, clay)
    }
  }
}

export function draw(m, { ring, fit }) {
  let y = -1.35
  for (const [level, outline] of [ring, middle, high].entries()) {
    const top = [26.34, 35.13, 39.85][level]
    const ids = outline.map(([x, z], i) => {
      const frame = rowFrame(m, outline[i], outline[(i + 1) % outline.length], fit.grade)
      wall(frame, level, y, top, i)
      return m.vertex(x * TILE / 4096, fit.grade + top, z * TILE / 4096, 0x837775, 1, 0, 0)
    })
    for (const i of earcut(outline.flat()).reverse()) m.indices.push(ids[i])
    y = top
  }
}
