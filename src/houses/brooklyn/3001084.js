import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { dividedLight } from '../../kit/windows.js'
import { archHead } from '../../kit/arches.js'
import { corniceBands } from '../../kit/cornice.js'

const buff = 0xd9b77d, pale = 0xeacc95, ochre = 0xb88c59, stone = 0x996953
const cap = 0xc18b70, shade = 0x654437, slate = 0x554f50, iron = 0x342d2d
const glass = 0x38434c, oak = 0x513a32, brass = 0xe0b45f

function shell({ face, length }) {
  // Preserve the map taper; the measured high roof stops short of the rear edge.
  const left = [-1.06661, -30.14582], right = [6.00671, -30.53879]
  const a = [0, 0], b = [length, 0]
  const c = [length + (right[0] - length) * 28 / -right[1], -28]
  const d = [left[0] * 28 / -left[1], -28]
  const at = ([x, z], y) => [x, y, z]
  function wall(p, q, h, tint) {
    face([at(p, -0.42), at(q, -0.42), at(q, h), at(p, h)], tint)
  }
  for (const [p, q, tint] of [[a, b, buff], [b, c, ochre], [c, d, shade], [d, a, stone]])
    wall(p, q, 8.82, tint)
  for (const [p, q] of [[c, right], [right, left], [left, d]]) wall(p, q, 1.9, ochre)
  face([at(d, 1.9), at(c, 1.9), at(right, 1.9), at(left, 1.9)], slate, 5)
  const peak = [3.82, 12.56, 0], back = [2.49, 12.55, -28]
  face([at(a, 8.82), at(b, 8.82), peak], buff)
  face([at(c, 8.82), at(d, 8.82), back], ochre)
  face([at(a, 8.82), peak, back, at(d, 8.82)], slate, 5)
  face([peak, at(b, 8.82), at(c, 8.82), back], slate, 5)
}

// Offset each brick order forward as well as outward. Continue the profile
// through the spring into the jambs, leaving the door in the original plane.
function opening(f, x, y, spring, radius, rise, base, tint, kind, profile) {
  panel(f, x - radius, y, x + radius, spring, base, tint, kind)
  let w = radius
  for (const [offset, z, color] of profile) {
    const next = radius + offset
    for (const s of [-1, 1]) {
      const l = x + s * w, r = x + s * next
      f.box(Math.min(l, r), y, 0, Math.max(l, r), spring, z, color)
    }
    w = next
  }
  archHead(f, { x, spring, radius, rise, segments: 24 }, ({ fan, band }) => {
    fan(base, tint, kind)
    let prev = 0, depth = base
    for (const [offset, z, color] of profile) {
      band(prev, depth, prev, z, ochre)
      band(prev, z, offset, z, color)
      prev = offset
      depth = z
    }
    band(prev, depth, prev, 0, shade)
  })
}

function gable({ face }, x, w, base, peak, z) {
  const p = [x, peak, z]
  face([[x - w, base, z], [x + w, base, z], p], pale)
  for (const s of [-1, 1]) {
    const l = x + s * w
    face([[l, base, 0], [l, base, z], p, [x, peak, 0]], stone)
    for (const [a, b, color] of [[0, 0.065, cap], [0.065, 0.11, shade], [0.11, 0.18, stone]])
      face([[l, base - a, z + 0.02], [x, peak - a, z + 0.02],
        [x, peak - b, z + 0.02], [l, base - b, z + 0.02]], color)
  }
}

function pinnacle({ face, box }, x, y, z, r) {
  box(x - r, y, z - r, x + r, y + 0.11, z + r, cap)
  box(x - r - 0.04, y + 0.11, z - r - 0.04, x + r + 0.04, y + 0.17, z + r + 0.04, shade)
  function p(i) { return [x + (i < 2 ? -r : r), y + 0.17, z + (i % 3 ? r : -r)] }
  for (let i = 0; i < 4; i++)
    face([p(i), p((i + 1) % 4), [x, y + 0.38, z]], i % 2 ? cap : stone)
  box(x - 0.025, y + 0.36, z - 0.025, x + 0.025, y + 0.46, z + 0.025, shade)
}

function portal(f) {
  const { box } = f, x = 5.59
  opening(f, x, 0, 3.04, 0.72, 0.52, 0.034, oak, 0, [
    [0.11, 0.19, ochre], [0.23, 0.29, buff], [0.36, 0.39, pale],
    [0.48, 0.49, buff], [0.54, 0.53, stone],
  ])
  box(x - 0.72, 0, 0, x + 0.72, 0.13, 0.54, slate)
  box(x - 0.72, 2.7, 0, x + 0.72, 2.82, 0.14, shade)
  panel(f, x - 0.71, 0.13, x + 0.71, 2.7, 0.048, iron)
  for (const s of [-1, 1]) {
    const center = x + s * 0.35
    panel(f, center - 0.335, 0.14, center + 0.335, 2.69, 0.061, oak)
    for (const a of [-0.18, 0, 0.18]) {
      const u = center + a
      for (let y = 0.29; y < 2.5; y += 0.39) {
        panel(f, u - 0.07, y, u + 0.07, y + 0.32, 0.074, iron)
        panel(f, u - 0.048, y + 0.03, u + 0.048, y + 0.29, 0.087, oak)
      }
    }
    const handle = x + s * 0.11, pier = x + s * 1.42
    box(handle - 0.02, 1.05, 0.07, handle + 0.02, 1.32, 0.14, brass)
    box(pier - 0.18, -0.3, 0, pier + 0.18, 4.27, 0.57, buff)
    for (const y of [1.37, 4.2]) box(pier - 0.21, y, 0, pier + 0.21, y + 0.08, 0.62, stone)
    pinnacle(f, pier, 4.28, 0.39, 0.18)
  }
  box(x - 1.25, 4.13, 0, x + 1.25, 4.29, 0.51, stone)
  gable(f, x, 1.25, 4.28, 5.65, 0.5)
  box(x - 0.105, 4.01, 0.4, x + 0.105, 4.48, 0.57, stone)
  archHead(f, { x, spring: 4.59, radius: 0.2, segments: 12 }, ({ fan, band }) => {
    fan(0.53, cap); band(0, 0.55, 0.07, 0.55, shade)
  })
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  const { box, length } = f
  shell(f)
  for (const [y, h] of [[1.17, 1.55], [3.16, 3.49], [4.05, 4.27]])
    box(0, y, 0, 4.01, h, 0.115, stone)
  for (const x of [0.94, 2.39, 3.81]) {
    for (const [y, h] of [[1.68, 3.16], [3.49, 4.05]]) {
      panel(f, x - 0.3, y, x + 0.3, h, 0.027, iron)
      dividedLight(f, x - 0.22, y + 0.055, x + 0.22, h - 0.05, 0.042, glass,
        { trim: iron, bars: [{ columns: 2, half: 0.02, z: 0.063 }] })
    }
    box(x - 0.34, 1.58, 0, x + 0.34, 1.68, 0.2, cap)
  }
  for (const [l, r] of [[0, 1.69], [5.62, length]]) {
    corniceBands(f, l, r, 8.52, [[8.63, 0, 0.09, ochre], [8.69, 0, 0.14, shade],
      [8.87, -0.1, 0.18, stone], [8.97, -0.1, 0.22, cap]])
    pinnacle(f, l === 0 ? 0.16 : length - 0.16, 8.97, 0, 0.15)
  }
  box(1.64, 5.17, 0, 5.65, 10.85, 0.105, pale)
  gable(f, 3.65, 2.01, 10.85, 12.93, 0.105)
  pinnacle(f, 3.65, 12.93, 0, 0.11)
  opening(f, 3.65, 11.1, 11.31, 0.19, 0.17, 0.124, iron, 0, [[0.12, 0.18, stone]])
  for (const x of [1.64, 5.65]) {
    box(x - 0.145, 5.42, 0, x + 0.145, 11.05, 0.28, cap)
    for (const h of [5.65, 10.67]) box(x - 0.18, h, 0, x + 0.18, h + 0.12, 0.31, stone)
    pinnacle(f, x, 11.05, 0.13, 0.15)
  }
  box(1.64, 10.46, 0, 5.65, 10.55, 0.15, stone)
  box(1.77, 5.35, 0, 5.54, 5.77, 0.23, stone)
  opening(f, 3.74, 5.77, 8.74, 1.56, 0.82, 0.12, glass, 9.375, [
    [0.09, 0.195, iron], [0.18, 0.225, ochre], [0.28, 0.25, pale], [0.34, 0.285, stone],
  ])
  for (const [x, h] of [[2.18, 8.74], [3.24, 9.51], [4.52, 9.45], [5.3, 8.74]])
    box(x - 0.058, 5.77, 0.12, x + 0.058, h, 0.21, iron)
  for (const y of [5.77, 8.74]) box(2.18, y - 0.065, 0.12, 5.3, y + 0.065, 0.21, iron)
  for (const [l, r] of [[2.18, 3.24], [4.52, 5.3]])
    for (const y of [6.72, 7.72]) box(l, y - 0.04, 0.12, r, y + 0.04, 0.19, iron)
  portal(f)
}
