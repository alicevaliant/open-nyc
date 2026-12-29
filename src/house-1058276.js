import earcut from 'earcut'
import { rowFrame } from './row-frame.js'

// Local plan coordinates are [x, depth], depth positive behind the Lenox wall.
function slab({ face }, plan, y, top, color) {
  const cap = plan.map(([x, d]) => [x, top, -d])
  const indices = earcut(plan.flat())
  for (let i = 0; i < indices.length; i += 3) {
    face(indices.slice(i, i + 3).map(j => cap[j]), roof, 5)
  }
  for (let i = 0; i < plan.length; i++) {
    const j = (i + 1) % plan.length
    const [x, d] = plan[i], [X, D] = plan[j]
    const light = 0.87 + 0.13 * (X - x) / Math.hypot(X - x, D - d)
    face([[x, y, -d], [X, y, -D], cap[j], cap[i]], color, 0, light)
  }
}

function masses(f) {
  const { box } = f
  // The two low west wings and the narrow high spine beside West 136th.
  slab(f, [[2.09, 11.95], [17.61, 11.95], [17.61, 13.96], [16.2, 13.7],
    [12.15, 18.18], [6.26, 18.52], [2, 14.07]], -0.6, 9.82, brick)
  slab(f, [[17.61, 11.9], [33.1, 11.9], [33.1, 27.07], [26.95, 26.95],
    [26.81, 29.98], [24.17, 30.06], [23.95, 30.46], [17.27, 30.36]], -0.6, 7.38, brick)
  slab(f, [[33.09, 11.88], [48.85, 11.88], [48.85, 27.36], [33.09, 27.07]], -0.6, 10.41, brick)
  slab(f, [[48.84, 12.05], [55.37, 12.22], [57.79, 12.53], [57.72, 27.53], [48.84, 27.36]], -0.6, 17.04, brick)
  box(51.3, 17, -26.97, 54.35, 20.31, -14.52, metal)
  box(43.92, 10.38, -23.9, 46.22, 13.38, -14.27, metal)
  // Upper block steps back from the roof edge and loses its SW corner.
  slab(f, [[15.95, 1.6], [35.96, 1.6], [35.96, 14.5], [21.75, 14.5],
    [21.75, 12.39], [15.95, 12.39]], 12, 23.5, brick)
  box(15.93, 23.46, -1.92, 35.98, 23.96, -1.56, brick)
  box(15.95, 23.45, -12.39, 16.24, 23.94, -1.9, brick)
  box(35.65, 23.45, -14.5, 35.96, 23.94, -1.91, brick)
  box(21.75, 23.45, -14.5, 35.66, 23.93, -14.2, brick)
  box(38.47, 18.56, -9.43, 40.94, 23.94, -5.29, metal)
}

const brick = 0x98472f, course = 0x80341f, roof = 0x625d59, metal = 0x655e54
const sash = 0x27282a, stone = 0xc4b896, glass = 0x58717a, pale = 0xacc4bf

function pane({ face }, x, y, r, h, z, color, kind = 0) {
  face([[x, y, z], [r, y, z], [r, h, z], [x, h, z]], color, kind)
}

function ribbon(f, l, y, r, h, count, rows, tint, z) {
  const { box } = f
  const dx = (r - l) / count, dy = (h - y) / rows
  for (let i = 0; i < count; i++) {
    const a = l + i * dx
    pane(f, a, y, a+dx, h, z, tint, i % 3 ? 9.25 : 9.375)
  }
  for (let i = 0; i <= count; i++) {
    const x = l + i * dx
    box(x - 0.042, y, z-0.05, x + 0.042, h, z+0.085, sash)
  }
  for (let i = 0; i <= rows; i++) {
    const t = y + i * dy
    box(l - 0.05, t - 0.044, z-0.04, r + 0.05, t + 0.044, z+0.098, sash)
  }
}

// Eight high narrow lights of translucent blocks above the continuous ribbon.
function upper(f) {
  const { box } = f
  box(0.03, 12.06, -0.58, 53.89, 19.03, 0.164, brick)
  box(0.01, 19.03, -0.51, 53.92, 19.12, 0.21, metal)
  box(0.01, 18.08, -0.2, 53.91, 18.16, 0.205, course)
  for (let i = 0; i < 8; i++) {
    const x = 6.25 + i * 6.1
    box(x - 0.36, 13.30, 0.14, x + 0.36, 18.08, 0.186, sash)
    for (let j = 0; j < 16; j++) {
      const y = 13.36 + 0.292 * j
      for (const a of [x - 0.299, x + 0.013]) pane(f, a, y, a + 0.285, y + 0.272, 0.202, pale, 9.25)
    }
    for (const a of [x - 0.352, x + 0.302]) box(a, 13.27, 0.163, a + 0.05, 18.09, 0.249, course)
  }
  ribbon(f, 1.75, 10.73, 53.89, 12.06, 43, 1, pale, 0.007)
  box(0, 10.69, -0.52, 1.75, 12.07, 0.16, brick)
  box(0, 8.57, -0.54, 53.89, 10.73, 0.16, brick)
  box(0, 10.65, -0.35, 53.89, 10.735, 0.207, course)
  box(0, 12.04, -0.44, 53.89, 12.13, 0.205, course)
}

function lower(f) {
  const { box } = f
  box(25.35, 6.27, -0.54, 53.89, 8.57, 0.16, brick)
  ribbon(f, 25.35, 4.48, 53.26, 6.27, 23, 1, glass, -0.08)
  box(25.35, 4.41, -0.41, 53.44, 4.51, 0.172, course)
  box(25.35, 3.51, -0.57, 54.5, 4.42, 0.146, brick)
  ribbon(f, 25.35, 0.69, 53.26, 3.51, 29, 4, glass, -0.115)
  box(25.35, -0.62, -0.56, 53.35, 0.65, 0.147, sash)
  box(25.34, 0.61, -0.51, 53.36, 0.698, 0.199, stone)
  for (const y of [0.69, 4.48]) {
    const h = y === 0.69 ? 3.51 : 6.27
    box(53.26, y, -0.54, 54.93, h, -0.294, sash)
    pane(f, 53.38, y + 0.1, 54.79, h - 0.09, -0.278, glass, 9.375)
  }
}

function entry(f) {
  const { box } = f
  box(0.01, -0.65, -0.53, 1.9, 8.59, 0.165, brick)
  box(1.9, 3.47, -0.52, 21.35, 8.57, 0.095, metal)
  box(21.35, 6.27, -0.54, 25.35, 8.57, 0.095, metal)
  for (let i = 0; i < 24; i++) {
    const x = 1.9 + i * 0.977
    const y = i < 20 ? 3.5 : 6.29
    pane(f, x, y, x + 0.978, 8.51, 0.121, pale, 9.25)
    box(x - 0.033, y, 0.087, x + 0.033, 8.49, 0.177, stone)
  }
  box(1.87, 8.48, -0.39, 25.37, 8.6, 0.236, stone)
  box(25.18, 3.51, -0.41, 25.36, 8.49, 0.21, stone)
  ribbon(f, 21.36, 3.52, 25.18, 6.255, 4, 2, glass, -0.115)
  ribbon(f, 1.9, 0.27, 17.86, 3.48, 16, 2, glass, -0.088)
  box(1.88, -0.61, -0.46, 17.86, 0.28, 0.146, metal)
  box(17.85, -0.62, -0.41, 19.51, 3.47, 0.1, stone)
  ribbon(f, 19.52, 0.08, 25.29, 3.41, 6, 1, 0x30434b, -0.292)
  box(19.49, 2.31, -0.39, 25.31, 2.42, -0.116, sash)
  for (let i = 0; i < 3; i++) for (const dx of [-0.095, 0.095]) {
    const x = 20.48 + 1.923 * i + dx
    box(x - 0.022, 0.87, -0.27, x + 0.022, 1.36, -0.125, stone)
  }
  box(18.42, 3.29, -0.33, 24.1, 3.53, 2.79, metal)
  box(18.36, 3.5, -0.35, 24.14, 3.58, 2.86, stone)
}

function ends(f) {
  const south = [[0, 0], [2.71, 2.16], [0, 4.66], [-2.73, 2.11]]
  const north = [[54.91, 0.05], [57.63, 2.6], [55.29, 4.93], [52.59, 2.39]]
  for (const diamond of [south, north]) {
    slab(f, diamond, -0.62, 21.84, brick)
    slab(f, diamond, 21.84, 21.94, stone)
  }
  // Vertical glazed joint at the near tower and the striped stair enclosure.
  f.box(53.89, 6.24, -0.76, 54.96, 19.03, 0.055, stone)
  for (const [y, h] of [[9.03, 12.05], [13.31, 18.09]]) {
    pane(f, 53.93, y, 54.86, h, 0.072, glass, 9.375)
    for (let t = y; t < h; t += 0.29) pane(f, 53.94, t, 54.85, t + 0.026, 0.082, sash)
  }
  f.box(53.9, -0.63, -0.56, 54.94, 0.66, -0.016, sash)
  f.box(54.91, -0.63, -8.25, 56.73, 19.01, -6.24, 0x987052)
  for (let i = 0; i < 23; i++) {
    const y = 3.4 + i * 0.67
    f.box(55.21, y, -8.26, 56.744, y + 0.087, -6.23, brick)
    f.box(55.18, y, -12.29, 55.397, y + 0.043, -8.24, 0xb8704c)
  }
  f.box(55.05, -0.61, -7.1, 56.74, 3.29, -6.18, sash)
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  masses(f)
  slab(f, [[0.03, 0.43], [55.29, 0.43], [55.37, 12.22], [0.07, 11.96]], -0.62, 18.61, brick)
  f.box(0.06, 18.59, -12.2, 55.31, 19.04, -11.92, brick)
  f.box(0.05, -0.62, -0.5, 55, 18.6, -0.398, metal)
  upper(f)
  lower(f)
  entry(f)
  ends(f)
}
