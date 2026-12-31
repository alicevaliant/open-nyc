import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { sashFrame } from '../../kit/sash.js'
import { trimBands } from '../../kit/trim.js'
import { corniceBands } from '../../kit/cornice.js'
import { TILE } from '../../geo.js'

const cream = 0xe1d7c9, mortar = 0xc8bcaf, rose = 0xb27366, red = 0x925447
const frame = 0xe1e5e1, reveal = 0x807a72, glass = 0x587687, dark = 0x34393c

// The gate and low concave front in the foreground do not belong to this part.
// The lower 4 m of the high block is a closure, not another street elevation.
function wall(f, l, r, bottom, top) {
  if (r <= l) return
  panel(f, l, bottom, r, top, 0, cream)
  for (let i = 0; i <= 18; i++) {
    const y = 4.03 + i * 0.204
    if (y >= bottom && y + 0.016 < top) panel(f, l, y, r, y + 0.016, 0.022, mortar)
  }
  for (let x = 0.206; x < r; x += 0.206) {
    if (x > l && x + 0.014 < r) panel(f, x, Math.max(4.03, bottom), x + 0.014, top, 0.023, mortar)
  }
  if (top >= 6.54) f.box(l, 6.36, -0.012, r, 6.54, 0.039, rose)
}

function ribbon(f, l, r, sill, axes, left, right, bends) {
  const { box, face } = f
  wall(f, l, r, -1.36, sill)
  const head = 7.65
  // The two narrow panes split at mid-height, not on the long shoulder rail.
  const cross = sill < 6.54 ? (sill + head) / 2 : 7.16
  // At the bends, carry the recessed edges to the angle bisectors. Simply
  // offsetting each facet independently opens a slit through the glass.
  const gl = left ? l : l - 0.19 * bends[0]
  const gr = right ? r : r + 0.19 * bends[1]
  for (const x of [left && l, right && r]) {
    if (x !== false) face([[x, sill, 0], [x, sill, -0.19], [x, head, -0.19], [x, head, 0]], reveal)
  }
  for (const y of [sill, head]) face([[l, y, 0], [r, y, 0], [gr, y, -0.19], [gl, y, -0.19]], reveal)
  panel(f, gl, sill, gr, head, -0.19, glass, 9.375)
  panel(f, gl, cross - 0.05, gr, cross + 0.05, -0.16, dark)
  sashFrame(f, gl, sill, gr, head, {
    rails: [0.06, -0.19, -0.077, frame], at: [sill, cross - 0.03, head - 0.06],
  })
  for (const x of axes) {
    panel(f, Math.max(l, x - 0.056), sill, Math.min(r, x + 0.056), head, -0.14, dark)
    box(Math.max(l, x - 0.04), sill, -0.18, Math.min(r, x + 0.04), head, -0.045, frame)
  }
  box(l, sill - 0.049, -0.06, r, sill, 0.064, reveal)
}

function roundel(f, x) {
  const { face, box } = f
  const y = 6.61, width = 1.03
  wall(f, x - width, x + width, -1.36, y - width)
  const point = (i, r, z) => {
    const angle = i * Math.PI / 16
    return [x + r * Math.cos(angle), y + r * Math.sin(angle), z]
  }
  const outer = i => point(i, width / Math.max(Math.abs(Math.cos(i * Math.PI / 16)), Math.abs(Math.sin(i * Math.PI / 16))), 0)
  for (let i = 0; i < 32; i++) {
    const j = i + 1
    const ring = (a, z, b, d, color) => face([point(i, a, z), point(j, a, z), point(j, b, d), point(i, b, d)], color)
    face([outer(i), outer(j), point(j, 0.98, 0), point(i, 0.98, 0)], cream)
    ring(0.98, 0, 0.88, 0.07, i % 2 ? rose : red)
    ring(0.88, 0.07, 0.84, -0.09, reveal)
    ring(0.84, -0.09, 0.77, -0.11, frame)
    ring(0.77, -0.11, 0.77, -0.19, reveal)
    face([[x, y, -0.19], point(j, 0.77, -0.19), point(i, 0.77, -0.19)], glass, 9.375)
  }
  panel(f, x - width, y + width, x + width, 7.65, 0, cream)
  // The stepped lower rail has a dark lip below its bright cap.
  trimBands(f, x - 0.75, x + 0.75, [
    [6.29, 6.36, -0.038, -0.19, -0.105, dark],
    [6.36, 6.43, -0.015, -0.19, -0.06, frame],
    [6.51, 6.56, 0, -0.19, -0.11, frame],
  ])
  // Finish the pink belt against the sloping rim, not the square opening.
  box(x - width, 6.36, -0.012, x - 0.88, 6.54, 0.039, rose)
  box(x + 0.88, 6.36, -0.012, x + width, 6.54, 0.039, rose)
}

function crown(f) {
  const { length: r, box, face } = f
  corniceBands(f, 0, r, 7.65, [
    [7.71, -0.04, 0.052, red],
    [7.95, -0.04, 0, rose],
    [8.04, -0.04, 0.095, mortar],
  ])
  panel(f, 0, 8.04, r, 9.5, 0, dark)
  panel(f, 0, 8.94, r, 9.5, -0.185, reveal)
  for (let j = 0; j < 8; j++) {
    const y = 8.08 + j * 0.16
    face([[0, y, 0.135], [r, y, 0.135], [r, y + 0.136, 0.02], [0, y + 0.136, 0.02]], 0xa6a69b)
    box(0, y - 0.021, 0.018, r, y + 0.011, 0.14, 0x787969)
  }
  box(0, 9.36, -0.208, r, 9.5, 0.165, 0xc2c2b9)
}

export function draw(batch, { ring, fit }) {
  const [a, b] = fit.reference, roof = fit.roof
  const t = Math.atan2(b[1] - a[1], b[0] - a[0]), co = Math.cos(t), si = Math.sin(t)
  const plan = ring.map(([x, z]) => [co * (x - a[0]) + si * (z - a[1]), co * (z - a[1]) - si * (x - a[0])]
    .map(value => value * TILE / 4096))
  const indices = earcut(plan.flat()), front = rowFrame(batch, a, b, -0.68)
  for (let i = 0; i < indices.length; i += 3) {
    front.face(indices.slice(i, i + 3).map(k => [plan[k][0], roof, plan[k][1]]), 0x858077, 5)
  }
  const angles = plan.slice(0, 4).map(([x, z], i) => Math.atan2(plan[i + 1][1] - z, plan[i + 1][0] - x))
  const bends = angles.map((a, i) => i ? Math.tan((a - angles[i - 1]) / 2) : 0)
  for (const [i, p] of ring.entries()) {
    const f = rowFrame(batch, p, ring[(i + 1) % ring.length], -0.68)
    if (i >= 4) {
      panel(f, 0, -1.36, f.length, roof, 0, 0xbfb2a4)
      continue
    }
    crown(f)
    const start = plan[i][0], end = plan[i + 1][0]
    const local = x => (x - start) * f.length / (end - start)
    if (i === 3) {
      const x = local(fit.roundel)
      wall(f, 0, x - 1.03, -1.36, 7.65)
      roundel(f, x)
      wall(f, x + 1.03, f.length, -1.36, 7.65)
    } else {
      const [l, r] = fit.axes, drop = fit.drop
      const openings = [[l, drop[0], 6.54], [drop[0], drop[2], 5.89], [drop[2], r, 6.54]]
      if (start < l) wall(f, 0, local(l), -1.36, 7.65)
      if (end > r) wall(f, local(r), f.length, -1.36, 7.65)
      for (const [left, right, sill] of openings) {
        const lo = Math.max(left, start), hi = Math.min(right, end)
        if (hi <= lo) continue
        const axes = fit.sash.filter(x => x >= lo && x <= hi).map(local)
        ribbon(f, local(lo), local(hi), sill, axes, lo === left, hi === right, [bends[i], bends[i + 1]])
      }
    }
  }
}
