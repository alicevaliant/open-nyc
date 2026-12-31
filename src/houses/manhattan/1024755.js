import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { rectReveal } from '../../kit/sash.js'

// West 47th Street screen, seen obliquely from the west. No sign faces or lettering.
const brick = 0xddd4bf, stone = 0xeae0ce, trim = 0xf3ebda, sill = 0xb6aa95, shadow = 0x73695e
const steel = 0x514f4b, iron = 0x333333, bronze = 0x9f8969, brass = 0xd1b78e, dark = 0x262728

function shell(f) {
  const { face, box, length: w } = f
  // Keep the slight skew of the party walls. The roof rises more steeply
  // towards the middle of the lot before meeting a separate high flat block.
  const section = (d, front) => {
    const rise = (x) => front ? Math.min(18.12, 12.78 + 0.372 * x) : Math.min(20.54, 12.49 + 0.54 * x)
    return [0, 2, 12, 14.85, w - 14.85, w - 12, w - 2, w].map((x) =>
      [x - 0.22 * d / 31, rise(Math.min(x, w - x)), -d])
  }
  const sections = [section(0.4, true), section(3.17, true), section(6.58, false), section(20.5, false)]
  const bottom = ([x, , z]) => [x, -0.34, z]
  for (let j = 1; j < sections.length; j++) {
    const a = sections[j - 1], b = sections[j]
    for (let i = 1; i < a.length; i++) {
      face([a[i - 1], a[i], b[i], b[i - 1]], i < 4 ? 0x747071 : 0x888380)
      if (j === 3) face([bottom(b[i - 1]), bottom(b[i]), b[i], b[i - 1]], sill)
    }
    for (const i of [0, a.length - 1]) face([bottom(a[i]), bottom(b[i]), b[i], a[i]], sill)
  }
  box(-0.19, -0.35, -30.99, 25.57, 22.02, -20.46, sill)
  box(-0.21, 21.93, -31, 25.6, 22.08, -20.42, steel)
  box(11.48, 22.04, -27.69, 19.42, 23.84, -23.02, shadow)
  box(25.56, -0.34, -27.19, w - 0.17, 14.41, -20.45, brick)
  box(25.5, -0.32, -30.98, w - 0.21, 17.97, -27.14, brick)
}

// Only the west opening is recorded. Retain the outline, but cut through
// the brickwork rather than putting the glazing out in front of the wall.
const west = { left: 1.22, right: 1.99, bottom: 5.6, top: 6.82 }
function westWall(f, r, h, z) {
  const { left, right, bottom, top } = west
  const back = -0.18
  f.box(0, 5.3, -0.45, r, h, back, brick)
  rectReveal(f, 0, 5.3, r, h, { from: back, to: z, color: brick })
  panel(f, 0, 5.3, r, bottom, z, brick)
  panel(f, 0, bottom, left, top, z, brick)
  panel(f, right, bottom, r, top, z, brick)
  panel(f, 0, top, r, h, z, brick)
  rectReveal(f, left, bottom, right, top, { from: z, to: back, color: sill, light: [1.06, 0.74, 0.56, 0.83] })
  panel(f, left, bottom, right, top, back + 0.01, shadow)
  panel(f, 1.34, 5.66, 1.96, 6.7, back + 0.02, steel, 9.375)
}

function step(f, l, r, h, z) {
  if (l === 0) westWall(f, r, h - 0.09, z)
  else f.box(l, 5.3, -0.45, r, h - 0.09, z, brick)
  f.box(l, h - 0.4, z - 0.08, r, h - 0.25, z + 0.13, sill)
  f.box(l, h - 0.25, -0.46, r, h, z + 0.21, trim)
}

// Segmental crowns in the upper coping and the grille have different rises.
function crown(f, left, right, y, rise, z, depth, followArch = false) {
  const n = 24
  const at = (i, h, d) => [left + (right - left) * i / n, y + h + rise * (1 - (i * 2 / n - 1) ** 2), z + d]
  for (let i = 0; i < n; i++) {
    const strip = (h, t, a, b, c) => f.face([at(i, h, a), at(i + 1, h, a), at(i + 1, t, b), at(i, t, b)], c)
    strip(0, 0, -depth, 0.1, trim)
    strip(-0.12, 0, 0.1, 0.1, stone)
    strip(-0.31, -0.12, 0, 0.1, shadow)
    strip(-0.45, -0.31, 0, 0, sill)
    strip(-0.54, -0.45, 0.045, 0, trim)
    const base = (j, d) => followArch ? at(j, -0.74, d) : [at(j, 0, 0)[0], y - 0.65, z + d]
    f.face([base(i, 0), base(i + 1, 0), base(i + 1, -depth), base(i, -depth)], shadow)
    f.face([base(i, 0), base(i + 1, 0), at(i + 1, -0.54, 0), at(i, -0.54, 0)], brick)
    f.face([base(i, -depth), base(i + 1, -depth), at(i + 1, 0, -depth), at(i, 0, -depth)], sill)
  }
}

function wall(f) {
  const w = f.length
  for (const flip of [false, true]) {
    const side = (a, b, h, z) => step(f, flip ? w - b : a, flip ? w - a : b, h, z)
    side(0, 3.45, 14.85, 0.02)
    side(3.45, 5.24, 16.26, 0.18)
    side(5.24, 7.82, 17.74, 0.305)
  }
  f.box(7.82, 5.3, -0.48, w - 7.82, 17.16, 0.12, brick)
  crown(f, 7.82, w - 7.82, 17.74, 1.16, 0.42, 0.92)
  for (let i = 0; i < 52; i++) {
    const y = 5.7 + i * 0.167
    const joint = (l, r) => panel(f, l, y, r, y + 0.012, 0.027, 0xc5bdad)
    if (y >= west.bottom && y < west.top) {
      joint(0, west.left)
      joint(west.right, 3.45)
    } else joint(0, 3.45)
    joint(w - 3.45, w)
    for (const x of [3.45, w - 5.24]) panel(f, x, y, x + 1.79, y + 0.012, 0.189, 0xc5bdad)
  }
  for (const i of [3.45, 5.24, w - 5.24, w - 3.45]) {
    const high = i === 3.45 || i === w - 3.45 ? 16.26 : 17.74
    f.box(i - 0.27, 5.37, -0.18, i + 0.27, high - 0.25, 0.43, brick)
    for (const y of [high - 0.61, high - 0.26]) f.box(i - 0.33, y, 0.33, i + 0.33, y + 0.12, 0.564, trim)
  }
}

// Repeated dark pockets with raised crosses and bright bosses. The bars are
// continuous; the two signs that obscure this pattern in the photo are omitted.
function screen(f) {
  const { box, face } = f, left = 8.5, right = 22, width = (right - left) / 11
  const y = 13.05, peak = (x) => y + 1.52 * (1 - ((x - 15.25) / 6.75) ** 2)
  const back = 0.254
  panel(f, left, 5.55, right, y - 0.05, back, dark)
  for (let j = 0; j <= 6; j++) {
    const h = y - j * 1.25
    box(left, h - 0.055, 0.252, right, h + 0.055, 0.413, bronze)
    panel(f, left, h + 0.022, right, h + 0.061, 0.42, brass)
  }
  // Return the arms and pockets to the backing. Keep the existing diamond
  // outlines and repeat count; the relief between them is inferred.
  function boss(x, h) {
    const rim = 0.31
    const side = ([a, b], [c, d], color, light) => face([
      [a, b, rim], [c, d, rim], [c, d, back], [a, b, back],
    ], color, 0, light)
    panel(f, x - 0.066, h - 0.55, x + 0.066, h + 0.55, rim, bronze)
    for (const s of [-1, 1]) {
      const a = x + s * 0.066, b = x + s * width / 2
      panel(f, Math.min(a, b), h - 0.06, Math.max(a, b), h + 0.06, rim, bronze)
      for (const t of [-1, 1]) {
        const edge = h + t * 0.06, end = h + t * 0.55
        side([a, edge], [b, edge], bronze, t > 0 ? 1.06 : 0.56)
        side([a, edge], [a, end], bronze, s > 0 ? 0.83 : 0.74)
      }
      side([x - 0.066, h + s * 0.55], [x + 0.066, h + s * 0.55], bronze, s > 0 ? 1.06 : 0.56)
    }
    function diamond(u, v, rx, ry, raised) {
      const corners = [[u - rx, v], [u, v - ry], [u + rx, v], [u, v + ry]]
      for (let i = 0; i < 4; i++) {
        const a = corners[i], b = corners[(i + 1) % 4]
        side(a, b, bronze, i < 2 ? 0.65 : 1)
        const color = raised ? (i < 2 ? sill : brass) : (i < 2 ? steel : dark)
        face([[...a, rim], [...b, rim], [u, v, raised ? 0.45 : back]], color)
      }
    }
    diamond(x, h, 0.216, 0.25, true)
    for (const u of [x - 0.31, x + 0.31]) {
      for (const v of [h - 0.31, h + 0.31]) diamond(u, v, 0.185, 0.19, false)
    }
  }
  for (let j = 0; j <= 11; j++) {
    const x = left + width * j
    box(x - 0.065, 5.55, 0.24, x + 0.065, peak(x), 0.41, bronze)
    panel(f, x - 0.061, 5.55, x - 0.021, peak(x), 0.424, brass)
    if (j === 11) break
    for (let i = 0; i < 6; i++) boss(x + width / 2, y - 0.625 - i * 1.25)
    if (j > 1 && j < 9) boss(x + width / 2, y + 0.55)
  }
  for (const x of [7.69, 22.07]) {
    box(x, 5.34, 0.09, x + 0.74, 14.13, 0.51, sill)
    box(x + 0.075, 5.4, 0.44, x + 0.655, 14.06, 0.59, stone)
    for (let i = 0; i < 20; i++) {
      const t = 5.73 + i * 0.412
      face([[x + 0.17, t, 0.607], [x + 0.37, t - 0.139, 0.607], [x + 0.57, t, 0.607], [x + 0.37, t + 0.139, 0.607]], shadow)
    }
  }
  crown(f, 7.69, 22.81, 14.13, 1.61, 0.615, 0.43, true)
  // Use the same chords from the grille backing to the inner lip. A
  // constant-width stripe exposes the wall where the outer arch springs.
  const section = (i) => {
    const x = left + (right - left) * i / 24
    const soffit = 14.13 + 1.61 * (1 - ((x - 15.25) / 7.56) ** 2) - 0.74
    return [[x, y - 0.05, back], [x, peak(x), back], [x, peak(x), 0.5],
      [x, peak(x) + 0.085, 0.5], [x, soffit, 0.5]]
  }
  const colors = [dark, shadow, shadow, stone]
  for (let i = 0; i < 24; i++) {
    const a = section(i), b = section(i + 1)
    colors.forEach((color, j) => face([a[j], b[j], b[j + 1], a[j + 1]], color))
  }
}

function base(f) {
  const { box, length: w } = f
  box(0, -0.34, -0.58, w, 5.38, -0.315, dark)
  for (const [y, h, z, color] of [[4.07, 4.23, 0.28, shadow], [4.23, 4.37, 0.38, trim],
    [4.37, 4.84, 0.24, stone], [4.84, 5.38, 0.16, brick], [5.38, 5.56, 0.47, sill]])
    box(0, y, -0.37, w, h, z, color)
  for (let x = 0.13; x < w - 0.22; x += 0.32) box(x, 4.49, 0.22, x + 0.133, 4.68, 0.305, sill)
  // Recessed side opening, banded piers and recessed central entrance in shadow.
  for (const side of [false, true]) {
    for (const [l, r] of [[0, 0.51], [2.91, 3.93], [5.02, 5.71], [6.75, 7.79]]) {
      const a = side ? w - r : l, b = side ? w - l : r
      box(a, -0.28, -0.39, b, 4.08, 0.12, shadow)
      for (let i = 0; i < 9; i++) box(a, i * 0.45, -0.03, b, i * 0.45 + 0.418, 0.27, stone)
      box(a - 0.04, 3.95, -0.22, b + 0.04, 4.24, 0.445, trim)
    }
    const a = side ? w - 2.91 : 0.51
    box(a, 3.47, -0.32, a + 2.4, 4.08, 0.21, brick)
    panel(f, a + 0.16, 0.22, a + 2.24, 3.31, -0.294, steel, 9.375)
    box(a + 1.15, 0, -0.315, a + 1.25, 3.41, -0.188, iron)
  }
  for (let i = 0; i <= 6; i++) {
    const x = 7.79 + (w - 15.58) * i / 6
    box(x - 0.125, -0.04, -0.35, x + 0.125, 4.17, 0.08, steel)
    if (i !== 6) panel(f, x + 0.17, 0.32, x + 2.33, 3.17, -0.28, iron, 9.375)
  }
}

function canopy(f) {
  const { box, face } = f
  box(7.21, 3.69, -0.36, 23.22, 4.13, 3.46, iron)
  box(7.28, 4.13, -0.04, 23.15, 5.28, 3.37, steel)
  for (const y of [3.74, 4.08, 5.26]) box(7.18, y, 0.21, 23.25, y + 0.085, 3.51, bronze)
  for (const x of [7.44, 22.96]) {
    box(x - 0.12, 2.53, 0, x + 0.12, 3.83, 0.55, bronze)
    const rib = (i) => {
      const p = (u, r) => [x + u, 2.51 + r * Math.sin(i * Math.PI / 16), 1.63 - r * Math.cos(i * Math.PI / 16)]
      return [p(-0.076, 1.11), p(-0.076, 1.22), p(0.076, 1.22), p(0.076, 1.11)]
    }
    for (let i = 0; i < 8; i++) {
      const a = rib(i), b = rib(i + 1)
      for (let j = 0; j < 4; j++) face([a[j], b[j], b[(j + 1) % 4], a[(j + 1) % 4]], brass)
    }
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  shell(f)
  wall(f)
  screen(f)
  base(f)
  batch.overhang(() => canopy(f))
}
