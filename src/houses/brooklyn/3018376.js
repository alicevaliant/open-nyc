import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { traceryBar } from '../../kit/rake.js'
import { roundel } from '../../kit/roundels.js'
import { sashFrame } from '../../kit/sash.js'
import { trimBands } from '../../kit/trim.js'
import { lettering } from '../../lettering.js'

const wall = 0xa45240, red = 0x853c30, trim = 0xe6d6bf, base = 0xbbab97,
  shade = 0x87776a, iron = 0x28232a, glass = 0x46424a, tile = 0x675854, deck = 0x89837d

// The lower edge of the fanlight climbs in two stages around the medallion.
function pediment(f, x, r, sill) {
  const crest = [[-r, sill], [-0.22, 5.07], [-0.22, 5.16], [0, 5.28],
    [0.22, 5.16], [0.22, 5.07], [r, sill]]
  for (let i = 1; i < crest.length; i++) {
    const [a, y] = crest[i - 1], [b, h] = crest[i]
    const p = [x + a, y, 0.11], q = [x + b, h, 0.11]
    f.face([[x, sill, 0.11], q, p], trim)
    f.face([p, q, [x + b, h, -0.14], [x + a, y, -0.14]], base)
  }
  roundel(f, { x, y: 5.01, segments: 16 }, ({ disc, band }) => {
    disc(0.136, 0.13, glass)
    band(0.136, 0.13, 0.15, 0.155, base)
    band(0.15, 0.155, 0.175, 0.11, trim)
  })
  // Small loops between the vertical bars, interrupted by the central rise.
  for (const s of [-1, 1]) {
    traceryBar(f, [x, 5.28], [x + s * r, 5.04], 0.032, 0.052, iron, { back: 0.018, shade: iron })
    for (let i = 2; i < 9; i++) {
      const t = (i + 0.5) / 10
      roundel(f, { x: x + s * r * t, y: 5.35 - 0.24 * t, segments: 8 }, ({ band }) => {
        band(0.051, 0.046, 0.074, 0.046, iron)
      })
    }
  }
}

// The outer moulding rolls inward at the foot of each jamb. The smaller
// consoles under the lintel scroll in the other plane, toward the street.
function jamb(f, x, s, spring) {
  const t = x + s * 1.56, j = x + s * 1.01
  f.box(t - 0.26, 1.88, -0.08, t + 0.26, spring, 0.16, trim)
  f.box(t - 0.07, 2.6, 0.145, t + 0.07, spring, 0.24, base)
  f.box(t - 0.34, spring - 0.15, -0.03, t + 0.34, spring, 0.34, trim)
  const curve = (angle, r, z) => [x + s * (1.22 + r * Math.cos(angle)), 2.6 - r * Math.sin(angle), z]
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 12, b = (i + 1) * Math.PI / 12
    f.face([curve(a, 0.27, 0.24), curve(b, 0.27, 0.24), curve(b, 0.41, 0.24), curve(a, 0.41, 0.24)], base)
    for (const r of [0.27, 0.41]) {
      f.face([curve(a, r, 0.24), curve(b, r, 0.24), curve(b, r, 0.06), curve(a, r, 0.06)], shade)
    }
  }
  f.face([[x + s * 1.22, 2.19, 0.24], [x + s * 1.22, 2.33, 0.24],
    [x + s * 1.22, 2.33, 0.06], [x + s * 1.22, 2.19, 0.06]], shade)
  trimBands(f, j, j, [
    [3.52, 4.16, 0.107, 0.07, 0.19, base],
    [3.63, 3.71, 0.144, 0.08, 0.225, trim],
    [3.92, 4, 0.157, 0.08, 0.256, trim],
    [4.16, 4.21, 0.142, 0.08, 0.295, trim],
  ])
  const roll = [[3.99, 0.21], [4.03, 0.29], [4.11, 0.33], [4.15, 0.31], [4.17, 0.28]]
  for (let i = 1; i < roll.length; i++) {
    const [y, z] = roll[i - 1], [h, d] = roll[i]
    f.face([[j - 0.12, y, z], [j + 0.12, y, z], [j + 0.12, h, d], [j - 0.12, h, d]], trim, 0, 0.65 + i * 0.11)
    for (const edge of [j - 0.12, j + 0.12]) {
      f.face([[edge, y, z], [edge, h, d], [edge, h, 0.12], [edge, y, 0.12]], base)
    }
  }
}

// Each bay occupies one cut in the street wall. Keep the sash behind
// the masonry plane, with the black grille proud of the opening.
function bay(f, center, entry) {
  const { box, face } = f
  const x = center, r = entry ? 1.41 : 1.21, a = x - r, b = x + r
  const sill = entry ? 4.66 : 3.37, spring = entry ? 5.89 : 5.55
  const head = (t) => spring + 0.36 * (1 - t * t)
  const upper = entry ? 8.1 : 7.43, top = entry ? 9.42 : 9.23
  const u = entry ? 1 : 1.06
  if (!entry) {
    panel(f, a, 1.9, b, sill, 0, wall)
    box(a - 0.09, 1.94, -0.02, b + 0.09, sill - 0.09, 0.067, trim)
    for (const dx of [-0.56, 0.56]) {
      panel(f, x + dx - 0.45, 2.05, x + dx + 0.45, 3.14, 0.08, shade)
      panel(f, x + dx - 0.406, 2.09, x + dx + 0.406, 3.1, 0.09, base)
    }
    box(a - 0.09, sill - 0.16, -0.14, b + 0.09, sill, 0.17, trim)
  }
  const crown = spring + 0.36
  panel(f, a, crown + 0.02, b, upper, 0, wall)
  panel(f, a, upper, x - u, top, 0, wall)
  panel(f, x + u, upper, b, top, 0, wall)
  panel(f, a, top, b, 11.34, 0, wall)
  panel(f, x - u, upper, x + u, top, -0.14, glass, 9.375)
  box(x - u - 0.12, upper - 0.17, -0.15, x + u + 0.12, upper, 0.15, trim)
  box(x - u - 0.22, top, -0.15, x + u + 0.22, 10.36, 0.062, trim)
  box(x - 0.18, top, 0.052, x + 0.18, 10.46, 0.19, trim)
  box(x - 0.057, upper, -0.135, x + 0.057, top, -0.016, base)
  for (const s of [-1, 1]) {
    const j = x + s * u, k = x + s * r
    box(j - 0.045, upper, -0.16, j + 0.045, top, 0.01, shade)
    box(k - 0.065, sill, -0.16, k + 0.065, spring, 0.024, red)
    for (let i = 1; i < 5; i++) {
      const t = x + s * u * i / 5
      panel(f, t - 0.013, upper, t + 0.013, top, -0.059, iron)
    }
  }
  // Shallow segmental head with brick voussoirs, pale outside band and key.
  for (let i = -10; i < 10; i++) {
    const p = i / 10, q = (i + 1) / 10
    function strip(y, h, z, d, color, kind = 0) {
      face([[x + r * p, y(p), z], [x + r * q, y(q), z],
        [x + r * q, h(q), d], [x + r * p, h(p), d]], color, kind)
    }
    strip(() => sill, head, -0.14, -0.14, glass, 9.375)
    strip(head, head, -0.14, 0.092, shade)
    strip(head, () => crown + 0.02, 0, 0, wall)
    strip(head, t => head(t) + 0.48, 0.093, 0.093, entry ? trim : i % 2 ? red : 0x9a4836)
    strip(t => head(t) + 0.48, t => head(t) + 0.56, 0.14, 0.14, trim)
    strip(t => head(t) + 0.56, t => head(t) + 0.56, 0, 0.14, base)
    const bar = x + p * r
    box(bar - 0.014, sill, -0.009, bar + 0.014, head(p), 0.04, iron)
  }
  box(a, spring - 0.2, 0.018, b, spring - 0.168, 0.052, iron)
  if (!entry) box(a, sill + 0.18, 0.018, b, sill + 0.212, 0.052, iron)
  for (const t of [a, b]) box(t - 0.1, spring - 0.06, 0, t + 0.1, spring + 0.56, 0.21, trim)
  const key = [[x - 0.2, crown - 0.04, 0.29], [x + 0.2, crown - 0.04, 0.29],
    [x + 0.36, crown + 0.77, 0.29], [x - 0.36, crown + 0.77, 0.29]]
  face(key, trim)
  key.forEach((p, i) => {
    const q = key[(i + 1) % 4]
    face([p, q, [q[0], q[1], 0], [p[0], p[1], 0]], base)
  })
  for (const t of [-0.12, 0, 0.12]) box(x + t, crown, 0.28, x + t + 0.04, crown + 0.7, 0.34, trim)
  if (!entry) return
  pediment(f, x, r, sill)
  for (const s of [-1, 1]) {
    jamb(f, x, s, spring)
    const j = x + s * 0.92
    box(j - 0.14, 1.85, -0.24, j + 0.14, 4.2, 0.12, trim)
    box(x + s * 1.18 - 0.14, 1.88, -0.35, x + s * 1.18 + 0.14, 4.12, 0.08, trim)
    box(j - 0.26, 6.93, -0.02, j + 0.26, 7.91, 0.21, trim)
    for (const dx of [-0.15, 0, 0.15]) box(j + dx, 7.1, 0.2, j + dx + 0.05, 7.86, 0.29, base)
    const door = x + s * 0.39
    sashFrame(f, door - 0.39, 1.9, door + 0.39, 4.12, {
      stiles: [0.1, -0.24, -0.15, iron], rails: [0.16, -0.24, -0.15, iron], at: [1.9, 3.96], inset: 0.1,
    })
    panel(f, door - 0.29, 2.06, door + 0.29, 2.74, -0.21, 0x39333a)
    panel(f, door - 0.29, 2.85, door + 0.29, 3.96, -0.18, glass, 9.375)
    box(door - 0.29, 2.74, -0.24, door + 0.29, 2.85, -0.15, iron)
    box(x + s * 0.07 - 0.02, 2.61, -0.16, x + s * 0.07 + 0.02, 3.04, -0.09, trim)
  }
  box(a, 1.88, -0.42, b, 4.66, -0.34, base)
  box(a, 4.12, -0.28, b, 4.66, 0.11, trim)
  box(x - 1.13, 4.1, 0.1, x + 1.13, 4.2, 0.17, base)
  box(x - 1.23, 4.2, 0.1, x + 1.23, 4.24, 0.205, trim)
  lettering(f, 'PACIFIC BRANCH', x, 4.32, 0.119, 1.94, 0.15, shade, 1, 0)
  lettering(f, '25', x, 4.105, 0.179, 0.174, 0.09, iron, 1, 0)
}

// The curved reading room follows the actual clipped wall planes. The scan
// resolves a low annular deck, twin short shoulders and a long, falling cap.
function roof(batch, f, ring) {
  const { face, box, length: w } = f
  // Frontage vector [-25, 50] grid units; rear depth points away from the street.
  const plan = ([x, z]) => {
    const dx = x - ring[0][0], dz = z - ring[0][1]
    return [(-dx + 2 * dz) * w / 125, 12.26, -(2 * dx + dz) * w / 125]
  }
  for (let i = 3; i < 12; i++) {
    const a = ring[i], b = ring[i + 1]
    const side = rowFrame(batch, a, b, -0.68)
    panel(side, 0, -0.55, side.length, 13.22, 0, wall)
    side.box(0, 12.22, -0.37, side.length, 13.24, 0.03, wall)
    side.box(-0.04, 13.21, -0.4, side.length + 0.04, 13.31, 0.1, trim)
    face([plan(a), plan(b), [w / 2, 12.26, -10]], deck)
  }
  face([plan(ring[12]), plan(ring[3]), [w / 2, 12.26, -10]], deck)
  box(2.01, -0.55, -8.3, 22.69, 12.25, -7.8, wall)
  for (const x of [6.05, 19.17]) box(x - 1.41, 12.2, -12.8, x + 1.41, 13.98, -8.32, deck)
  box(9.15, 12.19, -13.52, 16.22, 15.16, -7.81, deck)
  const a = [9.15, 15.16, -13.52], b = [16.22, 15.16, -13.52]
  const c = [16.22, 12.26, -20.17], d = [9.15, 12.26, -20.17]
  face([a, b, c, d], deck, 0, 1.07)
  face([a, d, [a[0], 12.26, a[2]]], deck, 0, 0.81)
  face([b, c, [b[0], 12.26, b[2]]], deck, 0, 0.83)
  // Narrow transverse return behind the hipped front range.
  box(2, 10.92, -8.11, 23.11, 14.1, -7.25, wall)
  box(8.17, 13.9, -7.98, 17.08, 17.83, -7.03, wall)
  for (const x of [5.65, 17.08]) box(x, 13.95, -7.99, x + 2.5, 15.16, -7.14, wall)
  const eave = 11.34, ridge = 13.31, d0 = -8.1
  const l = [0, eave, 0], r = [w, eave, 0], backL = [0, eave, d0], backR = [w, eave, d0]
  const u = [4.05, ridge, -4.05], v = [w - 4.05, ridge, -4.05]
  face([l, r, v, u], tile)
  face([backL, backR, v, u], tile, 0, 0.81)
  face([l, backL, u], tile, 0, 0.9)
  face([r, backR, v], tile, 0, 0.77)
  box(9.36, 11.8, -7.11, 15.81, 13.18, -4.31, tile)
}

function stoop(f, center) {
  const { face, box } = f
  const left = center - 2.58, right = center + 2.58
  box(left, -0.55, -0.22, right, 1.9, 1.36, base)
  for (let i = 0; i < 11; i++) {
    const z = 1.36 + i * 0.31, y = 1.9 * (1 - (i + 1) / 12)
    box(left, -0.51, z, right, y, z + 0.31, base)
    box(left, y - 0.047, z, right, y + 0.005, z + 0.33, trim)
  }
  for (const x of [left, center, right]) {
    for (let j = 0; j < 13; j++) {
      const z = 1.32 + j * 0.306, y = 1.9 * (1 - j / 12)
      box(x - 0.025, y - 0.2, z - 0.025, x + 0.025, y + 0.94, z + 0.025, iron)
    }
    for (const s of [-0.033, 0.033]) {
      face([[x + s, 2.87, 1.29], [x + s, 0.96, 5.03], [x + s, 0.89, 5.03], [x + s, 2.8, 1.29]], iron)
    }
    face([[x - 0.033, 2.87, 1.29], [x + 0.033, 2.87, 1.29],
      [x + 0.033, 0.96, 5.03], [x - 0.033, 0.96, 5.03]], iron)
  }
  for (const x of [left - 0.39, right + 0.39]) {
    box(x - 0.38, -0.55, 0, x + 0.38, 1.9, 4.89, base)
    box(x - 0.43, 1.84, -0.05, x + 0.43, 2.02, 4.95, trim)
    const point = (angle, y, r) => [x + r * Math.cos(angle), y, 4.21 + r * Math.sin(angle)]
    const profile = [[2, 0.2], [2.13, 0.19], [2.23, 0.114], [2.53, 0.077], [4, 0.066],
      [4.08, 0.137], [4.14, 0.147], [4.22, 0.217], [4.36, 0.254], [4.5, 0.214], [4.59, 0.131], [4.63, 0.002]]
    for (let i = 1; i < profile.length; i++) {
      for (let j = 0; j < 12; j++) {
        const a = j * Math.PI / 6, b = (j + 1) * Math.PI / 6
        face([point(a, ...profile[i - 1]), point(b, ...profile[i - 1]),
          point(b, ...profile[i]), point(a, ...profile[i])], i > 6 ? 0xf6f1e5 : iron, 0, 0.92 + 0.12 * Math.sin(a))
      }
    }
  }
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const { box, length: w } = f
  roof(batch, f, ring)
  for (const i of [1, 2, 12, 13]) {
    const g = rowFrame(batch, ring[i], ring[(i + 1) % ring.length], -0.68)
    panel(g, 0, -0.55, g.length, 1.9, 0, base)
    panel(g, 0, 1.9, g.length, 11.34, 0, wall)
    g.box(0, 10.47, -0.08, g.length, 11.34, 0.22, trim)
  }
  box(0, -0.55, -0.26, w, 1.82, 0.096, base)
  box(0, 1.81, -0.3, w, 1.9, 0.18, trim)
  let start = 0
  // Only the street-left wing is clear; reflect it across the entrance.
  for (const x of [5, w / 2, w - 5]) {
    const entry = x === w / 2, r = entry ? 1.41 : 1.21
    panel(f, start, 1.9, x - r, 11.34, 0, wall)
    bay(f, x, entry)
    start = x + r
  }
  panel(f, start, 1.9, w, 11.34, 0, wall)
  for (const x of [1.53, 8.21, w - 8.21, w - 1.53]) {
    box(x - 0.68, 1.91, -0.08, x + 0.68, 10.23, 0.165, wall)
    box(x - 0.73, 9.92, -0.04, x + 0.73, 10.47, 0.24, trim)
    box(x - 0.28, 8.42, 0.16, x + 0.28, 9.96, 0.31, trim)
    for (const j of [-1, 0, 1]) box(x + j * 0.14 - 0.04, 8.67, 0.29, x + j * 0.14 + 0.04, 9.7, 0.35, base)
    box(x - 0.41, 9.61, 0.23, x + 0.41, 9.82, 0.42, trim)
  }
  for (const [y, h, z, color] of [[10.35, 10.6, 0.22, base],
    [10.6, 10.72, 0.36, shade], [10.72, 10.89, 0.42, trim], [10.89, 11.34, 0.28, base]]) {
    box(-0.18, y, -0.13, w + 0.18, h, z, color)
  }
  for (const x of [0, w - 10.58]) box(x, 9.24, -0.01, x + 10.58, 9.35, 0.04, trim)
  stoop(f, w / 2)
}
