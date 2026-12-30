import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { wallPlan } from '../../facades.js'
import { rowFrame } from '../../row-frame.js'

// 31 Union Square West. Both elevations meet at ring[0]. The long
// side has a much darker central panel below its own smaller cornice.
const grade = -0.9, stone = 0xe0cdb0, trim = 0xefe0c7, buff = 0xc4b193
const faceStone = 0xad9980, shadow = 0x655445, sash = 0x403b34, pane = 0x50616a
const bronze = 0x53695f

function panel(f, l, r, y, h, z, color, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// Preserve the original lower side wall and shop with the shipped
// limestone family, map winding, directional light, UV and pitch.
function base(batch, a, b, shop) {
  const dx = a[0] - b[0], dz = a[1] - b[1], len = Math.hypot(dx, dz)
  const plan = wallPlan(len * TILE / 4096, 61, 1, shop ? 12 : 0, null, 1902, 'lobby', 'mixed')
  const sun = (-dz * 0.86 - dx * 0.51) / len
  const light = 0.74 + 0.25 * Math.max(0, sun) + 0.09 * sun
  const vertex = ([x, z], y, u) => batch.vertex(x * TILE / 4096, y, z * TILE / 4096, 0xe8ddc5,
    4 + light * (0.75 + 0.25 * (y + 2) / 63), plan.code, u)
  const h = grade + 5.46, l = plan.left, r = plan.left + plan.bays
  batch.quad(vertex(b, -2, l), vertex(a, -2, r), vertex(a, h, r), vertex(b, h, l))
}

function spandrel(f, x, y) {
  panel(f, x - 0.7, x + 0.7, y, y + 0.78, 0.035, shadow)
  for (const dx of [-0.44, 0, 0.44]) {
    const c = x + dx
    f.face([[c - 0.24, y + 0.39, 0.061], [c, y + 0.7, 0.088],
      [c + 0.24, y + 0.39, 0.061], [c, y + 0.08, 0.088]], buff)
    panel(f, c - 0.064, c + 0.064, y + 0.32, y + 0.46, 0.1, stone)
  }
  for (const dy of [0, 0.73]) panel(f, x - 0.73, x + 0.73, y + dy, y + dy + 0.05, 0.081, trim)
}

function sashRow(f, bays, y, h, story) {
  let end = 0
  const { face, length } = f
  for (const [x, carved] of bays) {
    const attic = story === 11, small = attic && !carved
    const recessed = !carved && story <= 6 && story >= 1
    const color = recessed ? faceStone : stone
    const w = carved ? 0.67 : 0.63, l = x - w, r = x + w
    const bottom = y + (small ? 1.82 : 0), top = h - (small ? 0.85 : 0)
    if (small) {
      panel(f, l, r, y, bottom, 0, stone)
      panel(f, l, r, top, h, 0, stone)
    }
    panel(f, end, l, y, h, 0, color)
    for (const a of [l, r]) face([[a, bottom, 0], [a, top, 0], [a, top, -0.26], [a, bottom, -0.26]], shadow)
    for (const t of [bottom, top]) face([[l, t, 0], [r, t, 0], [r, t, -0.26], [l, t, -0.26]], t === top ? shadow : trim)
    panel(f, l, r, bottom, top, -0.26, sash)
    panel(f, l + 0.066, r - 0.066, bottom + 0.081, top - 0.081, -0.248, pane, 9.375)
    const rail = bottom + 0.55 * (top - bottom)
    panel(f, l, r, rail, rail + 0.064, -0.213, sash)
    if (carved && story > 1 && story < 10) spandrel(f, x, y - 1.19)
    if (carved || story === 0) {
      face([[l - 0.11, bottom, -0.25], [r + 0.11, bottom, -0.25],
        [r + 0.11, bottom - 0.02, 0.114], [l - 0.11, bottom - 0.02, 0.114]], trim)
      panel(f, l - 0.11, r + 0.11, bottom - 0.14, bottom - 0.02, 0.114, buff)
    }
    end = r
  }
  panel(f, end, length, y, h, 0, stone)
}

function crown(f, bays) {
  const { box, length: w } = f
  for (const [x, carved] of bays) {
    if (carved) {
      for (const a of [x - 1.07, x + 0.81]) {
        box(a, 53.78, -0.08, a + 0.26, 59.62, 0.18, stone)
        box(a - 0.085, 58.91, -0.1, a + 0.345, 59.48, 0.33, buff)
      }
      box(x - 0.76, 57.08, -0.24, x + 0.76, 57.36, 0.08, trim)
    }
    box(x - 0.91, 52.06, -0.071, x - 0.59, 53.26, 0.45, buff)
  }
  for (const [y, h, d, color] of [
    [48.54, 48.79, 0.31, buff], [48.79, 49.17, 0.52, trim],
    [52.36, 53.14, 0.22, shadow], [53.14, 53.48, 0.68, buff], [53.48, 53.72, 0.81, trim],
    [59.61, 60.08, 0.47, buff], [60.08, 60.34, 0.78, shadow], [60.34, 61.45, 1.24, bronze],
    [61.45, 61.73, 1.51, 0x364841],
  ]) box(-d * 0.73, y, -0.19, w + d * 0.73, h, d, color)
  for (let a = 0.1; a < w - 0.15; a += 0.66) box(a, 59.74, 0.31, a + 0.22, 60.26, 0.69, trim)
}

function entranceHead(f) {
  const { box, length: w } = f
  for (const a of [0, w - 1.36]) {
    box(a, -0.7, -0.4, a + 1.36, 8.52, 0.014, stone)
    for (let j = 0; j < 17; j++) panel(f, a, a + 1.36, 0.62 + j * 0.48, 0.656 + j * 0.48, 0.023, buff)
  }
  panel(f, 1.36, w - 1.36, 5.46, 8.52, -0.36, shadow)
  for (const x of [2.35, w - 2.35]) {
    const p = (i, y) => [x + 0.34 * Math.cos(i * Math.PI / 6), y, 0.1 + 0.34 * Math.sin(i * Math.PI / 6)]
    box(x - 0.44, -0.59, -0.32, x + 0.44, 0.59, 0.56, shadow)
    box(x - 0.39, 0.59, -0.26, x + 0.39, 0.78, 0.5, buff)
    for (let i = 0; i < 12; i++) f.face([p(i, 0.78), p(i + 1, 0.78), p(i + 1, 7.63), p(i, 7.63)], 0x514940)
    box(x - 0.52, 7.62, -0.22, x + 0.52, 7.96, 0.63, buff)
    box(x - 0.61, 7.96, -0.34, x + 0.61, 8.34, 0.68, trim)
  }
  // Eight chords of the shallow bowed entablature over the columns.
  for (let i = 0; i < 8; i++) {
    const p = (j, y, off) => [1.05 + (w - 2.1) * j / 8, y, off + 0.68 * Math.sin(Math.PI * j / 8)]
    for (const [y, h, z, color] of [[8.3, 8.64, 0.47, trim], [8.64, 9.57, 0.36, buff], [9.57, 9.79, 0.55, trim]]) {
      f.face([p(i, y, z), p(i + 1, y, z), p(i + 1, h, z), p(i, h, z)], color)
      f.face([p(i, y, z), p(i + 1, y, z), p(i + 1, y, -0.7), p(i, y, -0.7)], shadow)
    }
  }
}

function elevation(f, side) {
  const { box, length: w } = f
  const bays = side ? [
    ...[2.92, 5.77, 8.62].map((d) => [w - d, true]),
    ...Array.from({ length: 10 }, (_, i) => [w - 13.47 - i * 2.83, false]),
    ...[44.12, 46.96, 49.8, 53.54].map((d) => [w - d, true]),
  ].reverse() : [[2.56, true], [5.09, true], [7.59, true]]
  if (side) {
    sashRow(f, bays, 5.46, 8.09, -1)
    for (let j = 0; j < 5; j++) {
      const y = 5.84 + j * 0.47
      for (const [x] of bays) panel(f, x - 1.32, x - 0.7, y, y + 0.033, 0.016, buff)
    }
    box(w - 10.04, 5.46, -0.19, w - 1.55, 5.78, 0.49, trim)
  } else entranceHead(f)
  panel(f, 0, w, side ? 8.09 : 8.52, 10.57, 0, buff)
  for (const [y, h, z, color] of [
    [8.12, 8.32, 0.25, trim], [8.32, 8.56, 0.33, buff], [9.16, 9.46, 0.36, shadow],
    [9.46, 9.78, 0.56, trim], [9.78, 9.93, 0.44, stone], [13.4, 13.96, 0.36, buff],
    [13.96, 14.25, 0.54, trim],
  ]) box(0, y, -0.13, w, h, z, color)
  const rows = [[10.57, 13.3], [14.64, 17.01], [18.8, 21.19], [22.95, 25.26],
    [26.95, 29.32], [30.9, 33.19], [34.77, 37.05], [38.56, 40.75],
    [42.18, 44.31], [45.78, 48], [49.6, 52.38], [54.14, 59.39]]
  for (let i = 0; i < rows.length; i++) {
    const [y, h] = rows[i], upper = rows[i + 1]?.[0] ?? 61.55
    sashRow(f, bays, y, h, i)
    panel(f, 0, w, h, upper, 0, i === 10 ? buff : stone)
    if (side && i > 0 && i < 6) panel(f, w - 40.12, w - 12.11, h, upper, 0.012, faceStone)
  }
  if (side) {
    box(w - 40.73, 37.12, -0.2, w - 11.63, 37.67, 0.56, shadow)
    box(w - 40.81, 37.67, -0.21, w - 11.55, 37.99, 0.79, trim)
    for (const [x, carved] of bays) if (!carved) box(x + 0.92, 36.7, -0.13, x + 1.28, 37.31, 0.37, buff)
  }
  crown(f, bays)
}

export function draw(batch, spec) {
  const r = spec.ring, f = rowFrame(batch, r[0], r[1], grade)
  const side = rowFrame(batch, r[7], r[0], grade)
  base(batch, r[0], r[1], false)
  base(batch, r[7], r[0], true)
  elevation(f, false)
  elevation(side, true)
  const dx = r[1][0] - r[0][0], dz = r[1][1] - r[0][1]
  const scale = TILE / (4096 * Math.hypot(dx, dz))
  const outline = r.map(([x, z]) => {
    const a = (x - r[0][0]) * scale, b = (z - r[0][1]) * scale
    return [dx * a + dz * b, dx * b - dz * a]
  })
  const at = (i, y) => [outline[i][0], y, outline[i][1]]
  for (let i = 1; i < 7; i++) f.face([at(i, -1.1), at(i, 60.48), at(i + 1, 60.48), at(i + 1, -1.1)], 0xb39880)
  const tris = earcut(outline.flat())
  for (let i = 0; i < tris.length; i += 3) f.face(tris.slice(i, i + 3).map((j) => at(j, 60.48)), 0x796e62)
  for (const [l, d, r, back, h] of [
    [5, 7.5, 8.62, 16, 67.38], [5.45, 18.92, 8.49, 25.27, 64.18],
    [4.72, 19.8, 6.76, 22.12, 70.84], [2.34, 50.29, 13.48, 54.74, 63.53],
    [4.32, 48.09, 9.13, 51.93, 65.93], [11.55, 48.1, 13.56, 51, 66.69],
  ]) f.box(l, 60.46, -back, r, h, -d, 0xa49381)
}
