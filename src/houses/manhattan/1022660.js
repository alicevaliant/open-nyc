import { poster, ringFrame, screenText } from '../../times-poster.js'
import { monitor } from '../../times-screen.js'
import { rowFrame } from '../../row-frame.js'
import { archHead } from '../../kit/arches.js'
import { bars } from '../../kit/bars.js'
import { corniceBands } from '../../kit/cornice.js'
import { panel } from '../../kit/panel.js'
import { frontPlan } from '../../kit/plan.js'
import { traceryBar } from '../../kit/rake.js'
import { roofCap } from '../../kit/roofs.js'
import { roundel } from '../../kit/roundels.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { trimBands } from '../../kit/trim.js'

const stone = 0xd2c4b3, cream = 0xefe1cb, shade = 0xaa9585, joint = 0xbcac9b
const marble = 0x52464a, bronze = 0x876248, gold = 0xd69e64, metal = 0x463737
const iron = 0x302d34, steel = 0x48434a, glass = 0x34414b, warm = 0x926947
const corner = 1.06, sill = 7.4, frieze = 13.68

// A single door interrupts the continuous high marble base. Return the jambs
// through the front glass line to the recessed leaf and its own transom.
function entrance(f, x) {
  rectReveal(f, x - 0.65, 0.025, x + 0.65, 3.06, {
    from: -0.13, to: -0.64, color: bronze, light: [1.16, 0.75, 0.55, 0.85],
  })
  panel(f, x - 0.65, -0.5, x + 0.65, 0.025, -0.13, marble)
  panel(f, x - 0.65, 0.025, x + 0.65, 3.06, -0.64, 0x1d262f, 9.375)
  sashFrame(f, x - 0.65, 0.025, x + 0.65, 3.06, {
    stiles: [0.12, -0.64, -0.55, bronze], rails: [0.11, -0.64, -0.54, bronze], at: [0.03, 2.28, 2.95],
  })
  f.box(x - 0.54, 0.07, -0.61, x + 0.54, 0.36, -0.53, metal)
  f.box(x - 0.46, 0.87, -0.63, x - 0.42, 1.32, -0.45, gold)
}

// Reverse curves at the shoulders give way to a very shallow segmental arch.
// Sweep glass, bronze, a bead of light and stone along the same cut line.
function lower(f, x, entry) {
  const l = x - 1.84, r = x + 1.84
  const wings = entry ? [[l, x - 0.65], [x + 0.65, r]] : [[l, r]]
  for (const [a, b] of wings) {
    f.box(a, -0.5, -0.22, b, 0.63, 0.045, marble)
    f.box(a, 0.63, -0.18, b, 0.69, 0.065, gold)
    panel(f, a, 0.69, b, 3.06, -0.13, entry ? glass : 0x57464a, 9.25)
    sashFrame(f, a, 0.69, b, 3.06, { stiles: [0.068, -0.14, -0.025, metal] })
    panel(f, a + 0.07, 2.96, b - 0.07, 3.02, -0.097, 0xffdfaa, 9)
  }
  if (entry) entrance(f, x)
  corniceBands(f, l, r, 3.06, [
    [3.16, -0.14, 0.08, bronze], [3.47, -0.15, 0.03, iron], [3.58, -0.15, 0.09, gold],
  ])
  panel(f, l, 3.58, r, 5.08, -0.18, 0x42383a, 9.375)
  for (const d of [-1, 1]) {
    const u = x + d * 1.01
    f.box(u - 0.052, 3.58, -0.19, u + 0.052, 5.57, 0, bronze)
    panel(f, u - 0.022, 3.58, u + 0.022, 5.55, 0.012, gold)
    for (const [a, b, z, t, color] of [
      [1.84, 2, -0.2, 0.06, metal], [1.87, 1.96, 0.06, 0.11, bronze], [1.97, 2, 0.06, 0.098, marble],
    ]) {
      const edge = d < 0 ? x - b : x + a
      f.box(edge, -0.5, z, edge + b - a, 5.08, t, color)
    }
  }
  const half = [[0, 5.65], [0.5, 5.63], [1, 5.57], [1.39, 5.49], [1.48, 5.33], [1.64, 5.18], [1.84, 5.08]]
  for (const d of [-1, 1]) {
    for (let i = 1; i < half.length; i++) {
      const edge = (j, offset, z) => {
        const [a, b] = half[j]
        return [x + d * a * (1 + offset / 1.84), b + offset * (1 - (a / 1.84) ** 2), z]
      }
      const strip = (a, b, color, kind) => f.face([a(i - 1), a(i), b(i), b(i - 1)], color, kind)
      const line = (w, z) => j => edge(j, w, z)
      const base = j => [edge(j, 0, 0)[0], 5.08, -0.18]
      if (i === half.length - 1) f.face([base(i - 1), base(i), edge(i - 1, 0, -0.18)], 0x42383a, 9.375)
      else strip(base, line(0, -0.18), 0x42383a, 9.375)
      strip(line(0, -0.18), line(0, 0.063), metal)
      strip(line(0, 0.063), line(0.05, 0.12), gold)
      strip(line(0.05, 0.12), line(0.08, 0.12), 0xffdda2, 9)
      strip(line(0.08, 0.12), line(0.16, 0.055), bronze)
      strip(line(0.16, 0.055), line(0.16, 0), metal)
      strip(line(0.16, 0), j => [edge(j, 0.16, 0)[0], sill, 0], stone)
    }
  }
}

function upper(f, x) {
  const r = 1.035, l = x - r, spring = 11.81
  panel(f, l, sill, x + r, 9.41, -0.23, warm, 9.25)
  panel(f, l, 9.41, x + r, 10.25, -0.18, marble)
  panel(f, l, 10.25, x + r, spring, -0.23, glass, 9.375)
  for (const d of [-1, 1]) {
    const a = x + d * r, b = x + d * (r + 0.16)
    f.box(Math.min(a, b), sill, -0.24, Math.max(a, b), spring, 0.09, shade)
    const u = x + d * (r + 0.075)
    f.box(u - 0.04, sill, 0.09, u + 0.04, spring, 0.145, cream)
    const v = x + d * 0.46
    f.box(v - 0.045, sill, -0.24, v + 0.045, 12.72, -0.07, 0xaa927b)
  }
  archHead(f, { x, spring, radius: r, segments: 14 }, ({ fan, band }) => {
    fan(-0.23, glass, 9.375)
    band(0, -0.23, 0, 0.09, bronze)
    band(0, 0.09, 0.06, 0.145, cream)
    band(0.06, 0.145, 0.12, 0.145, cream)
    band(0.12, 0.145, 0.16, 0, shade)
  })
  archHead(f, { x, spring, radius: r + 0.16, segments: 14 }, ({ spandrel }) => spandrel(frieze, stone))
  trimBands(f, l, x + r, [
    [9.35, 9.46, 0, -0.235, -0.035, gold], [10.19, 10.3, 0, -0.235, -0.035, gold],
    [11.75, 11.87, 0, -0.235, -0.035, shade], [7.19, 7.32, 0.24, -0.025, 0.23, shade],
    [7.32, 7.42, 0.29, -0.235, 0.34, cream],
  ])
  bars(f, { x: x - 1.05, count: 15, pitch: 0.15 }, [[0.016, 7.42, 8.04, 0.218, 0.255, iron]])
  f.box(x - 1.085, 8.03, 0.195, x + 1.085, 8.08, 0.27, bronze)
  for (const a of [x - 1.05, x + 1.05]) f.box(a - 0.027, 8.02, 0.075, a + 0.027, 8.07, 0.21, iron)
}

// Light catches the front facets; the folds continue around each figure.
// Alternate the cant of the shoulders, the hem and the bent forearm.
function carving(f, x, i) {
  const lean = [0.065, -0.078, 0.015, -0.04][i]
  const skirt = [0.21, 0.13, 0.15, 0.26][i]
  const profile = [
    [7.51, 0, skirt, 0.16], [7.68, -lean, skirt * 0.86, 0.13], [8.18, lean, 0.18, 0.135],
    [8.48, lean, 0.138, 0.12], [8.73, -lean, 0.235, 0.142], [8.84, -lean, 0.08, 0.085],
    [8.94, -lean, 0.109, 0.128], [9.065, -lean, 0.107, 0.115], [9.123, -lean, 0.052, 0.06],
  ]
  for (let j = 0; j < 10; j++) {
    const point = (k, step) => {
      const [y, dx, w, d] = profile[k], t = Math.PI * step / 5
      const fold = k < 4 && step % 2 ? 0.73 : 1
      return [x + dx + w * Math.cos(t) * fold, y, -0.065 + d * Math.sin(t) * fold]
    }
    for (let k = 1; k < profile.length; k++) {
      f.face([point(k - 1, j), point(k - 1, j + 1), point(k, j + 1), point(k, j)],
        cream, 0, 0.8 + 0.18 * Math.sin(j * Math.PI / 5) + 0.09 * (j % 2))
    }
    f.face([point(8, j), point(8, j + 1), [x - lean, 9.15, -0.065]], cream)
  }
  const sign = i % 2 ? 1 : -1
  const elbow = [x + sign * 0.193, 8.41 + 0.04 * i]
  const reveal = { back: -0.07, shade }
  traceryBar(f, [x + sign * 0.145 - lean, 8.72], elbow, 0.108, 0.095, stone, reveal)
  traceryBar(f, elbow, [x - sign * 0.15, i < 2 ? 8.29 : 8.72], 0.088, 0.136, cream, reveal)
}

function niche(f, x, i) {
  const r = 0.41, spring = 9.15
  panel(f, x - r, sill, x + r, spring, -0.48, 0x584334)
  archHead(f, { x, spring, radius: r, segments: 10 }, ({ fan, band, spandrel }) => {
    fan(-0.48, 0x584334)
    band(0, -0.48, 0, 0, bronze)
    band(0, 0, 0.07, 0.12, cream)
    band(0.07, 0.12, 0.105, 0, shade)
    spandrel(frieze, stone)
  })
  for (const d of [-1, 1]) {
    const edge = x + d * (r + 0.052)
    f.box(edge - 0.052, sill, -0.48, edge + 0.052, spring, 0.105, shade)
    const p = [x + d * 0.61, 9.56], q = [x + d * 0.425, 9.62], t = [x + d * 0.16, 9.95]
    for (const [a, b] of [[p, q], [q, t]]) traceryBar(f, a, b, 0.12, 0.17, stone, { back: 0, shade })
    roundel(f, { x: t[0], y: t[1], segments: 8 }, ({ disc, band }) => {
      disc(0.045, 0.19, bronze)
      band(0.045, 0.19, 0.09, 0.22, cream)
      band(0.09, 0.22, 0.135, 0, shade)
    })
  }
  f.box(x - 0.47, 7.37, -0.485, x + 0.47, 7.52, 0.235, shade)
  carving(f, x, i)
  roundel(f, { x, y: 6.27, segments: 16 }, ({ disc, band }) => {
    disc(0.218, 0.095, cream)
    band(0.218, 0.095, 0.26, 0.022, shade)
    band(0.26, 0.022, 0.31, 0.114, cream)
    band(0.31, 0.114, 0.345, 0, bronze)
  })
}

// Work from the outside edges of the openings, not a backing wall behind
// the whole elevation. The narrow middle panels contain real recesses.
function street(m, f, fit) {
  const end = f.length, midpoint = (corner + end) / 2
  const axes = fit.axes
  let base = corner
  function pier(l, r) {
    panel(f, l, -0.5, r, 0.54, 0, shade)
    panel(f, l, 0.54, r, sill, 0, stone)
    for (const y of [2.12, 3.62, 5.06, 6.89]) panel(f, l, y, r, y + 0.016, 0.008, joint)
  }
  function blocks(l, r) {
    panel(f, l, sill, r, frieze, 0, stone)
    for (let n = 1; n < 11; n++) {
      const y = sill + n * 0.56
      panel(f, l, y, r, y + 0.013, 0.009, joint)
      if (n % 2 && r - l > 0.75) {
        const u = (l + r) / 2
        panel(f, u, y + 0.013, u + 0.014, y + 0.56, 0.009, joint)
      }
    }
  }
  for (const [i, x] of axes.entries()) {
    pier(base, x - 2)
    lower(f, x, i === 4)
    base = x + 2
  }
  pier(base, end)
  m.overhang(() => {
    let top = corner
    for (const [i, x] of axes.entries()) {
      blocks(top, x - 1.195)
      upper(f, x)
      top = x + 1.195
      if (i === 4) break
      const axis = (x + axes[i + 1]) / 2
      blocks(top, axis - 0.41)
      niche(f, axis, i)
      top = axis + 0.41
    }
    blocks(top, end)
    // Two light troughs, a deep cornice and a raised central parapet.
    corniceBands(f, corner, end, frieze, [
      [13.78, -0.24, 0.15, shade], [14.31, -0.24, 0.055, cream],
      [14.4, -0.24, 0.2, shade], [14.55, -0.24, 0.27, stone],
      [14.73, -0.24, 0.38, cream], [14.89, -0.24, 0.52, stone],
      [15.01, -0.24, 0.56, cream], [15.55, -0.24, 0.04, stone],
    ])
    panel(f, corner, 13.79, end, 13.84, 0.063, 0xffc67c, 9)
    panel(f, corner, 15.02, end, 15.08, 0.05, 0xffdaad, 9)
    f.box(midpoint - 5.88, 15.55, -0.24, midpoint + 5.88, 16.01, 0.06, stone)
    f.box(midpoint - 5.91, 15.98, -0.26, midpoint + 5.91, 16.06, 0.091, cream)
  })
}

// Quarter turn inside the map corner. The same stations carry both glazing
// tiers, the stone above and the roof boundary; no detached corner cap.
function broadway(f, rear, height) {
  const [x, z] = rear, run = -z - corner
  const bend = []
  for (let i = 0; i <= 7; i++) {
    const d = corner + run * (1 - i / 7)
    bend.push([-d * x / z, -d])
  }
  for (let i = 1; i <= 6; i++) {
    const t = i * Math.PI / 12
    bend.push([corner * (1 - Math.cos(t)) - corner * x / z * (1 - Math.sin(t)), corner * (Math.sin(t) - 1)])
  }
  for (let i = 1; i < bend.length; i++) {
    const [l, a] = bend[i - 1], [r, b] = bend[i]
    const wall = (y, h, color, kind = 0) => f.face([[l, y, a], [r, y, b], [r, h, b], [l, h, a]], color, kind)
    wall(-0.5, 0.64, marble)
    wall(0.64, 0.72, gold)
    wall(0.72, 2.98, glass, 9.25)
    wall(2.98, 3.08, bronze)
    wall(3.08, 3.58, marble)
    wall(3.58, 5.61, glass, 9.375)
    wall(5.61, 5.69, gold)
    wall(5.69, sill, marble)
    wall(sill, height, stone)
    if (i <= 7 || i === 10) f.box(r - 0.06, 0.61, b - 0.045, r + 0.06, 5.74, b + 0.045, bronze)
  }
  return bend
}

// The open lattice is independent of the district artwork. The back plane
// of its west cabinet is just inside the mapped avenue edge. Leave the
// long diagonal free of the taller building on the two party boundaries.
function frame(f, roof) {
  for (const z of [-1.19, -6.02, -11.41]) {
    f.box(0.12, roof, z - 0.15, 0.48, 37.08, z + 0.15, iron)
    for (const y of [18.08, 24.4, 30.1, 36.98]) {
      f.box(-0.02, y - 0.1, z - 0.14, 0.48, y + 0.1, z + 0.14, steel)
    }
  }
  for (const y of [18.08, 24.4, 30.1, 36.98]) f.box(0.15, y - 0.1, -11.9, 0.46, y + 0.1, -0.5, iron)
  const truss = (a, b, width) => traceryBar(f, a, b, width, -1.02, steel, { back: -1.31, shade: iron })
  for (const x of [0.3, 11, 23.4]) f.box(x - 0.135, roof, -1.34, x + 0.135, 30.18, -1.06, iron)
  for (const y of [22.1, 30.1]) truss([0.3, y], [23.4, y], 0.25)
  for (const [a, b] of [
    [[0.3, 36.98], [11, 30.1]], [[0.3, 30.1], [11, 22.1]], [[0.3, 22.1], [11, 30.1]],
    [[0.3, 16.2], [11, 22.1]], [[11, 22.1], [23.4, 15.6]], [[11, 30.1], [23.4, 15.6]],
    [[11, 30.1], [23.4, 22.1]], [[11, 22.1], [23.4, 30.1]],
  ]) truss(a, b, 0.24)
}

export function draw(m, { ring, fit }) {
  const f = rowFrame(m, ring[0], ring[1], -0.68)
  const [, end, east, west] = frontPlan(ring)
  const h = fit.height
  const side = broadway(f, west, h)
  street(m, f, fit)
  for (const [[a, b], [c, d]] of [[end, east], [east, west]]) {
    f.face([[a, -0.5, b], [c, -0.5, d], [c, h, d], [a, h, b]], shade)
  }
  roofCap(f, [...side, end, east], h, 0x807974)
  for (const [a, b, front, back, top] of fit.raised) {
    f.box(a, h, -back, b, top - 0.1, -front, 0x807d79)
    f.box(a - 0.04, top - 0.1, -back - 0.04, b + 0.04, top, -front + 0.04, 0x958f84)
  }
  const [intercept, slope] = fit.west
  const rim = roofCap(f, [[1.12, -1.5], [2.7, -1.5], [2.7, -7.9], [1.12, -7.9]],
    x => intercept + slope * x, 0x7d7876)
  for (const [i, a] of rim.entries()) {
    const b = rim[(i + 1) % rim.length]
    f.face([a, b, [b[0], h, b[2]], [a[0], h, a[2]]], 0x666360)
  }

  m.overhang(() => {
    frame(f, h)
    const avenue = rowFrame(m, ring[3], ring[0], -0.68)
    avenue.box(0.21, 7.5, -0.085, 11.34, 14.1, 0.22, iron)
    sashFrame(avenue, 0.21, 7.5, 11.34, 14.1, {
      stiles: [0.075, 0.219, 0.265, steel], rails: [0.075, 0.219, 0.265, steel], at: [7.5, 14.025], inset: 0.075,
    })
    // The I. Miller board faces Broadway, not the party wall at the rear.
    const miller = ringFrame(m, ring[3], ring[0])
    miller.panel(5.775, 6.92, 0.28, 10.93, 6.4, [0x330954, 0x330954, 0xff217c, 0xff217c], 0, monitor)
    screenText(miller, 'LIVE', 5.775, 8.5, 0.33, 8.5, 3.24, 0xfff6d7, 1.18)
    poster(miller, miller.span / 2, 17.4, miller.span - 0.9, 19, 'NOVA', 0x251e77, 0xbe3199, 0xffbe39)
  })
}
