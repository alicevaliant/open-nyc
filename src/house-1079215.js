import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const grade = -0.68
const stone = 0xe4ddcd, cornice = 0xf2eadc, shade = 0x958c81, iron = 0x383a37
const glass = 0x374450, slate = 0x696968

function rect({ face }, l, y, r, top, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, top, z], [l, top, z]], color, kind)
}

// Coordinates measured from Broadway towards the back, not from the tile seam.
function roof(f, spec) {
  const { face, box } = f
  const { deck, eave, court } = spec.fit
  const [a, b] = spec.ring, u = (b[0] - a[0]) / Math.hypot(b[0] - a[0], b[1] - a[1]), v = (b[1] - a[1]) / Math.hypot(b[0] - a[0], b[1] - a[1])
  const plan = spec.ring.map(([x, z]) => [((x - a[0]) * u + (z - a[1]) * v) * TILE / 4096, ((x - a[0]) * v - (z - a[1]) * u) * TILE / 4096])
  const [tl, tr, step, notch, br, bl] = plan
  const at = ([x, d], h) => [x, h, -d]
  const vertical = (a, b, lo, hi, color) => face([at(a, lo), at(b, lo), at(b, hi), at(a, hi)], color)
  const cap = (ring, h, hole = []) => {
    const pts = ring.concat(hole)
    const ix = earcut(pts.flat(), hole.length ? [ring.length] : [])
    for (let i = 0; i < ix.length; i += 3) face(ix.slice(i, i + 3).map(j => at(pts[j], h)), slate, 5)
  }
  const point = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t)
  const l = [8.25, 0], r = [f.length - 7.9, 0]
  const ls = point(tl, bl, 9 / bl[1]), rs = point(tr, step, 9 / step[1])
  const le = point(tl, bl, 62 / bl[1]), ln = point(bl, br, 8 / 44.57), rn = point(br, bl, 7 / 44.57)
  const p = [l[0], 9], q = [r[0], 9], s = [ln[0], 62], t = [rn[0], notch[1]]
  const well = [[18, 22], [27, 22], [27, 59], [18, 59]]
  cap([l, r, q, rs, step, notch, t, rn, ln, s, le, ls, p], deck, well)
  cap(well, court)
  well.forEach((a, i) => vertical(a, well[(i + 1) % 4], court, deck, shade))
  // Each corner has two sloping skirts. The main deck is higher behind them.
  for (const [a, b, c, d] of [[tl, l, ls, p], [tr, r, rs, q], [bl, ln, le, s], [br, rn, notch, t]]) {
    const hip = point(a, d, 0.68), high = eave + 3.5
    for (const edge of [b, c]) {
      const mid = point(edge, d, 0.68)
      face([at(a, eave), at(edge, eave), at(mid, high), at(hip, high)], slate, 5)
      face([at(hip, high), at(mid, high), at(d, high)], slate, 5)
      face([at(edge, eave), at(mid, high), at(mid, deck), at(edge, deck)], stone)
      vertical(mid, d, high, deck, stone)
    }
  }
  box(18, deck, -20.5, 27, 36, -16.3, shade)
  box(8.6, deck, -67, 15.6, 35.7, -53, shade)
  box(16, deck, -67, 36, 35, -60, shade)
  box(17, 35, -66, 27, 39.8, -63, slate)
}

// One long, shadowed soffit and a sloping cap rather than a flat stripe.
function hood({ face }, x, h, r, peak) {
  const y = h + 0.19
  const l = x - r, b = x + r
  face([[l, y, 0], [b, y, 0], [b, y + 0.24, 0.38], [l, y + 0.24, 0.38]], shade)
  face([[l, y + 0.24, 0.38], [b, y + 0.24, 0.38], [b, y + 0.34, 0.38], [l, y + 0.34, 0.38]], cornice)
  face([[l, y + 0.34, 0.38], [b, y + 0.34, 0.38], [b, y + 0.34, 0], [l, y + 0.34, 0]], stone)
  for (const a of [l, b]) face([[a, y, 0], [a, y + 0.24, 0.38], [a, y + 0.34, 0.38], [a, y + 0.34, 0]], stone)
  if (!peak) return
  const top = [x, y + 0.82, 0.22]
  face([[l, y + 0.34, 0.22], [b, y + 0.34, 0.22], top], shade)
  for (const a of [l, b]) {
    face([[a, y + 0.34, 0.32], [a, y + 0.45, 0.32], [x, y + 0.93, 0.32], [x, y + 0.82, 0.32]], cornice)
    face([[a, y + 0.45, 0.32], [a, y + 0.45, 0], [x, y + 0.93, 0], [x, y + 0.93, 0.32]], stone)
  }
}

function openings(f, left, right, axes, r, y, top, tier) {
  let edge = left
  for (const [i, x] of axes.entries()) {
    const l = x - r, b = x + r, reveal = -0.24
    rect(f, edge, y, l, top, 0, stone)
    edge = b
    const corners = [[l, y], [b, y], [b, top], [l, top]]
    corners.forEach((a, j) => {
      const c = corners[(j + 1) % 4]
      f.face([[...a, 0], [...c, 0], [...c, reveal], [...a, reveal]], shade, 0, j === 2 ? 0.55 : 1)
    })
    rect(f, l, y, b, top, reveal, glass, 9.375)
    const mid = (y + top) / 2
    rect(f, l, mid - 0.045, b, mid + 0.045, -0.17, cornice)
    if (tier < 4) rect(f, x - 0.025, y, x + 0.025, top, -0.19, stone)
    for (const a of [l, b]) rect(f, a - 0.07, y, a + 0.07, top, 0.04, cornice)
    rect(f, l - 0.08, top, b + 0.08, top + 0.13, 0.04, cornice)
    if (tier < 3) hood(f, x, top, 1.08, tier === 0 && Math.floor(i / 3) % 2 === 1)
    if (tier === 2 || tier === 3) f.box(l - 0.17, y - 0.1, -0.02, b + 0.17, y, 0.23, stone)
  }
  rect(f, edge, y, right, top, 0, stone)
}

function street(f, fit, axes, l, r) {
  const w = f.length, { box } = f
  // The 2013 shed masks the base. Continue the pier rhythm without identifying a tenant.
  rect(f, 0, -0.5, w, 6.5, -0.23, iron)
  for (const x of axes) {
    rect(f, x - 1.1, 0.19, x + 1.1, 5.64, -0.19, glass, 9.375)
    rect(f, x - 0.05, 0, x + 0.05, 5.64, -0.14, iron)
  }
  const piers = [0.36, ...axes.slice(1).map((x, i) => (x + axes[i]) / 2), w - 0.36]
  for (const x of piers) box(x - 0.32, -0.5, -0.26, x + 0.32, 6.32, 0.1, shade)
  for (const [y, h, z, tint] of [[3.3, 3.52, 0.1, iron], [5.55, 6.28, 0.12, shade], [6.26, 6.54, 0.43, cornice], [12.01, 12.22, 0.28, stone], [19.68, 19.84, 0.19, stone], [23.12, 23.52, 0.39, shade], [23.52, 23.93, 0.69, stone], [27.12, 27.7, 0.38, stone]]) {
    box(0, y, -0.26, w, h, z, tint)
  }
  let low = 6.5
  for (const [i, [y, top]] of fit.levels.entries()) {
    rect(f, 0, low, w, y, 0, stone)
    openings(f, 0, w, axes, 0.595, y, top, i)
    low = top
  }
  rect(f, 0, low, w, 24.12, 0, stone)
  const attic = axes.filter(x => x > l && x < r)
  const lights = d => Array.from({ length: 5 }, (_, i) => d + 1.28 + i * 1.38)
  openings(f, 0, w, [...lights(0), ...attic, ...lights(w - 8.05)], 0.43, 24.12, 25.99, 4)
  rect(f, 0, 25.99, w, fit.eave, 0, stone)
  rect(f, l, fit.eave, r, 27.98, 0, stone)
  openings(f, l, r, attic, 0.51, 27.98, 29.97, 5)
  rect(f, l, 29.97, r, fit.deck, 0, cornice)
  box(l, 30.72, -0.04, r, 31.05, 0.48, stone)
  box(l, 31.57, -0.02, r, 32.24, 0.54, cornice)
  for (let i = 1; i < w; i += 1.32) box(i - 0.13, 22.85, -0.04, i + 0.13, 23.45, 0.49, shade)
  for (const x of [0.4, l, r, w - 0.4]) {
    box(x - 0.34, 6.54, -0.02, x + 0.34, 23.08, 0.09, stone)
    for (let y = 7; y < 23; y += 0.55) rect(f, x - 0.35, y, x + 0.35, y + 0.027, 0.105, shade)
  }
}

export function draw(batch, spec) {
  const { fit, ring } = spec
  const frames = ring.map((a, i) => rowFrame(batch, a, ring[(i + 1) % ring.length], grade))
  const [front, south, step, end, rear, north] = frames
  roof(front, spec)
  street(front, fit, fit.broadway, 8.25, front.length - 7.9)
  street(north, fit, fit.reade.map(d => north.length - d).reverse(), north.length - 62, north.length - 9)
  for (const [f, a, b] of [[south, 9, south.length], [rear, 7, rear.length - 8]]) {
    rect(f, 0, -0.5, f.length, fit.eave, 0, stone, 1)
    rect(f, a, fit.eave, b, fit.deck, 0, stone)
  }
  rect(step, 0, -0.5, step.length, fit.deck, 0, stone)
  rect(end, 0, -0.5, end.length, fit.eave, 0, stone)
}
