import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

function panel({ face }, l, y, r, t, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, t, z], [l, t, z]], color, kind)
}

const brick = 0x987756, flank = 0x927457, dark = 0x71543c, buff = 0xb69870
const stone = 0xe2d7bf, shade = 0xa0967f, bronze = 0x785638, bronzeShade = 0x40342c
const glass = 0x557588, sash = 0x2c3133

function shell(batch, ring, roof) {
  const top = ring.map(([x, z]) => batch.vertex(
    x * TILE / 4096, roof - 0.68, z * TILE / 4096, 0xb5a89c, 1, 5,
  ))
  for (const j of earcut(ring.flat())) batch.indices.push(top[j])
  for (let i = 1; i < ring.length - 1; i++) {
    const f = rowFrame(batch, ring[i], ring[(i + 1) % ring.length], -0.68)
    panel(f, 0, -1.32, f.length, roof, 0, flank)
  }
}

// A recessed strip, open at the front, stone or brick returns around it.
function reveal({ face }, l, y, r, t, depth, color) {
  const corners = [[l, y], [r, y], [r, t], [l, t]]
  for (let i = 0; i < 4; i++) {
    const a = corners[i], b = corners[(i + 1) % 4]
    face([[...a, 0], [...b, 0], [...b, -depth], [...a, -depth]], color, 0, [1, 0.76, 0.53, 0.88][i])
  }
}

function lobby(f, axes) {
  const { box, length: w } = f
  let previous = 0
  for (const x of [axes[1], axes[2], 13, axes[5], axes[6]]) {
    const main = x === 13, radius = main ? 1.85 : 0.92
    const l = x - radius, r = x + radius, y = main ? 0 : 1.14
    panel(f, previous, -1.32, l, 9.58, 0, stone)
    panel(f, l, -1.32, r, y, 0, shade)
    panel(f, l, 8.05, r, 9.58, 0, stone)
    previous = r
    reveal(f, l, y, r, 8.05, 0.49, shade)
    panel(f, l, y, r, 8.05, -0.49, bronzeShade)
    for (const [bottom, top] of [[y + 0.15, 3.27], [4.35, 7.88]]) {
      panel(f, l + 0.13, bottom, r - 0.13, top, -0.445, glass, 9.375)
      for (const u of main ? [l + 0.92, x, r - 0.92] : [x])
        box(u - 0.047, bottom, -0.47, u + 0.047, top, -0.33, bronzeShade)
    }
    for (const h of [5.48, 6.75]) box(l, h, -0.53, r, h + 0.11, -0.31, bronzeShade)
    box(l + 0.07, 3.4, -0.55, r - 0.07, 4.24, -0.32, bronze)
    for (let u = l + 0.2; u < r - 0.2; u += 0.24)
      panel(f, u, 3.51, u + 0.08, 4.11, -0.27, bronzeShade)
    if (main) {
      box(l, -0.43, -0.54, r, 0.08, 0.21, shade)
      for (const u of [x - 0.14, x + 0.14]) box(u - 0.035, 0.96, -0.45, u + 0.035, 1.65, -0.18, bronze)
    } else box(l - 0.14, 0.97, -0.55, r + 0.14, 1.16, 0.17, stone)
  }
  panel(f, previous, -1.32, w, 9.58, 0, stone)
  for (const x of [3.56, 7.12, 10.67, 15.33, 19.08, 22.92]) {
    box(x - 0.21, -0.49, -0.07, x + 0.21, 9.42, 0.13, stone)
    box(x - 0.32, -0.47, -0.1, x + 0.32, 1.11, 0.19, shade)
  }
  box(0, 9.46, -0.08, w, 10.79, 0.09, stone)
  for (const y of [9.43, 10.61]) box(0, y, -0.11, w, y + 0.16, 0.29, shade)
  for (let x = 0.12; x < w - 0.13; x += 0.37) box(x, 9.23, -0.03, x + 0.19, 9.44, 0.2, shade)
  for (const x of axes)
    for (const a of [-0.42, -0.14, 0.14, 0.42]) panel(f, x + a - 0.08, 9.64, x + a + 0.08, 10.59, 0.14, dark)
}

function tiers(f, axes, { roof, sills }, start, bottom) {
  const { box, length: w } = f
  let previous = 0
  for (const [i, x] of axes.entries()) {
    const outer = i === 0 || i === axes.length - 1
    const r = outer ? 0.55 : 0.74
    panel(f, previous, bottom, x - r, roof, 0, brick)
    previous = x + r
    let last = bottom
    for (let j = start; j < sills.length; j++) {
      const y = sills[j], t = y + (j === 0 ? 2.79 : 2.12)
      panel(f, x - r, last, x + r, y, 0, brick)
      reveal(f, x - r, y, x + r, t, 0.22, dark)
      panel(f, x - r, y, x + r, t, -0.22, sash)
      panel(f, x - r + 0.065, y + 0.08, x + r - 0.065, t - 0.09, -0.19, glass, 9.375)
      const rail = y + (t - y) * 0.53
      panel(f, x - r, rail - 0.06, x + r, rail + 0.06, -0.13, sash)
      box(x - r - 0.07, y - 0.096, -0.21, x + r + 0.07, y + 0.015, 0.09, buff)
      last = t
    }
    panel(f, x - r, last, x + r, roof, 0, brick)
    if (i) {
      const pier = (axes[i - 1] + x) / 2
      box(pier - 0.26, bottom, -0.08, pier + 0.26, roof - 0.6, 0.12, brick)
      box(pier - 0.32, roof - 1.23, -0.09, pier + 0.32, roof, 0.23, buff)
      for (const a of [-0.18, 0, 0.18])
        panel(f, pier + a - 0.04, roof - 1.16, pier + a + 0.04, roof - 0.12, 0.27, dark)
    }
  }
  panel(f, previous, bottom, w, roof, 0, brick)
  box(0, roof - 0.22, -0.12, w, roof, 0.16, buff)
}

export function draw(batch, { ring, fit }) {
  shell(batch, ring, fit.roof)
  const west = rowFrame(batch, ring[0], ring[1], -0.68)
  lobby(west, fit.west)
  tiers(west, fit.west, fit, 0, 10.78)
  // Above the neighboring low part only. Keep the generated cap and tower.
  const side = rowFrame(batch, ring.at(-1), ring[0], -0.68)
  panel(side, 0, -1.32, side.length, 29.21, 0, flank)
  tiers(side, fit.returnAxes, fit, 5, 29.21)
}
