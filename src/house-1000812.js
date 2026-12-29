import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

// Broadway to New Street: narrow right and left wings around a much lower court.
const limestone = 0xcdba9c, buff = 0xb49b7b, ashlar = 0xdccaad, shade = 0x856e56
const metal = 0x302d2b, sash = 0x53473f, glass = 0x475561, roof = 0x796e67

function shell(f, ring) {
  const { box, face, length: w } = f
  const [a, b] = ring, t = Math.atan2(b[1] - a[1], b[0] - a[0])
  const [r, l] = ring.slice(2).map(([u, v]) => {
    const x = (u - a[0]) * TILE / 4096, z = (v - a[1]) * TILE / 4096
    return [x * Math.cos(t) + z * Math.sin(t), z * Math.cos(t) - x * Math.sin(t)]
  })
  const back = x => l[1] + (r[1] - l[1]) * (x - l[0]) / (r[0] - l[0])
  const left = z => l[0] * z / l[1], right = z => w + (r[0] - w) * z / r[1]
  function volume(u, v, front, rear, h, low = -1.32) {
    const corner = (x, z) => {
      const side = x === 0 ? left : x === w ? right : null
      if (z == null) return side ? x === 0 ? l : r : [x, back(x)]
      return [side ? side(z) : x, z]
    }
    const ring = [corner(u, front), corner(v, front), corner(v, rear), corner(u, rear)]
    const top = ring.map(([x, z]) => [x, h, z])
    face(top, roof, 5)
    top.forEach((a, i) => {
      const b = top[(i + 1) % 4]
      face([a, b, [b[0], low, b[2]], [a[0], low, a[2]]], i === 2 ? buff : 0xa38c75, 0, i === 1 ? 0.84 : 1)
    })
  }
  volume(0, w, -0.35, -12.2, 74.87)
  volume(0, w, -12.2, -32.6, 77.08)
  volume(0, 12.32, -32.6, null, 79.31)
  volume(12.32, 23.08, -32.6, -49.96, 16.94)
  volume(12.32, 23.08, -49.96, null, 11.32)
  volume(23.08, w, -32.6, null, 74.85)
  for (const [x, z, X, Z, y, h] of [
    [4.74, -11.6, 8.28, -3.3, 74.87, 81.31], [25.81, -4.17, 30.8, -0.94, 74.87, 78.93],
    [19.98, -22.62, 25.87, -15.39, 77.08, 84.18], [11, -28.46, 18.79, -26.12, 77.08, 83.57],
    [2, -41.84, 11.74, -32.9, 79.31, 85.1], [27.9, -54.5, 29.86, -36.46, 74.85, 81.51],
  ]) box(x, y - 0.06, z, X, h, Z, roof)
}

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function arch({ face }, x, y, r, R, z, color, n = 14) {
  const pt = (i, rad, d) => [x + rad * Math.cos(i * Math.PI / n), y + rad * Math.sin(i * Math.PI / n), d]
  for (let i = 0; i < n; i++) {
    const a = pt(i, r, z), b = pt(i + 1, r, z)
    if (r === 0) face([a, pt(i, R, z), pt(i + 1, R, z)], color)
    else {
      face([a, b, pt(i + 1, R, z), pt(i, R, z)], color, 0, i % 2 ? 1 : 0.92)
      face([a, b, pt(i + 1, r, z - 0.16), pt(i, r, z - 0.16)], shade)
    }
  }
}

function bay(f, x, y, width, half, height, z, pane, arched) {
  const { face } = f
  const a = x - half, b = x + half, sill = y - height / 2, head = y + height / 2
  const corners = d => [[a, sill, d], [b, sill, d], [b, head, d], [a, head, d]]
  const seam = corners(z), back = corners(z - 0.25)
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    face([seam[i], seam[j], back[j], back[i]], [ashlar, buff, shade, shade][i])
  }
  face(back, pane, 9.375)
  panel(f, a, y - 0.047, b, y + 0.047, z - 0.17, sash)
  panel(f, x - width / 2, sill, a, head, z, limestone)
  panel(f, b, sill, x + width / 2, head, z, limestone)
  panel(f, a - 0.09, sill - 0.107, b + 0.09, sill, z + 0.035, ashlar)
  if (arched) {
    arch(f, x, head, 0, half, z + 0.025, pane)
    arch(f, x, head, half, half + 0.12, z + 0.118, buff)
    arch(f, x, head, half + 0.12, half + 0.31, z + 0.212, ashlar)
  }
}

function shaft(f, levels) {
  const { length: w, box } = f
  const c = w / 2, pitch = 2.445, inset = c - 5.5 * pitch
  let previous = 9.78
  levels.forEach((y, i) => {
    const arcade = i > 12 && i < 16
    const height = i === 13 || i === 16 ? 1.08 : i === 15 ? 1.43 : i === 0 ? 1.59 : 2.03
    const sill = y - height / 2
    panel(f, inset, previous, w - inset, sill, 0, arcade ? buff : limestone)
    for (let col = -5; col <= 5; col++) {
      const pane = [glass, 0x343b42, 0x657483, 0x52626d][(i * 7 + col * col + col + 3) % 4]
      bay(f, c + col * pitch, y, pitch, i === 0 ? 0.57 : 0.625, height, 0, pane, i === 15)
    }
    for (const x of [inset / 2, w - inset / 2]) {
      panel(f, x - inset / 2, previous, x + inset / 2, sill, 0.14, buff)
      bay(f, x, y, inset, 0.667, height, 0.14, glass, i === 15)
      if (i <= 12) {
        for (const s of [-1, 1]) {
          const u = x + s * (inset / 2 - 0.32)
          for (let j = 0; j < 5; j++) {
            const h = sill - 0.51 + 0.6 * j
            panel(f, u - 0.29, h, u + 0.29, h + 0.47, 0.212, j % 2 ? ashlar : limestone)
          }
        }
        box(x - 1, sill - 0.28, 0.075, x + 1, sill - 0.12, 0.42, ashlar)
      }
    }
    previous = y + height / 2
    if (i <= 12 || i === 16) {
      box(0, previous + 0.27, -0.1, w, previous + 0.42, 0.29, buff)
      box(0, previous + 0.42, -0.12, w, previous + 0.51, 0.39, ashlar)
    }
  })
  panel(f, inset, previous, w - inset, 74.87, 0, ashlar)
  for (const x of [0, w - inset]) {
    box(x, previous, -0.45, x + inset, 75.41, 0.14, limestone)
    box(x, 75.16, -0.59, x + inset, 75.45, 0.36, ashlar)
  }
  for (const x of [0.04, inset - 0.14, w - inset - 0.12, w - 0.28]) box(x, 9.67, -0.36, x + 0.24, 74.83, 0.19, buff)
  for (const h of [13.09, 55.87, 65.07, 67.43, 72.62]) {
    box(-0.085, h - 0.38, -0.36, w + 0.085, h, 0.56, buff)
    box(-0.15, h, -0.35, w + 0.15, h + 0.16, 0.69, ashlar)
  }
  for (let i = 0; i < 34; i++) {
    const x = (i + 0.5) * w / 34
    for (const h of [12.71, 67.05]) box(x - 0.18, h - 0.38, -0.05, x + 0.18, h, 0.45, limestone)
  }
  for (let i = 0; i <= 11; i++) {
    const x = inset + pitch * i
    box(x - 0.18, 55.96, -0.04, x + 0.18, 62.97, 0.24, ashlar)
    for (const h of [56.13, 62.78]) box(x - 0.31, h, -0.04, x + 0.31, h + 0.18, 0.37, buff)
  }
}

// Narrow the carved central surround from five windows to three to a single head.
function relief(f) {
  const { length: w, box, face } = f
  const c = w / 2
  const stone = (x, half, lo, hi, z, color) => box(x - half, lo, -0.04, x + half, hi, z, color)
  const boss = (x, y, z) => {
    for (let j = 0; j < 8; j++) {
      const edge = k => [x + 0.229 * Math.cos(k * Math.PI / 4), y + 0.299 * Math.sin(k * Math.PI / 4), z]
      face([edge(j), edge(j + 1), [x, y, z + 0.229]], j % 2 ? buff : ashlar)
    }
  }
  for (const sign of [-1, 1]) {
    for (const [index, h] of [[0.5, 30.33], [1.5, 26.84], [2.5, 20.03]]) {
      const x = c + sign * index * 2.445
      stone(x, 0.49, 9.69, 12.62, 0.52, limestone)
      stone(x, 0.55, 9.74, 10.13, 0.62, ashlar)
      stone(x, 0.59, 12.28, 12.62, 0.67, ashlar)
      stone(x, 0.402, 13.22, h, 0.41, buff)
      for (const dx of [-0.29, 0.29]) stone(x + dx, 0.087, 13.34, h, 0.51, ashlar)
      for (let y = 13.19; y < h; y += 3.44) {
        stone(x, 0.49, y, y + 0.34, 0.62, limestone)
        if (y < h - 1) boss(x, y + 1.47, 0.45)
      }
      stone(x, 0.51, h - 0.31, h + 0.12, 0.67, ashlar)
      boss(x, h + 0.29, 0.45)
    }
    for (const [u, y] of [[2.5, 20.14], [1.5, 26.97], [0.5, 30.47]]) {
      const x = c + sign * (u - 0.5) * 2.445
      if (u > 1 || sign > 0) {
        stone(x, 1.27, y - 0.14, y + 0.095, 0.57, ashlar)
        for (let j = -1; j <= 1; j++) boss(x + j * 0.52, y - 0.44, 0.31)
      }
    }
  }
  arch(f, c, 29.13, 0.51, 0.87, 0.42, ashlar)
  arch(f, c, 29.13, 0, 0.51, 0.27, metal)
}

function base(f) {
  const { length: w, box } = f
  const c = w / 2
  // The source is scaffolded below the fanlight. Keep the wall flush
  // below 4.17 m across all three independent storefront slots.
  panel(f, 0, -1.32, w, 9.78, 0, buff)
  panel(f, c - 1.93, 0.07, c + 1.93, 4.17, 0.012, metal)
  for (const sign of [-1, 1]) {
    for (const [offset, width] of [[6.98, 4.5], [13.42, 5.96]]) {
      const x = c + sign * offset
      panel(f, x - width / 2, 4.17, x + width / 2, 8.12, 0.023, metal)
      const n = width > 5 ? 5 : 4
      for (let i = 0; i < n; i++) {
        const l = x - width / 2 + i * width / n
        panel(f, l + 0.057, 4.21, l + width / n - 0.057, 7.93, 0.041, glass, 9.375)
      }
    }
    for (const dx of [10, 16.94]) {
      const x = c + dx * sign
      for (let i = 0; i < 7; i++) box(x - 0.54, 4.17 + i * 0.63, -0.03, x + 0.54, 4.75 + i * 0.63, 0.27, ashlar)
    }
  }
  box(0, 8.12, -0.1, w, 8.38, 0.31, limestone)
  box(0, 9.41, -0.08, w, 9.68, 0.42, ashlar)
  panel(f, c - 4.44, 4.17, c + 4.44, 9.57, 0.086, metal)
  box(c - 4.52, 8.61, -0.1, c + 4.52, 9.58, 0.61, 0x3b3330)
  for (const sign of [-1, 1]) {
    const x = c + sign * 3.62
    box(x - 0.78, 4.17, 0.095, x + 0.78, 8.7, 0.52, 0x393432)
    box(x - 0.79, 8.44, 0.1, x + 0.79, 8.71, 0.67, shade)
    box(c + sign * 2.267 - 0.125, 4.17, 0.1, c + sign * 2.267 + 0.125, 5.97, 0.48, buff)
  }
  arch(f, c, 5.97, 2.15, 2.4, 0.48, ashlar, 24)
  arch(f, c, 5.97, 2.4, 2.82, 0.41, buff, 24)
  arch(f, c, 5.97, 0, 2.15, 0.13, 0x282323, 24)
  box(c - 4.67, 9.58, -0.06, c + 4.67, 9.78, 0.78, ashlar)
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(f, ring)
  shaft(f, fit.levels)
  relief(f)
  base(f)
}
