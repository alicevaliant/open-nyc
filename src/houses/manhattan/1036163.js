import { rowFrame } from '../../row-frame.js'
import { archHead } from '../../kit/arches.js'
import { turned } from '../../kit/profiles.js'
import { rakeBands } from '../../kit/rake.js'
import { panel } from '../../kit/panel.js'
import { TILE } from '../../geo.js'
import { lettering } from '../../lettering.js'

const limestone = 0xd7cebc, light = 0xf1e5ce, shade = 0xab9f8e, joint = 0xc2b6a3
const granite = 0x958e88, dark = 0x433e39, oak = 0x573829, bronze = 0xb19667
const brick = 0x924e3c, slate = 0x646365, mid = 14.44

// Work along the 43rd Street line. Preserve the steps in the map plan and
// interpolate the roof intersections along the slightly oblique back edge.
function shell({ face, box, length }, ring) {
  const [a, b] = ring
  const k = (TILE / 4096) ** 2 / length
  const [, , c, d, e, f, g, h, i, j] = ring.map(([x, z]) => [
    k * ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])),
    k * ((z - a[1]) * (b[0] - a[0]) - (x - a[0]) * (b[1] - a[1])),
  ])
  const back = x => [x, h[1] + (g[1] - h[1]) * (x - h[0]) / (g[0] - h[0])]
  const pt = ([x, z], y) => [x, y, z]
  function deck(l, r, u, v, bottom, top = bottom, notch) {
    const plan = [l, r, u, v]
    const roof = [pt(l, bottom), pt(r, top), pt(u, top), pt(v, bottom)]
    if (notch) {
      const p = pt(notch, top)
      face([roof[0], roof[1], p], slate, 5)
      face([roof[1], roof[2], p], slate, 5)
      face([p, roof[3], roof[0]], slate, 5)
      for (const [a, b] of [[u, notch], [notch, v]]) {
        face([pt(a, -0.7), pt(b, -0.7), pt(b, top), pt(a, top)], brick)
      }
    } else face(roof, slate, 5)
    for (let n = 0; n < 4; n++) {
      const m = (n + 1) % 4
      if ((n === 0 && l[1] === 0) || (n === 2 && notch)) continue
      face([pt(plan[n], -0.7), pt(plan[m], -0.7), roof[m], roof[n]],
        n === 2 || bottom < 16 || bottom !== top ? brick : limestone)
    }
  }
  deck([0, 0], [6, 0], [6, i[1]], j, 16.17, 16.17, i)
  deck(i, [6, i[1]], [6, -9.1], [0.95, -9.1], 14.74)
  deck([0.95, -9.1], [7.35, -9.1], back(7.35), h, 13.4)
  deck([6, 0], [7.35, 0], [7.35, -9.1], [6, -9.1], 10.29)
  deck([7.35, 0], [mid, 0], back(mid), back(7.35), 16.05, 19.71)
  deck([mid, 0], [21.55, 0], back(21.55), back(mid), 19.71, 16.05)
  deck([21.55, 0], [22.83, 0], [22.83, d[1]], [21.55, d[1]], 10.36)
  deck([22.83, 0], [length, 0], c, [22.83, d[1]], 16.13, 16.13, d)
  deck([21.55, d[1]], d, e, [21.55, e[1]], 10.38)
  deck([21.55, e[1]], e, f, [21.55, f[1]], 10.38)
  deck([21.55, f[1]], f, g, back(21.55), 10.38)
  box(7.32, 11.75, -3.7, 7.36, 13.35, -2.11, 0x384651, 9.375)
}

function curve({ face }, x, y, rad, rise, width, z, color, lo = 0, hi = Math.PI) {
  const at = (i, offset, depth) => {
    const t = lo + (hi - lo) * i / 24
    return [x + (rad + offset) * Math.cos(t), y + (rise + offset) * Math.sin(t), depth]
  }
  for (let j = 0; j < 24; j++) {
    face([at(j, 0, z), at(j, width, z), at(j + 1, width, z), at(j + 1, 0, z)], color)
    face([at(j, 0, z), at(j, 0, z - 0.11), at(j + 1, 0, z - 0.11), at(j + 1, 0, z)], shade)
  }
}

// The shorter order belongs to the three gates, not to the four tall pilasters.
function column(frame, x) {
  const { box } = frame
  box(x - 0.26, 0, 0, x + 0.26, 1.93, 0.31, granite)
  box(x - 0.24, 1.93, 0, x + 0.24, 2.03, 0.37, light)
  turned(frame, x, 0.14, {
    segments: 8, color: light,
    profile: [[2.03, 0.2], [2.09, 0.22], [2.16, 0.18], [5.12, 0.16], [5.19, 0.22], [5.24, 0.22]],
  })
  box(x - 0.25, 5.24, 0, x + 0.25, 5.34, 0.39, light)
}

// The side lights cut through the curved hoods. Stop both arcs at the jambs.
function brokenHood(frame, x) {
  const { box, face } = frame
  const r = 0.43
  box(x - 1.36, 3.33, 0, x + 1.36, 3.55, 0.29, light)
  for (const s of [-1, 1]) {
    const at = (i, dy, z) => {
      const t = i / 8
      return [x + s * (r + 0.93 * t), 4.06 - 0.19 * t - 0.32 * t * t + dy, z]
    }
    for (let i = 0; i < 8; i++) {
      face([at(i, 0, 0), at(i + 1, 0, 0), at(i + 1, 0, 0.25), at(i, 0, 0.25)], shade)
      face([at(i, 0, 0.25), at(i + 1, 0, 0.25), at(i + 1, 0.13, 0.25), at(i, 0.13, 0.25)], light)
      face([at(i, 0.13, 0.25), at(i + 1, 0.13, 0.25), at(i + 1, 0.13, 0), at(i, 0.13, 0)], limestone)
    }
    for (const [i, z] of [[0, 0.14], [8, 0]]) {
      face([at(i, 0, z), at(i, 0, 0.25), at(i, 0.13, 0.25), at(i, 0.13, z)], joint)
    }
    const a = x + s * (r + 0.09)
    box(a - 0.09, 3.97, 0, a + 0.09, 4.84, 0.14, limestone)
  }
  panel(frame, x - r, 3.97, x + r, 4.84, 0.035, 0x293031, 9.375)
  box(x - r, 3.84, 0, x + r, 3.97, 0.28, limestone)
  box(x - 0.65, 4.84, 0, x + 0.65, 5.03, 0.19, limestone)
}

function highHood(frame, x) {
  const { box, face } = frame
  archHead(frame, { x, spring: 5.82, radius: 1.34, rise: 1.11, segments: 20 }, ({ fan, band }) => {
    fan(0.025, joint)
    band(0, 0.025, 0, 0.2, shade)
    band(0, 0.2, 0.39, 0.2, light)
    band(0.39, 0.2, 0.47, 0.29, limestone)
    band(0.47, 0.29, 0.47, 0, shade)
  })
  panel(frame, x - 1.34, 4.27, x + 1.34, 5.82, 0.025, joint)
  box(x - 1.34, 4.27, 0, x + 1.34, 4.56, 0.32, limestone)
  face([[x - 1.34, 4.56, 0.08], [x + 1.34, 4.56, 0.08], [x, 5.4, 0.08]], shade)
  for (const s of [-1, 1]) {
    const a = x + s * 1.54
    box(a - 0.2, 5.33, 0, a + 0.2, 5.72, 0.24, limestone)
    box(a - 0.25, 5.72, 0, a + 0.25, 5.82, 0.34, light)
    const edge = x + s * 1.34
    rakeBands(frame, [edge, 4.56], [x, 5.4], [[0, 0.16, 0.29, light]], { back: 0 })
    face([[edge, 4.56, 0], [edge, 4.56, 0.29], [edge, 4.72, 0.29], [edge, 4.72, 0]], joint)
    face([[edge, 4.56, 0.08], [x, 5.4, 0.08], [x, 5.4, 0.29], [edge, 4.56, 0.29]], shade)
  }
}

function gate(frame, x, central) {
  const { box } = frame
  const r = central ? 0.96 : 0.98, h = central ? 3.94 : 3.08
  const l = x - r, u = x + r
  panel(frame, l, 0.18, u, h, -0.23, oak)
  box(l - 0.12, 0, -0.25, u + 0.12, 0.18, 0.27, granite)
  box(l, h, -0.24, u, h + 0.16, 0.14, light)
  box(l - 0.16, h + 0.16, 0, u + 0.16, central ? 4.27 : 3.33, 0.18, limestone)
  for (const a of [l - 0.16, u]) box(a, 0.1, -0.24, a + 0.16, h + 0.16, 0.13, limestone)
  for (const dir of [-1, 1]) {
    const center = x + dir * r / 2
    panel(frame, center - 0.33, 1.13, center + 0.33, 2.31, -0.21, 0x252b2e, 9.375)
    for (let j = -2; j <= 2; j++) {
      const a = center + j * 0.12
      panel(frame, a - 0.012, 1.13, a + 0.012, 2.31, -0.19, dark)
    }
    for (let j = 1; j < 9; j++) {
      const a = 1.13 + j * 0.13
      panel(frame, center - 0.33, a, center + 0.33, a + 0.018, -0.18, dark)
    }
    for (const a of [0.43, 1.04, 2.32]) box(center - 0.37, a, -0.23, center + 0.37, a + 0.06, -0.17, 0x694332)
    const a = x + dir * 0.1
    box(a - 0.026, 0.94, -0.215, a + 0.026, 1.33, -0.095, bronze)
    box(a - 0.053, 1.31, -0.21, a + 0.053, 1.4, -0.08, light)
  }
  box(x - 0.02, 0.18, -0.23, x + 0.02, h, -0.205, dark)
  for (const s of [-1, 1]) column(frame, x + s * (central ? 1.51 : 1.6))
  if (central) highHood(frame, x)
  else brokenHood(frame, x)
}

function facade(frame) {
  const { face, box, length } = frame
  let prev = 0
  panel(frame, 0, -0.7, length, 0.18, 0, granite)
  for (const x of [10.15, mid, 18.73]) {
    const r = x === mid ? 0.96 : 0.98
    panel(frame, prev, 0.18, x - r, 4, 0, limestone)
    panel(frame, x - r, x === mid ? 3.94 : 3.08, x + r, 4, 0, limestone)
    box(prev, 0, 0, x - r, 1.94, 0.045, granite)
    gate(frame, x, x === mid)
    prev = x + r
  }
  panel(frame, prev, 0.18, length, 4, 0, limestone)
  box(prev, 0, 0, length, 1.94, 0.045, granite)
  panel(frame, 0, 4, length, 10.29, 0, limestone)
  for (const [l, r, y] of [[0, 6, 16.17], [7.35, 21.55, 16.05], [22.83, length, 16.13]]) {
    panel(frame, l, 10.29, r, y, 0, limestone)
    for (let i = 0; i < 18; i++) {
      const a = 4.37 + 0.625 * i
      panel(frame, l, a, r, a + 0.021, 0.01, joint)
      for (let j = l + (i % 2 ? 1.9 : 0.95); j < r; j += 1.9) panel(frame, j, a, j + 0.02, a + 0.6, 0.012, joint)
    }
  }
  for (const [l, r] of [[0, 6], [22.83, length]]) {
    const c = (l + r) / 2
    for (const x of [l, r - 0.78]) box(x, 0, 0, x + 0.78, 16.34, 0.32, limestone)
    for (const [y, h] of [[2.04, 7.16], [10.39, 14.84]]) {
      box(l + 0.8, y, 0, r - 0.8, h, 0.045, joint)
      box(c - 0.54, y + 0.32, 0, c + 0.54, h - 0.19, 0.15, light)
    }
    for (let j = 0; j < 11; j++) {
      const x = l + 0.88 + j * (r - l - 1.98) / 10
      panel(frame, x, 15.18, x + 0.22, 16.13, 0.045, dark)
      box(x - 0.12, 15.18, 0, x, 16.13, 0.18, light)
    }
    for (const y of [7.57, 8.62, 15, 16.16]) box(l, y, 0, r, y + 0.18, 0.37, light)
  }
  for (const [l, r] of [[6, 12.95], [15.93, 22.83]]) {
    box(l, 5.33, 0, r, 5.67, 0.18, limestone)
    box(l, 5.67, 0, r, 5.76, 0.23, light)
  }
  for (const x of [7.8, 12.25, 16.63, 21.08]) {
    for (const [width, y, top, depth, color] of [
      [1.07, 0, 0.31, 0.54, granite], [0.89, 0.31, 1.55, 0.43, granite],
      [1, 1.55, 1.68, 0.51, granite], [0.91, 1.68, 1.85, 0.44, limestone], [0.99, 1.85, 1.96, 0.5, light],
      [0.68, 1.96, 7.37, 0.39, limestone], [0.83, 5.32, 5.43, 0.44, light], [1, 7.29, 7.53, 0.54, light],
      [0.78, 9.03, 10, 0.34, limestone], [1, 9.96, 10.15, 0.49, light], [0.54, 10.15, 13.97, 0.25, limestone],
      [0.72, 13.86, 14.04, 0.37, light],
    ]) box(x - width / 2, y, 0, x + width / 2, top, depth, color)
  }
  for (const [y, top, depth, color] of [[7.53, 8.54, 0.36, limestone], [8.54, 8.67, 0.48, shade],
    [8.67, 8.99, 0.56, light], [9.93, 10.07, 0.22, light]]) box(6, y, 0, 22.83, top, depth, color)
  lettering(frame, 'SAINT AGNES', mid, 7.92, 0.383, 5.16, 0.32, 0x765b3b, 0.9, 0)
  for (const x of [10.06, mid, 18.82]) {
    box(x - 0.74, 10.08, 0, x + 0.74, 12.56, 0.066, joint)
    for (const a of [x - 0.74, x + 0.61]) box(a, 10.08, 0, a + 0.13, 12.49, 0.19, light)
    box(x - 0.77, 12.43, 0, x + 0.77, 12.61, 0.21, limestone)
  }
  // Small pale figure on the central sill, silhouette only.
  box(mid - 0.35, 10.07, 0.03, mid + 0.35, 10.22, 0.43, shade)
  for (let i = 0; i < 8; i++) {
    const p = (j, y, r) => [mid + r * Math.cos(j * Math.PI / 4), y, 0.28 + r * Math.sin(j * Math.PI / 4)]
    face([p(i, 10.22, 0.29), p(i + 1, 10.22, 0.29), p(i + 1, 11.25, 0.19), p(i, 11.25, 0.19)], i % 2 ? light : limestone)
    face([p(i, 11.25, 0.16), p(i + 1, 11.25, 0.16), [mid, 11.59, 0.28]], light)
  }
}

function pediment(frame) {
  const { face, box } = frame
  face([[7.35, 16.05, 0], [21.55, 16.05, 0], [mid, 19.71, 0]], limestone)
  for (const [y, top, depth, color] of [[14, 14.25, 0.31, light], [14.25, 15.08, 0.19, limestone],
    [15.08, 15.24, 0.34, joint], [15.24, 15.43, 0.43, light], [15.43, 15.85, 0.52, limestone],
    [15.85, 16.04, 0.63, light]]) box(7.29, y, 0, 21.61, top, depth, color)
  for (const x of [7.35, 21.55]) {
    for (const [off, width, z, color] of [[0, 0.19, 0.49, light], [-0.19, 0.48, 0.33, joint], [-0.67, 0.12, 0.27, light]]) {
      const a = 16.05 + off, b = 19.71 + off
      face([[x, a, z], [mid, b, z], [mid, b - width, z], [x, a - width, z]], color)
      face([[x, a, z], [mid, b, z], [mid, b, 0], [x, a, 0]], shade)
    }
  }
  curve(frame, mid, 17.04, 0.94, 0.94, 0.12, 0.18, shade, 0, 2 * Math.PI)
  curve(frame, mid, 17.04, 1.06, 1.06, 0.1, 0.23, light, 0, 2 * Math.PI)
  box(mid - 0.028, 16.53, 0, mid + 0.028, 17.59, 0.14, shade)
  box(mid - 0.48, 17.02, 0, mid + 0.48, 17.08, 0.12, shade)
  box(mid - 0.082, 19.63, 0, mid + 0.082, 21.87, 0.21, granite)
  box(mid - 0.82, 21.02, -0.01, mid + 0.82, 21.19, 0.23, granite)
}

export function draw(batch, spec) {
  const frame = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  shell(frame, spec.ring)
  facade(frame)
  pediment(frame)
}
