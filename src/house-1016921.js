import { rowFrame } from './row-frame.js'

const buff = 0xb89469, ochre = 0xcda678, sandstone = 0xdabc8f, roof = 0x736f67
const granite = 0xcfbcb6, steel = 0x807778, nickel = 0xbdb3b0, pale = 0xd9d0c6
const iron = 0x302d32, dark = 0x1d1a23, brass = 0xc59b61, glint = 0xf4da99
const pane = 0x465765, blue = 0x4a7286, red = 0xad3a56

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function tower(f, { tiers, floors }) {
  const { box, face } = f
  function block(l, y, front, r, h, back) {
    box(l, y, -back, r, h - 0.21, -front, buff, -1)
    box(l, h - 0.21, -back, r, h, -front, roof, 5)
  }
  block(0, -0.68, 2.18, 30.05, tiers[0], 43.4)
  block(0, -0.68, 43.4, 23.1, tiers[0], 48.8)
  block(0, 8.43, 0.22, 30.05, tiers[0], 2.18)
  box(0, tiers[0] - 0.21, -0.22, 30.05, tiers[0], 0, roof, 5)
  // The 29th Street corner stays high for longer than the adjacent runs.
  for (const [i, edge] of [1.53, 3.3, 4.98, 6.8].entries()) {
    const y = tiers[i], h = tiers[i + 1]
    if (i === 0) {
      block(0, y, 0, 11.35, h, edge)
      block(0, y, edge, edge, h, 5.65)
    }
    block(edge, y, edge, 30, h, 43.25)
    block(edge, y, 43.25, 23, h, 48.62)
    if (i === 3) block(edge, y, 4.76, 12.46, h, edge)
    for (let x = edge + 1.13; x < 29.6; x += 2.04) {
      if (i === 0 && x < 12.1) continue
      const front = i === 3 && x < 11.8 ? 4.76 : edge
      for (const base of [y + 0.8, y + 4.23])
        panel(f, x - 0.63, base, x + 0.63, base + 2.09, -front + 0.04, pane, 9.375)
    }
  }
  block(15.2, tiers[4], 16.1, 28.73, tiers[5], 26.2)
  block(15.2, tiers[4], 26.2, 24.75, tiers[5], 39.17)
  block(19, tiers[5], 26.42, 24.75, tiers[6], 32)
  block(15.3, tiers[5], 32, 24.75, tiers[6], 39.17)

  // Higher windows are a continuation of the photographed four-light bay,
  // paced vertically by return bands. No photo survey of the cross street.
  for (let i = 0; i < 5; i++) {
    const x = 3 + 6 * i
    box(x - 3, 8.43, -0.23, x - 2.09, tiers[0] - 0.21, 0, ochre, -1)
    box(x + 2.09, 8.43, -0.23, x + 3, tiers[0] - 0.21, 0, ochre, -1)
    for (const y of floors) {
      panel(f, x - 2.09, y, x + 2.09, y + 2.02, -0.15, pane, 9.375)
      for (const dx of [-1.16, 0, 1.16]) panel(f, x + dx - 0.05, y, x + dx + 0.05, y + 2.02, -0.11, iron)
      panel(f, x - 2.09, y - 0.09, x + 2.09, y, -0.09, sandstone)
      panel(f, x - 2.09, y + 2.02, x + 2.09, y + 2.15, -0.09, steel)
    }
  }
  for (let i = 0; i < 8; i++) {
    const z = -3.2 - i * 6.01
    for (const y of floors) {
      for (const j of [-1, 0, 1]) {
        const a = z + j * 1.5 - 0.61, b = a + 1.22
        face([[-0.04, y, a], [-0.04, y, b], [-0.04, y + 2.02, b], [-0.04, y + 2.02, a]], pane, 9.375)
      }
    }
  }
}

function base(f, { center }) {
  const { box } = f
  for (const x of [3, 9, 15, 21, 27]) {
    const l = x - 2.09, r = x + 2.09
    for (const [a, b] of [[x - 3, l], [r, x + 3]]) {
      box(a, -0.6, -2.18, b, 5.19, 0, granite, -1)
      box(a, 5.19, -2.18, b, 8.43, 0, ochre, -1)
      for (const y of [1.76, 3.45, 5.63]) panel(f, a, y, b, y + 0.018, 0.01, 0x94847c)
    }
    if (x !== center) {
      box(l, -0.6, -2.18, r, 0.36, -0.03, granite, -1)
      box(l, 0.36, -2.18, r, 5.19, -0.14, pane, 9.375)
      for (const dx of [-1.07, 0, 1.07]) box(x + dx - 0.04, 0.36, -0.15, x + dx + 0.04, 5.19, -0.05, iron)
      box(l, 3.46, -0.17, r, 3.58, -0.05, iron)
    }
    box(l, 5.19, -2.18, r, 6.38, -0.07, steel)
    box(l, 6.38, -2.18, r, 8.43, -0.16, pane, 9.375)
    for (const y of [6.35, 8.36]) box(l, y, -0.18, r, y + 0.07, -0.02, iron)
    box(x - 0.022, 6.38, -0.19, x + 0.022, 8.4, -0.05, pale)
    for (const s of [-1, 1]) {
      const u = x + s * 1.16
      box(u - 0.094, 6.38, -0.17, u + 0.094, 8.43, -0.015, iron)
      panel(f, u - 0.061, 6.38, u + 0.061, 8.43, -0.005, steel)
      const a = x + (s < 0 ? -2.09 : 1.25)
      box(a, 7.31, -0.16, a + 0.84, 7.38, -0.05, iron)
      const edge = x + s * 2.09
      box(edge - 0.055, 6.28, -0.17, edge + 0.055, 8.43, 0.08, iron)
      for (let i = 0; i < 10; i++) box(edge - 0.071, 6.33 + 0.21 * i, 0.05, edge + 0.071, 6.47 + 0.21 * i, 0.14, steel)
      for (let i = 0; i < 5; i++) {
        const y = 5.28 + i * 0.209, p = x + s * 1.69
        box(p - 0.398, y, -0.08, p + 0.398, y + 0.089, 0.09, nickel)
        panel(f, p - 0.32, y + 0.024, p + 0.32, y + 0.047, 0.103, pale)
      }
    }
    box(l, 6.23, -0.08, r, 6.38, 0.05, nickel)
    for (let j = -10; j <= 10; j++) {
      const u = x + j * 0.119
      if (x === center) {
        box(u - 0.04, 5.19, -0.08, u + 0.04, 6.27, 0.06, nickel)
        for (let i = 0; i < 8; i++) {
          const y = 5.23 + 0.131 * i
          panel(f, u - 0.033, y, u + 0.033, y + 0.02, 0.076, pale)
        }
        for (const y of [5.15, 6.16]) box(u - 0.038, y, 0.03, u + 0.038, y + 0.17, 0.106, glint)
      } else panel(f, u - 0.04, 5.19, u + 0.04, 6.23, 0.06, nickel)
    }
  }
  for (const x of [6, 12, 18, 24]) {
    for (let i = -2; i <= 2; i++) {
      const u = x + i * 0.16
      box(u - 0.076, 5.68 + Math.abs(i) * 0.082, -0.04, u + 0.076, 8.43, 0.14, nickel)
    }
    for (const s of [-1, 1]) {
      const b = x + s * 0.53
      for (let i = 0; i < 4; i++) {
        const y = 5.83 + i * 0.32
        box(b - 0.145, y, -0.02, b + 0.145, y + 0.185, 0.11, iron)
        box(b - 0.139, y + 0.077, 0.09, b + 0.139, y + 0.162, 0.166, glint)
      }
    }
  }
}

function canopy(f, x) {
  const { box, face } = f
  box(x - 2.09, 3.46, -2.18, x + 2.09, 5.19, 0.04, dark)
  box(x - 2.17, 3.46, -0.22, x + 2.17, 3.69, 0.21, brass)
  box(x - 2.17, 3.54, 0.18, x + 2.17, 3.63, 0.235, glint)
  for (let i = 0; i < 5; i++) {
    const y = 3.79 + 0.235 * i
    for (const a of [y, y + 0.047]) box(x - 2.07, a, 0.03, x + 2.07, a + 0.021, 0.115, steel)
    box(x - 1.21, y, 0.103, x + 1.21, y + 0.079, 0.193, brass)
    panel(f, x - 1.21, y + 0.038, x + 1.21, y + 0.055, 0.201, glint)
  }
  for (const s of [-1, 1]) {
    const u = x + s * 2.48
    box(u - 0.21, 3.46, -0.02, u + 0.21, 5.16, 0.16, dark)
    for (let j = 0; j < 5; j++) {
      const y = 3.78 + j * 0.233
      box(u - 0.14, y, 0.14, u + 0.14, y + 0.069, 0.244, red)
      box(x + s * 2.04 - 0.059, y + 0.05, 0.04, x + s * 2.04 + 0.059, y + 0.106, 0.179, red)
    }
    for (const h of [3.48, 4.99]) {
      const v = (i, z) => [u + 0.228 * Math.cos(i * Math.PI / 3), h + 0.217 * Math.sin(i * Math.PI / 3), z]
      for (let i = 0; i < 6; i++) {
        face([[u, h, 0.37], v(i, 0.37), v(i + 1, 0.37)], blue)
        face([v(i, 0.37), v(i + 1, 0.37), v(i + 1, 0), v(i, 0)], 0x345266)
      }
      const cap = u + s * 0.15
      box(cap - 0.089, h - 0.08, 0.36, cap + 0.089, h + 0.08, 0.46, red)
    }
  }
}

function entry(f, x) {
  const { box, face } = f
  box(x - 2.09, -0.6, -2.18, x + 2.09, 0.055, 0, pale)
  panel(f, x - 2.09, 0.055, x + 2.09, 3.46, -2.145, 0x1e282c)
  panel(f, x - 0.89, 2.34, x + 0.89, 3.46, -1.11, pane, 9.375)
  for (const side of [-1, 1]) {
    const u = x + side * 0.9, v = x + side * 2.09
    for (const [y, h, color, kind] of [[0.056, 0.146, brass, 0], [0.146, 3.46, pane, 9.375]]) {
      face([[u, y, -1.08], [v, y, 0], [v, h, 0], [u, h, -1.08]], color, kind)
    }
    for (const [dist, depth, w] of [[0.9, 1.08, 0.083], [1.68, 0.37, 0.043], [2.061, 0.04, 0.034]]) {
      const p = x + side * dist
      box(p - w, 0.06, -depth - 0.08, p + w, 3.46, -depth + 0.08, brass)
      panel(f, p - w, 0.1, p - w + 0.015, 3.46, -depth + 0.09, glint)
    }
    const rail = x + side * 2.036
    box(rail - 0.028, 0.09, -0.06, rail + 0.028, 1.07, 0.083, brass)
    box(u - 0.13, 0.79, -1.08, u + 0.13, 0.824, -0.94, glint)
    box(u - 0.017, 0.82, -0.96, u + 0.017, 1.24, -0.925, glint)
  }
  // Recessed drum: curved bronze head and three radial leaves at a fixed angle.
  const pivot = -1.13
  for (let i = 0; i < 3; i++) {
    const angle = 0.56 + i * 2 * Math.PI / 3
    const u = x + 0.848 * Math.cos(angle), z = pivot + 0.848 * Math.sin(angle)
    for (const [y, h, color, kind] of [[0.059, 0.12, brass, 0], [0.12, 1.14, 0x364246, 9.375],
      [1.14, 1.19, brass, 0], [1.19, 2.11, 0x263335, 9.375], [2.11, 2.18, brass, 0]])
      face([[x, y, pivot], [u, y, z], [u, h, z], [x, h, pivot]], color, kind)
    box(u - 0.021, 0.055, z - 0.021, u + 0.021, 2.18, z + 0.021, brass)
  }
  box(x - 0.03, 0.055, pivot - 0.03, x + 0.03, 2.18, pivot + 0.03, brass)
  for (let i = 0; i < 16; i++) {
    const vertex = (j, h) => [x + 0.94 * Math.cos(j * Math.PI / 16), h, pivot + 0.94 * Math.sin(j * Math.PI / 16)]
    for (const [y, h, c] of [[2.16, 2.23, brass], [2.23, 2.265, iron], [2.265, 2.29, glint],
      [2.29, 2.36, brass]]) face([vertex(i, y), vertex(i + 1, y), vertex(i + 1, h), vertex(i, h)], c)
    for (const h of [2.16, 2.36]) face([[x, h, pivot], vertex(i, h), vertex(i + 1, h)], brass)
  }
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  tower(f, fit)
  base(f, fit)
  canopy(f, fit.center)
  entry(f, fit.center)
}
