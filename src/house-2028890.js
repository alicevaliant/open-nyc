import earcut from 'earcut'
import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

const cream = 0xe1d7c9, mortar = 0xc8bcaf, rose = 0xb27366, red = 0x925447
const frame = 0xe1e5e1, reveal = 0x807a72, glass = 0x587687, dark = 0x34393c

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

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

function ribbon(f, l, r, sill, axes, left, right) {
  const { box, face } = f
  wall(f, l, r, -1.36, sill)
  const head = 7.65
  for (const x of [left && l, right && r]) {
    if (x !== false) face([[x, sill, 0], [x, sill, -0.19], [x, head, -0.19], [x, head, 0]], reveal)
  }
  for (const y of [sill, head]) face([[l, y, 0], [r, y, 0], [r, y, -0.19], [l, y, -0.19]], reveal)
  panel(f, l, sill, r, head, -0.19, glass, 9.375)
  for (const y of [sill, 7.13, head - 0.055]) box(l, y, -0.194, r, y + 0.055, -0.105, frame)
  for (const x of axes) box(Math.max(l, x - 0.033), sill, -0.18, Math.min(x + 0.033, r), head, -0.072, frame)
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
  for (const h of [6.37, 6.53]) box(x - 0.75, h, -0.19, x + 0.75, h + 0.047, -0.11, frame)
}

function crown(f) {
  const { length: r, box, face } = f
  panel(f, 0, 7.65, r, 8.04, 0, rose)
  box(0, 7.65, -0.04, r, 7.72, 0.052, red)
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
        ribbon(f, local(lo), local(hi), sill, axes, lo === left, hi === right)
      }
    }
  }
}
