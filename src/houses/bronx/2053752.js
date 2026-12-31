import earcut from 'earcut'
import { sashFrame } from '../../kit/sash.js'
import { brickFace, rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { lettering } from '../../lettering.js'
import { frontPlan } from '../../kit/plan.js'

const buff = 0xd6b082, jamb = 0xf3ddba, precast = 0xbca381
const aluminum = 0xbcbab0, light = 0xe5e1cf, dark = 0x413b36, shadow = 0x6a635b
const cement = 0xa59682, step = 0xc5b9a3, gate = 15.35

// Wall opening bounds, then count and number of horizontal lights per unit.
const bands = [
  [1.62, 3.49, 3.74, 3.95, 2, 1],
  [1.64, 7.42, 3.76, 7.92, 2, 1],
  [5.3, 1.92, 12.71, 3.94, 6, 4],
  [5.3, 6.49, 12.64, 8.04, 6, 3],
  [16.27, 6.35, 19.94, 7.84, 3, 3],
]
const portal = [15.41, 1.1, 17.28, 4.04]

function shell(f, ring) {
  const outline = frontPlan(ring)
  const at = ([x, z], h) => [x, h, z]
  const mesh = earcut(outline.flat())
  for (let i = 0; i < mesh.length; i += 3) {
    f.face(mesh.slice(i, i + 3).map((k) => at(outline[k], 9.12)), 0x888078, 5)
  }
  for (let i = 1; i < outline.length; i++) {
    const a = outline[i], b = outline[(i + 1) % outline.length]
    f.face([at(a, -0.64), at(b, -0.64), at(b, 9.12), at(a, 9.12)], buff, 0, 0.81)
    f.face([at(a, 9.12), at(b, 9.12), at(b, 9.47), at(a, 9.47)], precast)
  }
  // Two taller roofs on the south and middle blocks, and a long narrow
  // projection farther east. Keep the gap between the high roofs clear.
  for (const [l, r, d, end, top] of [[18.18, 21.82, 7.04, 12.99, 12.36],
    [12.1, 15.01, 8.43, 12.68, 12.45], [14.22, 15.12, 13.02, 21.93, 11.38]]) {
    f.box(l, 9.11, -end, r, top - 0.16, -d, 0xb0926e)
    f.box(l - 0.05, top - 0.16, -end - 0.05, r + 0.05, top, -d + 0.05, shadow, 5)
    f.box(l + 0.17, top - 0.85, -d, r - 0.17, top - 0.34, -d + 0.018, precast)
  }
}

// Build only the solid intervals between bands. On the right the wall steps
// back below its higher coping. Keep the bond continuous across panels.
function masonry(f, l, r, h, z, windows) {
  const levels = [...new Set([-0.64, h, ...windows.flatMap(([, y, , t]) => [y, t])])].sort((a, b) => a - b)
  for (let i = 1; i < levels.length; i++) {
    const b = levels[i - 1], t = levels[i]
    const gaps = windows.filter(([, y, , top]) => b >= y && t <= top)
    const edges = [l, r, ...gaps.flatMap(([a, , e]) => [a, e])].sort((a, b) => a - b)
    for (let j = 0; j < edges.length; j += 2) {
      const a = edges[j], e = edges[j + 1]
      panel(f, a, b, e, t, z, buff, brickFace)
    }
  }
  for (const [a, y, e, top] of windows) {
    let prev = [a, y]
    for (const p of [[e, y], [e, top], [a, top], [a, y]]) {
      f.face([[...prev, z], [...p, z], [...p, z - 0.23], [...prev, z - 0.23]], jamb, 0, 0.73)
      prev = p
    }
  }
  f.box(l, 9.08, -0.31, r, h, z - 0.003, precast)
  f.box(l, h, -0.33, r, h + 0.096, z + 0.13, shadow)
  f.box(l, h + 0.096, -0.33, r, h + 0.14, z + 0.15, aluminum)
}

function windowBand(f, [l, y, r, h, count, rows], z, tilted) {
  const { box, face } = f, w = (r - l) / count, height = (h - y) / rows
  const back = z - 0.23
  if (rows > 1) {
    for (const x of [l - 0.133, r]) box(x, y - 0.12, z - 0.015, x + 0.133, h + 0.12, z + 0.144, precast)
    box(l, h, z - 0.017, r, h + 0.12, z + 0.144, precast)
  }
  box(l - 0.143, y - 0.124, back, r + 0.143, y, z + 0.195, rows === 1 ? shadow : aluminum)
  for (let i = 0; i < count; i++) {
    const a = l + w * i, b = l + w * (i + 1)
    if (i) box(a - 0.058, y, back, a + 0.058, h, z + 0.049, jamb)
    for (const u of [a + (i ? 0.058 : 0), b - (i === count - 1 ? 0.041 : 0.099)])
      box(u, y, back, u + 0.041, h, back + 0.09, dark)
    for (let row = 0; row < rows; row++) {
      const low = y + row * height, high = low + height
      const open = row === 0 && tilted.includes(i), lip = open ? z + 0.16 : back
      const c = rows === 1 ? 0x58666c : (i + row) % 2 ? 0x4d5b61 : 0x475356
      if (open) panel(f, a, low, b, high, back, 0x282727)
      const p = a + (i ? 0.05 : 0), q = b - (i === count - 1 ? 0 : 0.05)
      face([[p, low + 0.04, lip], [q, low + 0.04, lip], [q, high, back], [p, high, back]], c, 9.375)
      box(p, low, lip - 0.015, q, low + 0.051, lip + 0.086, dark)
      if (open) {
        for (const u of [p, q - 0.033]) {
          face([[u, low, lip + 0.04], [u + 0.033, low, lip + 0.04],
            [u + 0.033, high, back + 0.04], [u, high, back + 0.04]], aluminum)
        }
        panel(f, p, low + 0.037, q, low + 0.055, lip + 0.091, light)
      }
    }
    box(a, h - 0.057, back, b, h, back + 0.097, dark)
  }
}

function entrance(f) {
  const { box } = f
  const [l, y, r, h] = portal, middle = (l + r) / 2
  // One uninterrupted transom over two separately glazed leaves. The kick
  // plates are deeper than the heads; leave a dark joint between the stiles.
  box(l, 3.16, -0.23, r, 3.216, -0.064, aluminum)
  box(l, h - 0.04, -0.23, r, h, -0.052, aluminum)
  for (const x of [l, r - 0.044]) box(x, 3.216, -0.23, x + 0.044, h - 0.04, -0.052, aluminum)
  panel(f, l + 0.044, 3.216, r - 0.044, h - 0.04, -0.204, 0x393835, 9.375)
  panel(f, middle - 0.01, y, middle + 0.01, 3.16, -0.2, dark)
  for (const a of [l, middle]) {
    const b = a + (r - l) / 2
    const left = a === l ? l : a + 0.01, right = a === l ? b - 0.01 : b
    sashFrame(f, left, y, right, 3.16, { stiles: [0.146, -0.23, -0.014, light] })
    const p = left + 0.146, q = right - 0.146
    box(p, y, -0.23, q, 1.36, -0.014, aluminum)
    box(p, 2.995, -0.23, q, 3.16, -0.014, light)
    panel(f, p, 1.36, q, 2.995, -0.075, 0x252d2d, 9.375)
    if (a === middle) box(p, 2.115, -0.09, q, 2.15, -0.041, shadow)
    const u = a === l ? middle - 0.092 : middle + 0.092
    for (const bottom of [1.85, 2.34]) box(u - 0.018, bottom, -0.014, u + 0.018, bottom + 0.04, 0.066, shadow)
    box(u - 0.021, 1.85, 0.066, u + 0.021, 2.38, 0.106, aluminum)
  }
  lettering(f, '2740', middle, 3.45, -0.175, 0.41, 0.144, light, 1, 0)
  box(14.52, 2.22, 0, 14.92, 2.85, 0.36, shadow)
  // The three shadow lines divide the folded edge into four shallow lips.
  box(13.89, 4.079, -0.12, 19.35, 4.47, 2.047, shadow)
  for (let i = 0; i < 4; i++) {
    const y = 4.079 + i * 0.101
    box(13.89, y, 2.047, 19.35, y + 0.088, 2.1, aluminum)
  }
  for (const a of [15.1, 17.26]) box(a, 4.046, 0.89, a + 0.352, 4.082, 1.08, 0xf9dea6, 9)
}

function ramp(f) {
  const { face, box } = f
  const start = 0.2, end = 14.96, front = 2.06, rise = 1.1
  const top = (x) => Math.min(rise, (x - start) / (end - start) * rise)
  const slope = (l, r, b, h, z, c) => face([[l, top(l) + b, z], [r, top(r) + b, z],
    [r, top(r) + h, z], [l, top(l) + h, z]], c)
  face([[start, -0.56, front], [end, -0.56, front], [end, rise, front], [start, 0, front]], cement)
  face([[start, 0, front], [end, rise, front], [end, rise, 0.18], [start, 0, 0.18]], step)
  slope(start, end, -0.095, 0.014, front + 0.006, step)
  box(end, -0.56, -0.12, 17.63, rise, front, cement)
  // Open rail on the street face. A short return along the landing leaves
  // space for a separate flight perpendicular to the long incline.
  for (let i = 0; i <= 12; i++) {
    const x = start + 0.045 + i * (end - start - 0.09) / 12
    box(x - 0.023, top(x) - 0.045, front - 0.065, x + 0.023, top(x) + 0.906, front - 0.01, aluminum)
  }
  for (const h of [0.448, 0.873]) {
    const c = h > 0.8 ? light : aluminum
    for (const [x, r] of [[start, end], [end, 15.54]]) {
      for (const z of [front - 0.068, front - 0.009]) slope(x, r, h, h + 0.049, z, c)
      face([[x, top(x) + h + 0.049, front - 0.009], [r, top(r) + h + 0.049, front - 0.009],
        [r, top(r) + h + 0.049, front - 0.068], [x, top(x) + h + 0.049, front - 0.068]], c)
    }
  }
  for (let i = 1; i < 7; i++) {
    box(15.49, -0.54, front + (i - 1) * 0.296, 17.63, rise * (7 - i) / 7, front + i * 0.296, step)
  }
  for (const x of [15.54, 17.574]) {
    for (const [i, h] of [[0, rise], [3, 4 * rise / 7], [6, rise / 7]]) {
      box(x - 0.024, h - 0.085, front - 0.054 + i * 0.296, x + 0.024, h + 0.914, front + i * 0.296, aluminum)
    }
    const edge = (i, h) => [x, rise * (7 - i) / 7 + h, front - 0.034 + i * 0.296]
    face([edge(0, 0.873), edge(6, 0.873), edge(6, 0.927), edge(0, 0.927)], light)
    face([edge(0, 0.927), edge(6, 0.927), ...[6, 0].map((i) => {
      const [u, v, w] = edge(i, 0.927)
      return [u + 0.036, v, w]
    })], light)
  }
}

function flag({ box, face }) {
  box(17.975, 8.67, -0.02, 18.035, 8.73, 1.16, shadow)
  box(17.984, 8.39, 1.1, 18.03, 10.71, 1.149, shadow)
  box(17.947, 10.709, 1.07, 18.066, 10.824, 1.19, 0xbd9155)
  const edges = [
    [[18, 10.46, 1.14], [17.93, 6.8, 1.46]], [[18.08, 9.84, 1.22], [18.12, 6.75, 1.59]],
    [[18.13, 9.24, 1.12], [18.27, 6.85, 1.34]], [[18.17, 8.61, 1.15], [18.38, 6.96, 1.29]],
  ]
  for (let i = 1; i < edges.length; i++) {
    face([...edges[i - 1], edges[i][1], edges[i][0]], [0, 0x8a353b, 0xa24945, 0xeccea7][i])
  }
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(f, ring)
  masonry(f, 0, gate, 9.66, 0.28, bands.slice(0, 4))
  masonry(f, gate, f.length, 10.15, 0, [bands[4], portal])
  for (const x of [0, gate]) {
    f.face([[x, -0.64, 0], [x, -0.64, 0.28], [x, 9.66, 0.28], [x, 9.66, 0]], buff, 0, 0.84)
  }
  const open = [[], [], [1, 2], [], [0, 1]]
  bands.forEach((band, i) => windowBand(f, band, i === 4 ? 0 : 0.28, open[i]))
  const text = 'THE NEW YORK PUBLIC LIBRARY'
  lettering(f, text, 7.325, 8.585, 0.304, 12.55, 0.48, dark, 1.25, 0)
  lettering(f, text, 7.36, 8.645, 0.374, 12.55, 0.48, 0xabb2ae, 1.18, 0)
  entrance(f)
  ramp(f)
  flag(f)
}
