import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const edge = 0xc6c5bc, frame = 0x252e37, shadow = 0x19252e, rail = 0x586975
const blue = [0x50677b, 0x6e899b, 0x7191a7, 0x466279, 0x658196]
const bars = [0, 0.78, 1.48, 2.65, 3.35, 4.0, 5.6, 6.3, 7, 8.5, 9.3, 10.1, 10.8,
  12.35, 13.35, 14.15, 14.95, 16.7, 17.75]

// x east along the south wall; depth inland. Work in scan elevations until packing.
export function draw(batch, spec) {
  const [a, b] = spec.ring
  const { face, box, length } = rowFrame(batch, a, b, -0.68 - spec.fit.ground)
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
  const u = Math.cos(angle) * TILE / 4096, v = Math.sin(angle) * TILE / 4096
  const ring = spec.ring.map(([x, z]) => [
    (x - a[0]) * u + (z - a[1]) * v, (x - a[0]) * v - (z - a[1]) * u,
  ])
  function cap(points, h) {
    const ids = earcut(points.flat())
    for (let i = 0; i < ids.length; i += 3)
      face(ids.slice(i, i + 3).map(k => [points[k][0], h, -points[k][1]]), 0x706f70)
  }
  function bay([x, d], [X, D], y, top, i, south) {
    const width = Math.hypot(X - x, D - d)
    const at = (t, h, out) => [x + (t * (X - x) + out * (D - d)) / width, h,
      -d + (out * (X - x) - t * (D - d)) / width]
    function panel(l, r, low, high, out, tint, kind = 0) {
      face([at(l, low, out), at(r, low, out), at(r, high, out), at(l, high, out)], tint, kind)
    }
    panel(0, width, y, top - 0.15, 0, frame)
    panel(0, width, top - 0.15, top, 0, edge)
    // Keep broad inferred lites off camera; reserve the irregular grid for the measured face.
    const west = X < 1 && x < 1
    const n = Math.max(1, Math.round(width / (west ? 1.1 : 2.75)))
    const cuts = south ? [0, ...bars.filter(t => t > x + 0.15 && t < X - 0.15).map(t => t - x), width]
      : Array.from({ length: n + 1 }, (_, j) => width * j / n)
    for (let j = 1; j < cuts.length; j++) {
      const l = cuts[j - 1] + 0.045, r = cuts[j] - 0.045
      const glass = blue[(j * 3 + Math.floor(i / 3) + (i * j % 3)) % blue.length]
      panel(l, r, y + 0.32, top - 0.31, 0.037, west ? [0x394858, 0x566375][j % 2] : glass, 9.375)
      if (south && r - l > 1.2) panel(l, r, y + 0.32, y + 0.54, 0.053, rail)
    }
  }
  function balcony(x, d, X, D, y) {
    box(x, y - 0.21, -D, X, y, -d, shadow)
    box(x - 0.01, y - 0.13, -D, X, y, -d + 0.01, edge)
    for (const [[l, p], [r, q]] of [[[x, D], [x, d]], [[x, d], [X, d]], [[X, D], [x, D]]]) {
      const n = Math.ceil(Math.hypot(r - l, q - p) / 1.1)
      for (let j = 1; j < n; j++) {
        const u = l + (r - l) * j / n, v = p + (q - p) * j / n
        const post = (a, b) => [u + (r - l) * a / n + (q - p) * 0.016 / n,
          y + b, -v - (q - p) * a / n + (r - l) * 0.016 / n]
        face([post(-0.025, 0), post(0.025, 0), post(0.025, 1), post(-0.025, 1)], frame)
      }
      for (const [low, high, color] of [[0, 0.91, rail], [0.91, 1, frame]])
        face([[l, y + low, -p], [r, y + low, -q], [r, y + high, -q], [l, y + high, -p]], color)
    }
  }

  const levels = [5.7, 11.55, 14.85, 17.6, 20.25, 22.94, 26.1,
    ...Array.from({ length: 19 }, (_, i) => 29 + i * 2.755),
    ...Array.from({ length: 16 }, (_, i) => 81.8 + i * 2.75), 126.5, 129.8, 133.4, 137.1]
  for (let i = 0; i + 1 < levels.length; i++) {
    const y = levels[i], h = levels[i + 1]
    const open = y >= 37 && y < 81.8
    const setbacks = y >= 126.5
    const north = y < 22.94 ? ring.slice(6, 10) : []
    const east = setbacks ? [[14.5, 3.35], [20.1, 3.35], [22, 6], [22, 17.85]] : ring.slice(2, 6)
    const pts = [[open ? 1.48 : y >= 129.8 ? 4.45 : 0, 0], [setbacks ? 14.5 : length, 0],
      ...east, ...north, ring[10], ring[11], ...(y < 26 ? ring.slice(12, 14) : []), ring[14], ring[15], ring[16]]
    if (open || y >= 129.8) pts.push([pts[0][0], ring[16][1]])
    if (y >= 133.4) pts.splice(0, 3)
    for (let j = 0; j < pts.length; j++)
      bay(pts[j], pts[(j + 1) % pts.length], y, h, i, j === 0 && y < 133.4)
    if ([22.94, 126.5, 129.8, 133.4, 137.1].includes(h)) cap(pts, h)
    if (open) balcony(0, 0, 1.48, ring[16][1], y)
    if (y === 81.8) box(0, y - 0.23, -ring[16][1], 1.48, y, 0, edge)
    if (y >= 26 && y < 112) balcony(-3.33, 10.69, -1.25, 15.61, y)
  }
  // The west stack terminates under the red crown, not at the central plant level.
  box(-3.33, 112, -15.61, -1.21, 137.1, -10.69, shadow)
  box(6.3, 137.1, -13.2, 17.1, 142.81, -6.25, rail)
  box(-3.33, 137.1, -15.61, 5.1, 147.3, -10.69, 0x717379)
  box(-3.33, 147.3, -15.61, 5.1, 150.13, -10.69, 0xb35d5c)
}
