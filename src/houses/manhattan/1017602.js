import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const stone = 0xe0cfb8, trim = 0xf1e1c9, joint = 0xa99680, iron = 0x383932
const bronze = 0x394c4b, pale = 0x829c93, grade = -0.68

// Four unequal groups turn into nine pairs on the long return.
const fifth = [[1.83, 7.53, 3], [9.61, 15.66, 3], [17.84, 23.65, 3], [25.69, 32.8, 4]]
const side = Array.from({ length: 9 }, (_, i) => [2.96 + i * 5.77, 6.36 + i * 5.77, 2])

function elevation({ box, face, length }, avenue) {
  const groups = avenue ? fifth : side
  function panel(l, y, r, h, color, z = 0, kind = 0) {
    face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
  }
  function light(l, y, r, h, n, entry, upper) {
    const d = entry ? -0.83 : upper ? -0.22 : -0.31
    const corners = [[l, y], [r, y], [r, h], [l, h]]
    for (let i = 0; i < 4; i++) {
      const a = corners[i], b = corners[(i + 1) % 4]
      face([[...a, 0], [...a, d], [...b, d], [...b, 0]], i === 0 ? trim : joint)
    }
    panel(l, y, r, h, upper ? 0x516268 : entry ? 0x344042 : 0x4b5650, d, 9.375)
    for (let i = 0; i <= n; i++) {
      const x = l + 0.055 + i * (r - l - 0.11) / n
      panel(x - 0.05, y, x + 0.05, h, iron, d + 0.05)
    }
    for (const t of entry ? [0, 0.53, 0.94] : [0, upper ? 0.51 : 0.7, 0.96]) {
      const k = y + t * (h - y)
      panel(l, k, r, k + (entry ? 0.18 : 0.088), iron, d + 0.065)
    }
    if (upper) {
      box(l - 0.055, y - 0.085, -0.025, r + 0.055, y, 0.07, trim)
      panel(l - 0.05, h, r + 0.05, h + 0.09, joint, 0.018)
    }
  }
  let last = -1.32
  for (const [y, h] of [[0.14, 5.14], [6.82, 10.02], [12.16, 14.98], [16.78, 19.43],
    [21.49, 24.14], [26.01, 28.43]]) {
    panel(0, last, length, y, y < 1 ? 0xbbaea0 : stone)
    last = h
    let prev = 0
    const upper = y > 11
    for (const [i, [a, b, n]] of groups.entries()) {
      const entry = avenue && i === 1 && y < 1
      const l = entry ? 8.36 : a, r = entry ? 17.24 : b
      const w = upper ? (r - l - (n - 1) * 0.6) / n : r - l
      for (let j = 0; j < (upper ? n : 1); j++) {
        const x = l + j * (w + 0.6)
        panel(prev, y, x, h, stone)
        light(x, y, x + w, h, entry ? 6 : upper ? 1 : n, entry, upper)
        prev = x + w
        if (y > 14 && y < 24) {
          panel(x, y - 1.15, x + w, y - 0.28, 0xc9b89f, 0.016)
          panel(x + 0.072, y - 1.09, x + w - 0.072, y - 0.35, stone, 0.03)
        }
      }
    }
    panel(prev, y, length, h, stone)
  }
  panel(0, last, length, 29.9, stone)
  for (const [i, [l, r]] of groups.entries()) {
    if (!(avenue && i === 1)) box(l - 0.13, 0, -0.02, r + 0.13, 0.36, 0.07, 0xb3aaa1)
    box(l - 0.14, 6.61, -0.02, r + 0.14, 6.82, 0.14, trim)
    if (i === 0) continue
    const x = (l + groups[i - 1][1]) / 2
    const foot = avenue && i < 3 ? 6.5 : 0
    box(x - 0.53, foot, -0.02, x + 0.53, 10.38, 0.14, stone)
    for (const h of [10.12, 10.39]) box(x - 0.64, h, 0, x + 0.64, h + 0.14, 0.24, trim)
    box(x - 0.19, 12.15, -0.03, x + 0.19, 24.93, 0.084, trim)
  }
  if (avenue) {
    for (const x of [8.29, 17.31]) box(x - 0.13, 0, -0.04, x + 0.13, 5.4, 0.26, iron)
    box(8.02, 5.14, -0.03, 17.56, 6.27, 0.32, iron)
    box(8.23, 5.51, 0.32, 17.38, 6.19, 0.36, bronze)
    for (const h of [5.21, 6.23, 6.44]) box(7.9, h, -0.03, 17.69, h + 0.13, 0.56, bronze)
    for (const x of [10.08, 11.53, 12.96, 14.43, 15.87]) {
      box(x, 0.85, -0.18, x + 0.032, 1.42, -0.025, 0xc59b61)
    }
    for (const x of [10, 11.45, 12.88, 14.35, 15.79]) box(x - 0.085, 0.13, -0.8, x + 0.085, 5.14, -0.1, iron)
  }
  // Extend the belts only at the shared street corner.
  for (const [y, h, d, color] of [[10.53, 10.76, 0.24, trim], [10.76, 11.48, 0.15, stone],
    [11.48, 11.61, 0.29, joint], [11.61, 11.91, 0.47, trim], [11.91, 12.08, 0.54, joint],
    [24.48, 24.6, 0.11, trim], [25.18, 25.29, 0.24, joint], [25.29, 25.48, 0.28, trim],
    [28.73, 28.95, 0.25, trim], [29.88, 30.12, 0.39, bronze], [30.12, 30.85, 0.24, 0x263739],
    [30.85, 31.06, 0.73, bronze], [31.06, 31.49, 0.55, 0x2d3938], [31.49, 31.68, 0.82, 0x58706a]]) {
    box(avenue ? -d : 0, y, -0.29, avenue ? length : length + d, h, d, color)
  }
  for (let x = 0.25; x < length - 0.16; x += 0.58) box(x - 0.1, 30.28, 0.21, x + 0.1, 30.85, 0.59, 0x637268)
}

export function draw(batch, { ring, fit }) {
  const front = rowFrame(batch, ring[0], ring[1], grade)
  elevation(front, true)
  elevation(rowFrame(batch, ring.at(-1), ring[0], grade), false)
  for (let i = 1; i < ring.length - 1; i++) {
    const { face, length } = rowFrame(batch, ring[i], ring[i + 1], grade)
    face([[0, -1.32, 0], [length, -1.32, 0], [length, fit.roof, 0], [0, fit.roof, 0]], 0xb09982)
  }
  const top = ring.map(([x, z]) => batch.vertex(x * TILE / 4096, fit.roof + grade, z * TILE / 4096, 0x867e73, 1, 5))
  for (const i of earcut(ring.flat())) batch.indices.push(top[i])
  const { box } = front
  box(18, fit.roof, -51.9, 30, fit.rear, -38, 0x9a9387)
  box(9.9, fit.roof, -23.4, 16.3, fit.shoulder, -16.8, 0x485e5d)
  box(16.3, fit.roof, -35.7, 26.15, fit.high, -17.1, 0x445f5c)
  for (let x = 10; x < 26; x += 0.35) {
    const lower = x < 16.3
    const d = lower ? -16.8 : -17.1
    box(x, fit.roof, d - 0.04, x + 0.085, lower ? fit.shoulder : fit.high, d + 0.12, pale)
  }
  for (let d = 17; d < 23.35; d += 0.35) box(9.79, fit.roof, -d, 9.94, fit.shoulder, -d + 0.08, pale)
  for (let d = 17.2; d < 35.7; d += 0.35) box(16.18, fit.shoulder, -d, 16.31, fit.high, -d + 0.08, pale)
}
