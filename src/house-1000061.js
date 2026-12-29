import earcut from 'earcut'
import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

const cream = 0xe7cba0, band = 0xc48165, brick = 0xb3634c, cap = 0xaca197
const dark = 0x302c30, rail = 0x433733, lintel = 0xf0dfc3
const floor = 2.99

// x follows the southwest chamfer; d is positive inwards. Only the bottom
// volume occupies the whole polygon. The tower stops short of both lot ends.
function mass(f, ring) {
  const { face, box, length } = f
  const [[x, z], [X, Z]] = ring
  const scale = (TILE / 4096) ** 2 / length
  const base = ring.map(([a, b]) => [
    ((a - x) * (X - x) + (b - z) * (Z - z)) * scale,
    ((a - x) * (Z - z) - (b - z) * (X - x)) * scale,
  ])
  const lerp = (a, b, t) => a.map((q, i) => q + (b[i] - q) * t)
  const north = lerp(base[0], base[8], 0.52), south = lerp(base[1], base[2], 0.55)
  const plan = [base[0], base[1], south, [19.62, 20.47], [16.47, 21.92], ...base.slice(4, 6), north]
  function volume(poly, y, h, first = 0) {
    const at = (i, Y) => [poly[i][0], Y, -poly[i][1]]
    for (let i = first; i < poly.length; i++) {
      const j = (i + 1) % poly.length
      face([at(i, y), at(j, y), at(j, h), at(i, h)], brick, 0.25, i % 2 ? 0.94 : 0.83)
    }
    const ids = earcut(poly.flat())
    for (let i = 0; i < ids.length; i += 3) face(ids.slice(i, i + 3).map((j) => at(j, h)), cap)
  }
  // Front is built separately with piers, deep loggia slots and recessed glass.
  volume(base, -1.32, 34.85, 1)
  volume(plan, 34.85, 71.5, 1)
  volume([[1.8, 4.6], [19.9, 4.6], [19.9, 16.6], [1.8, 16.6]], 71.5, 74.05)
  volume([
    lerp(base[0], north, 0.15), [2.2, 1.08], [2.2, 5.78], [19.5, 5.78], [19.5, 1.46],
    lerp(base[1], south, 0.15), south, [21.1, 18.95], [17.9, 18.95], [17.9, 16.24], [0, 16.24], north,
  ], 71.5, 77.1)
  box(7.9, 77.09, -16.04, 13.73, 81.1, -6, 0xb59c87)
  box(8.45, 81.05, -12.04, 13.79, 84.35, -6.5, 0x8a8178)
}

function panel(f, l, y, r, h, z, color, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function sash(f, l, r, y, z, finish, tint) {
  const c = (l + r) / 2
  panel(f, l, y, r, y + 1.66, z, dark)
  panel(f, l + 0.055, y + 0.06, r - 0.055, y + 1.58, z + 0.012, tint, 9.375)
  if (r - l > 2) {
    for (const m of [l + 0.72, r - 0.72]) panel(f, m, y, m + 0.036, y + 1.65, z + 0.027, rail)
  } else panel(f, c - 0.023, y, c + 0.023, y + 1.65, z + 0.027, rail)
  // Paired dark grilles cut through the spandrel below each opening.
  for (const a of [c - 0.46, c + 0.055]) panel(f, a, y - 0.49, a + 0.405, y - 0.25, finish, dark)
}

function river(f) {
  const { face, box, length: w } = f
  const bays = [[2.15, 5.13], [6.48, 8.28], [9.44, 12.42], [13.58, 15.38], [16.73, 19.71]]
  box(0, -1.32, -0.25, w, 3.81, 0, cream)
  for (const [l, r] of [[0, 0.4], [1.72, 2.15], [5.13, 6.48], [8.28, 9.44], [12.42, 13.58], [15.38, 16.73], [19.71, w - 1.72], [w - 0.4, w]]) {
    box(l, 3.8, -0.92, r, 71.49, 0, cream)
  }
  for (let i = 0; i < 22; i++) {
    const y = 4.5 + floor * i
    for (const [l, r] of bays) {
      // Sill, lintel and jamb returns join the glass plane to the street plane.
      panel(f, l, y - 1.33, r, y, 0, cream)
      for (const x of [l, r]) face([[x, y, 0], [x, y, -0.16], [x, y + 1.66, -0.16], [x, y + 1.66, 0]], band)
      for (const h of [y, y + 1.66]) face([[l, h, 0], [r, h, 0], [r, h, -0.16], [l, h, -0.16]], h === y ? lintel : rail)
      sash(f, l, r, y, -0.155, 0.022, (i + l) % 4 < 1 ? 0x78929a : 0x495b68)
    }
    for (const l of [0.4, w - 1.72]) {
      panel(f, l, y - 1.33, l + 1.32, y, 0, cream)
      panel(f, l, y, l + 1.32, y + 1.66, -0.91, dark)
      for (const h of [y, y + 1.66]) face([[l, h, 0], [l + 1.32, h, 0], [l + 1.32, h, -0.91], [l, h, -0.91]], h === y ? band : rail)
    }
    for (const t of [0.13, 0.92]) panel(f, 8.28, y + t, 9.44, y + t + 0.16, 0.014, band)
    for (const t of [0.13, 0.92]) panel(f, 12.42, y + t, 13.58, y + t + 0.16, 0.014, band)
    for (const t of [0.13, 0.81]) panel(f, 5.14, y - 1.33 + t, 16.72, y - 1.17 + t, 0.014, band)
  }
  box(0, 68.95, -0.6, w, 71.4, 0.01, cream)
  box(-0.04, 71.35, -0.39, w + 0.04, 71.56, 0.125, lintel)
}

function flank(f, left) {
  const { length, box } = f
  const w = length * (left ? 0.52 : 0.55)
  const at = (x) => left ? length - x : x
  const side = (a, b) => left ? [at(b), at(a)] : [a, b]
  const [l, r] = side(0.02, 1.72)
  for (let i = 0; i < 24; i++) {
    const y = 4.5 + i * floor
    if (i < 22) {
      panel(f, l, y - 0.67, r, y + 2.32, 0.027, 0x352c2c)
      box(l, y - 0.79, -0.035, r, y - 0.64, 0.34, lintel)
      panel(f, l, y + 0.25, r, y + 0.34, 0.32, rail)
      for (let j = 0; j < 7; j++) {
        const x = l + j * 0.25
        panel(f, x, y - 0.65, x + 0.033, y + 0.26, 0.31, rail)
      }
    }
    for (const pair of [[2.09, 3.98], [5.17, 8.1], [9.12, 10.91]]) {
      const [a, b] = side(...pair)
      sash(f, a, b, y, 0.04, 0.042, i % 4 === 1 ? 0x647884 : 0x414c5c)
      panel(f, a - 0.1, y + 1.66, b + 0.1, y + 1.8, 0.09, 0x8d4937)
    }
  }
  const [a, b] = side(w * 0.15, w)
  box(a, 76.83, -0.18, b, 77.25, 0.15, band)
}

export function draw(batch, spec) {
  const ring = spec.ring
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  mass(f, ring)
  river(f)
  flank(rowFrame(batch, ring.at(-1), ring[0], -0.68), true)
  flank(rowFrame(batch, ring[1], ring[2], -0.68), false)
}
