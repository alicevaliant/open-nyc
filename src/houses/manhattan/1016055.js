import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const limestone = 0xc9c2b6, trim = 0xe4dfd3, under = 0x867d71, carved = 0xb0a89d
const frame = 0x352f30, reveal = 0x584c47, pane = 0x465464, brick = 0x905e54
const roof = 0x75716e, iron = 0x424548, bronze = 0x695642
const bays = [3.325, 7.694, 12.063]
const sashes = [[17.52, 19.27], [20.26, 22.28], [23.34, 25.44], [26.39, 28.62], [29.57, 31.62], [32.76, 34.93]]

function panel({ face }, x, y, w, h, z, color, kind = 0) {
  const l = x - w / 2, r = x + w / 2
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function light(f, x, y, w, h, deep = false) {
  const z = deep ? 0.099 : 0.034
  panel(f, x, y, w, h, z, frame)
  panel(f, x, y + 0.09, w - 0.18, h - 0.12, z + 0.02, pane, 9.375)
  panel(f, x, y, deep ? 0.14 : 0.1, h, z + 0.039, frame)
  const t = y + (h - y) * 0.43
  panel(f, x, t - 0.06, w, t + 0.06, z + 0.048, frame)
}

function surround(f, x, y, h, w) {
  const { box } = f
  panel(f, x, y - 0.09, w + 0.48, h + 0.26, 0.009, under)
  light(f, x, y, w, h)
  for (const side of [-1, 1]) {
    const a = x + side * (w / 2 + 0.12)
    box(a - 0.105, y, 0, a + 0.105, h + 0.18, 0.137, limestone)
    panel(f, a + side * 0.066, y, 0.046, h + 0.19, 0.154, trim)
  }
  box(x - w / 2 - 0.24, y - 0.14, 0, x + w / 2 + 0.24, y, 0.226, limestone)
  box(x - w / 2 - 0.24, h, 0, x + w / 2 + 0.24, h + 0.2, 0.192, limestone)
  box(x - 0.174, h - 0.04, 0, x + 0.174, h + 0.34, 0.243, carved)
  for (const dx of [-0.08, 0.08]) panel(f, x + dx, h, 0.037, h + 0.32, 0.251, under)
}

// The edge of the fanlight, the shadow in the reveal, and the ribs at
// the outside of the arch have different projections.
function arch(f, x, y, h, r, rise) {
  const { face, box } = f, spring = h - rise
  light(f, x, y, r * 2, spring, true)
  const p = (i, dr, z) => [x + (r + dr) * Math.cos(i * Math.PI / 16), spring + (rise + dr) * Math.sin(i * Math.PI / 16), z]
  for (let i = 0; i < 16; i++) {
    face([[x, spring, 0.12], p(i, 0, 0.12), p(i + 1, 0, 0.12)], pane, 9.375)
    for (const [a, b, z, color] of [[0, 0.08, 0.16, frame], [0.08, 0.23, 0.216, reveal], [0.23, 0.38, 0.28, carved], [0.38, 0.56, 0.325, limestone], [0.56, 0.68, 0.391, trim]]) {
      face([p(i, a, z), p(i, b, z), p(i + 1, b, z), p(i + 1, a, z)], color)
    }
    for (const [d, z, back] of [[0.08, 0.216, 0.16], [0.23, 0.28, 0.216], [0.38, 0.325, 0.28], [0.56, 0.391, 0.325], [0.68, 0.391, 0]]) {
      face([p(i, d, z), p(i + 1, d, z), p(i + 1, d, back), p(i, d, back)], under)
    }
    if (i % 2 === 0) face([p(i, 0.26, 0.3), p(i, 0.38, 0.3), p(i + 0.21, 0.38, 0.3), p(i + 0.21, 0.26, 0.3)], under)
  }
  panel(f, x, spring - 0.07, r * 2, spring + 0.065, 0.172, frame)
  panel(f, x, spring, 0.114, h, 0.179, frame)
  for (const side of [-1, 1]) {
    const u = x + (r + 0.16) * side
    box(u - 0.15, y, 0.01, u + 0.15, spring, 0.247, carved)
    box(u - 0.31, spring - 0.1, 0, u + 0.31, spring + 0.063, 0.4, trim)
    for (let t = y + 0.08; t < spring; t += 0.21) panel(f, u, t, 0.103, t + 0.09, 0.254, under)
  }
}

function pilaster(f, x) {
  const { box, face } = f
  box(x - 0.46, 7.72, 0, x + 0.46, 15.11, 0.418, limestone)
  for (let i = -3; i <= 3; i++) panel(f, x + i * 0.124, 8.6, 0.04, 14.51, 0.426, under)
  for (const [y, w, h] of [[7.83, 0.65, 0.24], [8.14, 0.56, 0.32], [8.49, 0.5, 0.13], [14.46, 0.52, 0.14], [15.07, 0.65, 0.24], [15.34, 0.73, 0.12]]) {
    box(x - w, y, 0, x + w, y + h, 0.16 + w * 0.64, trim)
  }
  for (let j = -2; j <= 2; j++) {
    const a = x + j * 0.18
    face([[a, 14.5, 0.47], [a + 0.124, 14.86, 0.61], [a + j * 0.096, 15.15, 0.66], [a - 0.124, 14.86, 0.61]], trim)
  }
}

function base(f) {
  const { box, length: w } = f
  // The photograph cuts through the lower windows; no entrance design below it.
  box(0, 5.87, 0, w, 6.02, 0.27, limestone)
  for (const x of [3.43, 7.74, 12.2]) {
    surround(f, x, 7.8, 10.02, 2.14)
    panel(f, x, 8.79, 2.14, 8.97, 0.109, frame)
    for (let i = -6; i <= 6; i++) {
      const y = 10.49 + 0.008 * i * i
      panel(f, x + 0.145 * i, y, 0.14, y + 0.14, 0.09, i % 2 ? under : carved)
    }
    box(x - 1.64, 11.11, 0, x + 1.64, 11.27, 0.443, trim)
    box(x - 1.67, 11.27, 0, x + 1.67, 11.36, 0.52, bronze)
    arch(f, x, 11.57, 14.22, 0.98, 0.79)
  }
  for (const x of [1.22, 5.62, 9.93, 14.32]) pilaster(f, x)
  box(-0.08, 15.44, 0, w + 0.08, 15.71, 0.69, trim)
  box(0, 15.71, 0, w, 16.55, 0.28, carved)
  for (let x = 0.4; x < w; x += 0.62) {
    f.face([[x, 15.85, 0.327], [x + 0.25, 16.12, 0.327], [x, 16.39, 0.327], [x - 0.25, 16.12, 0.327]], limestone)
  }
  box(-0.04, 16.55, 0, w + 0.04, 17.28, 0.413, under)
  for (let x = 0.19; x < w; x += 0.53) box(x - 0.105, 16.75, 0.38, x + 0.105, 17.32, 0.848, limestone)
  box(-0.18, 17.27, 0, w + 0.18, 17.73, 0.97, limestone)
  box(-0.22, 17.72, 0, w + 0.22, 17.82, 1.026, iron)
}

function middle(f) {
  const { box, length: w } = f
  for (const x of bays) {
    for (const [y, h] of sashes) surround(f, x, y, h, 1.87)
    surround(f, x, 36.56, 38.86, 2.22)
  }
  for (let i = 0; i < 35; i++) {
    const at = 17.82 + 0.525 * i, width = i % 2 ? 0.88 : 1.18
    for (const x of [0, w - width]) box(x, at, 0, x + width, at + 0.504, 0.102, limestone)
  }
  for (const x of [1.19, 5.55, 9.88, 14.21]) {
    box(x - 0.28, 17.82, 0, x + 0.28, 18.51, 0.251, carved)
    box(x - 0.16, 17.94, 0.19, x + 0.16, 18.35, 0.365, under)
  }
  box(0, 36.03, 0, w, 36.35, 0.36, trim)
}

function gallery(f) {
  const { box, length: w } = f
  for (const x of [1.16, 5.49, 9.9, 14.23]) {
    box(x - 0.57, 36.35, 0, x + 0.57, 40.67, 0.21, limestone)
    box(x - 0.68, 36.73, 0, x + 0.68, 37.56, 0.42, trim)
    for (const offset of [-0.27, 0.27]) {
      const u = x + offset
      for (const [y, h, d] of [[37.57, 38.08, 0.47], [38.08, 38.56, 0.65], [38.56, 39.37, 0.98], [39.37, 40.46, 0.83]]) {
        box(u - 0.24, y, 0, u + 0.24, h, d, carved)
      }
      for (const side of [-1, 1]) panel(f, u + 0.136 * side, 38.56, 0.059, 39.37, 0.99, reveal)
    }
    box(x - 0.64, 39.87, 0, x + 0.64, 40.46, 1, limestone)
    box(x - 0.42, 41.01, 0, x + 0.42, 46.06, 0.59, limestone)
    for (const y of [41.2, 44.81, 45.19]) box(x - 0.56, y, 0, x + 0.56, y + 0.22, 0.77, trim)
  }
  for (const [y, h, d, color] of [[40.34, 40.94, 1.15, under], [40.94, 41.51, 1.23, trim], [41.51, 41.65, 1.26, iron], [45.48, 45.84, 0.87, limestone], [46.78, 47.36, 0.88, iron], [49.48, 50.34, 1.39, iron], [50.34, 50.56, 1.52, frame]]) {
    box(-0.08, y, -0.18, w + 0.08, h, d, color)
  }
  for (const x of bays) {
    arch(f, x, 41.72, 44.22, 1.39, 1.19)
    for (let j = -5; j <= 5; j++) {
      const u = x + j * 0.25
      box(u - 0.066, 41.65, 0.54, u + 0.066, 42.19, 0.72, trim)
    }
    box(x - 1.66, 42.18, 0, x + 1.66, 42.29, 0.83, limestone)
    for (const dx of [-1.07, 1.07]) panel(f, x + dx, 45.84, 1.23, 46.62, 0.06, frame)
  }
  box(0, 47.34, 0, w, 49.49, 0.54, frame)
  for (let x = 0.3; x < w; x += 0.77) {
    box(x - 0.14, 47.62, 0.51, x + 0.14, 49.54, 1.1, iron)
    box(x - 0.2, 49.01, 0.75, x + 0.2, 49.55, 1.24, bronze)
  }
}

// Three laser terraces behind the projecting cornice; keep the mapped
// light-well notches open, even where a roof return lies near the edge.
function mass(batch, ring) {
  const h = 56.06
  const frame = ring.map((p, i) => rowFrame(batch, p, ring[(i + 1) % ring.length], -0.68))
  for (let i = 0; i < frame.length; i++) {
    const { face, length: w } = frame[i]
    function wall(x, end, y, top, color) {
      face([[x, y, 0], [end, y, 0], [end, top, 0], [x, top, 0]], color)
    }
    if (i === 0) {
      wall(0, w, -1.23, 17.76, limestone)
      wall(0, w, 17.76, 47.4, brick)
      wall(0, w, 47.4, 50.56, roof)
    } else if (i === 1 || i === 15) {
      const split = i === 1 ? 2.6 : w - 2.6
      wall(0, w, -1.23, 53.37, brick)
      wall(i === 1 ? split : 0, i === 1 ? w : split, 53.37, h, brick)
    } else wall(0, w, -1.23, h, brick)
  }
  const vertices = ring.map(([x, z], i) => {
    if (i === 0 || i === 1) {
      const [a, b] = ring[i === 0 ? 15 : 2], t = 2.6 / frame[i === 0 ? 15 : 1].length
      x += (a - x) * t
      z += (b - z) * t
    }
    return [x * TILE / 4096, z * TILE / 4096]
  })
  const ids = vertices.map(([x, z]) => batch.vertex(x, h - 0.68, z, roof))
  batch.indices.push(...earcut(vertices.flat()).map(i => ids[i]))
  const { box, length: w } = frame[0]
  box(0, 53.27, -2.71, w, 53.37, -0.52, roof)
  box(0, 50.38, -0.58, w, 53.37, -0.52, brick)
  box(0, 50.36, -0.54, w, 50.56, -0.171, iron)
  box(0, 53.3, -2.82, w, h - 0.014, -2.56, brick)
  box(0.84, 56, -10.93, 13.05, 59.12, -5.87, roof)
  box(2.86, 56, -19.9, 13.22, 59.03, -10.82, roof)
  box(2.96, 55.98, -20.71, 5.11, 60.94, -16.25, carved)
  box(5.28, 56, -29.61, 10.28, 59.55, -26.95, roof)
  box(6.68, 59.51, -29.55, 9.73, 66.4, -27.16, carved)
  return frame[0]
}

export function draw(batch, { ring }) {
  const f = mass(batch, ring)
  base(f)
  middle(f)
  gallery(f)
}
