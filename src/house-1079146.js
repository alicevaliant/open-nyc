import earcut from 'earcut'
import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

const stone = 0xe0d1b6, trim = 0xeadcc5, base = 0xbfac92, recess = 0x96846f
const frame = 0x867b64, glass = 0x45505a, oak = 0x352821
const deck = -0.68

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function window(f, x, y, h, basement, hood) {
  const { box } = f
  const w = basement ? 1.03 : 0.91
  box(x - w - 0.17, y - 0.14, 0.03, x + w + 0.17, h + 0.16, 0.12, recess)
  panel(f, x - w, y, x + w, h, 0.13, glass, 10)
  for (const i of [-1, 0, 1])
    box(x + w * i - 0.045, y, 0.12, x + w * i + 0.045, h, 0.22, frame)
  box(x - w, (y + h) / 2 - 0.055, 0.11, x + w, (y + h) / 2 + 0.055, 0.24, frame)
  if (basement) return
  for (const d of [-1.1, 1.1]) {
    box(x + d - 0.13, y - 0.12, 0, x + d + 0.13, h + 0.32, 0.32, trim)
    box(x + d - 0.19, h + 0.05, 0.25, x + d + 0.19, h + 0.26, 0.43, base)
  }
  box(x - 1.39, h + 0.26, 0, x + 1.39, h + 0.47, 0.43, stone)
  box(x - 1.57, y - 0.24, 0, x + 1.57, y - 0.065, 0.5, trim)
  if (!hood) {
    box(x - 1.53, h + 0.46, 0, x + 1.53, h + 0.68, 0.51, trim)
    return
  }
  const pt = (i, offset, z) => {
    const t = (i - 6) / 6
    return [x + t * 1.59, h + 0.47 + 0.54 * (1 - t * t) + offset, z]
  }
  for (let i = 0; i < 12; i++) {
    f.face([pt(i, 0, 0.49), pt(i + 1, 0, 0.49), pt(i + 1, 0.18, 0.49), pt(i, 0.18, 0.49)], trim)
    f.face([pt(i, 0, 0.19), pt(i + 1, 0, 0.19), pt(i + 1, 0, 0.49), pt(i, 0, 0.49)], recess)
    f.face([pt(i, 0.18, 0), pt(i, 0.18, 0.49), pt(i + 1, 0.18, 0.49), pt(i + 1, 0.18, 0)], base)
  }
  for (let j = -3; j <= 3; j++)
    box(x + 0.33 * j - 0.076, 5.52, 0.18, x + 0.33 * j + 0.076, y - 0.22, 0.4, trim)
}

function elevation(f, { pavilionAxes, base: plinth }, pavilion) {
  const { length, box } = f
  const axes = pavilion ? pavilionAxes.map(x => length * x / 18.5) : [length * 0.26, length * 0.74]
  for (let i = 0; i < 5; i++) {
    const y = 1 + i * 0.83
    panel(f, 0, y, length, y + 0.055, 0.068, recess)
  }
  for (const x of axes) {
    window(f, x, 1.4, 4.41, true, false)
    window(f, x, 6.63, 9.91, false, pavilion)
    window(f, x, 12.11, 15.01, false, false)
  }
  for (const x of [0.52, ...axes.slice(1).map((v, i) => (v + axes[i]) / 2), length - 0.52]) {
    box(x - 0.48, plinth, 0, x + 0.48, 16, 0.25, stone)
    box(x - 0.52, 5.35, 0, x + 0.52, 5.83, 0.37, trim)
    box(x - 0.58, 15.79, 0, x + 0.58, 16.11, 0.44, base)
    box(x - 0.65, 16.07, 0, x + 0.65, 16.29, 0.51, trim)
  }
  for (const [y, h, d, tint] of [[0.81, 1.03, 0.19, base], [5.08, 5.36, 0.3, stone],
    [5.36, 5.54, 0.43, trim], [16.29, 16.57, 0.42, trim], [16.57, 17.16, 0.33, base],
    [17.16, 17.35, 0.65, stone], [17.35, 17.68, 0.86, trim]])
    box(0, y, -0.03, length, h, d, tint)
  for (let i = 0.21; i < length - 0.25; i += 0.58)
    box(i, 16.87, 0.31, i + 0.24, 17.17, 0.59, trim)
}

function column({ box, face }, x) {
  box(x - 1.03, 3.32, -2.01, x + 1.03, 5.89, 0.09, stone)
  box(x - 0.98, 5.89, -1.92, x + 0.98, 6.14, 0.02, trim)
  const vertex = (i, r, y) => {
    const t = i * Math.PI / 20
    return [x + r * Math.cos(t), y, -0.95 + r * Math.sin(t)]
  }
  for (let j = 0; j < 40; j++) {
    for (const [y, h, r, s, tint] of [[6.14, 6.38, 0.96, 0.82, trim], [6.38, 15.25, 0.82, 0.7, stone],
      [15.25, 15.44, 0.7, 0.78, base], [15.44, 16.13, 0.78, 1, trim]]) {
      face([vertex(j + 1, r, y), vertex(j, r, y), vertex(j, s, h), vertex(j + 1, s, h)],
        tint, 0, j % 2 ? 0.83 : 1)
    }
    if (j % 2 === 0) face([vertex(j, 0.84, 15.68), vertex(j + 1, 1.15, 16.08), vertex(j + 2, 0.84, 15.68)], trim)
  }
  box(x - 1.14, 16.13, -2.08, x + 1.14, 16.39, 0.18, trim)
}

function doorway(f, x, plinth) {
  const { box, face } = f
  panel(f, x - 1.23, plinth, x + 1.23, 9.23, -4.95, oak)
  for (const sign of [-1, 1]) {
    const jamb = x + sign * 1.41, pier = x + sign * 2.11
    box(jamb - 0.17, plinth, -5, jamb + 0.17, 9.23, -4.72, stone)
    box(jamb - 0.27, 8.81, -5, jamb + 0.27, 9.23, -4.58, trim)
    box(pier - 0.28, plinth, -5, pier + 0.28, 16.39, -4.61, base)
    box(pier - 0.32, plinth, -5, pier + 0.32, 5.92, -4.49, stone)
    const center = x + sign * 0.6
    for (const y of [5.52, 7.01]) {
      box(center - 0.44, y, -4.96, center + 0.44, y + 1.26, -4.89, 0x594131)
      panel(f, center - 0.33, y + 0.13, center + 0.33, y + 1.13, -4.87, oak)
    }
  }
  const p = (i, r, z) => [x + r * Math.cos(i * Math.PI / 16), 9.23 + r * Math.sin(i * Math.PI / 16), z]
  for (let j = 0; j < 16; j++) {
    face([[x, 9.23, -4.95], p(j, 1.23, -4.95), p(j + 1, 1.23, -4.95)], 0x25272b)
    face([p(j, 1.23, -4.72), p(j, 1.58, -4.72), p(j + 1, 1.58, -4.72), p(j + 1, 1.23, -4.72)], stone)
    face([p(j, 1.23, -4.72), p(j + 1, 1.23, -4.72), p(j + 1, 1.23, -5), p(j, 1.23, -5)], base)
  }
  box(x - 0.21, 10.34, -5, x + 0.21, 11.04, -4.56, trim)
  box(x - 1.61, 11.07, -5, x + 1.61, 11.44, -4.48, stone)
  box(x - 0.04, plinth, -5, x + 0.04, 9.21, -4.83, frame)
  box(x - 1.22, 8.41, -5, x + 1.22, 8.56, -4.85, frame)
  panel(f, x - 0.93, 12.11, x + 0.93, 15.01, -4.95, glass, 10)
  box(x - 1.21, 11.92, -5, x + 1.21, 12.12, -4.64, stone)
  box(x - 1.21, 15.01, -5, x + 1.21, 15.28, -4.64, stone)
  box(x - 0.94, 13.53, -5, x + 0.94, 13.63, -4.8, frame)
}

function portico(f, fit) {
  const { box, length } = f
  const center = length / 2
  // The front line in the map is the edge of the entablature, not the door.
  panel(f, 0, -1, length, fit.upper, -5, recess)
  for (const x of [0, length]) box(x - 0.23, -1, -5.2, x + 0.23, 16.4, -4.72, base)
  for (const x of [center - 4.8, center, center + 4.8]) doorway(f, x, fit.base)
  box(0, 16.39, -5.1, length, 17.02, 0, base)
  box(-0.12, 17.02, -5.1, length + 0.12, fit.upper, 0.54, trim)
  box(0, -1, -5.12, length, fit.base, -3.03, base)
  for (const x of fit.columns) column(f, x)
  for (const l of [0.34, length - 3.04]) {
    box(l, -1, -3.04, l + 2.7, 4.85, 0.83, base)
    box(l, 4.77, -2.72, l + 2.7, 5.01, 0.94, trim)
    box(l + 0.18, -1, 0.83, l + 2.52, 3.11, 4.67, base)
    box(l + 0.11, 3.11, 0.83, l + 2.59, 3.27, 4.76, stone)
  }
  for (const [z, h] of [[-3.04, fit.base], [3.06, fit.base / 2]]) {
    for (let i = 0; i < (z < 0 ? 15 : 14); i++) {
      const y = h - fit.base * (i + 1) / 30, u = z + i * 0.322
      box(3.04, -0.72, u, length - 3.04, y, u + 0.322, base)
      box(3.04, y - 0.06, u + 0.22, length - 3.04, y + 0.008, u + 0.35, trim)
    }
  }
  box(3.04, -0.72, 1.79, length - 3.04, fit.base / 2, 3.06, stone)
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], deck)
  const a = ring[0], b = ring[1], t = Math.atan2(b[1] - a[1], b[0] - a[0])
  const plan = ring.map(([x, z]) => {
    x = (x - a[0]) * TILE / 4096
    z = (z - a[1]) * TILE / 4096
    return [x * Math.cos(t) + z * Math.sin(t), z * Math.cos(t) - x * Math.sin(t)]
  })
  // Close at the underside of the existing generated roof parts.
  const cap = earcut(plan.flat())
  for (let i = 0; i < cap.length; i += 3)
    f.face(cap.slice(i, i + 3).reverse().map(j => [plan[j][0], fit.upper, plan[j][1]]), base, 5)
  for (let i = 2; i < plan.length - 1; i++) {
    const [x, z] = plan[i], [r, d] = plan[i + 1]
    for (const [low, high, color] of [[-1, fit.base, base], [fit.base, fit.upper, stone]])
      f.face([[x, low, z], [r, low, d], [r, high, d], [x, high, z]], color)
  }
  for (const [i, j] of [[20, 21], [22, 24], [2, 4], [5, 6]])
    elevation(rowFrame(batch, ring[i], ring[j], deck), fit, j === i + 1)
  portico(f, fit)
}
