import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { dividedLight } from '../../kit/windows.js'
import { corniceBands } from '../../kit/cornice.js'
import { archHead } from '../../kit/arches.js'
import { roofCap } from '../../kit/roofs.js'

const ivory = 0xefeadd, iron = 0xd5d1c8, bevel = 0xb1aaa1, recess = 0x474449
const sash = 0x363637, cladding = 0x68463d, glass = 0x52616a
const grade = -0.68

// Projecting half-rounds with flared feet and necks. The two seven-light
// sections on Grand have paired shafts rather than Broadway's single columns.
function shaft(f, x, low, high, paired) {
  const radius = paired ? 0.17 : 0.225
  for (const center of paired ? [x - 0.185, x + 0.185] : [x]) {
    const point = (i, y) => [center + radius * Math.cos(i), y, 0.29 + radius * Math.sin(i)]
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI / 5, b = (i + 1) * Math.PI / 5
      f.face([point(a, low), point(b, low), point(b, high), point(a, high)],
        ivory, 0, [0.78, 0.97, 1.05, 0.96, 0.83][i])
    }
  }
  const w = paired ? 0.43 : 0.315
  f.box(x - w, low, 0, x + w, low + 0.18, 0.54, iron)
  f.box(x - w, high - 0.185, 0, x + w, high, 0.56, ivory)
  f.face([[x - w + 0.09, high - 0.35, 0.48], [x + w - 0.09, high - 0.35, 0.48],
    [x + w, high - 0.185, 0.56], [x - w, high - 0.185, 0.56]], iron)
  panel(f, x - w, high - 0.16, x + w, high - 0.11, 0.575, bevel)
}

function upper(f, left, right, count, low, high) {
  const paired = count === 7, arched = paired && high > 27
  const spring = arched ? high - 0.34 : high
  const step = (right - left) / count
  for (let i = 0; i < count; i++) {
    const x = left + step * (i + 0.5), r = step / 2 - (paired ? 0.39 : 0.285)
    dividedLight(f, x - r, low, x + r, spring, 0.06, glass, {
      trim: sash, bars: [{ rows: 2, z: 0.084, half: 0.055 }], edges: false,
    })
    if (arched) {
      archHead(f, { x, spring, radius: r, rise: 0.34, segments: 7 }, (section) => {
        section.spandrel(high + 0.02, iron)
        section.fan(0.06, glass, 9.375)
        section.band(0, 0.06, 0, 0.41, bevel)
        section.band(0, 0.41, 0.16, 0.41, ivory)
      })
    }
    if (i) shaft(f, left + step * i, low, spring, paired)
  }
}

// Dark stone corner surround and the adjoining run of translucent screens.
function base(f, left, right, count, corner) {
  const step = (right - left) / count
  if (corner) f.box(left - 0.28, -0.1, 0, right + 0.28, 6.67, 0.21, cladding)
  for (let i = 0; i < count; i++) {
    const a = left + i * step, b = a + step
    if (corner) {
      dividedLight(f, a + 0.17, 0.86, b - 0.17, 5.48, 0.24, 0x333739, {
        trim: sash, edges: false, bars: [{ rows: 2, z: 0.26, half: 0.075 }],
      })
    } else {
      dividedLight(f, a + 0.28, 0.82, b - 0.28, 5.49, 0.075, 0x8a8470, {
        trim: recess, edges: false, bars: [
          { rows: 12, z: 0.09, half: 0.026 }, { columns: 5, z: 0.09, half: 0.023 },
        ],
      })
      if (i) shaft(f, a, 0.51, 5.63, false)
      f.box(a - 0.37, -0.08, 0, a + 0.37, 0.61, 0.54, iron)
    }
  }
}

function front(f, grand) {
  const w = f.length
  const seams = grand ? [0.55, 8.15, 25.7, 36.95, 54.5, w - 0.55] : [0.55, w - 0.67]
  const lights = grand ? [3, 7, 4, 7, 3] : [6]
  panel(f, 0, -0.6, w, 29.85, -0.016, recess)
  for (const [i, x] of seams.entries()) {
    const outer = i === 0 || i === seams.length - 1
    const l = i === 0 ? 0 : x - 0.49
    const r = i === seams.length - 1 ? w + (grand ? 0 : 0.46) : x + 0.49
    const corner = !grand || i <= 1
    f.box(l, -0.12, 0, r, 6.64, 0.38, corner ? cladding : ivory)
    if (grand && !corner && !outer) {
      for (let j = 0; j < 7; j++) {
        const y = j * 0.8
        f.box(l - 0.075, y, 0.38, r + 0.075, y + 0.72, 0.52, ivory)
      }
    }
    f.box(l, 6.64, 0, r, 27.96, 0.46, iron)
    panel(f, l + 0.08, 6.67, r - 0.08, 27.94, 0.48, ivory)
    if (!outer) {
      for (const y of [11.49, 20.17]) {
        f.face([[x, y - 0.52, 0.55], [x + 0.36, y, 0.55], [x, y + 0.52, 0.55],
          [x - 0.36, y, 0.55]], bevel)
      }
    }
    if (i === lights.length) break
    const stop = seams[i + 1]
    base(f, x, stop, lights[i], !grand || i === 0)
    for (const [low, high] of [[6.66, 10.65], [11.69, 15.2], [16.35, 19.32],
      [20.43, 23.34], [24.44, 27.47]]) upper(f, x, stop, lights[i], low, high)
  }
  // Broadway returns cover the corner; Grand starts at the end of each return.
  const end = grand ? w : w + 0.69
  for (const [low, high] of [[5.63, 6.66], [10.65, 11.69], [15.2, 16.35], [19.32, 20.43], [23.34, 24.44]]) {
    const start = low < 6 && grand ? 8.76 : 0
    if (low < 6 && !grand) continue
    corniceBands(f, start, end, low, [
      [low + 0.16, 0, 0.57, ivory], [high - 0.41, 0, 0.39, iron],
      [high - 0.22, 0, 0.54, bevel], [high, 0, 0.69, ivory],
    ])
  }
  corniceBands(f, 0, grand ? w : w + 1.2, 27.47, [
    [27.84, 0, 0.47, ivory], [28.16, 0, 0.59, iron], [28.33, 0, 0.74, ivory],
    [29.47, 0, 0.34, recess], [29.75, 0, 1.09, iron], [30, 0, 1.2, ivory],
  ])
  const teeth = grand ? 126 : 32
  for (let i = 0; i < teeth; i++) {
    const x = w * (i + 0.5) / teeth
    panel(f, x - 0.087, 27.86, x + 0.087, 28.15, 0.61, bevel)
  }
  const brackets = grand ? 34 : 9
  for (let i = 0; i < brackets; i++) {
    const x = w * (i + 0.5) / brackets
    f.box(x - 0.13, 28.33, 0.3, x + 0.13, 29.47, 0.69, iron)
    f.box(x - 0.17, 29.16, 0.67, x + 0.17, 29.47, 1.01, ivory)
  }
}

export function draw(batch, spec) {
  const [a, b, c, d] = spec.ring
  const broadway = rowFrame(batch, a, b, grade), grand = rowFrame(batch, b, c, grade)
  front(broadway, false)
  front(grand, true)
  for (const [p, q] of [[c, d], [d, a]]) {
    const f = rowFrame(batch, p, q, grade)
    panel(f, 0, -0.6, f.length, 29.35, 0, bevel)
  }
  // Carry the small skew of the actual block through the roof.
  const skew = ((a[0] - b[0]) * (c[0] - b[0]) + (a[1] - b[1]) * (c[1] - b[1])) /
    Math.hypot(c[0] - b[0], c[1] - b[1]) / Math.hypot(a[0] - b[0], a[1] - b[1])
  const w = grand.length, dx = skew * broadway.length, z = -broadway.length * Math.sqrt(1 - skew ** 2)
  roofCap(grand, [[0, 0], [w, 0], [w + dx, z], [dx, z]], 29.35, 0x686561)
  grand.box(6, 29.3, -11, 14, 32.86, -7, 0x908b81)
}
