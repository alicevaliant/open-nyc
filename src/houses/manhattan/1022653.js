import { ringFrame } from '../../times-poster.js'
import { monitor } from '../../times-screen.js'
import { rowFrame, brickFace } from '../../row-frame.js'
import { frontPlan } from '../../kit/plan.js'
import { roofCap } from '../../kit/roofs.js'
import { panel } from '../../kit/panel.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { dividedLight } from '../../kit/windows.js'
import { trimBands } from '../../kit/trim.js'
import { bars } from '../../kit/bars.js'
import { traceryBar } from '../../kit/rake.js'
import { turned } from '../../kit/profiles.js'

const brick = 0xad5743, umber = 0x784233, tar = 0x5b5a64, ink = 0x202332, steel = 0x485263,
  bronze = 0x98704e, silver = 0xbcb4aa, nickel = 0xe3d8c5, light = 0xffedbe

// The Broadway deck falls towards the step. The exposed masonry along 46th
// sits behind the corner casing; measure its inset normal to that street.
function shell(f, ring) {
  const [a, b, rear, [x, z]] = frontPlan(ring)
  const len = Math.hypot(x, z)
  const side = (d, inset) => [(d * x - inset * z) / len, (d * z + inset * x) / len]
  const l = side(15.6, 0.58)
  const r = [b[0] + (rear[0] - b[0]) * l[1] / rear[1], l[1]]
  const high = roofCap(f, [a, b, r, l, side(8, 0.58), side(8, 0)], (_, z) => 15.6 + 0.06 * z, tar)
  const low = roofCap(f, [l, r, rear, side(len, 0.58)], 11.83, tar)
  function wall(p, q, bottom, color) {
    f.face([[p[0], bottom, p[2]], [q[0], bottom, q[2]], q, p], color, brickFace)
  }
  wall(high[0], high[1], 3.7, brick)
  wall(high[1], high[2], -1.35, umber)
  wall(high[2], high[3], 11.83, brick)
  for (let i = 3; i < 6; i++) wall(high[i], high[(i + 1) % 6], -1.35, brick)
  for (let i = 1; i < 4; i++) wall(low[i], low[(i + 1) % 4], -1.35, i === 1 ? umber : brick)
  // Low cap on the rear wing and the small higher roof behind the rack.
  f.box(l[0], 11.74, l[1] - 0.18, r[0] - 0.04, 12.06, l[1], umber)
  f.box(2, 14.72, -13.04, 4.92, 19.89, -10.73, umber)
  f.box(1.92, 19.89, -13.12, 5, 20.06, -10.65, tar)
}

const head = 3.7, back = -1.04
function downlight(f, x, z) {
  turned(f, x, z, { profile: [[3.658, 0.085], [3.676, 0.103], [head, 0.103]], color: bronze, segments: 12 })
  const edge = i => [x + 0.085 * Math.cos(i * Math.PI / 6), 3.658, z + 0.085 * Math.sin(i * Math.PI / 6)]
  for (let i = 0; i < 12; i++) f.face([edge(i), edge(i + 1), [x, 3.658, z]], light, 9)
}

// The corner panes turn into the lobby. Shelf edges on the glass suggest
// the lit cases without trying to reconstruct the merchandise behind it.
function vitrine(f, l, r, inner, levels, glass) {
  const { box, face } = f
  panel(f, l, -1.35, r, head, 0, glass, 9.375)
  const turn = inner + (inner === r ? 0.008 : -0.008)
  face([[turn, 0, 0], [turn, 0, back], [turn, head, back], [turn, head, 0]], glass, 9.375, 0.77)
  box(l, -1.35, -0.05, r, 0.17, 0.065, silver)
  box(inner - 0.02, -0.08, back, inner + 0.02, 0.17, 0, silver)
  trimBands(f, l, r, [[0.17, 0.2, 0, -0.03, 0.054, nickel], [3.62, head, 0, -0.02, 0.07, bronze]])
  for (const y of levels) {
    box(l, y, -0.02, r, y + 0.025, 0.018, 0x94c8c5)
    box(inner - 0.014, y, back, inner + 0.014, y + 0.025, 0, 0x7f9ea0)
  }
  for (const x of [l, r]) box(x - 0.017, 0.17, -0.03, x + 0.017, head, 0.043, nickel)
  const count = inner === r ? 4 : 2
  for (let i = 0; i < count; i++) {
    const x = l + (i + 0.5) * (r - l) / count
    box(x - 0.015, 3.52, -0.01, x + 0.015, 3.64, 0.056, bronze)
    box(x - 0.062, 3.43, 0.01, x + 0.062, 3.53, 0.076, steel)
    panel(f, x - 0.058, 3.43, x + 0.058, 3.46, 0.082, light, 9)
  }
}

function broadway(f) {
  const { box, length: w } = f
  for (const [a, b] of [[0, 0.49], [7.15, w]]) {
    box(a, -1.35, -0.06, b, head, 0.1, silver)
    for (const x of [a + 0.025, b - 0.057]) panel(f, x, 0.3, x + 0.032, head, 0.112, nickel)
    panel(f, a, 0, b, 0.3, 0.12, steel)
  }
  vitrine(f, 0.49, 2.79, 2.79, [0.68, 1.31, 2.56], 0x355863)
  vitrine(f, 5.94, 7.15, 5.94, [0.48, 0.8, 1.09, 1.46, 1.8, 2.08, 2.72], 0x60463b)

  // Full-depth threshold, reveals and soffit. The post is shallower than
  // the displays but projects well past the paired glass doors.
  rectReveal(f, 2.79, 0.024, 5.94, head, { from: back, to: -0.005, color: silver, light: [0.61, 0.8, 0.88, 0.77] })
  panel(f, 2.79, -1.35, 5.94, head, back, 0x243549, 9.375)
  box(2.79, -1.35, back, 5.94, 0.02, 0, steel)
  box(4.025, -0.08, back - 0.04, 4.325, head, -0.24, silver)
  for (const x of [4.04, 4.281]) panel(f, x, 0.04, x + 0.029, head, -0.227, nickel)
  for (const [l, r, count] of [[2.79, 4.025, 2], [4.325, 5.94, 3]]) {
    const edge = l + 1.025
    panel(f, l, 0.1, edge, 2.78, -1.02, 0x513d38, 9.25)
    sashFrame(f, l, 0.04, edge, 2.78, {
      stiles: [0.024, -1.04, -0.985, nickel], rails: [0.07, -1.05, -0.98, silver], at: [0.04, 2.71],
    })
    box(l, 0.04, back, edge, 0.155, -0.96, silver)
    for (const y of [0.98, 1.76]) box(l + 0.06, y, -1.03, l + 0.096, y + 0.04, -0.86, nickel)
    box(l + 0.057, 0.94, -0.87, l + 0.099, 1.84, -0.83, silver)
    for (const x of [l, edge - 0.21]) box(x, 2.675, -1.01, x + 0.21, 2.76, -0.945, bronze)
    for (const z of [-0.26, -0.76])
      for (let i = 0; i < count; i++) downlight(f, l + (i + 0.5) * (r - l) / count, z)
  }
}

function west46(batch, f) {
  const { length: w, box } = f
  const end = w - 8
  // The corner has continuous lower glazing. Beyond it only part of two
  // masonry bays is visible: do not repeat the pattern down the back wing.
  for (const [a, b, z] of [[end, w, 0], [w - 15.6, end, -0.58]]) {
    box(a, -1.35, z - 0.05, b, 0.28, z + 0.12, steel)
    for (let i = 0; i < 4; i++) {
      const x = a + i * (b - a) / 4, r = a + (i + 1) * (b - a) / 4
      panel(f, x, 0.28, r, 3.63, z + 0.021, i % 2 ? 0x534238 : 0x314957, i % 2 ? 9.25 : 9.375)
      sashFrame(f, x, 0.28, r, 3.63, { stiles: [0.046, z, z + 0.13, silver] })
      panel(f, x + 0.08, 3.4, r - 0.08, 3.435, z + 0.044, light, 9)
    }
    batch.overhang(() => {
      trimBands(f, a, b, [
        [3.6, 3.74, 0, z - 0.06, z + 0.27, bronze], [3.74, 4.86, 0, z - 0.04, z + 0.16, steel],
        [4.86, 5.08, 0, z - 0.04, z + 0.25, silver],
      ])
    })
  }
  const start = w - 15.6
  for (const center of [start + 1.9, start + 5.7]) {
    for (const [b, t, width, cols] of [[5.28, 7.53, 2.8, 3], [8.44, 10.76, 2.8, 3], [11.94, 14.1, 1.1, 1]]) {
      const l = center - width / 2, r = center + width / 2
      rectReveal(f, l, b, r, t, { from: -0.56, to: -0.45, color: umber, light: [1.2, 0.72, 0.65, 0.8] })
      dividedLight(f, l, b, r, t, -0.55, 0x263241, {
        trim: ink, bars: [{ columns: cols, z: -0.514, half: 0.04 }, { rows: 2, z: -0.51, half: 0.034 }],
      })
      box(l - 0.11, b - 0.11, -0.6, r + 0.11, b, -0.35, bronze)
      box(l - 0.08, t, -0.6, r + 0.08, t + 0.14, -0.43, umber)
    }
  }
  box(start + 3.64, 5.08, -0.6, start + 3.96, 15.87, -0.405, brick, brickFace)
  for (const [a, b, h] of [[0, start, 12.42], [start, end, 15.92]]) {
    box(a, h - 1.42, -0.77, b, h, -0.581, brick, brickFace)
    box(a, h - 0.14, -0.86, b, h, -0.42, silver)
  }
  // Horizontal returns alone are legible farther back.
  for (const h of [4.74, 8.58]) box(0, h, -0.61, start, h + 0.15, -0.41, umber)
}

// Exposed frames, folded kick plate and floodlights only. The two faces
// occupy different axes, both with a clear plane just outside 0.26 m.
function casing(f, l, r) {
  const { box } = f
  box(l, 5.06, -0.18, r, 15.92, 0.26, ink)
  for (const x of [l, r - 0.12]) box(x, 5.08, 0.23, x + 0.12, 15.91, 0.42, nickel)
  trimBands(f, l, r, [
    [5.03, 5.16, 0, -0.11, 0.414, bronze], [5.16, 5.22, 0, 0.25, 0.37, nickel],
    [5.22, 6.1, 0, 0.25, 0.29, steel], [6.1, 6.22, 0, 0.25, 0.39, bronze],
    [15.74, 15.89, 0, 0.22, 0.41, nickel], [15.89, 15.98, 0, -0.36, 0.43, steel],
  ])
  bars(f, { x: l, span: r - l, count: 8, first: 0.5 }, [[0.02, 5.22, 6.1, 0.27, 0.33, bronze]])
  for (let i = 0; i < 4; i++) {
    const x = l + (i + 0.5) * (r - l) / 4
    box(x - 0.038, 15.97, -0.12, x + 0.038, 16.08, 0.69, steel)
    box(x - 0.18, 15.89, 0.53, x + 0.18, 16.12, 0.81, ink)
    box(x - 0.144, 15.853, 0.55, x + 0.144, 15.892, 0.78, light, 9)
  }
}

function rack(f) {
  // Axis estimated from the high returns at d ≈ 8.44 − 0.21x.
  const { box } = f
  box(0.92, 14.93, -8.81, 6.82, 17.1, -5.71, steel)
  box(0.84, 17.04, -8.89, 6.9, 17.16, -5.63, silver)
  const slope = (x, z) => z + 0.21 * x - 8.44
  const frame = { face(points, ...paint) {
    f.face(points.map(([x, y, z]) => [x, y, slope(x, z)]), ...paint)
  } }
  for (const x of [1.16, 3.86, 6.56]) {
    const z = slope(x, 0)
    box(x - 0.094, 17.1, z - 0.14, x + 0.094, 31.12, z + 0.14, steel)
    const side = { face(points, ...paint) {
      f.face(points.map(([d, y, t]) => [x + t, y, z - d]), ...paint)
    } }
    traceryBar(side, [0, 22.9], [2.34, 14.84], 0.16, 0.06, steel, { back: -0.06, shade: ink })
  }
  for (let i = 0; i <= 8; i++) {
    const y = 17.34 + 1.71 * i
    traceryBar(frame, [0.94, y], [6.78, y], 0.123, 0.17, steel, { back: -0.16, shade: ink })
    if (i % 2 || i === 8) continue
    const x = i % 4 ? 1.16 : 6.56
    traceryBar(frame, [x, y], [7.72 - x, y + 3.42], 0.13, 0.09, steel, { back: -0.06, shade: ink })
  }
}

// Twin playbills on the shallow wrap at 1550 Broadway. The house supplies
// the folded lower rail, edge trim and the line of lamps above the print.
function playbill(f, x, w, light, dark, jewel) {
  const y = 5.6, h = 9.46, d = 0.3
  f.panel(x, y, d, w, h, [dark, dark, light, light], 0, monitor)
  const cy = y + h * 0.58
  const r = Math.min(w, h)
  function edge(j) {
    const a = (j * Math.PI) / 8
    const u = Math.cos(a), v = Math.sin(a)
    const t = Math.min(0.5 / Math.abs(u), (v > 0 ? 0.42 : 0.58) / Math.abs(v))
    return [x + t * u * w, cy + t * v * h, d + 0.02]
  }
  for (let i = 0; i < 16; i++) {
    f.face([[x, cy, d + 0.02], edge(i), edge(i + 0.52)], [0xfff6d7, light, dark], monitor)
  }
  for (const sign of [-1, 1]) {
    for (const flip of [-1, 1]) {
      const u = x + sign * r * 0.24
      const v = cy + flip * r * 0.32
      const a = [u, cy, d + 0.045], b = [x, v, d + 0.045]
      const color = sign === flip ? jewel : 0xfff6d7
      f.face([[x, cy, d + 0.045], ...(sign === flip ? [a, b] : [b, a])], color, monitor)
    }
  }
  for (const n of [0, 1, 2])
    f.panel(x, y + (0.08 + n * 0.04) * h, d + 0.06, w * (0.32 + n * 0.11), 0.016 * h, 0xfff6d7, 0, monitor)
}

export function draw(batch, { ring }) {
  const front = rowFrame(batch, ring[0], ring[1], -0.68)
  const side = rowFrame(batch, ring[3], ring[0], -0.68)
  shell(front, ring)
  broadway(front)
  west46(batch, side)
  rack(front)
  batch.overhang(() => {
    const { box, length: w } = front
    box(0, head, -0.045, w, 5.08, 0.12, silver)
    trimBands(front, 0, w, [
      [head, 3.78, 0, 0.09, 0.19, nickel], [3.78, 3.9, 0, 0.08, 0.18, bronze], [4.95, 5.08, 0, 0.1, 0.2, steel],
    ])
    bars(front, { x: 0.23, count: 7, span: w - 0.46, divisions: 6 }, [[0.027, 3.9, 4.95, 0.11, 0.166, nickel]])
    casing(front, 0, front.length)
    casing(side, side.length - 8, side.length)
    // Fold the light rim across the gap between the two perpendicular frames.
    const fold = y => [[0.013, y, 0.414], [-0.39, y, 0.016], [0.013, y, 0.016]]
    const a = fold(5.08), b = fold(15.97)
    front.face([a[0], a[1], b[1], b[0]], nickel)
    front.face(a, bronze)
    front.face(b, silver)
    const print = ringFrame(batch, ring[0], ring[1])
    const wrap = ringFrame(batch, ring[3], ring[0])
    playbill(print, print.span / 2, 7.4, 0xdb214d, 0x380e49, 0xffbe39)
    playbill(wrap, wrap.span - 4, 7.72, 0x088bb6, 0x151542, 0x40ffeb)
  })
}
