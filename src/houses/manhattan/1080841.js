import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { TILE } from '../../geo.js'

const stone = 0xd3bda3, pale = 0xe8d9c2, edge = 0xf6e9d3, shade = 0x917764,
  brick = 0xb5886d, iron = 0x3d3636, roof = 0x716962, gold = 0xc59a5b,
  glass = 0x344048, lamp = 0xffdc90, blue = 0x233458
const tangent = 2.55, radius = 4.5, spring = 5.29, opening = 1.58

function fill(f, points, z, color, kind = 0) {
  const ids = earcut(points.flat())
  for (let i = 0; i < ids.length; i += 3)
    f.face(ids.slice(i, i + 3).map(j => [...points[j], z]), color, kind)
}
function arc(cx, y, a, b, n = 24, turns = 1) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const angle = Math.PI * turns * i / n
    return [cx - a * Math.cos(angle), y + b * Math.sin(angle)]
  })
}
function strip(f, a, b, z, d, color) {
  for (let i = 1; i < a.length; i++)
    f.face([[...a[i - 1], z], [...a[i], z], [...b[i], d], [...b[i - 1], d]], color)
}
// x right along West 45th; z projects toward the street. Turn through the alley corner.
const corner = (angle, offset = 0) => [tangent - (radius + offset) * Math.sin(angle),
  (radius + offset) * Math.cos(angle) - radius]
function drum(f, y, h, offset, color) {
  for (let i = 0; i < 18; i++) {
    // Five 5° facets span the diagonal entrance. The jambs overlap the
    // resulting chord (−1.03 to +0.92 m at the face of the brick).
    if (h <= 2.45 && i >= 6 && i < 11) continue
    const a = i * Math.PI / 36, b = (i + 1) * Math.PI / 36
    const [x, z] = corner(a, offset), [u, v] = corner(b, offset)
    f.face([[x, y, z], [u, y, v], [u, h, v], [x, h, z]], color, 0, 1 - i * 0.009)
    if (offset > 0) {
      const [s, t] = corner(a, -0.02), [l, r] = corner(b, -0.02)
      for (const k of [y, h]) f.face([[x, k, z], [u, k, v], [l, k, r], [s, k, t]], color, 0, k === y ? 0.64 : 1)
    }
  }
}
function shell(f, ring, fit) {
  const { front, rear, split, service } = fit
  const [[a, b], [c, d]] = ring, k = (TILE / 4096) ** 2 / f.length
  const [, right, notch, side, back] = ring.map(([x, z]) => [
    ((x - a) * (c - a) + (z - b) * (d - b)) * k, ((z - b) * (c - a) - (x - a) * (d - b)) * k])
  const east = tangent - radius, west = notch[0], step = -split
  const curve = Array.from({ length: 19 }, (_, i) => corner(i * Math.PI / 36))
  function top(points, h) {
    const ids = earcut(points.flat())
    for (let i = 0; i < ids.length; i += 3)
      f.face(ids.slice(i, i + 3).map(j => [points[j][0], h, points[j][1]]), roof, 5)
  }
  function wall([x, z], [u, v], y, h, color = brick) {
    f.face([[x, y, z], [u, y, v], [u, h, v], [x, h, z]], color, 0, 0.88)
  }
  const end = [west, back[1]], left = [east, back[1]], p = [east, step], q = [west, step]
  top([right, ...curve, p, q, notch], front)
  top([p, q, end, left], rear)
  top([notch, side, back, end], service)
  wall(curve.at(-1), p, -0.65, front)
  wall(p, left, -0.65, rear)
  wall(left, end, -0.65, rear)
  wall(p, q, front, rear)
  wall(right, notch, -0.65, front)
  wall(notch, q, service, front)
  wall(q, end, service, rear)
  for (const [a, b] of [[notch, side], [side, back], [back, end]]) wall(a, b, -0.65, service, shade)
  for (const [x, z, r, t, h, y] of [[14, -16.9, 18, -13.9, 18.415, front], [12, -25.7, 14, -19.6, 24.295, rear]]) {
    f.box(x, y, z, r, h - 0.1, t, shade)
    f.box(x - 0.07, h - 0.1, z - 0.07, r + 0.07, h, t + 0.07, roof, 5)
  }
  // Cut actual recesses in the main wall; the arch spandrels share one triangulation.
  const outline = [[tangent, -0.65]]
  for (const x of fit.arches) outline.push([x - opening, -0.65], ...arc(x, spring, opening, 1.79), [x + opening, -0.65])
  outline.push([f.length, -0.65], [f.length, front], [tangent, front])
  fill(f, outline, 0, brick)
  drum(f, -0.65, 2.45, 0, brick)
  drum(f, 2.45, front, 0, brick)
  drum(f, front, fit.cornice, -0.02, shade)
  for (const [y, h, out, color] of [[0, 1.25, 0.07, shade], [1.25, 1.43, 0.14, pale], [1.43, 2.05, 0.08, stone],
    [2.05, 2.19, 0.14, pale], [10.33, 10.86, 0.055, stone], [10.86, 11.07, 0.16, pale], [11.07, 11.2, 0.26, edge],
    [11.2, 11.57, 0.17, stone], [11.57, 11.74, 0.24, pale], [11.74, 15, 0.084, stone], [15, 15.21, 0.19, pale],
    [15.21, 15.35, 0.33, shade], [15.35, 16.16, 0.21, iron], [16.16, 16.42, 0.69, shade], [16.42, fit.cornice, 0.82, iron]]) {
    drum(f, y, h, out, color)
    f.box(east - out, y, step, east + 0.14, h, -radius, color)
    if (y < 3) {
      for (const [l, r] of [[tangent, 8.63], [22.53, f.length]]) f.box(l, y, -0.01, r, h, out, color)
    } else f.box(tangent, y, -0.12, f.length, h, out, color)
  }
  // The stone pier on the alley return frames the curved brick drum.
  f.box(east - 0.18, 1.32, -6.11, east + 0.08, 10.96, -4.5, shade)
  for (let i = 0; i < 15; i++) {
    const y = 1.54 + i * 0.55
    f.box(east - 0.29, y, -6.01, east - 0.16, y + 0.495, -4.6, pale)
  }
  for (const y of [1.29, 9.79, 10.9, 11.12, 14.86])
    f.box(east - 0.38, y, -6.13, east + 0.07, y + 0.18, -4.5, edge)
  f.box(east - 0.17, 11.75, -6.04, east + 0.05, 15, -4.58, pale)
  for (let i = 0; i < 10; i++) {
    const z = -5.05 - i * 1.25
    f.box(east - 0.55, 15.45, z - 0.22, east - 0.19, 16.17, z, shade)
  }
  for (let i = 0; i < 6; i++) {
    const a = Math.PI * (i + 0.5) / 12
    for (const [y, h, offset] of [[15.45, 16.17, 0.54], [15.92, 16.16, 0.65]]) {
      const [x, z] = corner(a - 0.026, offset), [u, v] = corner(a + 0.026, offset)
      const [l, r] = corner(a - 0.026, 0.2), [s, t] = corner(a + 0.026, 0.2)
      f.face([[x, y, z], [u, y, v], [u, h, v], [x, h, z]], stone)
      f.face([[x, y, z], [l, y, r], [l, h, r], [x, h, z]], shade)
      f.face([[u, y, v], [s, y, t], [s, h, t], [u, h, v]], shade)
      f.face([[x, y, z], [u, y, v], [s, y, t], [l, y, r]], iron)
    }
  }
  for (let i = 0; i < 21; i++) {
    const x = tangent + 0.3 + i * 1.25
    f.box(x, 15.45, 0.2, x + 0.25, 16.17, 0.52, shade)
    f.box(x - 0.035, 15.94, 0.48, x + 0.285, 16.16, 0.65, stone)
  }
}

function portal(f, cx) {
  const { box, face } = f
  const path = r => [[cx - r, 0.01], ...arc(cx, spring, r, r + 0.21), [cx + r, 0.01]]
  fill(f, path(opening), -0.64, shade)
  strip(f, path(opening), path(opening), -0.64, 0.04, stone)
  for (const [r, t, z, d, color] of [[1.58, 1.65, 0.04, 0.18, edge], [1.65, 1.77, 0.18, 0.07, stone],
    [1.77, 1.84, 0.07, 0.14, pale], [1.84, 2.24, 0.14, 0.14, shade], [2.24, 2.36, 0.14, 0.2, pale]])
    strip(f, path(r), path(t), z, d, color)
  for (let i = 0; i < 12; i++) {
    const point = (s, r, z) => [cx - r * Math.cos(s), spring + (r + 0.21) * Math.sin(s), z]
    const a = Math.PI * (i + 0.06) / 12, b = Math.PI * (i + 0.94) / 12
    const loop = [point(a, 1.86, 0.15), point(b, 1.86, 0.15), point(b, 2.22, 0.15), point(a, 2.22, 0.15)]
    for (let j = 0; j < 4; j++) face([loop[j], loop[(j + 1)%4], point((a + b) / 2, 2.04, 0.34)], [stone, edge, pale, shade][j])
  }
  for (const dx of [-2.03, 2.03]) for (let j = 0; j < 7; j++) {
    const x = cx + dx, y = 0.16 + j * 0.73
    box(x - 0.17, y, 0.13, x + 0.17, y + 0.67, 0.195, stone)
    face([[x - 0.16, y, 0.197], [x + 0.16, y, 0.197], [x - 0.16, y + 0.65, 0.197]], pale)
  }
  for (const r of [0.81, 1.14, 1.43]) strip(f, arc(cx, spring, r, r + 0.18), arc(cx, spring, r + 0.09, r + 0.27), -0.63, -0.55, pale)
  for (const s of [-1, 1]) {
    const x = cx + s * 0.68
    box(x - 0.665, 0.3, -0.64, x + 0.665, 3.1, -0.58, stone)
    for (const [lo, hi] of [[0.5, 1.29], [1.48, 2.44], [2.61, 2.96]]) {
      const border = (r, inset) => [[x - r, lo + inset], [x + r, lo + inset],
        [x + r, hi - inset], [x - r, hi - inset], [x - r, lo + inset]]
      const rim = border(0.5, 0.04)
      strip(f, border(0.55, 0), rim, -0.58, -0.5, shade)
      strip(f, rim, border(0.45, 0.09), -0.5, -0.565, edge)
      panel(f, x - 0.45, lo + 0.09, x + 0.45, hi - 0.09, -0.565, pale)
    }
    box(cx + s * 0.1 - 0.03, 1.29, -0.59, cx + s * 0.1 + 0.03, 1.83, -0.46, iron)
  }
  box(cx - 1.58, 3.1, -0.65, cx + 1.58, 3.28, -0.31, pale)
  for (let i = 0; i < 2; i++) box(cx - 1.58, -0.55, -0.66, cx + 1.58, 0.32 - i * 0.16, 0.2 + i * 0.29, shade)
}

function facade(f) {
  const { box, face } = f
  for (const x of [3.43, 27.68]) {
    box(x - 0.82, 1.3, 0, x + 0.82, 11, 0.2, shade)
    for (let j = 0; j < 15; j++) {
      const y = 1.54 + j * 0.55
      box(x - 0.7, y, 0.16, x + 0.7, y + 0.495, 0.29, pale)
    }
    for (const y of [1.29, 9.79, 10.9, 11.12, 14.86]) box(x - 0.87, y, 0, x + 0.87, y + 0.18, 0.38, edge)
    for (let i = -2; i<=2; i++) {
      const a = x + i * 0.27
      face([[a - 0.035, 10, 0.22], [a + 0.035, 10, 0.22], [a + 0.135, 10.9, 0.36], [a - 0.135, 10.9, 0.36]], pale)
    }
    box(x - 0.72, 11.75, 0, x + 0.72, 15, 0.17, pale)
    box(x - 0.5, 11.95, 0.16, x + 0.5, 14.82, 0.21, stone)
  }
  for (const x of [4.54, 26.51]) box(x - 0.25, 2.05, -0.02, x + 0.25, 10.87, 0.066, stone)
  for (const x of [6.45, 24.73]) {
    box(x - 0.87, 1.3, 0, x + 0.87, 3.97, 0.3, iron)
    box(x - 0.64, 1.43, 0.27, x + 0.64, 3.84, 0.33, gold)
    panel(f, x - 0.53, 1.52, x + 0.53, 3.74, 0.35, glass, 9.375)
    for (const s of [-1, 1]) {
      box(x + 0.88 * s - 0.12, 1.28, 0, x + 0.88 * s + 0.12, 4.02, 0.38, pale)
      panel(f, x + 0.56 * s - 0.025, 1.43, x + 0.56 * s + 0.025, 3.83, 0.36, lamp, 9)
    }
    box(x - 1.12, 3.97, 0, x + 1.12, 4.11, 0.46, edge)
    fill(f, arc(x, 4.1, 1.05, 0.49), 0.24, shade)
    strip(f, arc(x, 4.1, 0.93, 0.37), arc(x, 4.1, 1.1, 0.52), 0.32, 0.44, pale)
    fill(f, arc(x, 4.28, 0.2, 0.24, 16, 2).slice(0, -1), 0.45, gold)
  }
  for (const x of [5.94, 9.27, 12.55, 18.7, 22.01, 25.25]) {
    const shield = r => [[x - r, 14.22], [x + r, 14.22], [x + r, 13], [x, 12.64], [x - r, 13], [x - r, 14.22]]
    strip(f, shield(0.39), shield(0.49), 0.11, 0.18, shade)
    box(x - 0.51, 14.18, 0.07, x + 0.51, 14.32, 0.18, pale)
  }
  const m = 15.58
  box(m - 1.32, 11.67, 0, m + 1.32, 14.92, 0.26, shade)
  for (const x of [m - 1.16, m + 1.16]) box(x - 0.13, 11.69, 0.23, x + 0.13, 14.88, 0.44, pale)
  for (const y of [11.54, 11.85, 14.82]) box(m - 1.5, y, 0.14, m + 1.5, y + 0.17, 0.54, edge)
  for (const [r, z, color] of [[0.94, 0.31, pale], [0.77, 0.36, shade], [0.59, 0.4, edge], [0.45, 0.44, stone]])
    fill(f, arc(m, 13.39, r, r * 1.39, 24, 2).slice(0, -1), z, color)
  for (const s of [-1, 1]) face([[m + s * 1.62, 14.95, 0.47], [m + s * 0.37, 15.47, 0.47],
    [m + s * 0.23, 15.31, 0.47], [m + s * 1.02, 14.95, 0.47]], pale)
}

function marquee({ box, face }, h) {
  // Dark cap and pale fascia above a stepped, returning lower lip.
  box(9.25, h - 0.32, -0.1, 22.76, h, 3.82, iron)
  box(9.21, h - 0.24, 0.08, 22.8, h - 0.07, 3.87, stone)
  box(9.19, h - 0.29, 0.05, 22.82, h - 0.23, 3.865, gold)
  box(9.23, h - 0.37, 3.72, 22.78, h - 0.28, 3.84, iron)
  // Warm lower edge seen obliquely on the short return as well as the front.
  box(9.235, h - 0.39, 3.74, 22.775, h - 0.365, 3.835, lamp, 9)
  for (const x of [9.23, 22.66]) {
    box(x, h - 0.37, 0.06, x + 0.12, h - 0.285, 3.72, iron)
    box(x + 0.005, h - 0.39, 0.08, x + 0.115, h - 0.365, 3.74, lamp, 9)
  }
  // Fold the warm soffit up between the existing rows of lamps. Keep the
  // measured top unbroken and let the lenses show from the side as well.
  for (let i = 0; i < 9; i++) {
    const x = 9.66 + i * 1.58
    if (i < 8) {
      const fold = (a, b, lo, hi, light) => face([[a, lo, 0], [b, hi, 0],
        [b, hi, 3.74], [a, lo, 3.74]], gold, 0, light)
      fold(x + 0.06, x + 0.26, h - 0.39, h - 0.335, 0.93)
      fold(x + 0.26, x + 1.32, h - 0.335, h - 0.335, 0.77)
      fold(x + 1.32, x + 1.52, h - 0.335, h - 0.39, 0.86)
    }
    box(x - 0.09, h - 0.4, -0.02, x + 0.09, h - 0.3, 3.8, gold)
    for (let j = 0; j < 6; j++) {
      const z = 0.34 + j * 0.61
      const rim = (w, y) => [[x - w, y, z - w], [x + w, y, z - w], [x + w, y, z + w], [x - w, y, z + w]]
      const base = rim(0.083, h - 0.399), lens = rim(0.055, h - 0.468)
      face(lens, lamp, 9)
      for (let k = 0; k < 4; k++) {
        const next = (k + 1) % 4
        face([base[k], base[next], lens[next], lens[k]], lamp, 9)
      }
    }
  }
  for (const x of [9.38, 13.7, 18.02, 22.6]) {
    box(x - 0.1, 7.28, 0, x + 0.1, 7.46, 0.24, iron)
    face([[x - 0.025, 7.4, 0.17], [x + 0.025, 7.4, 0.17], [x + 0.025, h, 3.7], [x - 0.025, h, 3.7]], iron)
    face([[x, 7.375, 0.17], [x, 7.425, 0.17], [x, h + 0.025, 3.7], [x, h - 0.025, 3.7]], iron)
  }
}

// Tangent frame centered on the oblique entrance, independent of the street plane.
function entrance(batch, ring) {
  const [[a, b], [c, d]] = ring, k = 4096 / TILE / Math.hypot(c - a, d - b)
  const point = (x, z) => [a + ((c - a) * x - (d - b) * z) * k, b + ((d - b) * x + (c - a) * z) * k]
  const angle = 0.73, [x, z] = corner(angle)
  const f = rowFrame(batch, point(x, z), point(x + Math.cos(angle), z + Math.sin(angle)), -0.68)
  const { box, face } = f
  // The outer stone jambs cover the cut ends of the curved base. Set the
  // leaves behind the chord instead of putting glass out in front of them.
  box(-1.03, 0, -0.59, 1.03, 2.52, -0.54, iron)
  box(-1.06, -0.43, -0.57, 1.06, 0.085, 0.22, shade)
  box(-1.06, 2.39, -0.56, 1.06, 2.52, 0.15, iron)
  box(-1.1, 2.5, -0.18, 1.1, 4.21, 0.17, iron)
  for (const s of [-1, 1]) {
    const a = s * 0.45
    box(a - 0.435, 0.085, -0.55, a + 0.435, 2.39, -0.49, iron)
    panel(f, a - 0.36, 0.26, a + 0.36, 2.24, -0.48, glass, 9.375)
    box(s * 0.12 - 0.034, 0.93, -0.5, s * 0.12 + 0.034, 1.56, -0.38, gold)
    box(s * 0.99 - 0.09, 0, -0.56, s * 0.99 + 0.09, 2.46, 0.14, shade)
    box(s * 1.215 - 0.155, 0, -0.29, s * 1.215 + 0.155, 4.58, 0.26, pale)
    box(s * 1.21 - 0.2, 4.01, -0.24, s * 1.21 + 0.2, 4.2, 0.35, edge)
    // Narrow warm areas beside the entrance, distinct from the high lamps.
    box(s * 1.21 - 0.105, 1.03, 0.24, s * 1.21 + 0.105, 2.44, 0.31, iron)
    panel(f, s * 1.21 - 0.075, 1.08, s * 1.21 + 0.075, 2.39, 0.32, lamp, 9)
    const light = s * 1.6
    box(light - 0.09, 3.51, -0.36, light + 0.09, 4.02, 0.08, iron)
    box(light - 0.12, 3.63, 0.07, light + 0.12, 3.93, 0.31, lamp, 9)
    for (const y of [3.57, 3.92]) box(light - 0.15, y, 0.03, light + 0.15, y + 0.07, 0.35, iron)
    for (const x of [light - 0.12, light + 0.12]) box(x - 0.017, 3.62, 0.29, x + 0.017, 3.94, 0.33, iron)
    const dx = s * 1.4
    const rake = [[dx, 4.95], [dx, 5.16], [s * 0.35, 5.72], [s * 0.28, 5.51], [dx, 4.95]]
    strip(f, rake, rake, -0.26, 0.32, shade)
    face(rake.slice(0, 4).map(p => [...p, 0.32]), pale)
    box(s * 0.86 - 0.13, 11.81, -0.18, s * 0.86 + 0.13, 14.94, 0.26, pale)
  }
  for (const [y, h, o] of [[4.17, 4.44, 0.39], [4.44, 4.88, 0.26], [4.88, 5.04, 0.39]]) box(-1.47, y, -0.38, 1.47, h, o, pale)
  box(-0.23, 5.05, -0.1, 0.23, 5.73, 0.4, stone)
  box(-0.31, 5.66, -0.1, 0.31, 5.82, 0.46, pale)
  for (const [r, d, color] of [[0.84, 0.16, stone], [0.68, 0.22, edge], [0.54, 0.25, shade], [0.42, 0.28, glass]])
    fill(f, arc(0, 13.34, r, r * 1.42, 24, 2).slice(0, -1), d, color, color===glass?9.375:0)
  box(-0.04, 12.7, 0.26, 0.04, 13.97, 0.31, iron)
  box(-0.42, 13.3, 0.26, 0.42, 13.38, 0.31, iron)
  for (const h of [11.92, 14.81]) box(-1.12, h, -0.2, 1.12, h + 0.18, 0.38, pale)
  // A fabric barrel with a closed front and side hems, open underneath.
  const awning = arc(0, 2.66, 1.19, 0.88)
  strip(f, awning, awning, 0.12, 3.25, blue)
  strip(f, awning, arc(0, 2.66, 1.14, 0.83), 3.25, 3.27, 0x182843)
  fill(f, awning, 3.25, blue)
  box(-1.2, 2.55, 3.18, 1.2, 2.68, 3.26, blue)
  box(-1.21, 2.54, 3.16, 1.21, 2.58, 3.28, gold)
  for (const x of [-1.16, 1.16]) {
    box(x - 0.045, 2.55, 0.21, x + 0.045, 2.67, 3.21, blue)
    box(x - 0.05, 2.54, 0.2, x + 0.05, 2.575, 3.16, gold)
  }
}

export function draw(batch, {ring, fit}) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(f, ring, fit)
  for (const x of fit.arches) portal(f, x)
  facade(f)
  batch.overhang(() => marquee(f, fit.canopy))
  entrance(batch, ring)
}
