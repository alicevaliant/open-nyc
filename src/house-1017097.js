import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

const limestone = 0xd7ccba, ashlar = 0xcabda7, shade = 0x887665, trim = 0xf1e3cb
const bronze = 0x343333, green = 0x434a44, glass = 9.375

function panel({ face }, l, y, r, h, d, color, kind = 0) {
  face([[l, y, d], [r, y, d], [r, h, d], [l, h, d]], color, kind)
}

// Stone strips meet a recessed plane. The two arcade tiers share a head
// profile but only the attic has the opaque bronze spandrel across it.
function opening(f, left, right, low, high, x, half, sill, spring, tier) {
  const arch = tier === 'attic' || tier === 'arcade'
  const deep = tier === 'arcade' || tier === 'base'
  const z = deep ? -0.48 : -0.29, color = deep ? 0x393b38 : 0x465058
  const l = x - half, r = x + half
  panel(f, left, low, l, high, 0, limestone)
  panel(f, r, low, right, high, 0, limestone)
  panel(f, l, low, r, sill, 0, ashlar)
  panel(f, l, sill, r, spring, z, color, glass)
  for (const u of [l, r]) {
    f.face([[u, sill, 0], [u, spring, 0], [u, spring, z], [u, sill, z]], shade)
  }
  f.face([[l, sill, 0], [r, sill, 0], [r, sill, z], [l, sill, z]], trim)
  const bar = tier === 'base' ? 3.58 : (sill + spring) / 2
  panel(f, l, bar - 0.067, r, bar + 0.067, z + 0.05, bronze)
  if (tier === 'attic') panel(f, l, 37.38, r, 38.52, z + 0.1, green)
  const split = deep ? 0.73 : tier === 'attic' ? 0.51 : 0
  for (const dx of split ? [-split, split] : [0]) {
    panel(f, x + dx - 0.065, sill, x + dx + 0.065, spring + (arch ? half * 0.86 : 0), z + 0.08, bronze)
  }
  if (!arch) {
    panel(f, l, spring, r, high, 0, limestone)
    f.face([[l, spring, z], [r, spring, z], [r, spring, 0], [l, spring, 0]], shade)
    f.box(l - 0.19, sill - 0.15, -0.03, r + 0.19, sill, 0.16, trim)
    return
  }
  panel(f, l, spring - 0.09, r, spring + 0.045, z + 0.035, bronze)
  const arc = (j, t, d) => [x - (half + t) * Math.cos(j * Math.PI / 8),
    spring + (half + t) * Math.sin(j * Math.PI / 8), d]
  for (let j = 0; j < 8; j++) {
    const a = arc(j, 0, 0), b = arc(j + 1, 0, 0)
    f.face([a, b, [b[0], high, 0], [a[0], high, 0]], limestone)
    f.face([a, b, arc(j + 1, 0, z), arc(j, 0, z)], shade)
    f.face([arc(j, 0, z), arc(j + 1, 0, z), [x, spring, z]], color, glass)
    f.face([arc(j, 0, 0.02), arc(j + 1, 0, 0.02), arc(j + 1, 0.28, 0.16), arc(j, 0.28, 0.16)], ashlar)
  }
  if (!deep) for (const u of [l, r]) panel(f, u - 0.11, sill, u + 0.11, spring, 0.13, trim)
}

function column(f, x, portico, side) {
  const z = portico ? 1.03 : 0.19
  f.box(x - 0.96, -0.36, -0.05, x + 0.96, 1.29, z + 0.93, shade)
  f.box(x - 1.02, 1.29, -0.05, x + 1.02, 1.52, z + 1.01, trim)
  f.box(x - 0.89, 1.52, -0.05, x + 0.89, 1.81, z + 0.82, limestone)
  if (side && !portico) {
    f.box(x - 0.64, 1.81, -0.04, x + 0.64, 11.37, 0.7, limestone)
  } else {
    const point = (j, y, r) => [x + r * Math.cos(j * Math.PI / 5), y, z + r * Math.sin(j * Math.PI / 5)]
    for (let j = 0; j < 10; j++) {
      f.face([point(j, 1.81, 0.76), point(j + 1, 1.81, 0.76), point(j + 1, 11.37, 0.61),
        point(j, 11.37, 0.61)], j % 2 && portico ? ashlar : limestone)
      if (portico && j < 5) f.face([point(j, 2, 0.77), point(j + 0.13, 2, 0.77),
        point(j + 0.13, 11.3, 0.64), point(j, 11.3, 0.64)], shade)
    }
  }
  f.box(x - 0.79, 11.37, -0.04, x + 0.79, 11.68, z + 0.73, ashlar)
  f.box(x - 0.98, 11.68, -0.04, x + 0.98, 12, z + 0.94, trim)
}

function elevation(f, count, start, side, sills) {
  const w = f.length, pitch = (w - 9.1) / (count - 1)
  const seam = i => 4.55 + (i - 0.5) * pitch
  for (let i = 0; i < count; i++) {
    const x = 4.55 + pitch * i, left = i ? seam(i) : 0, right = i < count - 1 ? seam(i + 1) : w
    const entry = i >= start && i < start + 3
    opening(f, left, right, -0.43, 5.7, x, 2.12, entry ? 0.04 : 0.62, 5.15, 'base')
    opening(f, left, right, 5.7, 12, x, 2.19, 6.18, 9.26, 'arcade')
    if (entry && !side) {
      f.box(x - 2.07, 3.42, -0.3, x + 2.07, 3.63, 1.58, bronze)
      f.face([[x - 2.07, 3.63, 1.56], [x + 2.07, 3.63, 1.56], [x, 4.38, 1.56]], green)
      for (const s of [-1, 1]) f.face([[x, 4.38, 1.56], [x, 4.38, -0.25],
        [x + s * 2.07, 3.63, -0.25], [x + s * 2.07, 3.63, 1.56]], bronze)
    }
    sills.forEach((sill, j) => opening(f, left, right, j ? sill - 0.5 : 13.62,
      j === 3 ? 33.54 : sills[j + 1] - 0.5, x, 1.27, sill, sill + 3.26, 'office'))
    opening(f, left, right, 33.54, 43.84, x, 1.63, 34.71, 40.47, 'attic')
    if (i) column(f, seam(i), i >= start && i <= start + 3, side)
  }
  panel(f, 0, 12, w, 13.62, 0, ashlar)
  // Return the projecting Fifth Avenue courses across the shared street corner.
  const band = (low, high, depth, color) =>
    f.box(0, low, -0.07, side ? w : w + depth, high, depth, color)
  band(5.45, 5.64, 0.19, trim)
  band(12, 12.82, 0.82, ashlar)
  band(12.82, 13.36, 1.06, shade)
  band(13.36, 13.62, 1.34, trim)
  f.box(seam(start) - 1.06, 12, 0.8, seam(start + 3) + 1.06, 13.62, 2.31, ashlar)
  f.box(seam(start) - 1.21, 13.62, -0.03, seam(start + 3) + 1.21, 13.95, 2.52, trim)
  band(18.18, 18.48, 0.3, trim)
  band(33.14, 33.52, 0.49, trim)
  band(33.54, 34.41, 0.23, ashlar)
  band(43.84, 44.46, 0.64, ashlar)
  band(44.46, 44.92, 1.44, trim)
  band(44.92, 45.9, 0.26, limestone)
}

export function draw(batch, { ring, fit }) {
  const [a, b, c, d] = ring, frame = (a, b) => rowFrame(batch, a, b, -0.68)
  const front = frame(a, b), side = frame(b, c)
  elevation(front, 9, 3, false, fit.sills)
  elevation(side, 15, 5, true, fit.sills)
  for (const f of [frame(c, d), frame(d, a)]) {
    panel(f, 0, -0.43, f.length, fit.deck, 0, ashlar)
    f.box(0, fit.deck, -0.44, f.length, 45.9, 0, limestone)
  }
  const points = ring.map(([x, z]) => batch.vertex(x * TILE / 4096, fit.deck - 0.68, z * TILE / 4096,
    0x928979, 1, 0, 0))
  batch.quad(...points)
  // Keep clear of the two mapped service blocks and the larger rear enclosure.
  front.box(49.2, fit.deck, -31, 58.56, fit.southStep, -0.56, 0xada598)
}
