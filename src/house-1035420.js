import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const limestone = 0xcabeb2, trim = 0xe0d7cb, reveal = 0x89776e, shadow = 0x544748
const glass = 0x4a4b56, pale = 0x69727c, band = 0xa5978f

function panel(f, l, y, r, h, z, color, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function lozenge(f, x, y, w, h) {
  const points = [[x - w, y, 0.075], [x, y - h, 0.075], [x + w, y, 0.075], [x, y + h, 0.075]]
  for (let i = 0; i < 4; i++)
    f.face([points[i], points[(i + 1) % 4], [x, y, 0.195]], [reveal, band, trim, limestone][i])
}

// Every opening is bounded by solid returns rather than laid over a painted wall.
function light(f, l, y, r, h, depth, color, segment = false) {
  const z = -depth
  const boundary = [[l, h], [l, y], [r, y], [r, h]]
  for (let i = 0; i < 3; i++) {
    const a = boundary[i], b = boundary[i + 1]
    f.face([[...a, 0], [...b, 0], [...b, z], [...a, z]], i === 1 ? band : reveal, 0, 0.81)
  }
  panel(f, l, y, r, h, z, color, 9.375)
  if (!segment) {
    f.face([[l, h, 0], [r, h, 0], [r, h, z], [l, h, z]], shadow)
    return h
  }
  const rise = r - l < 2 ? 0.19 : 0.36
  const edge = (i, d, offset = 0) => [l + i * (r - l) / 8, h + rise * i * (8 - i) / 16 + offset, d]
  for (let i = 0; i < 8; i++) {
    const a = edge(i, 0), b = edge(i + 1, 0)
    f.face([a, b, edge(i + 1, z), edge(i, z)], shadow)
    f.face([edge(i, z), edge(i + 1, z), [(l + r) / 2, h, z]], color, 9.375)
    f.face([a, b, [b[0], h + 0.54, 0], [a[0], h + 0.54, 0]], limestone)
    f.face([edge(i, 0.09), edge(i + 1, 0.09), edge(i + 1, 0.09, 0.105), edge(i, 0.09, 0.105)], trim)
  }
  return h + 0.54
}

function arcade(f, x, width) {
  const wide = width > 3, l = x - width / 2, r = x + width / 2
  // The pavement and doorways are below the frame. A neutral plinth
  // continues the bay lines without assigning an entrance or shopfront.
  panel(f, l, -0.6, r, 3.5, 0, reveal)
  let base = 3.5
  for (const [y, h] of [[3.5, 5.8], [6.9, 9.5], [10.5, 12.74], [14.6, 16.86]]) {
    if (base < y) panel(f, l, base, r, y, 0, y === 14.6 ? limestone : band)
    base = light(f, l, y, r, h, 0.33, y < 6 ? pale : glass, y === 10.5)
    if (wide) for (const s of [-1, 1]) {
      const a = x + s * width * 0.246
      f.box(a - 0.074, y, -0.34, a + 0.074, h + (y === 10.5 ? 0.235 : 0), -0.095, band)
    }
    if (y === 14.6) f.box(l - 0.06, y - 0.13, -0.05, r + 0.06, y, 0.19, trim)
  }
  panel(f, l, 16.86, r, 18.4, 0, limestone)
  const n = wide ? 9 : 4
  for (let i = 0; i < n; i++) {
    const mid = l + (i + 0.5) * width / n
    panel(f, mid - 0.125, 17.01, mid + 0.125, 17.73, 0.037, reveal)
    lozenge(f, mid, 17.22, 0.155, 0.296)
  }
  f.box(l - 0.02, 17.73, -0.02, r + 0.02, 17.87, 0.19, trim)
}

function shaft(f, x, deck) {
  const l = x - 0.76, r = x + 0.76
  let base = 18.4
  for (const [y, h] of [[18.4, 20.54], [21.9, 24], [25.4, 27.5], [28.94, 31], [32.3, 34.33],
    [35.68, 37.7], [39, 41.1], [42.45, 44.46], [45.8, 47.78]]) {
    if (base < y) panel(f, l, base, r, y, 0, limestone)
    base = light(f, l, y, r, h, 0.206, h > 37 ? pale : glass)
    panel(f, l, h - 0.43, r, h - 0.378, -0.178, shadow)
    panel(f, l, y - 0.1, r, y, 0.033, band)
    if (h === 41.1) {
      panel(f, l, h + 0.11, r, h + 1.26, 0.056, reveal)
      for (const s of [-1, 1]) lozenge(f, x + s * 0.357, h + 0.67, 0.34, 0.47)
    }
  }
  panel(f, l, base, r, deck, 0, limestone)
  for (const s of [-1, 0, 1]) lozenge(f, x + s * 0.456, 48.34, 0.227, 0.35)
}

function elevation(f, n, deck) {
  const gap = n === 5 ? 2.404 : 2.8
  const start = n === 5 ? 1.66 : (f.length - gap * (n - 1)) / 2
  const skip = n === 5 ? [2] : [4, 15]
  let left = 0
  for (let i = 0; i < n;) {
    const single = skip.includes(i)
    const x = start + (i + (single ? 0 : 0.5)) * gap
    const width = single ? 1.56 : gap + 1.59
    panel(f, left, -0.6, x - width / 2, 18.4, 0, limestone)
    arcade(f, x, width)
    left = x + width / 2
    if (single && n === 20) for (const s of [-1, 1]) {
      const a = x + s * 1.19
      f.box(a - 0.2, -0.6, -0.08, a + 0.2, 18.22, 0.22, limestone)
      for (const h of [13.38, 14.13, 16.95, 17.72])
        f.box(a - 0.295, h, 0, a + 0.295, h + 0.18, 0.42, trim)
    }
    i += single ? 1 : 2
  }
  panel(f, left, -0.6, f.length, 18.4, 0, limestone)
  left = 0
  for (let i = 0; i < n; i++) {
    const x = start + i * gap
    panel(f, left, 18.4, x - 0.76, deck, 0, limestone)
    shaft(f, x, deck)
    left = x + 0.76
  }
  panel(f, left, 18.4, f.length, deck, 0, limestone)
  f.box(0, deck, -0.24, f.length, 49.87, 0, limestone)
  f.box(0, 49.87, -0.255, f.length, 49.98, 0.068, trim)
}

function setbacks(f, fit) {
  const { deck, shoulder, step, ridge, crown } = fit
  for (const [l, r, d, y, h, n, rows] of [[2.31, 54.74, 2.12, deck, shoulder, 18, 2],
    [5.38, 51.91, 5.82, shoulder, step, 16, 3], [14, 41.9, 6.14, step, ridge, 10, 2],
    [17.7, 38.75, 6.86, ridge, crown, 8, 2]]) {
    const gap = (r - l) / n, pitch = (h - y) / rows
    f.box(l, y, -13.26, r, h - 0.12, -d, limestone)
    f.box(l - 0.04, h - 0.12, -13.3, r + 0.04, h, -d + 0.042, band, 5)
    for (let i = 0; i < n; i++) {
      const x = l + gap * (i + 0.5)
      for (let j = 0; j < rows; j++) {
        const b = y + j * pitch + 0.66
        panel(f, x - 0.73, b, x + 0.73, b + 1.95, 0.045 - d, pale, 9.375)
        panel(f, x - 0.75, b + 1.9, x + 0.75, b + 2.07, 0.061 - d, reveal)
      }
      if (i % 2 === 0) f.box(x - gap / 2, y, -d - 0.02, x - gap / 2 + 0.2, h + 0.48, 0.22 - d, trim)
    }
    // Spare secondary lights on the exposed 48th Street ends.
    const count = h === shoulder ? 4 : 2
    for (let i = 0; i < count; i++) for (let j = 0; j < rows; j++) {
      const a = -d - 1.34 - i * 2.44, b = y + j * pitch + 0.66
      f.face([[r+0.02,b,a+0.72],[r+0.02,b,a-0.72],[r+0.02,b+1.95,a-0.72],[r+0.02,b+1.95,a+0.72]], glass, 9.375)
    }
  }
  for (const x of [12.63, 43.88]) {
    f.box(x-1.2, deck, -2.15, x+1.2, 58.54, -0.95, limestone)
    for (const sign of [-1,1]) f.box(x+sign*0.82-0.15, deck, -1, x+sign*0.82+0.15, 58.63, -0.56, trim)
  }
  f.box(42.25, step, -12.24, 49.6, 69.64, -9.48, band)
  f.box(29.8, crown, -12.63, 33.86, 85.72, -8.02, reveal)
}

export function draw(batch, { ring, fit }) {
  const frames = ring.map((a, i) => rowFrame(batch, a, ring[(i + 1) % ring.length], -0.68))
  elevation(frames[0], 20, fit.deck)
  elevation(frames[1], 5, fit.deck)
  for (const side of frames.slice(2)) panel(side, 0, -0.6, side.length, fit.deck, 0, band)
  batch.flat(ring.map(([x, z]) => [x * TILE / 4096, z * TILE / 4096]), fit.deck - 0.68, reveal, 5)
  setbacks(frames[0], fit)
}
