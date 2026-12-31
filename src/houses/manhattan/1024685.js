import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { roundel } from '../../kit/roundels.js'
import { rectReveal } from '../../kit/sash.js'
import { rakeBands } from '../../kit/rake.js'

// 209 West 42nd Street. Photo plane at z=0; opening glass backs onto
// the return walls at −0.18. All heights relative to the sidewalk.
const brick = 0xd7bfa1, brown = 0x805545, edge = 0x664232, pale = 0xf1dfbc
const iron = 0x273539, white = 0xffedcc, glass = 0x617077, oak = 0xb47b3e
const middle = 10.638

function ring(f, x, y, z, radius, thickness, color, back) {
  roundel(f, { x, y, segments: 24 }, ({ band }) => {
    const inner = radius - thickness
    band(radius, back, radius, z, color, 0, 0.74)
    band(radius, z, inner, z, color)
    band(inner, z, inner, back, color, 0, 0.66)
  })
}

function oculus(f, x, y) {
  for (const side of [-1, 1]) {
    const a = [x - 0.26, y + side * 0.37], b = [x, y + side * 0.68], c = [x + 0.26, y + side * 0.37]
    f.face([[...a, 0.12], [...b, 0.12], [...c, 0.12]], edge)
    for (const p of [a, c]) f.face([[...p, 0], [...b, 0], [...b, 0.12], [...p, 0.12]], brown)
  }
  // The outer rim covers the corners of the square cut in the wall.
  // Turn the inner edge back to the same glass plane as the high arches.
  roundel(f, { x, y, segments: 24 }, ({ band, disc }) => {
    band(0.47, 0, 0.47, 0.14, edge, 0, 0.74)
    band(0.47, 0.14, 0.415, 0.14, edge)
    band(0.415, 0.14, 0.415, 0.17, brown)
    band(0.415, 0.17, 0.359, 0.17, brown)
    band(0.359, 0.17, 0.321, 0.105, edge)
    band(0.321, 0.105, 0.264, 0.105, pale)
    band(0.264, 0.105, 0.264, -0.18, brown, 0, 0.62)
    disc(0.264, -0.18, 0xd5b584, 9.375)
  })
}

function pediment(f, x, y, radius, rise, depth) {
  const a = [x - radius, y], b = [x, y + rise], c = [x + radius, y]
  f.face([[...a, depth], [...b, depth], [...c, depth]], brown)
  f.face([[...a, 0], [...c, 0], [...c, depth], [...a, depth]], edge, 0, 0.56)
  for (const p of [a, c]) {
    rakeBands(f, p, b, [[0, 0.09, depth, edge, brown]], { back: 0 })
    f.face([[...p, 0], [...p, depth], [p[0], y + 0.09, depth], [p[0], y + 0.09, 0]], edge)
  }
}

function lights(f, x, center) {
  const { box, face } = f
  const l = x - 0.47, r = x + 0.47, y = center ? 15 : 14.8, spring = 16.32
  panel(f, l, y, r, spring, -0.18, glass, 9.375)
  const arc = (i, rad, z) => [x + rad * Math.cos(i * Math.PI / 12), spring + rad * Math.sin(i * Math.PI / 12), z]
  for (let i = 0; i < 12; i++) {
    const a = arc(i, 0.47, -0.18), b = arc(i + 1, 0.47, -0.18)
    const c = arc(i, 0.55, 0.045), d = arc(i + 1, 0.55, 0.045)
    face([[x, spring, -0.18], a, b], glass, 9.375)
    face([a, b, d, c], pale)
    face([c, d, [d[0], 17, 0], [c[0], 17, 0]], center ? edge : brick)
  }
  for (const side of [-1, 1]) {
    const a = x + side * 0.51
    box(a - 0.04, y, -0.19, a + 0.04, spring, 0.046, pale)
  }
  panel(f, l, 15.73, r, 15.8, -0.09, pale)
  box(l - 0.14, y - 0.16, -0.18, r + 0.14, y, 0.16, brown)
  if (!center) {
    face([[x - 0.08, 16.89, 0.11], [x + 0.08, 16.89, 0.11], [x + 0.18, 17.3, 0.13], [x - 0.18, 17.3, 0.13]], edge)
  }
}

function upper(f) {
  const { box, length } = f
  panel(f, 0, 13.86, length, 14.8, 0, brick)
  let last = 0
  for (const x of [1.5, 3.53, 5.63, 7.7, middle, 13.58, 15.68, 17.78, 19.84]) {
    panel(f, last, 14.8, x - 0.55, 17, 0, brick)
    const center = x === middle
    lights(f, x, center)
    if (center) {
      for (const l of [x - 1.38, x + 0.55]) panel(f, l, 14.91, l + 0.83, 17.6, 0.02, brown)
      panel(f, x - 0.55, 14.8, x + 0.55, 14.84, 0, brown)
      panel(f, x - 0.55, 17, x + 0.55, 17.6, 0.02, brown)
      ring(f, x, 16.13, 0.17, 1.27, 0.13, edge, 0.02)
      ring(f, x, 16.13, 0.21, 1.21, 0.06, 0xac8260, 0.17)
      for (const y of [14.91, 17.31]) ring(f, x, y, 0.24, 0.22, 0.12, brown, 0.02)
    }
    last = x + 0.55
  }
  panel(f, last, 14.8, length, 17, 0, brick)
  panel(f, 0, 17, length, 18.82, 0, brick)
  box(0, 13.83, -0.07, length, 14.56, 0.14, brown)
  for (const h of [13.89, 14.42, 17.63]) box(0, h, -0.05, length, h + 0.11, 0.25, edge)
  for (const x of [0.43, 2.5, 4.57, 6.6, 8.7, 12.58, 14.68, 16.74, 18.84, 20.94]) {
    box(x - 0.15, 14.54, -0.08, x + 0.15, 17.62, 0.11, brick)
    for (const y of [14.55, 17.28]) box(x - 0.21, y, -0.05, x + 0.21, y + 0.28, 0.19, brown)
  }
  box(0, 17.76, -0.05, length, 18.96, 0.21, edge)
  for (let i = 0; i <= 10; i++) {
    const x = 0.28 + i * (length - 0.56) / 10
    box(x - 0.14, 17.92, 0.18, x + 0.14, 18.93, 0.48, brown)
    box(x - 0.15, 18.24, 0.4, x + 0.15, 18.93, 1.11, edge)
  }
  for (let j = 0; j < 4; j++) {
    const d = 0.29 + j * 0.22
    box(0, 18.74, d, length, 18.85, d + 0.085, brown)
  }
  box(0, 18.84, -0.1, length, 19.13, 1.23, edge)
  box(-0.08, 19.11, -0.12, length + 0.08, 19.32, 1.37, 0x825f4e)
}

function windowFrame(f, x, y, top, radius, gable) {
  const { box } = f, l = x - radius - 0.08, r = x + radius + 0.08
  rectReveal(f, l + 0.08, y, r - 0.08, top, {
    to: -0.18, color: brown, light: [1.06, 0.74, 0.56, 0.83],
  })
  panel(f, l + 0.08, y, r - 0.08, top, -0.18, glass, 9.375)
  for (const a of [l, r]) {
    box(a - 0.08, y, 0, a + 0.08, top, 0.22, brown)
    box(a - 0.037, y, 0.22, a + 0.037, top, 0.24, edge)
  }
  const rail = (y + top) / 2
  box(l + 0.08, rail, -0.18, r - 0.08, rail + 0.058, -0.09, pale)
  if (gable) pediment(f, x, top + 0.17, 0.8, 0.45, 0.22)
  else box(x - 0.13, top + 0.1, 0, x + 0.13, top + 0.36, 0.26, brown)
}

function portal(f) {
  const { box } = f
  const lower = [1.5, 19.84]
  const eyes = [1.5, 5.55, 15.68, 19.84]
  const sash = [1.5, 5.55, 10.15, 11.13, 15.68, 19.84]
  function wall(y, top, centers = [], radius) {
    let left = 0
    for (const x of centers) {
      panel(f, left, y, x - radius, top, 0, brick)
      left = x + radius
    }
    panel(f, left, y, f.length, top, 0, brick)
  }
  function windows(y, top, centers, radius, gable) {
    wall(y, top, centers, radius)
    // One continuous sill and head where the close middle pair overlap.
    const half = radius + 0.27
    let left
    for (const [i, x] of centers.entries()) {
      windowFrame(f, x, y, top, radius, gable)
      const next = centers[i + 1]
      left ??= x - half
      if (next != null && next - x < 2 * half) continue
      for (const h of [y - 0.15, top]) box(left, h, -0.02, x + half, h + 0.16, 0.34, edge)
      left = undefined
    }
  }
  wall(5.65, 6.61)
  windows(6.61, 8.28, lower, 0.46, true)
  wall(8.28, 9.67)
  wall(9.67, 10.27, eyes, 0.30)
  wall(10.27, 11.65)
  windows(11.65, 12.86, sash, 0.26, false)
  wall(12.86, 13.86)
  for (const x of eyes) oculus(f, x, 9.97)
  panel(f, 8.67, 3.38, 12.61, 7.82, 0.04, oak)
  for (const x of [9.63, 11.65]) {
    panel(f, x - 0.035, 3.39, x + 0.035, 6.65, 0.135, edge)
    box(x - 0.74, 5.47, 0.11, x + 0.74, 5.54, 0.15, oak)
  }
  for (const x of [8.62, middle, 12.66]) {
    box(x - 0.16, 3.36, 0.01, x + 0.16, 8.19, 0.34, edge)
    for (const y of [7.35, 7.7, 8.08]) box(x - 0.21, y, 0, x + 0.21, y + 0.12, 0.4, brown)
  }
  for (const x of [9.63, 11.65]) {
    panel(f, x - 0.71, 6.86, x + 0.71, 7.54, 0.09, glass, 9.375)
    box(x - 0.85, 6.64, 0.06, x + 0.85, 6.81, 0.21, edge)
    for (const a of [x - 0.42, x + 0.42]) {
      panel(f, a - 0.26, 4.09, a + 0.26, 6.44, 0.11, glass, 9.375)
      box(a - 0.04, 4.52, 0.09, a + 0.04, 4.87, 0.17, 0xd09b43)
    }
  }
  for (const h of [7.78, 8.13, 8.42]) box(8.29, h, 0, 12.99, h + 0.21, 0.41, edge)
  pediment(f, middle, 8.65, 2.37, 1.34, 0.18)
  box(9.86, 8.59, 0.13, 11.41, 9.62, 0.32, edge)
  ring(f, middle, 9.09, 0.36, 0.43, 0.13, brown, 0.32)
  for (const s of [-1, 1]) {
    ring(f, middle + s * 0.91, 8.81, 0.33, 0.27, 0.1, edge, 0.18)
    ring(f, middle + s * 1.8, 8.92, 0.26, 0.24, 0.12, edge, 0)
  }
}

function lamp({ face, box }, x, z, base, height) {
  const h = base + height
  box(x - 0.083, base, z - 0.083, x + 0.083, h, z + 0.083, iron)
  for (const y of [base, base + 0.22, h - 0.61]) box(x - 0.15, y, z - 0.15, x + 0.15, y + 0.12, z + 0.15, iron)
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI / 2
    const l = i ? x + 0.43 * Math.cos(a) : x, d = i ? z + 0.43 * Math.sin(a) : z
    const y = i ? h - 0.27 : h
    if (i) {
      box(Math.min(l, x) - 0.035, y - 0.27, Math.min(d, z) - 0.035,
        Math.max(l, x) + 0.035, y - 0.19, Math.max(d, z) + 0.035, iron)
      box(l - 0.045, y - 0.23, d - 0.045, l + 0.045, y, d + 0.045, iron)
    }
    const p = (j, r, dy) => [l + r * Math.cos(j * Math.PI / 3), y + dy, d + r * Math.sin(j * Math.PI / 3)]
    for (let j = 0; j < 6; j++) {
      face([[l, y, d], p(j, 0.135, 0.1), p(j + 1, 0.135, 0.1)], white, 9.25)
      face([p(j, 0.135, 0.1), p(j + 1, 0.135, 0.1), p(j + 1, 0.135, 0.21), p(j, 0.135, 0.21)], white, 9.25)
      face([p(j, 0.135, 0.21), p(j + 1, 0.135, 0.21), [l, y + 0.31, d]], white, 9.25)
    }
  }
}

function flight(f, sign) {
  const { face, box } = f
  const pos = t => middle + sign * (8.6 - t * 4.36)
  const rise = 3.37
  for (let i = 0; i < 18; i++) {
    const a = pos(i / 18), b = pos((i + 1) / 18)
    box(Math.min(a, b), -0.39, 1.17, Math.max(a, b), (i + 1) * rise / 18, 3.07, brown)
  }
  for (const z of [1.2, 3.12]) {
    const rail = (t, y) => [pos(t), rise * t + y, z]
    for (const y of [0.26, 1.04]) face([rail(0, y), rail(1, y), rail(1, y + 0.08), rail(0, y + 0.08)], iron)
    for (let i = 0; i <= 20; i++) {
      const t = i / 20
      face([rail(t, 0), rail(t + 0.011, 0), rail(t + 0.011, 1.07), rail(t, 1.07)], iron)
    }
  }
  const x = pos(0)
  box(x - 0.35, -0.3, 2.72, x + 0.35, 1.76, 3.39, brown)
  box(x - 0.41, 1.75, 2.66, x + 0.41, 1.87, 3.45, edge)
  lamp(f, x, 3.04, 1.87, 2)
  lamp(f, x + sign * 0.17, 1.36, 1.73, 1.91)
  box(x - 0.28, 0, 1.1, x + 0.28, 1.73, 1.64, brown)
  const rear = middle + sign * 3.97
  box(rear - 0.21, 3.37, 0.76, rear + 0.21, 4.32, 1.2, edge)
  lamp(f, rear, 0.97, 4.32, 1.78)
  for (const span of [2.16, 4.02]) {
    const c = middle + span * sign
    box(c - 0.23, 3.37, 2.48, c + 0.23, 4.66, 2.96, brown)
    box(c - 0.31, 4.65, 2.41, c + 0.31, 4.78, 3.03, pale)
    lamp(f, c, 2.7, 4.78, 1.99)
  }
}

function base(f) {
  const { length, box } = f
  panel(f, 0, -0.57, length, 5.65, 0, brown)
  for (let i = 0; i < 12; i++) panel(f, 0, 0.36 + i * 0.44, length, 0.39 + i * 0.44, 0.012, edge)
  // The belt dies into the outer jambs rather than crossing the four glazed leaves.
  box(0, 5.46, -0.04, 8.62, 5.66, 0.22, edge)
  box(12.66, 5.46, -0.04, length, 5.66, 0.22, edge)
  for (let j = 0; j < 11; j++) {
    for (let i = 0; i < 18; i++) {
      const x = 0.34 + i * 1.15 + (j % 2) * 0.575
      panel(f, x, 0.39 + j * 0.44, x + 0.024, 0.8 + j * 0.44, 0.014, edge)
    }
  }
  for (const x of [1.38, 19.89]) {
    panel(f, x - 0.83, 0, x + 0.83, 3.02, 0.04, oak)
    for (const a of [x - 0.39, x + 0.39]) panel(f, a - 0.27, 0.44, a + 0.27, 2.55, 0.08, glass, 9.375)
  }
  // Three gated bays under the landing. Keep the apron clear of lettering.
  box(6.39, -0.4, -0.08, 14.886, 3.37, 2.84, brown)
  for (const x of [middle - 2.12, middle, middle + 2.12]) {
    panel(f, x - 0.85, 0, x + 0.85, 2.67, 2.88, 0x3c322c, 9.375)
    for (const t of [-0.88, 0, 0.88]) box(x + t - 0.035, 0, 2.87, x + t + 0.035, 2.67, 2.98, oak)
    for (let i = -5; i <= 5; i++) {
      if (i === 0) continue // The center stile fills this position.
      const u = x + i * 0.146
      box(u - 0.018, 0, 2.9, u + 0.018, 2.66, 2.95, iron)
    }
    for (const y of [0.15, 1.18, 2.48]) box(x - 0.86, y, 2.89, x + 0.86, y + 0.06, 3, oak)
  }
  for (const x of [7.45, 9.58, 11.7, 13.83]) {
    for (const p of [-0.13, 0, 0.13]) {
      panel(f, x + p - 0.024, 0.29, x + p + 0.024, 2.56, 3.045, edge)
    }
    box(x - 0.21, 0, 2.8, x + 0.21, 3.31, 3.03, 0x926551)
    box(x - 0.25, 2.57, 2.82, x + 0.25, 2.72, 3.07, edge)
  }
  box(6.1, 3.27, 2.83, 15.18, 4.02, 3.65, iron)
  for (const y of [3.28, 3.93]) box(6.04, y, 3.55, 15.24, y + 0.09, 3.71, oak)
  for (let i = 0; i < 17; i++) {
    const x = 6.39 + i * 0.53
    box(x - 0.08, 3.22, 3.46, x + 0.08, 3.3, 3.67, white, 9.25)
  }
  for (const side of [-1, 1]) {
    flight(f, side)
    const x = middle + side * 4.57
    box(x - 0.39, 1.09, 2.8, x + 0.39, 2.44, 3.11, iron)
    panel(f, x - 0.31, 1.19, x + 0.31, 2.34, 3.13, 0x927862)
  }
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const { face, box, length } = f
  // Only the western half returned useful roof data. Carry those levels
  // over the full width without extrapolating individual plant housings.
  for (const x of [0, length]) {
    face([[x, -0.57, 0], [x - 0.039, -0.57, -30.596], [x - 0.039, 18.82, -30.596], [x, 18.82, 0]], brown)
  }
  panel(f, -0.039, -0.57, length - 0.039, 18.82, -30.596, brown)
  face([[0, 18.82, 0], [length, 18.82, 0], [length - 0.039, 18.82, -30.596], [-0.039, 18.82, -30.596]], iron)
  box(0, 18.78, -6, length - 0.01, 21.11, -4, 0x816860)
  box(-0.025, 18.78, -30.58, length - 0.04, 21.19, -20.7, 0x76635a)
  upper(f)
  portal(f)
  base(f)
}
