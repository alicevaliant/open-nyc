import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'
import { wallPlan } from './facades.js'

const brick = 0x946b53, brickLight = 0xad7756, shadow = 0x473831
const stone = 0xc4ae91, cap = 0xdecdb3, slate = 0x716a60, iron = 0x24242a
const canvas = 0x242d35, pane = 0x52606a
const grade = -0.68

function panel(f, l, b, r, t, z, color, kind = 0) {
  f.face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], color, kind)
}

function heads(f, l, r, y, count, z = 0.035) {
  const w = (r - l) / count, radius = 0.33 * w
  for (let i = 0; i < count; i++) {
    const x = l + w * (i + 0.5)
    const p = (a) => [x + radius * Math.cos(Math.PI * a / 6), y + radius * Math.sin(Math.PI * a / 6), z]
    panel(f, x - radius, y - radius * 0.9, x + radius, y, z, shadow)
    for (let j = 0; j < 6; j++) f.face([[x, y, z], p(j), p(j + 1)], shadow)
  }
}

// A blank bond shader on the piers; every opening is a break in the wall
// plane, with four returns. The wide units have two narrow side lights.
function street(batch, f, [a, b]) {
  const code = wallPlan(f.length, 27.7, 1, f.length, 3, 0, 'blank').code
  function vertex(x, y) {
    const coord = (i) => (a[i] + (b[i] - a[i]) * x / f.length) * TILE / 4096
    return batch.vertex(coord(0), grade + y, coord(1), brick, 3, code, x / 2.4)
  }
  function bond(l, y, r, h) {
    batch.quad(vertex(l, y), vertex(r, y), vertex(r, h), vertex(l, h))
  }
  function reveal(l, y, r, h, z) {
    const corners = [[l, y], [r, y], [r, h], [l, h]]
    for (let i = 0; i < 4; i++) {
      const p = corners[i], q = corners[(i + 1) % 4]
      f.face([[...p, 0], [...q, 0], [...q, z], [...p, z]], shadow, 0, [1, 0.87, 0.6, 0.92][i])
    }
  }
  function sash(l, y, r, t, n) {
    reveal(l, y, r, t, -0.23)
    panel(f, l, y, r, t, -0.23, iron)
    panel(f, l + 0.065, y + 0.065, r - 0.065, t - 0.065, -0.21, pane, 9.375)
    panel(f, l, y + 0.84, r, y + 0.91, -0.145, iron)
    for (const u of n === 3 ? [0.24, 0.76] : n === 2 ? [0.5] : []) {
      const x = l + u * (r - l)
      f.box(x - 0.042, y, -0.216, x + 0.042, t, -0.113, iron)
    }
    f.box(l - 0.04, y - 0.078, -0.205, r + 0.04, y, 0.095, slate)
  }
  const bays = [[1.28, 0.91, 1], [2.76, 0.91, 1], [4.95, 0.96, 1], [8.2, 2.04, 3],
    [11.65, 1.55, 2], [14.22, 0.94, 1], [15.93, 0.94, 1], [18.48, 1.59, 2],
    [22.83, 2.07, 3], [25.65, 0.96, 1], [27.97, 0.96, 1], [29.42, 0.96, 1]]
  // The entrance and the western service door are cut deeper than the grilles.
  const ground = [[1.4, 3.1], [5.3, 7.1], [9.35, 9.98], [10.88, 11.52], [12.1, 13.44],
    [13.9, 16.3, true], [16.81, 18.24], [19.05, 19.68], [20.65, 21.28], [24.14, 26.5], [28.55, 29.83, true]]
  let edge = 0
  for (const [l, r, door] of ground) {
    bond(edge, -0.5, l, 2.65)
    reveal(l, -0.5, r, 2.65, door ? -0.52 : -0.23)
    if (door) {
      panel(f, l, -0.5, r, 2.65, -0.52, iron)
      for (const x of [l - 0.21, r]) f.box(x, -0.5, -0.12, x + 0.21, 2.71, 0.145, stone)
      f.box(l - 0.29, 2.65, -0.05, r + 0.29, 3.1, 0.2, stone)
    } else {
      panel(f, l, -0.5, r, 2.65, -0.23, shadow)
      for (let x = l + 0.08; x < r; x += 0.16) f.box(x - 0.019, -0.4, -0.125, x + 0.019, 2.5, -0.062, iron)
      for (const y of [0.48, 2.17]) f.box(l, y, -0.115, r, y + 0.065, -0.046, iron)
      for (const u of [l, r - 0.19]) f.box(u, 2.27, -0.14, u + 0.19, 2.65, 0.05, stone)
    }
    edge = r
  }
  bond(edge, -0.5, f.length, 2.65)
  const course = (l, r, y, h, from, to) => {
    let bottom = y
    for (let i = from; i < to; i++) {
      const sill = 3.91 + i * 3.035, top = sill + 1.93
      bond(l, bottom, r, sill)
      let edge = l
      for (const [x, w, n] of bays) {
        if (x < l || x > r) continue
        const left = x - w / 2, right = x + w / 2
        bond(edge, sill, left, top)
        sash(left, sill, right, top, n)
        if (i < 3 && (n === 3 || x === 25.65)) {
          panel(f, x - 0.43, sill - 0.57, x + 0.43, sill - 0.14, 0.026, slate)
          for (let j = 0; j < 5; j++) panel(f, x - 0.38, sill - 0.5 + j * 0.065, x + 0.38, sill - 0.472 + j * 0.065, 0.042, shadow)
        }
        edge = right
      }
      bond(edge, sill, r, top)
      bottom = top
    }
    bond(l, bottom, r, h)
  }
  course(0, f.length, 2.65, 27.73, 0, 8)
  for (const [l, r] of [[3.53, 10.45], [20.15, 27.1]]) course(l, r, 27.73, 33.85, 8, 10)
}

function trim(f) {
  // Dark canopy, balcony and five small openings within the stone surround.
  f.box(13.46, 2.72, -0.12, 16.74, 3.15, 2.81, canvas)
  f.box(13.38, 3.12, -0.05, 16.82, 3.21, 2.88, iron)
  for (const x of [13.61, 16.59]) f.box(x - 0.055, -0.4, 2.64, x + 0.055, 2.78, 2.75, iron)
  for (const x of [13.05, 16.66]) {
    f.box(x, 0, -0.11, x + 0.42, 6.42, 0.2, stone)
    for (let i = 0; i < 10; i++) panel(f, x, i * 0.63, x + 0.42, i * 0.63 + 0.034, 0.222, slate)
  }
  f.box(12.89, 5.9, -0.04, 17.24, 6.49, 0.22, stone)
  f.box(12.65, 6.45, -0.09, 17.48, 6.6, 0.27, cap)
  heads(f, 13.69, 16.48, 6.1, 5, 0.25)
  f.box(13.37, 3.64, -0.03, 16.83, 3.9, 0.54, stone)
  for (let i = 0; i < 19; i++) {
    const x = 13.52 + i * 0.174
    f.box(x, 3.87, 0.42, x + 0.036, 4.67, 0.48, iron)
  }
  f.box(13.48, 4.66, 0.39, 16.73, 4.73, 0.51, iron)
  for (const [l, r, y] of [[0, 3.53, 27.73], [10.45, 20.15, 27.73], [27.1, f.length, 27.73],
    [3.53, 10.45, 33.85], [20.15, 27.1, 33.85]]) {
    heads(f, l, r, y - 0.35, Math.round((r - l) / 0.66))
    f.box(l, y - 0.12, -0.32, r, y + 0.09, 0.18, stone)
    f.box(l, y + 0.09, -0.33, r, y + 0.17, 0.23, cap)
  }
  for (const [l, r] of [[0, 3.53], [27.1, f.length]]) {
    f.box(l, 3.52, -0.1, r, 3.72, 0.18, stone)
    for (let x = l; x < r - 0.15; x += 0.24) f.box(x, 3.41, 0, x + 0.13, 3.56, 0.135, brickLight)
  }
  for (const x of [3.32, 10.57, 19.87, 26.64, 30.19]) {
    for (let y = 0.9; y < 13; y += 1.42) panel(f, x, y, x + 0.24, y + 0.56, 0.016, stone)
  }
}

function shaft(f) {
  f.box(11.01, 36.72, -9.14, 19.66, 47.37, -3.06, brick)
  // The parapet stands above the shaft deck. A circular light sits over
  // two tall round heads in the photo; their lower edges are hidden.
  f.box(11.01, 47.31, -3.41, 19.66, 49.41, -3.06, brick)
  f.box(11.01, 47.34, -9.14, 11.36, 49.4, -3.38, brick)
  f.box(19.31, 47.34, -9.14, 19.66, 49.4, -3.38, brick)
  f.box(10.91, 49.37, -3.54, 19.76, 49.56, -2.98, slate)
  const rim = (x, y, r, full) => {
    const p = (i, a, z) => [x + a * Math.cos(Math.PI * i / 16), y + a * Math.sin(Math.PI * i / 16), z]
    for (let i = 0; i < (full ? 32 : 16); i++) {
      f.face([[x, y, -3.01], p(i, r, -3.01), p(i + 1, r, -3.01)], shadow)
      f.face([p(i, r, -3), p(i, r + 0.18, -2.86), p(i + 1, r + 0.18, -2.86), p(i + 1, r, -3)], full ? stone : brickLight)
    }
  }
  rim(15.33, 46.74, 0.71, true)
  for (const x of [13.56, 17.1]) {
    rim(x, 43.01, 1.38, false)
    panel(f, x - 1.38, 37.1, x + 1.38, 43.01, -3.01, shadow)
    for (const side of [-1, 1]) {
      const l = x + side * 1.46
      f.box(l - 0.092, 37.08, -3.08, l + 0.092, 43.04, -2.87, brickLight)
    }
  }
  for (let x = 11.24; x < 19.53; x += 0.79) f.box(x, 48.5, -3.07, x + 0.27, 49.28, -2.9, brickLight)
}

export function draw(batch, { ring }) {
  const [a, b] = ring, f = rowFrame(batch, a, b, grade)
  const dx = b[0] - a[0], dz = b[1] - a[1], k = TILE / (4096 * Math.hypot(dx, dz))
  const P = ring.map(([x, z]) => [k * ((x - a[0]) * dx + (z - a[1]) * dz), k * ((z - a[1]) * dx - (x - a[0]) * dz)])
  const point = (i, y) => [P[i][0], y, P[i][1]]
  for (let i = 1; i < P.length; i++) {
    const j = (i + 1) % P.length
    f.face([point(i, -0.53), point(j, -0.53), point(j, 27.73), point(i, 27.73)], brick)
  }
  const indices = earcut(P.flat())
  for (let i = 0; i < indices.length; i += 3) f.face(indices.slice(i, i + 3).map((j) => point(j, 27.73)), slate, 5)
  street(batch, f, ring)
  trim(f)
  for (const [l, r] of [[3.53, 10.45], [20.15, 27.1]]) {
    for (const x of [l, r]) f.face([[x, 27.73, 0], [x, 27.73, -3.06], [x, 33.85, -3.06], [x, 33.85, 0]], brick)
    f.face([[l, 27.73, -3.06], [r, 27.73, -3.06], [r, 33.85, -3.06], [l, 33.85, -3.06]], brick)
    f.face([[l, 33.85, 0], [l, 33.85, -3.06], [r, 33.85, -3.06], [r, 33.85, 0]], slate, 5)
  }
  f.box(3.84, 27.69, -23.26, 26.94, 33.81, -2.16, brick)
  f.box(4.54, 33.77, -20.79, 26.14, 36.78, -2.19, brick)
  for (const [l, r] of [[4.54, 9.94], [20.72, 26.14]]) {
    f.box(l, 33.84, -2.22, r, 36.78, -1.48, brick)
    f.box(l, 36.71, -1.84, r, 37.39, -1.46, stone)
  }
  f.box(8.62, 36.72, -15.76, 21.83, 41.32, -3.42, brick)
  f.box(11.4, 41.27, -14.84, 14.95, 45.23, -9.12, brick)
  shaft(f)
}
