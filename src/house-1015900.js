import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const grade = -0.68

// Keep the L-shaped return behind the street walls. The high central roof
// starts well back from Fifth, leaving a second shelf along 36th.
function roof(m, ring, f, { low, high, wing }) {
  const cap = ring.map(([x, z]) => m.vertex(x * TILE / 4096, low + grade, z * TILE / 4096, 0x827972, 1, 5))
  for (const i of earcut(ring.flat())) m.indices.push(cap[i])
  for (let i = 2; i < ring.length; i++) {
    const side = rowFrame(m, ring[i], ring[(i + 1) % ring.length], grade)
    side.face([[0, -0.7, 0], [side.length, -0.7, 0], [side.length, low, 0], [0, low, 0]], 0x91705a)
  }
  const { box } = f
  box(0.76, low - 0.1, -49.9, 17.55, high, -6.9, 0x90857a)
  box(17.55, low - 0.1, -36.4, 19.72, high, -6.9, 0x90857a)
  box(-5.57, low - 0.1, -50.15, 0.76, wing, -38.18, 0x84756a)
  box(-8.94, low - 0.1, -44.94, -5.57, wing, -38.18, 0x84756a)
}

const stone = 0xc8b9a5, pale = 0xeee1c8, dark = 0x79695b, iron = 0x28292a
const bronze = 0x63574d, glass = 0x394856, metal = 0xb6afa3, green = 0x567969

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function reveal(f, l, y, r, h, z) {
  const p = [[l, y], [r, y], [r, h], [l, h]]
  p.forEach((a, i) => {
    const b = p[(i + 1) % 4]
    f.face([[...a, 0], [...b, 0], [...b, z], [...a, z]], dark, 0, [1.2, 0.8, 0.51, 0.92][i])
  })
}

function sash(f, axes, rows) {
  let bottom = 13.35
  for (const [y, h] of rows) {
    let left = 0
    panel(f, 0, bottom, f.length, y, 0, stone, 0.25)
    for (const x of axes) {
      const l = x - 0.695, r = x + 0.695
      panel(f, left, y, l, h, 0, stone, 0.25)
      reveal(f, l, y, r, h, -0.28)
      panel(f, l, y, r, h, -0.28, glass, 9.375)
      const rail = (y + h) / 2
      panel(f, l, rail, r, rail + 0.094, -0.22, bronze)
      for (const a of [l, r - 0.075]) panel(f, a, y, a + 0.075, h, -0.23, bronze)
      f.box(l - 0.13, y - 0.11, -0.12, r + 0.13, y, 0.16, pale)
      left = r
    }
    panel(f, left, y, f.length, h, 0, stone, 0.25)
    if (bottom > 14) f.box(0, y - 0.18, -0.04, f.length, y - 0.11, 0.065, dark)
    bottom = h
  }
  panel(f, 0, bottom, f.length, 31.88, 0, stone, 0.25)
  for (const l of [0, f.length - 1.18]) {
    f.box(l, 13.34, -0.04, l + 1.18, 30.16, 0.08, stone)
    for (const a of [0.12, 1.03]) panel(f, l + a, 13.52, l + a + 0.034, 30, 0.09, dark)
  }
}

function podium(f, w, n) {
  panel(f, 0, -0.7, w, 0.28, 0, dark)
  panel(f, 0, 0.28, w, 4.08, 0, 0x35383e, 9.25)
  panel(f, 0, 4.08, w, 4.54, 0, iron)
  panel(f, 0, 4.54, w, 7.11, 0, metal)
  panel(f, 0, 7.11, w, 9.32, 0, glass, 9.375)
  panel(f, 0, 9.32, w, 12.1, 0, 0xd8cdba)
  for (let i = 0; i < n; i++) {
    const x = i * w / n
    f.box(x, 4.1, -0.05, x + 0.079, 12.08, 0.11, bronze)
    f.box(x, 0.26, -0.1, x + 0.12, 4.11, 0.085, iron)
    panel(f, x, 3.52, x + w / n, 3.62, 0.04, iron)
  }
  for (const h of [4.1, 7.11, 7.62, 9.32]) f.box(0, h, -0.04, w, h + 0.06, 0.09, bronze)
}

function arcade(f, start) {
  const step = (f.length - 0.55 - start) / 6, radius = step / 2 - 0.55, spring = 7.28
  const { box, face } = f
  for (let i = 0; i <= 6; i++) {
    const x = start + i * step, l = x - 0.55, r = x + 0.55
    box(l, -0.7, -1.64, r, spring, 0, stone)
    box(l - 0.07, -0.33, -1.69, r + 0.07, 0.39, 0.07, dark)
    box(l - 0.13, spring - 0.27, -1.65, r + 0.13, spring, 0.16, dark)
    box(l - 0.17, spring, -1.69, r + 0.17, spring + 0.1, 0.19, pale)
    if (i === 6) break
    const a = x + step / 2
    const arc = (t, radius, z) => [a + radius * Math.cos(t), spring + radius * Math.sin(t), z]
    for (let j = 0; j < 14; j++) {
      const t = j * Math.PI / 14, u = (j + 1) * Math.PI / 14
      const p = arc(t, radius, 0), q = arc(u, radius, 0)
      face([p, q, arc(u, radius, -1.62), arc(t, radius, -1.62)], dark)
      face([p, q, [q[0], 12.1, 0], [p[0], 12.1, 0]], stone)
      face([arc(t, radius, 0.08), arc(u, radius, 0.08), arc(u, radius + 0.19, 0.08), arc(t, radius + 0.19, 0.08)], pale)
    }
    box(l, spring, -0.12, r, 12.1, -0.003, stone)
    box(a - 0.18, spring + radius - 0.13, -0.07, a + 0.18, spring + radius + 0.45, 0.19, dark)
    panel(f, r, -0.7, l + step, 12.1, -1.62, 0x273642, 9.25)
    panel(f, r, 4, l + step, 6.11, -1.52, metal)
    for (const n of [-1, 0, 1]) box(a + n * 1.41, 0, -1.62, a + n * 1.41 + 0.09, 10.3, -1.49, iron)
  }
  box(f.length - 1.1, spring, -1.64, f.length, 12.1, 0, stone)
}

function order(f, axes, lip, front) {
  const { box, face, length: w } = f
  const pitch = axes[1] - axes[0]
  panel(f, 0, 31.88, w, 37.81, -0.19, pale)
  for (const x of axes) {
    const l = x - pitch * 0.335, r = x + pitch * 0.335
    panel(f, l, 31.91, r, 33.47, -0.16, glass, 9.25)
    panel(f, l, 34.18, r, 36.53, -0.16, glass, 9.375)
    for (const y of [33.04, 33.48, 34.14, 35.12, 36.52])
      panel(f, l, y, r, y + 0.1, -0.116, bronze)
  }
  for (const x of [...axes, axes.at(-1) + pitch].map(a => a - pitch / 2)) {
    const p = (t, y, r) => [x + r * Math.cos(t), y, -0.05 + r * Math.sin(t)]
    for (let j = 0; j < 8; j++) {
      const a = j * Math.PI / 8, b = (j + 1) * Math.PI / 8
      face([p(a, 32.12, 0.54), p(b, 32.12, 0.54), p(b, 37, 0.41), p(a, 37, 0.41)], pale, 0.25)
    }
    box(x - 0.58, 31.84, -0.24, x + 0.58, 32.13, 0.56, stone)
    box(x - 0.53, 36.91, -0.225, x + 0.53, 37.26, 0.47, stone)
    box(x - 0.62, 37.25, -0.22, x + 0.62, 37.42, 0.56, pale)
  }
  for (const x of [0, w - 1.14]) box(x, 31.76, -0.26, x + 1.14, 37.53, 0.22, pale)
  // Return the principal cornice around the common corner.
  function belt(y, h, depth, color) {
    box(0, y, -0.24, front ? w + depth : w, h, depth, color)
  }
  belt(12.04, 13.37, 0.24, dark)
  belt(12.14, 12.29, 0.4, stone)
  belt(12.87, 13.2, 0.58, bronze)
  belt(13.19, 13.47, 0.92, stone)
  belt(30.06, 31.78, 0.095, pale)
  belt(30.04, 30.2, 0.31, bronze)
  belt(31.41, 31.92, 0.43, stone)
  belt(37.41, 38.94, 0.37, pale)
  belt(37.58, 37.71, 0.51, dark)
  belt(38.19, 38.46, 0.8, stone)
  belt(38.91, lip, 0.55, dark)
  belt(39.26, lip - 0.12, 1.94, iron)
  belt(lip - 0.12, lip, 2.05, green)
  for (let x = 0.4; x < w; x += 0.92) {
    box(x - 0.14, 38.65, 0.29, x + 0.14, 39.28, 1.79, bronze)
    box(x - 0.1, 31.23, 0.05, x + 0.1, 31.42, 0.31, stone)
  }
}

function balcony(f, x, width) {
  const { box, face } = f
  const l = x - width / 2, r = x + width / 2
  box(l, 22.09, -0.1, r, 22.44, 1.29, dark)
  box(l - 0.06, 22.44, -0.1, r + 0.06, 22.55, 1.36, pale)
  for (const h of [22.57, 23.41, 23.66]) box(l, h, 1.16, r, h + 0.078, 1.24, iron)
  const n = Math.round(width / 0.71)
  for (let j = 0; j <= n; j++) {
    const a = l + j * width / n
    box(a - 0.032, 22.52, 1.18, a + 0.032, 23.72, 1.252, iron)
    if (j === n) break
    const p = (s, r) => [a + width / (2 * n) + r * Math.cos(s), 23.03 + r * Math.sin(s), 1.22]
    for (let b = 0; b < 8; b++) {
      const s = b * Math.PI / 4, t = (b + 1) * Math.PI / 4
      face([p(s, 0.29), p(t, 0.29), p(t, 0.222), p(s, 0.222)], iron)
    }
  }
  for (const a of [l, r]) {
    for (const y of [22.57, 23.41, 23.66]) box(a - 0.04, y, 0, a + 0.04, y + 0.076, 1.24, iron)
    for (const z of [0.13, 0.53, 0.93]) box(a - 0.04, 22.52, z, a + 0.04, 23.71, z + 0.08, iron)
  }
  for (let a = l + 0.39; a < r; a += 2.72) {
    box(a - 0.22, 21.65, -0.09, a + 0.22, 22.09, 0.93, stone)
    box(a - 0.15, 21.32, -0.06, a + 0.15, 21.67, 0.58, dark)
  }
}

function cartouche({ face, box }, x) {
  for (const dir of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const a = x + dir * (0.75 + 0.39 * i)
      box(a - 0.26, 30.41, 0.05, a + 0.26, 31.65 - i * 0.28, 0.64 - i * 0.09, stone)
    }
  }
  const p = (a, r, z) => [x + Math.cos(a) * r, 31.12 + Math.sin(a) * r * 1.32, z]
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6, b = a + Math.PI / 6
    face([p(a, 0.9, 0.17), p(b, 0.9, 0.17), p(b, 0.66, 0.89), p(a, 0.66, 0.89)], pale)
    face([p(a, 0.66, 0.89), p(b, 0.66, 0.89), p(0, 0, 0.8)], dark)
  }
}

export function draw(m, { ring, fit }) {
  const front = rowFrame(m, ring[0], ring[1], grade)
  const side = rowFrame(m, ring[1], ring[2], grade)
  roof(m, ring, front, fit)
  podium(front, front.length, 13)
  podium(side, 8.10, 4)
  arcade(side, 8.65)
  for (const f of [front, side]) {
    const axes = f === front
      ? Array.from({ length: 6 }, (_, i) => 2.65 + 2.918 * i)
      : Array.from({ length: 14 }, (_, i) => 3.46 + 3.34 * i)
    sash(f, axes, fit.rows)
    order(f, axes, fit.lip, f === front)
    balcony(f, f === front ? 9.94 : 25.17, f === front ? 5.54 : 13.47)
  }
  cartouche(front, 9.94)
}
