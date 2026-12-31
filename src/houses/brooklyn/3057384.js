import earcut from 'earcut'
import { trimBands } from '../../kit/trim.js'
import { brickFace, rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { lettering } from '../../lettering.js'

const brick = 0x9a5140, stone = 0xe1d8c9, ash = 0xc9bfad, edge = 0xf1e8db
const shadow = 0x897968, iron = 0x292527, brass = 0xcfaa62, slate = 0x545a60

// The tall stone cheeks have much closer beds than the larger panels
// below. Stop at the edge of the moulded door frame.
function cheek(f, l, r, b, t, count) {
  f.box(l, b, -0.31, r, t, 0.035, ash)
  const pitch = (t - b) / count
  for (let i = 0; i < count; i++) {
    const y = b + i * pitch
    f.box(l, y + 0.012, 0.029, r, y + pitch - 0.012, 0.076, i % 3 === 1 ? 0xdad0c1 : stone)
  }
}

// Three separate openings within a common stone casing. The lower lights
// have three tall shaded panes over a much shorter dark pane.
function triplet(f, x, upper) {
  const { box } = f
  const b = upper ? 7.97 : 2.76, t = upper ? 9.3 : 5.75
  for (let i = -1; i <= 1; i++) {
    const c = x + i, l = c - 0.36, r = c + 0.36
    panel(f, l, b, r, t, -0.23, 0x35444e, 9.375)
    const shade = b + (upper ? 0.38 : 0.58)
    panel(f, l, shade, r, t, -0.21, upper ? 0x899799 : 0xa1a9a7)
    for (const y of upper ? [shade, b + 0.71] : [shade, b + 1.22, b + 2.07])
      box(l, y, -0.22, r, y + 0.043, -0.15, stone)
    for (const j of [l, r - 0.037]) box(j, b, -0.245, j + 0.037, t, -0.135, ash)
  }
  for (const c of [x - 0.5, x + 0.5]) {
    box(c - 0.14, b, -0.256, c + 0.14, t, 0.06, ash)
    box(c - 0.099, b, 0.025, c + 0.099, t, 0.11, stone)
  }
  for (const l of [x - 2, x + 1.36]) {
    if (upper) box(l, b, -0.26, l + 0.64, t, 0.049, stone)
    else cheek(f, l, l + 0.64, b, t, 10)
  }
  box(x - 1.6, b - 0.14, -0.274, x + 1.6, b, upper ? 0.146 : 0.23, edge)
  box(x - 2, t, -0.28, x + 2, t + 0.37, 0.09, stone)
  for (let i = -3; i <= 3; i++) {
    const l = x + i * 0.4, r = x + i * 0.47
    f.face([[l, t, 0.1], [l + 0.015, t, 0.1], [r + 0.015, t + 0.37, 0.1], [r, t + 0.37, 0.1]], shadow)
  }
  box(x - 0.15, t - 0.06, 0.064, x + 0.15, t + 0.54, 0.168, edge)
}

function portal(f, x) {
  const { box } = f
  box(x - 1, 1, -0.36, x + 1, 5.42, -0.25, iron)
  for (const j of [-1, 1]) {
    const c = x + j * 0.45
    panel(f, c - 0.37, 1.64, c + 0.37, 3.92, -0.236, 0x151a1b, 9.375)
    panel(f, c - 0.37, 1.14, c + 0.37, 1.54, -0.23, 0x45413f)
    for (const a of [c - 0.423, c + 0.377]) box(a, 1.05, -0.26, a + 0.046, 3.98, -0.18, 0x464140)
    const a = x + j * 0.12
    box(a - 0.023, 2.01, -0.237, a + 0.023, 2.43, -0.109, brass)
    box(c - 0.435, 1.51, -0.25, c + 0.435, 1.62, -0.18, 0x514843)
  }
  box(x - 1, 3.99, -0.25, x + 1, 4.24, -0.12, 0x554941)
  for (const c of [x - 0.635, x, x + 0.635]) panel(f, c - 0.27, 4.36, c + 0.27, 5.29, -0.23, 0x191d20, 9.375)
  lettering(f, '496', x, 4.66, -0.131, 0.55, 0.247, brass, 0.83, 0)
  for (const l of [x - 2, x + 1]) cheek(f, l, l + 1, 1, 5.42, 14)
  box(x - 2, 5.42, -0.31, x + 2, 7.43, 0.04, stone)
  for (const s of [-1, 1]) {
    const a = x + 1.114 * s
    box(a - 0.12, 1, -0.26, a + 0.12, 5.71, 0.14, ash)
    box(a - 0.076, 1, 0.13, a + 0.076, 5.71, 0.19, edge)
    box(a - 0.032, 1, 0.18, a + 0.032, 5.71, 0.208, shadow)
  }
  box(x - 1.31, 5.42, -0.26, x + 1.31, 5.76, 0.161, ash)
  box(x - 1.45, 5.71, 0.08, x + 1.45, 5.85, 0.26, edge)
  box(x - 0.19, 5.86, 0.037, x + 0.19, 6.47, 0.181, ash)
}

// Under the upper sill belt a broad recessed field sits between narrow
// channelled end blocks. The one over the entrance reads warmer.
function spandrel(f, x, entry) {
  const { box } = f
  trimBands(f, x - 1.47, x + 1.47, [
    [6.44, 6.57, 0, 0.03, 0.17, edge],
    [6.57, 7.27, 0, 0.03, 0.068, entry ? 0xcbb19d : ash],
    [7.27, 7.43, 0.08, 0.03, 0.2, stone],
    [7.43, 7.51, 0.45, 0.12, 0.24, edge],
  ])
  for (const l of [x - 1.94, x + 1.47]) {
    box(l, 6.45, 0.03, l + 0.47, 7.43, 0.13, stone)
    for (const a of [0.08, 0.2, 0.32]) panel(f, l + a, 6.57, l + a + 0.07, 7.29, 0.14, ash)
  }
}

function approach({ box, face }, x) {
  box(x - 1.86, -0.4, 0, x + 1.86, 1.03, 1.75, ash)
  for (let i = 0; i < 7; i++) {
    const y = (7 - i) * 1.03 / 8, z = 1.75 + 0.405 * i
    box(x - 1.86, -0.4, z, x + 1.86, y, z + 0.405, stone)
    box(x - 1.86, y - 0.043, z + 0.36, x + 1.86, y, z + 0.445, ash)
  }
  for (const s of [-1, 1]) {
    const c = x + s * 2.11
    box(c - 0.25, -0.4, 0.04, c + 0.25, 1.83, 1.8, ash)
    for (const u of [c - 0.25, c + 0.25])
      face([[u, -0.4, 1.8], [u, 1.83, 1.8], [u, 0.83, 4.62], [u, -0.4, 4.62]], ash)
    face([[c - 0.25, 1.83, 1.8], [c + 0.25, 1.83, 1.8], [c + 0.25, 0.83, 4.62], [c - 0.25, 0.83, 4.62]], stone)
    box(c - 0.31, -0.41, 4.43, c + 0.31, 0.91, 4.98, ash)
    box(c - 0.35, 0.86, 4.4, c + 0.35, 0.98, 5.02, stone)
    box(c - 0.055, 1.81, 1.24, c + 0.055, 3.59, 1.35, iron)
    box(c - 0.116, 3.51, 1.17, c + 0.116, 3.65, 1.42, iron)
    const point = (i, r, h) => [c + r * Math.cos(i * Math.PI / 5), h, 1.3 + r * Math.sin(i * Math.PI / 5)]
    for (let i = 0; i < 10; i++) {
      for (const [r, h, t, y] of [[0.09, 3.65, 0.25, 3.8], [0.25, 3.8, 0.22, 3.99], [0.22, 3.99, 0.04, 4.1]])
        face([point(i, r, h), point(i + 1, r, h), point(i + 1, t, y), point(i, t, y)], 0xffefc7)
    }
  }
  for (const z of [1.76, 3.12, 4.5]) {
    const y = 1.02 - 0.32 * (z - 1.76)
    box(x - 0.026, y - 0.08, z - 0.03, x + 0.026, y + 0.91, z + 0.03, iron)
  }
  for (const y of [0.95, 1.007]) face([[x - 0.037, y + 0.91, 1.72], [x + 0.037, y + 0.91, 1.72], [x + 0.037, y, 4.58], [x - 0.037, y, 4.58]], iron)
}

function crown(f, w) {
  const { box } = f
  box(0, 9.67, -0.34, w, 10.42, 0.051, stone)
  box(0, 10.42, -0.33, w, 10.85, 0.16, ash)
  box(0, 10.85, -0.34, w, 11.12, 0.54, stone)
  box(0, 11.09, 0.45, w, 11.18, 0.61, edge)
  const n = Math.round(w / 0.61)
  for (let i = 0; i < n; i++) {
    const c = w * (i + 0.5) / n
    box(c - 0.12, 10.47, 0.14, c + 0.12, 10.85, 0.41, stone)
    box(c - 0.15, 10.76, 0.15, c + 0.15, 10.85, 0.475, edge)
  }
  box(0, 11.12, -0.35, w, 11.58, 0, brick)
  box(0, 11.58, -0.4, w, 11.72, 0.045, edge)
  box(0, 7.43, -0.34, w, 7.77, 0.14, edge)
}

// The pale sill carries across three sunk panels, each over a dark
// basement light. Cut the openings out of the plinth, not into the walk.
function apron(f, x) {
  const { box } = f
  for (const l of [x - 2, x + 1.5]) box(l, 1, -0.32, l + 0.5, 2.76, 0.085, stone)
  trimBands(f, x - 1.5, x + 1.5, [
    [1, 1.16, 0, -0.32, 0.085, ash],
    [2.24, 2.43, 0, -0.32, 0.085, ash],
    [2.43, 2.62, 0, -0.32, 0.18, stone],
  ])
  let left = x - 2
  for (const c of [x - 1, x, x + 1]) {
    const l = c - 0.38, r = c + 0.38
    box(left, 0.08, -0.34, l, 0.46, 0.031, ash)
    panel(f, l, 0.08, r, 0.46, -0.17, iron)
    left = r
    for (const a of [c - 0.5, r]) box(a, 1.16, -0.32, a + 0.12, 2.24, 0.085, stone)
    panel(f, l, 1.16, r, 2.24, -0.03, stone, 0, 0.92)
  }
  box(left, 0.08, -0.34, x + 2, 0.46, 0.031, ash)
}

function front(f) {
  const { length: w, box } = f
  const centers = [5, 11.35, 17.56]
  let left = 0
  // Carry the same brick coordinates across all four fields, including
  // the broad pier on the right of the photograph.
  function pier(l, r) {
    box(l, 1, -0.33, r, 9.67, -0.015, brick)
    panel(f, l, 1, r, 9.67, 0, brick, brickFace)
    box(l, 0.08, -0.34, r, 0.46, 0.031, ash)
  }
  box(0, -0.42, -0.34, w, 0.08, 0.031, ash)
  box(0, 0.46, -0.34, w, 1, 0.031, ash)
  for (const x of centers) {
    pier(left, x - 2)
    if (x === centers[1]) {
      box(x - 2, 0.08, -0.34, x + 2, 0.46, 0.031, ash)
      portal(f, x)
      approach(f, x)
    } else {
      triplet(f, x, false)
      apron(f, x)
      box(x - 2, 6.12, -0.31, x + 2, 7.43, 0.043, stone)
    }
    spandrel(f, x, x === centers[1])
    box(x - 2, 7.77, -0.33, x + 2, 7.97, 0.045, stone)
    triplet(f, x, true)
    left = x + 2
  }
  pier(left, w)
  crown(f, w)
}

// Four steep pitches break into a shallow pair above the reading room.
// A notch in the back pitch opens over the low rear wing.
function roof({ box, face, length: w }) {
  const a = [0, 11, 0], b = [w, 11, 0], c = [22.28, 11, -14.1], d = [0.03, 11, -14.1]
  const l = [4.55, 14.5, -4.25], r = [18.53, 14.5, -4.25]
  const p = [4.55, 14.5, -10], q = [18.53, 14.5, -10]
  const s = [4.55, 14.76, -7.1], t = [18.53, 14.76, -7.1]
  face([a, b, r, l], slate)
  face([a, l, p, d], slate, 0, 0.86)
  face([b, c, q, r], slate, 0, 0.92)
  face([l, r, t, s], slate)
  face([s, t, q, p], slate, 0, 0.91)
  for (const v of [[l, p, s], [r, t, q]]) face(v, slate)
  const h = 12.45
  const m = [8.4, h, -12.4], n = [14.1, h, -12.4]
  face([p, q, n, m], slate, 0, 0.82)
  face([d, p, m, [8.4, 11, -14.1]], slate, 0, 0.82)
  face([c, q, n, [14.1, 11, -14.1]], slate, 0, 0.82)
  for (const v of [m, n]) {
    const x = v[0]
    face([v, [x, 11, -14.1], [x, 7.39, -14.1], [x, 7.39, -12.4]], brick)
  }
  box(8.4, 7.39, -12.4, 14.1, h, -12.2, brick)
  for (const [l, r] of [[0.03, 8.4], [14.1, 22.28]]) box(l, 7.39, -14.1, r, 11, -13.78, brick)
  box(15.22, 7.39, -17.05, 20.68, 10.37, -14.1, 0x887869)
  box(15.16, 10.37, -17.12, 20.74, 10.43, -14, slate)
}

export function draw(batch, { ring }) {
  const wall = i => rowFrame(batch, ring[i], ring[(i + 1) % ring.length], -0.68)
  const f = wall(0)
  front(f)
  roof(f)
  const rear = [[0.03, 14.1], [0.03, 14.21], [0.92, 14.07], [1.05, 20.47], [5.66, 20.63],
    [5.79, 27.03], [17.69, 26.92], [17.54, 28.78], [18.42, 28.75], [18.42, 20.68],
    [22.18, 20.68], [22.28, 14.1], [14.1, 14.1], [14.1, 12.4], [8.4, 12.4], [8.4, 14.1]]
  const corner = [[18.42, 28.75], [21.19, 28.64], [23.36, 25.08], [23.59, 20.91], [22.18, 20.68], [18.42, 20.68]]
  for (const [points, y] of [[rear, 7.39], [corner, 4.64]]) {
    const ids = earcut(points.flat())
    for (let i = 0; i < ids.length; i += 3)
      f.face(ids.slice(i, i + 3).map(j => [points[j][0], y, -points[j][1]]), slate)
  }
  f.box(18.25, 4.63, -28.75, 18.42, 7.39, -20.68, brick)
  f.box(18.42, 4.63, -20.68, 22.18, 7.39, -20.45, brick)
  for (let i = 1; i < ring.length; i++) {
    const side = wall(i)
    if (i === 1 || i === 12) {
      const l = 0
      side.box(l, -0.42, -0.29, i === 1 ? 14.1 : side.length, 9.67, 0, brick)
      side.box(l, -0.42, -0.31, i === 1 ? 14.1 : side.length, 1, 0.04, ash)
      crown(side, i === 1 ? 14.1 : side.length)
      if (i === 1) {
        for (const a of [2.6, 5.75, 8.57, 11.8]) side.box(a, 1, -0.06, a + 0.54, 9.67, 0.105, stone)
        side.box(14.1, -0.42, -0.33, side.length, 7.39, 0, brick)
      }
    } else if (i === 5) {
      side.box(0, -0.42, -0.35, 2.77, 4.64, 0, brick)
      side.box(2.77, -0.42, -0.35, side.length, 7.39, 0, brick)
    } else side.box(0, -0.42, -0.29, side.length, i < 5 ? 4.64 : 7.39, 0, brick)
  }
}
