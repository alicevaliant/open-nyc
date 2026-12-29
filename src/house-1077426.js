import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

const grade = -0.68

// Read in a Warren Street frame: x west from Broadway, z negative into the lot.
function mass({ face, box, length }, ring) {
  const [a, b] = ring.slice(1, 3)
  const u = (b[0] - a[0]) * TILE / 4096 / length, v = (b[1] - a[1]) * TILE / 4096 / length
  const [rear, corner, west, jog, neck, end, toe, notch] = ring.map(([x, z]) => [
    ((x - a[0]) * u + (z - a[1]) * v) * TILE / 4096,
    ((z - a[1]) * u - (x - a[0]) * v) * TILE / 4096,
  ])
  const at = ([x, z], y) => [x, y, z]
  const fall = ([x]) => 37.65 - 0.04 * x
  const back = 0xa78e79
  const wall = (l, r, top, color = back) =>
    face([at(l, -1.32), at(r, -1.32), at(r, top), at(l, top)], color)
  function cap(corners, height) {
    face(corners.map(p => at(p, height(p))), 0xa09891, 5)
  }
  const split = [notch[0], 0], high = fall(notch)
  cap([corner, split, notch, rear], fall)
  face([at(split, high), at(west, high), at(neck, high)], 0xa09891, 5)
  face([at(west, high), at(jog, high), at(neck, high)], 0xa09891, 5)
  face([at(split, high), at(neck, high), at(notch, high)], 0xa09891, 5)
  wall(corner, west, 38.14, brick)
  wall(rear, corner, 38.14, brick)
  wall(notch, rear, 37.72)
  wall(west, jog, high)
  wall(jog, neck, high)
  // Shallow rear leg: the returns fall to about 17 m before the west block.
  const knee = [38.55, -16.5], foot = [38.55, toe[1] + (end[1] - toe[1]) * (38.55 - toe[0]) / (end[0] - toe[0])]
  cap([notch, knee, foot, toe], () => 17.08)
  face([at(notch, high), at(neck, high), at(knee, high)], 0xa09891, 5)
  cap([knee, neck, end, foot], () => high)
  for (const [l, r] of [[neck, end], [end, foot], [foot, knee], [knee, notch]]) wall(l, r, high)
  wall(foot, toe, 17.08)
  wall(toe, notch, 17.08)
  box(38.55, 36.2, -15.6, 53.25, 40.07, -3.4, back)
  box(38.56, 36.2, -23.28, 50.35, 40.08, -15.6, back)
  box(9.55, 36.5, -12.7, 22.3, 40.19, -7.45, 0x9c897e)
  box(2.45, 37, -15.85, 7.84, 43.38, -11.65, 0x887770)
}

const brick = 0xc8b199, stone = 0xdec9ac, ashlar = 0xd1bda6, trim = 0xf0dabb
const bronze = 0x4f4a48, metal = 0x303239, shadow = 0x786459, head = 0x51463e

function panel({ face }, l, y, r, t, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, t, z], [l, t, z]], color, kind)
}

// A dark reveal with real soffit and returns between the forward piers.
function sash(f, l, r, y, top, n, lower) {
  const corners = [[l, y], [r, y], [r, top], [l, top]]
  for (let i = 0; i < 4; i++) {
    const p = corners[i], q = corners[(i + 1) % 4]
    f.face([[...p, 0.014], [...q, 0.014], [...q, 0.214], [...p, 0.214]], [stone, shadow, head, shadow][i])
  }
  panel(f, l, y, r, top, 0.018, metal)
  const step = (r - l) / n
  for (let i = 0; i < n; i++) {
    const left = l + i * step + 0.1, right = left + step - 0.2
    panel(f, left, y + 0.09, right, top - 0.12, 0.038, lower ? 0x3a5053 : 0x485c6d, 9.375)
    const mid = y + (top - y) * (lower ? 0.72 : 0.56)
    panel(f, left, mid - 0.055, right, mid + 0.055, 0.057, metal)
    if (lower) panel(f, left, y + 0.25, right, y + 0.31, 0.06, bronze)
    if (i) {
      const x = left - 0.1
      panel(f, x - 0.08, y, x + 0.08, top, 0.075, bronze)
      panel(f, x - 0.052, y, x + 0.052, top, 0.099, metal)
    }
  }
  panel(f, l, top - 0.11, r, top, 0.17, head)
  f.box(l, y - 0.087, 0, r, y, 0.27, lower ? bronze : shadow)
}

function bay(f, left, right, count) {
  const openings = count === 3 ? [[left, right]] : [[left, left + 2.64], [right - 2.64, right]]
  const center = (left + right) / 2
  if (count === 2) f.box(center - 0.37, 6.75, 0, center + 0.37, 35.92, 0.21, brick)
  for (const [y, h] of [[7.08, 10.38], [11.9, 15.18], [16.94, 19.45], [20.74, 23.13],
    [24.55, 26.98], [29.12, 30.97], [32.45, 34.57]]) {
    for (const [l, r] of openings) sash(f, l, r, y, h, count, y < 16)
  }
  const beam = (y, h, d, color) => f.box(left, y, 0, right, h, d, color)
  beam(10.38, 11.9, 0.23, bronze)
  beam(10.4, 10.56, 0.33, metal)
  beam(11.7, 11.9, 0.31, metal)
  for (const [l, r] of openings) {
    panel(f, l + 0.11, 10.76, r - 0.11, 11.46, 0.24, metal)
    panel(f, l + 0.17, 10.82, r - 0.17, 11.4, 0.25, bronze)
  }
  for (const [y, h] of [[19.45, 20.74], [23.13, 24.55], [30.97, 32.45]]) {
    const dark = y > 30
    beam(y, h, 0.218, dark ? 0x917761 : ashlar)
    beam(h - 0.19, h, 0.282, dark ? shadow : stone)
    panel(f, left, y + 0.15, right, y + 0.22, 0.244, shadow)
    for (const [l, r] of openings) for (let j = 1; j < count; j++) {
      const x = l + j * (r - l) / count
      panel(f, x - 0.26, y + 0.22, x + 0.26, h - 0.15, 0.26, shadow)
      f.face([[x, y + 0.24, 0.274], [x + 0.3, y + 0.68, 0.274],
        [x, h - 0.15, 0.274], [x - 0.3, y + 0.68, 0.274]], dark ? brick : trim)
      for (const dx of [-0.37, 0.37]) {
        panel(f, x + dx - 0.09, y + 0.41, x + dx + 0.09, h - 0.18, 0.258, shadow)
        panel(f, x + dx - 0.055, y + 0.48, x + dx + 0.055, h - 0.21, 0.278, brick)
      }
    }
  }
  beam(26.98, 27.72, 0.2, brick)
  beam(34.57, 35.92, 0.205, stone)
}

function elevation(f, bays, corner) {
  const { length: w, box } = f
  for (let i = 0; i <= bays.length; i++) {
    const l = i ? bays[i - 1][1] : 0, r = i === bays.length ? w : bays[i][0]
    box(l, 6.69, -0.02, r, 15.55, 0.255, ashlar)
    for (let y = 7.32; y < 15.4; y += 0.58) panel(f, l, y, r, y + 0.058, 0.263, shadow)
    box(l, 16.42, -0.01, r, 35.96, 0.25, stone)
    panel(f, l + 0.16, 16.5, r - 0.16, 35.88, 0.265, brick)
  }
  for (const [l, r] of bays) bay(f, l, r, corner ? 3 : 2)
  for (const [y, top, depth, color] of [
    [5.79, 6.56, 0.32, ashlar], [6.56, 6.68, 0.46, shadow], [6.68, 7.08, 0.52, stone],
    [15.18, 15.52, 0.3, stone], [15.52, 15.65, 0.39, shadow], [15.65, 16.02, 0.43, ashlar],
    [16.02, 16.2, 0.54, trim], [16.2, 16.64, 0.32, stone], [16.64, 16.94, 0.51, shadow],
    [27.58, 27.93, 0.31, ashlar], [27.93, 28.2, 0.43, trim], [28.2, 28.36, 0.35, head],
    [28.36, 28.88, 0.32, brick], [28.88, 29.12, 0.44, shadow],
    [35.92, 36.13, 0.39, shadow], [36.13, 36.5, 0.56, bronze], [36.5, 36.68, 0.7, metal],
    [36.68, 37.38, 0.67, bronze], [37.38, 37.64, 0.89, metal], [37.64, 38.14, 1.1, bronze],
  ]) box(corner ? 0 : -depth, y, -0.15, corner ? w : w + depth, top, depth, color)
  for (let x = 0.22; x < w - 0.14; x += 0.46) {
    panel(f, x - 0.13, 36.8, x + 0.13, 37.33, 0.72, head)
    panel(f, x - 0.09, 36.97, x + 0.09, 37.33, 0.76, 0x988a7a)
  }
}

// Dark portal with a small triangular crest at the south end of the Broadway wall.
function entrance(f) {
  const { face, box } = f
  box(0, -0.34, 0, 5.24, 5.79, 0.26, ashlar)
  panel(f, 1.12, 0, 3.81, 3.5, 0.27, metal)
  panel(f, 1.69, 0, 3.55, 2.94, 0.285, 0x1b2327)
  for (const x of [0.86, 3.77]) {
    box(x, -0.16, 0.25, x + 0.42, 5.18, 0.48, stone)
    box(x - 0.09, 4.98, 0.2, x + 0.51, 5.2, 0.58, trim)
  }
  box(0.75, 5.15, 0.15, 4.36, 5.48, 0.57, stone)
  box(1.02, 2.94, 0.26, 3.99, 3.26, 0.65, shadow)
  face([[1.03, 3.25, 0.59], [3.98, 3.25, 0.59], [2.5, 4.18, 0.59]], shadow)
  face([[1.36, 3.33, 0.61], [3.65, 3.33, 0.61], [2.5, 3.99, 0.61]], brick)
}

function base(f, edges) {
  const { box } = f
  for (let i = 0; i < edges.length; i++) {
    const x = edges[i]
    box(x - 0.4, -0.39, -0.01, x + 0.4, 5.8, 0.3, ashlar)
    box(x - 0.47, 5.32, 0, x + 0.47, 5.62, 0.38, stone)
    if (!i) continue
    const l = edges[i - 1] + 0.4, r = x - 0.4
    panel(f, l, -0.33, r, 5.79, 0.032, 0x31484e, 9.25)
    panel(f, l, 0.18, r, 1.79, 0.048, 0x82a8b0)
    for (let j = 1; j < 4; j++) {
      const t = l + j * (r - l) / 4
      panel(f, t - 0.03, 0, t + 0.03, 5.79, 0.067, metal)
    }
    for (const y of [0, 2.78, 5.51]) box(l, y, 0.01, r, y + 0.18, 0.16, bronze)
  }
}

export function draw(batch, { ring }) {
  const broadway = rowFrame(batch, ring[0], ring[1], grade)
  const warren = rowFrame(batch, ring[1], ring[2], grade)
  mass(warren, ring)
  elevation(broadway, [[2.18, 8.04], [9.93, 15.6]], true)
  const step = warren.length / 7
  elevation(warren, Array.from({ length: 7 }, (_, i) => [i * step + 1.02, i * step + 6.98]), false)
  entrance(broadway)
  base(broadway, [5.24, 8.97, broadway.length - 0.4])
  base(warren, [0.4, step, step * 2, step * 3, step * 4, step * 5, step * 6, warren.length - 0.4])
}
