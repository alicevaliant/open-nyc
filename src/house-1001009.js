import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

const body = 0xd3b595, terra = 0x9b6451, brick = 0x955f4b, trim = 0xe2bc8e
const shadow = 0x3a2725, copper = 0x46423b, sash = 0x35302f, pane = 0x596d76

// The two large upper surfaces are separated by a narrow raised core.
function shell({ face, box, length: w }, ring, levels) {
  const [roof, front, middle, high, core, cap, back, upper, link, base] = levels.map(s => s[1])
  const [[x, z], [a, b]] = ring, k = (TILE / 4096) ** 2 / w
  const plan = ring.map(([u, v]) => [
    ((u - x) * (a - x) + (v - z) * (b - z)) * k, roof,
    ((v - z) * (a - x) - (u - x) * (b - z)) * k,
  ])
  // A continuous backing plane behind the relief at the street.
  plan[0][2] = plan[1][2] = -0.46
  const foot = ([u, , v]) => [u, -0.45, v]
  for (let i = 0; i < 4; i++) {
    const p = plan[i], q = plan[(i + 1) % 4]
    face([foot(p), foot(q), q, p], i === 0 ? shadow : body, 0, i === 3 ? 0.84 : 1)
  }
  face(plan, 0x82796f, 5)
  box(2, roof, -10.28, 12.83, front, -4.2, body)
  box(4.08, roof, -14.14, 7.5, link, -10.28, terra)
  box(2.06, roof, -28.78, 12.74, middle, -14.14, body)
  box(2.06, middle, -22.19, 6.92, base, -17.14, brick)
  box(2.21, base, -21.46, 5.95, high, -18.73, copper)
  box(1.98, roof, -29.6, 7.12, core, -22.19, terra)
  box(3, core, -27.85, 5.13, cap, -25.16, copper)
  box(3.26, roof, -38.64, 14.06, back, -30.5, body)
  box(0.86, roof, -35.74, 3.26, upper, -32, brick)
}

function panel(f, l, y, r, h, d, c, kind = 0) {
  f.face([[l, y, d], [r, y, d], [r, h, d], [l, h, d]], c, kind)
}

function window(f, x, y, w, h, d) {
  const l = x - w / 2, r = x + w / 2, mid = (y + h) / 2
  panel(f, l, y, r, h, d, sash)
  panel(f, l + 0.085, y + 0.09, r - 0.085, h - 0.09, d + 0.015, pane, 9.375)
  panel(f, l, mid - 0.04, r, mid + 0.04, d + 0.035, sash)
  f.face([[l, y, d], [r, y, d], [r, y, d + 0.24], [l, y, d + 0.24]], terra)
  f.face([[l, h, d], [r, h, d], [r, h, d + 0.24], [l, h, d + 0.24]], shadow)
}

function arch({ face }, x, y, r, h, d, c, backing) {
  const p = (i, s, z) => [x + (r + s) * Math.cos(i * Math.PI / 14), y + (h + s) * Math.sin(i * Math.PI / 14), z]
  for (let i = 0; i < 14; i++) {
    face([[x, y, d - 0.33], p(i, 0, d - 0.33), p(i + 1, 0, d - 0.33)], backing)
    face([p(i, 0, d - 0.33), p(i, 0, d), p(i + 1, 0, d), p(i + 1, 0, d - 0.33)], shadow, 0, 0.71 + i * 0.052)
    face([p(i, 0, d), p(i, 0.12, d - 0.06), p(i + 1, 0.12, d - 0.06), p(i + 1, 0, d)], c, 0, i % 2 ? 0.95 : 1.07)
  }
}

function carving({ face }, x, y, z, size, c) {
  const p = (i, r, d) => [x + size * r * Math.cos(i * Math.PI / 4), y + size * r * Math.sin(i * Math.PI / 4), z + d]
  for (let i = 0; i < 8; i++) {
    face([p(i, 0.37, 0.02), p(i + 0.5, 1, 0.07), p(i + 1, 0.37, 0.02)], c, 0, i < 4 ? 1.13 : 0.88)
    face([p(i, 0.37, 0.02), p(i + 1, 0.37, 0.02), [x, y, z + 0.12]], c)
  }
}

function spandrel(f, x, y, w, h, d, c) {
  panel(f, x - w / 2, y, x + w / 2, h, d, c)
  for (const t of [y, h - 0.085]) panel(f, x - w / 2, t, x + w / 2, t + 0.085, d + 0.03, shadow)
  for (const a of [-1, 0, 1]) carving(f, x + a * w * 0.31, (y + h) / 2, d, a ? 0.2 : 0.31, c === copper ? 0x726954 : 0xc18b6c)
}

function portal(f, x) {
  const point = (a, u, d) => [x + (1.23 + u) * Math.cos(a), 3.57 + (1.65 + u) * Math.sin(a), d]
  for (let j = 0; j < 20; j++) {
    const a = j * Math.PI / 20, b = (j + 1) * Math.PI / 20, m = (a + b) / 2
    f.face([point(a, 0.12, 0.13), point(b, 0.12, 0.13), point(b, 0.29, 0.21), point(a, 0.29, 0.21)], brick)
    f.face([point(a, 0.29, 0.21), point(b, 0.29, 0.21), point(b, 0.34, 0.09), point(a, 0.34, 0.09)], terra)
    f.face([point(a, 0.13, 0.15), point(m, 0.25, 0.27), point(b, 0.13, 0.15)], j % 2 ? terra : 0xb67858)
  }
  for (const sign of [-1, 1]) {
    const l = x + sign * 1.52
    for (let j = 0; j < 6; j++) {
      const u = l - sign * j * 0.146
      carving(f, u, 5.48 + j * 0.048, 0.04, 0.17, 0xae7358)
      if (j < 4) carving(f, u, 5.13 + j * 0.04, 0.02, 0.16, terra)
    }
    const u = x + sign * 1.29
    f.box(u - 0.11, 0, -0.35, u + 0.11, 3.54, 0.25, terra)
    for (const y of [0.31, 3.06, 3.43]) f.box(u - 0.16, y, -0.35, u + 0.16, y + 0.12, 0.31, brick)
  }
}

function base(f) {
  const { box, length: w } = f, step = w / 4
  box(0, -0.45, -0.47, w, 16.65, -0.395, brick)
  for (let i = 0; i <= 4; i++) {
    const x = step * i, l = Math.max(0, x - 0.46), r = Math.min(w, x + 0.46)
    box(l, -0.44, -0.4, r, 3.35, 0.09, brick)
    box(l, 3.34, -0.4, r, 3.59, 0.24, terra)
    box(l, 6.23, -0.4, r, 16.52, 0.04, terra)
    for (let j = 0; j < 16; j++) {
      const y = 6.36 + j * 0.625
      box(l, y, 0, r, y + 0.53, 0.12, brick)
    }
    for (const dir of [-1, 1]) {
      if ((!i && dir < 0) || (i === 4 && dir > 0)) continue
      const a = x + dir * 0.41
      box(a - 0.11, 0, -0.04, a + 0.11, 3.45, 0.17, terra)
      box(a - 0.08, 6.24, -0.05, a + 0.08, 16.4, 0.21, terra)
      carving(f, a, 3.52, 0.25, 0.34, trim)
      carving(f, a, 5.57, 0.01, 0.39, terra)
    }
  }
  for (let i = 0; i < 4; i++) {
    const x = step * (i + 0.5)
    portal(f, x)
    arch(f, x, 3.57, 1.23, 1.65, 0.19, terra, shadow)
    panel(f, x - 1.24, 0, x + 1.24, 3.57, -0.32, shadow)
    for (const u of [x - 0.59, x + 0.59]) {
      window(f, u, 0.14, 1.12, 2.84, -0.25)
      window(f, u, 6.42, 1.06, 10.44, -0.19)
      window(f, u, 11.71, 1.06, 16.36, -0.19)
      spandrel(f, u, 10.44, 1.14, 11.71, -0.06, copper)
    }
    for (const u of [x - 1.17, x + 1.17]) {
      box(u - 0.09, 6.24, -0.35, u + 0.09, 16.5, 0.06, terra)
      box(u - 0.04, 6.24, 0, u + 0.04, 16.5, 0.16, 0xaa7053)
    }
    for (const y of [10.42, 11.63]) box(x - 1.2, y, -0.24, x + 1.2, y + 0.09, 0.08, copper)
    box(x - 0.09, 6.24, -0.22, x + 0.09, 16.51, 0.13, copper)
    for (const y of [6.43, 10.42, 11.65, 16.11]) box(x - 0.14, y, -0.1, x + 0.14, y + 0.13, 0.17, copper)
  }
  box(0, 5.95, -0.4, w, 6.29, 0.4, brick)
  box(0, 16.38, -0.42, w, 18.22, 0.27, brick)
  for (const y of [16.49, 17.79, 18.07]) box(0, y, 0, w, y + 0.16, 0.53, copper)
  for (let i = 0; i < 16; i++) carving(f, (i + 0.5) * w / 16, 17.26, 0.29, 0.39, terra)
}

// Slanted bands catch light on each of the four short rope columns.
function column(f, x) {
  const p = (i, y) => [x + Math.cos(i * Math.PI / 6) * 0.24, y + 0.042 * i, 0.16 + Math.sin(i * Math.PI / 6) * 0.24]
  for (let j = 0; j < 22; j++) {
    const y = 41.1 + j * 0.367
    for (let i = 0; i < 6; i++)
      f.face([p(i, y), p(i + 1, y), p(i + 1, y + 0.367), p(i, y + 0.367)], j % 2 ? trim : terra, 0, 0.79 + i * 0.07)
  }
  for (const y of [41.08, 49.05]) {
    f.box(x - 0.32, y - 0.19, 0, x + 0.32, y + 0.24, 0.39, terra)
    carving(f, x, y, 0.41, 0.48, trim)
  }
}

function upper(f, { centers, sills, levels }) {
  const { box, length: w } = f, roof = levels[0][1]
  box(0, 18.22, -0.49, w, roof, -0.33, body)
  for (const [l, r] of [[0, 1.12], [2.64, 4.19], [9.8, 11.35], [12.87, w]]) {
    box(l, 18.22, -0.39, r, roof, 0, body)
    for (const x of [l + 0.1, r - 0.1]) box(x - 0.07, 18.27, -0.04, x + 0.07, 49.2, 0.13, terra)
  }
  for (const x of [5.55, 6.98, 8.41]) {
    box(x - 0.13, 18.22, -0.4, x + 0.13, 48.95, 0.03, terra)
    box(x - 0.06, 18.22, 0, x + 0.06, 48.9, 0.16, trim)
  }
  for (const x of centers) {
    const w = x < 3 || x > 11 ? 1.47 : 1.23
    for (let i = 0; i < sills.length; i++) {
      const y = sills[i], top = i === 6 ? 45.55 : sills[i + 1] - 1.15
      window(f, x, y, w, top, -0.23)
      if (i < 6) spandrel(f, x, top, w, sills[i + 1], -0.08, brick)
    }
    arch(f, x, 45.55, w / 2, 0.76, 0.14, terra, pane)
    panel(f, x - w / 2, 46.5, x + w / 2, 48.85, -0.05, brick)
    carving(f, x, 46.91, -0.02, 0.39, terra)
    arch(f, x, 51.56, w / 2, 0.89, 0.18, trim, shadow)
    window(f, x, 50.1, w, 51.56, -0.16)
    window(f, x, 54.2, w, 56.26, -0.18)
  }
  for (const x of [0.76, 3.16, 10.83, 13.37]) column(f, x)
  box(0, 48.73, -0.39, w, 49.99, 0.09, trim)
  for (let i = 0; i < 16; i++) {
    const x = w * (i + 0.5) / 16
    f.face([[x - 0.31, 49.85, 0.11], [x, 48.93, 0.14], [x + 0.31, 49.85, 0.11]], terra)
  }
  box(0, 53.28, -0.39, w, 53.61, 0.18, terra)
  box(0, 56.49, -0.39, w, roof, 0.14, terra)
  for (let i = 0; i < 27; i++) {
    const x = w * (i + 0.5) / 27
    box(x - 0.14, 56.63, 0, x + 0.14, 57.16, 0.32, trim)
  }
  box(0, 57.16, 0, w, 57.48, 0.48, copper)
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(f, ring, fit.levels)
  base(f)
  upper(f, fit)
}
