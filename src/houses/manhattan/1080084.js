import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

// The gable ridge runs away from Lafayette. Split the rear edge too:
// the jog in the last few metres belongs to this footprint, not its neighbour.
function shell({ length, face, box }, ring, { gable, blocks }) {
  const [a, b] = ring
  const [high, slope, ridge] = gable
  const k = (TILE / 4096) ** 2 / length
  const u = (b[0] - a[0]) * k, v = (b[1] - a[1]) * k
  const plan = ring.map(([x, z]) => [u * (x - a[0]) + v * (z - a[1]), u * (z - a[1]) - v * (x - a[0])])
  const top = ([x, z], y = high - slope * Math.abs(x - ridge)) => [x, y, z]
  const [p, q, r, s, t, w] = plan
  const start = [ridge, 0], end = [ridge, r[1] + (s[1] - r[1]) * (ridge - r[0]) / (s[0] - r[0])]
  for (const side of [[p, start, end, s, t, w], [start, q, r, end]]) {
    const ids = earcut(side.flat())
    for (let i = 0; i < ids.length; i += 3) {
      face(ids.slice(i, i + 3).map(j => top(side[j])), 0x706862, 5)
    }
  }
  for (const [l, h] of [[r, end], [end, s], [s, t], [t, w], [w, p]]) {
    face([top(l, -1.4), top(h, -1.4), top(h), top(l)], brick, 0, 0.74)
  }
  for (const [l, r, d, far, height] of blocks) {
    box(l, 27.7, -far, r, height - 0.12, -d, 0x83695a)
    box(l - 0.04, height - 0.12, -far - 0.04, r + 0.04, height, -d + 0.04, 0x5b5351, 5)
  }
}

const brick = 0xa85c45, rim = 0xc57b57, base = 0x753f35, trim = 0xbf9678
const frame = 0x462f2a, shadow = 0x522f29, glass = 0x425362

// Punch real reveals in both walls. Small segmental heads alternate with
// round ones; the giant arches enclose several tiers of sash, not one pane.
function elevation({ face, box, length: w }, [height, slope, ridge], side) {
  const peak = height - slope * ridge, end = height - slope * (w - ridge)
  const crown = side ? [[w, 27.815], [0, 27.85]] : [[w, end], [ridge, height], [0, peak]]
  const wall = [[0, -1.4], [w, -1.4], ...crown], cuts = []
  function panel(l, b, r, t, z, color, kind = 0) {
    face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], color, kind)
  }
  function arch(x, width, sill, top, rise, rows = [], entry = false) {
    const a = width / 2, l = x - a, r = x + a, y = top - rise
    const large = width > 1.9, n = large ? 12 : 6, z = large ? -0.66 : -0.255
    const arc = (i, off = 0) => {
      const t = Math.PI * i / n
      return [x + (a + off) * Math.cos(t), y + (rise + off) * Math.sin(t)]
    }
    const loop = [[l, sill], [r, sill]]
    for (let i = 0; i <= n; i++) loop.push(arc(i))
    cuts.push(wall.length)
    wall.push(...loop)
    for (let i = 0; i < loop.length; i++) {
      const p = loop[i], q = loop[(i + 1) % loop.length]
      face([[...p, 0], [...q, 0], [...q, z], [...p, z]], i ? shadow : trim, 0, i === 1 ? 0.88 : 0.7)
      if (i > 0 && i < loop.length - 1) face([[l, sill, z], [...p, z], [...q, z]], glass, 9.375)
    }
    if (large) {
      for (let j = 0; j < n; j++) {
        face([[...arc(j), 0.022], [...arc(j + 1), 0.022], [...arc(j + 1, 0.19), 0.022], [...arc(j, 0.19), 0.022]],
          j % 2 ? rim : 0xb86c4e)
      }
      for (const h of rows) box(l, h - 0.13, z, r, h + 0.13, -0.28, base)
    }
    const cols = large ? side ? 3 : 4 : 2
    for (let j = 1; j < cols; j++) {
      const u = l + width * j / cols
      panel(u - 0.037, sill, u + 0.037, y + rise * Math.sqrt(1 - ((u - x) / a) ** 2) - 0.04, z + 0.04, frame)
    }
    let bottom = sill
    for (const h of [...rows, top]) {
      const bar = bottom + (h - bottom) * 0.55
      panel(l, bar - 0.046, r, bar + 0.046, z + 0.054, frame)
      bottom = h
    }
    if (!large) panel(l, sill - 0.085, r, sill, 0.03, trim)
    if (entry) {
      const t = side ? 2.87 : 4.13, color = side ? 0xc7af8a : frame, leaf = side ? 0.81 : 1.19
      panel(l, sill, r, t, z + 0.09, base)
      for (const i of [-1, 1]) {
        const u = x + i * (leaf / 2 + 0.015)
        box(u - leaf / 2, sill, z + 0.1, u + leaf / 2, t, z + 0.16, color)
        for (const j of [-1, 1]) {
          const v = u + j * leaf * 0.212
          panel(v - leaf * 0.158, sill + 0.73, v + leaf * 0.158, t - 0.13, z + 0.19, 0x263039, 9.375)
        }
        panel(u - 0.3 * i - 0.03, sill + 0.78, u - 0.3 * i + 0.03, sill + 1.16, z + 0.22, trim)
      }
      box(l, t, z, r, t + 0.17, -0.15, trim)
    }
  }

  const wings = side ? [2.05, 17.18] : [2.58, 5.02, 26.03, 28.42]
  const centers = side ? [5.14, 8.11, 11.08, 14.05] : [9.48, 15.54, 21.59]
  for (const x of wings) {
    const size = side ? 1.03 : 1.42
    if (side && x > 16) arch(x, 1.27, 0.1, 4.08, 0.74)
    else arch(x, size, 3.07, 5.48, 0.18)
    arch(x, size, 6.92, 9.04, 0.61)
    arch(x, size * 0.89, 10.39, 12.67, 0.13)
    arch(x, size, 13.99, 16.2, 0.16)
    arch(x, size, 17.34, 19.61, 0.62)
    arch(x, size, 20.96, 23.13, 0.63)
    arch(x, size * 0.85, 24.53, side ? 26.68 : 26.82, 0.59)
  }
  for (const [i, x] of centers.entries()) {
    if (side) {
      arch(x, 2.09, i === 1 || i === 2 ? 0.25 : 2.03, 5.79, 0.35, [], i === 1 || i === 2)
      arch(x, 2.14, 6.84, 9.25, 1.05)
      arch(x, 2.24, 13.98, 19.74, 1.19, [16.51])
    } else {
      arch(x, i === 1 ? 4.48 : 4.16, i === 1 ? 1.54 : 2.56, 9.04, 2.07, [5.92], i === 1)
      arch(x, 4.51, 13.74, 23.14, 2.02, [16.35, 19.4])
    }
    for (const o of side ? [-0.64, 0.64] : [-1.64, 0, 1.64]) arch(x + o, side ? 0.96 : 1.17, 10.38, 12.64, 0.12)
    for (const o of side ? [-0.74, 0.74] : [-2.01, 0, 2.01]) {
      arch(x + o, side ? 1.01 : 1.19, 24.53, side ? 26.68 : 26.82, 0.59)
      if (side) arch(x + o, 1.03, 20.91, 23.21, 0.55)
    }
  }
  const ids = earcut(wall.flat(), cuts)
  for (let i = 0; i < ids.length; i += 3) {
    face(ids.slice(i, i + 3).map(j => [...wall[j], 0]), brick, 0, side ? 1 : 0.92)
  }
  for (const h of [10.11, 13.6, 24.26]) {
    box(0, h - 0.09, 0, w, h + 0.04, 0.13, base)
    box(0, h + 0.04, 0, w, h + 0.14, 0.21, trim)
  }
  if (side) box(0, 20.75, 0, w, 20.9, 0.14, trim)
  else {
    for (const x of [1.1, 24.19]) box(x, 20.75, 0, x + 5.85, 20.9, 0.14, trim)
  }
  for (const x of [0, w - 0.91]) {
    for (let i = 0; i < 83; i++) {
      panel(x, i * 0.33, x + 0.91, i * 0.33 + 0.31, 0.044, i % 2 ? 0xbd7553 : 0xb46a4c)
    }
  }
  if (side) {
    box(-0.4, 27.28, 0, w, 27.67, 0.36, base)
    box(-0.55, 27.67, 0, w + 0.22, 27.87, 0.58, rim)
    box(6.91, -0.42, -0.51, 12.28, 0.25, 0.41, trim)
  } else {
    for (let i = 1; i < crown.length; i++) {
      const [x, h] = crown[i - 1], [r, t] = crown[i]
      for (const [lo, hi, z, color] of [[-0.59, -0.17, 0.36, base], [-0.17, 0, 0.55, rim]]) {
        const line = y => [[x, h + y, z], [r, t + y, z]]
        face([...line(lo), ...line(hi).reverse()], color)
        for (const y of [lo, hi]) face([...line(y), [r, t + y, 0], [x, h + y, 0]], color)
      }
    }
    // Historic raised platform. Keep the projection short of Lafayette's curb.
    for (const [l, r] of [[0, 12.84], [18.24, w]]) {
      box(l, -1, 0, r, 1.45, 2.39, base)
      box(l, 1.45, 0, r, 1.54, 2.42, trim)
      panel(l, 1.54, r, 2.42, 0.035, base)
    }
    box(12.84, -1, -0.61, 18.24, 1.54, 1.19, trim)
    for (let i = 1; i < 9; i++) box(12.84, -1, 1.19, 18.24, 1.54 * (1 - i / 9), 1.19 + 0.29 * i, 0xa67d66)
  }
}

export function draw(batch, { ring, fit }) {
  const front = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(front, ring, fit)
  elevation(front, fit.gable, false)
  elevation(rowFrame(batch, ring[1], ring[2], -0.68), fit.gable, true)
}
