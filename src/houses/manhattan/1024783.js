import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { traceryBar } from '../../kit/rake.js'
import { roundel } from '../../kit/roundels.js'

const stone = 0xb7a99c, trim = 0xd5c7b3, shadow = 0x675d58, metal = 0xc0a47f
const bronze = 0x59412d, brass = 0xbf9457, lamp = 0xffcf79, glass = 0x333338

function strap(f, x, y, r, h, z, t, color) {
  traceryBar(f, [x, y], [r, h], t, z, color)
}

function trellis(f, x) {
  for (const t of [x - 0.15, x + 0.15]) f.box(t - 0.022, 4.64, 1.74, t + 0.022, 10.1, 1.92, metal)
  for (let j = 0; j < 11; j++) {
    const y = 4.69 + j * 0.49
    strap(f, x - 0.15, y, x + 0.15, y + 0.49, 1.898, 0.042, metal)
    strap(f, x + 0.15, y, x - 0.15, y + 0.49, 1.904, 0.042, metal)
  }
  for (let i = -2; i <= 2; i++) {
    strap(f, x, 10.22, x + i * 0.09, 10.54 - i * i * 0.031, 1.892, 0.065, brass)
  }
}

function arch(f, l, r) {
  const p = i => [l + (r - l) * i / 20, 9.67 - 0.916 * (i / 10 - 1) ** 2]
  for (let i = 0; i < 20; i++) {
    traceryBar(f, p(i), p(i + 1), 0.074, 1.91, trim, { back: 1.78, shade: shadow })
    if (i < 5 || i >= 15) strap(f, ...p(i < 5 ? i + 1 : i), i < 5 ? l : r, 9.76, 1.884, 0.026, metal)
  }
  for (let i = 0; i < 8; i++) {
    const a = l + (r - l) * i / 8, b = l + (r - l) * (i + 1) / 8
    strap(f, a, 9.77, a, 10.03, 1.89, 0.025, metal)
    if (i % 2 === 0) {
      strap(f, a, 9.77, b, 10.03, 1.89, 0.025, metal)
      strap(f, a, 10.03, b, 9.77, 1.886, 0.025, metal)
    }
  }
}

// The first clear span has a loop at either end and a central oval with radiating stays.
function rail(f, l, r) {
  const mid = (l + r) / 2
  roundel(f, { x: mid, y: 5.39, segments: 20, scaleX: 0.52 }, ring => {
    ring.band(0.521, 1.79, 0.57, 1.79, metal)
  })
  for (const sign of [-1, 1]) {
    const edge = sign < 0 ? l : r
    const loop = i => {
      const angle = i * Math.PI / 10
      return [edge - sign * 0.32 + 0.168 * Math.sin(2 * angle), 5.39 + 0.46 * Math.cos(angle)]
    }
    for (let j = 0; j < 20; j++) traceryBar(f, loop(j), loop(j + 1), 0.031, 1.79, metal)
    for (const [i, y] of [[0, 5.95], [10, 4.82]]) {
      const [x, tip] = loop(i)
      strap(f, x, tip, x, y, 1.79, 0.031, metal)
    }
    for (const offset of [0.07, 0.57]) {
      const x = edge - sign * offset
      strap(f, x, 4.82, x, 5.95, 1.8, 0.035, metal)
    }
    const corner = edge - sign * 0.57
    for (const y of [5.15, 5.61]) strap(f, corner, 5.95, mid + sign * 0.26, y, 1.79, 0.033, metal)
  }
}

function arcade(f) {
  f.box(0, 4.39, 0, 17.93, 4.64, 2.01, shadow)
  f.box(0, 4.61, 0, 17.93, 4.71, 2.06, brass)
  f.box(0, 5.93, 1.754, 17.93, 5.997, 1.83, metal)
  f.box(0, 9.76, 1.77, 17.93, 9.8, 1.93, metal)
  f.box(0, 10.02, 0, 17.93, 10.23, 1.98, metal)
  f.box(0, 10.21, 0, 17.93, 10.3, 2.02, trim)
  const xs = [0.77, 4.03, 7.36, 10.72, 13.91, 17.11]
  for (const x of [0.17, ...xs, 17.74]) trellis(f, x)
  f.box(0, 4.79, 1.754, 17.93, 4.85, 1.83, metal)
  for (let j = 1; j < xs.length; j++) {
    const l = xs[j - 1] + 0.15, r = xs[j] - 0.15
    arch(f, l, r)
    rail(f, l, r)
  }
  // Turn the truss back to the wall between the paired end posts and the stonework.
  for (const end of [0, 17.93]) {
    const inward = end === 0 ? 1 : -1
    const side = { face: (points, color) => f.face(points.map(([z, y, x]) => [end + inward * (1.93 - x), y, z]), color) }
    arch(side, 0, 1.78)
    const x = end === 0 ? 0 : end - 0.12
    f.box(x, 9.76, 0, x + 0.12, 9.8, 1.77, metal)
  }
}

function entrance(f, l, r, count) {
  // The dark door banks sit back between the piers. Keep each transom over its leaf.
  rectReveal(f, l, 0.015, r, 2.54, { to: -0.23, color: shadow, light: [1, 0.86, 0.57, 0.72] })
  panel(f, l, 0.015, r, 2.54, -0.23, bronze)
  for (let j = 0; j < count; j++) {
    const a = l + j * (r - l) / count, b = a + (r - l) / count, x = (a + b) / 2
    panel(f, a + 0.048, 0.073, b - 0.048, 2.21, -0.196, 0x89552f)
    panel(f, a + 0.1, 1.18, b - 0.1, 2.11, -0.17, glass, 9.375)
    panel(f, a + 0.025, 2.276, b - 0.025, 2.482, -0.19, 0xdea45e, 9.25)
    sashFrame(f, a + 0.01, 0.015, b - 0.01, 2.54, {
      stiles: [0.043, -0.23, -0.124, bronze], rails: [0.058, -0.23, -0.13, bronze],
      inset: 0.043, at: [0.015, 1.122, 2.11, 2.482],
    })
    for (let n = 0; n < 6; n++) panel(f, a + 0.09, 0.21 + n * 0.137, b - 0.09, 0.28 + n * 0.137, -0.17, bronze)
    f.box(a + 0.06, 1.01, -0.196, b - 0.06, 1.06, -0.106, brass)
    f.face([[x, 1.29, -0.15], [x + 0.142, 1.65, -0.15], [x, 2.03, -0.15], [x - 0.142, 1.65, -0.15]], brass)
  }
}

function canopy(f) {
  // Limit projection to 2.38 m to clear the generated lamp pole at x 2.69, z 2.59.
  // One continuous fascia: the light rows turn the corner on the near end.
  f.box(1.12, 3.08, 0, 17.58, 4.74, 2.26, bronze)
  panel(f, 1.19, 3.51, 17.51, 4.62, 2.28, 0xd8c9ae)
  for (const y of [3.29, 4.68]) {
    f.box(1.07, y, 0, 17.63, y + 0.15, 2.36, brass)
    for (let i = 0; i < 115; i++) {
      const x = 1.1 + i * 0.144
      panel(f, x, y + 0.023, x + 0.08, y + 0.112, 2.375, lamp, 9)
    }
    for (const x of [1.055, 17.645]) {
      for (let j = 0; j < 16; j++) {
        const z = 0.06 + j * 0.144
        f.face([[x, y + 0.023, z], [x, y + 0.023, z + 0.08],
          [x, y + 0.112, z + 0.08], [x, y + 0.112, z]], lamp, 9)
      }
    }
  }
  // The lower lights run under the canopy, not across the bronze face.
  for (const z of [0.28, 1.9]) {
    f.box(1.17, 3.055, z - 0.03, 17.53, 3.09, z + 0.11, brass)
    for (let i = 0; i < 113; i++) {
      const x = 1.24 + i * 0.144
      f.face([[x, 3.043, z], [x + 0.08, 3.043, z],
        [x + 0.08, 3.043, z + 0.08], [x, 3.043, z + 0.08]], lamp, 9)
    }
  }
}

function opening(f, a, y, b, h, vent = 0) {
  rectReveal(f, a, y, b, h, { to: -0.21, color: shadow, light: [1, 0.91, 0.65, 0.8] })
  panel(f, a, y, b, h, -0.21, glass, 9.375)
  sashFrame(f, a, y, b, h, {
    stiles: [0.056, -0.18, bronze], rails: [0.058, -0.18, bronze],
    inset: 0.056, at: [y, (y + h) / 2, h - 0.058],
  })
  f.box(a - 0.03, y - 0.072, 0, b + 0.03, y, 0.106, trim)
  if (vent) {
    const x = (a + b) / 2, left = x - vent / 2, right = x + vent / 2
    f.box(left, y, -0.18, right, y + 0.4, 0.29, trim)
    panel(f, left + 0.052, y + 0.048, right - 0.052, y + 0.35, 0.302, shadow)
    for (const side of [left - 0.01, right + 0.01]) {
      f.face([[side, y + 0.06, 0.04], [side, y + 0.06, 0.19],
        [side, y + 0.34, 0.19], [side, y + 0.34, 0.04]], glass)
    }
  }
}

function wall(f) {
  const w = f.length, end = 17.93, sheltered = 0x8c7b6e
  function stonework(l, y, r, h, color = stone) {
    panel(f, l, y, r, h, 0, color)
    for (let j = Math.max(1, Math.ceil(y / 0.39)); j <= 36 && j * 0.39 + 0.024 <= h; j++) {
      panel(f, l, j * 0.39, r, j * 0.39 + 0.024, 0.012, color === stone ? 0xaa9c8f : 0x806f63)
    }
  }
  // Cut each course and the wall itself at the jambs. Last field: visible box width.
  function row(l, y, r, h, bays, color) {
    for (const [x, width, vent] of bays) {
      const a = x - width / 2, b = x + width / 2
      stonework(l, y, a, h, color)
      opening(f, a, y, b, h, vent)
      l = b
    }
    stonework(l, y, r, h, color)
  }
  stonework(0, -0.72, w, 0.015)
  let left = 0
  for (const [l, r, count] of [[2.06, 5.07, 4], [5.98, 10.67, 6]]) {
    stonework(left, 0.015, l, 2.54)
    panel(f, left, 0, l, 0.514, 0.026, shadow)
    entrance(f, l, r, count)
    left = r
  }
  stonework(left, 0.015, w, 2.54)
  panel(f, left, 0, w, 0.514, 0.026, shadow)
  stonework(0, 2.54, w, 4.08)
  stonework(0, 4.08, end, 4.64)
  stonework(0, 4.64, end, 5.54, sheltered)
  row(0, 5.54, end, 7.44, [[2.5, 0.87], [4.2, 0.87], [7.62, 3.16],
    [11.89, 0.87], [14.6, 0.87], [16.74, 1.32]], sheltered)
  stonework(0, 7.44, end, 8.94, sheltered)
  row(0, 8.94, end, 9.99, [[2.31, 0.91, 0.47], [4.95, 0.91], [14.61, 0.91, 0.47], [17.12, 0.91]], sheltered)
  stonework(0, 9.99, end, 10.1, sheltered)
  stonework(0, 10.1, end, 14.61)

  const wing = [[22.97, 0.84, 0.56], [26.41, 0.84, 0.56]]
  row(end, 4.08, w, 5.7, wing)
  stonework(end, 5.7, w, 7.07)
  row(end, 7.07, w, 8.48, wing)
  stonework(end, 8.48, w, 10.09)
  row(end, 10.09, w, 11.54, wing)
  stonework(end, 11.54, w, 14.61)
}

function street(f) {
  const w = f.length
  wall(f)
  for (const [y, h, z, color] of [[13.7, 13.84, 0.16, shadow], [13.84, 14.34, 0.12, 0x837772],
    [14.34, 14.55, 0.36, shadow], [14.55, 14.7, 0.58, trim]]) f.box(0, y, -0.25, w, h, z, color)
  for (const x of [1.06, 5.52, 11.25, 13.34, 15.66, 18.51, 25.12]) {
    const w = x === 5.52 || x === 11.25 ? 0.48 : 0.94
    f.box(x - w / 2, 0.68, 0, x + w / 2, 2.36, 0.11, bronze)
    panel(f, x - w / 2 + 0.039, 0.74, x + w / 2 - 0.039, 2.3, 0.129, 0x967c5c)
  }
  for (const [l, r] of [[19.64, 23.56], [26.81, 28.4]]) {
    panel(f, l, 0, r, 2.61, 0.064, bronze)
    for (let x = l + 0.08; x + 0.65 < r; x += 0.77) panel(f, x, 0.14, x + 0.65, 2.5, 0.08, 0x755c49)
  }
  panel(f, 18.21, 3.04, w, 3.79, 0.08, shadow)
  f.box(18.21, 3.77, 0, w, 3.91, 0.32, metal)
}

function roofs(f) {
  const w = f.length, end = 26.946, cut = 19.76, step = 4.33
  // The far edge of the mapped parallelogram is offset by 0.281 m.
  const point = (x, d, y) => [x - 0.28069 * d / end, y, -d]
  const strip = (x, r, d, t, y, h = y) => f.face([point(x, d, y), point(r, d, y), point(r, t, h), point(x, t, h)], 0x797675, 5)
  function wall(x, d, r, t, y, h, base, color) {
    f.face([point(x, d, base), point(r, t, base), point(r, t, h), point(x, d, y)], color)
  }
  // Lower roof: held-out spatial cells constrain the central ridge and the fall to the left.
  function low(x, d) {
    const across = Math.max(0, 11.39 - x)
    return 15.794 - 0.2604 * across - Math.abs(d - 15.307) * (0.12659 - 0.01218 * across)
  }
  const grid = [0, 2.85, 5.7, 8.55, 11.39, cut]
  const depths = [0, 2.165, step, 7.07, 9.82, 12.56, 15.307, 18.22, 21.13, 24.04, end]
  for (let i = 1; i < depths.length; i++) {
    const d = depths[i - 1], t = depths[i]
    wall(0, d, 0, t, low(0, d), low(0, t), -0.72, stone)
    for (let j = 1; j < grid.length; j++) {
      const a = grid[j - 1], b = grid[j]
      const p = (u, v) => point(u, v, low(u, v))
      f.face([p(a, d), p(b, d), p(b, t), p(a, t)], 0x928579, 5)
      if (t === end) wall(a, t, b, t, low(a, t), low(b, t), -0.72, stone)
    }
  }
  // Central flat patch, then a higher setback on the street-right part of the lot.
  f.box(9.04, 11.7, -step, 14.94, 15.1, -0.18, 0xa5988b)
  strip(cut, w, 0, step, 15.52)
  strip(cut, w, step, end, 19.52)
  wall(cut, 0, w, 0, 16.1, 16.1, 14.61, stone)
  wall(cut, 0, cut, step, 15.52, 15.52, 12.1, stone)
  wall(w, 0, w, step, 15.52, 15.52, -0.72, stone)
  wall(cut, step, w, step, 19.52, 19.52, 15.52, 0xa99b90)
  wall(cut, step, cut, end, 19.52, 19.52, 12.1, 0x8d7466)
  wall(w, step, w, end, 19.52, 19.52, -0.72, stone)
  wall(cut, end, w, end, 19.52, 19.52, -0.72, stone)
  f.box(cut - 0.04, 19.52, -4.63, w - 0.06, 20.34, -4.34, shadow)
  f.box(19.66, 19.52, -21.18, 19.88, 20.34, -4.63, shadow)
  f.box(12.4, 15.1, -16.27, 14.72, 18.04, -13.99, shadow)
  for (const d of [10.98, 15.23]) f.box(22.77, 19.52, -d - 3.55, 26.41, 22.07, -d, shadow)
}

export function draw(m, { ring: [a, b] }) {
  const f = rowFrame(m, a, b, -0.68)
  roofs(f)
  street(f)
  m.overhang(() => {
    arcade(f)
    canopy(f)
  })
}
