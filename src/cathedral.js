import { Batch } from './tiles.js'

// West front of St John the Divine at W112th. Plan relative to the portal axis of
// the bundled OSM footprint 36248333. Heights/arrangement after NYC LPC LP-2585;
// ornament, colors and smaller dimensions are illustrative.
const sides = [-1, 1]
const stone = 0xb5a18b,
  trim = 0xe1ceb1,
  ash = 0xccbaa3,
  recess = 0x665749,
  shadow = 0x3e3531
const lead = 0x21242b,
  bronze = 0x514939,
  slate = 0x656664
const c = Math.cos(0.507),
  s = Math.sin(0.507)

// u runs south along Amsterdam; v projects west towards the steps. A rotation
// about the local up axis lets us reuse the same stonework on the nave sides.
function frame(m, x = 0, z = 0, turn = 0) {
  const a = Math.cos(turn),
    b = Math.sin(turn)
  function face(points, color, light = 1, kind = 0) {
    const ids = points.map(([u, y, v]) => {
      const X = x + a * u + b * v,
        Z = z - b * u + a * v
      return m.vertex(3484.3 - s * X - c * Z, y - 0.68, -10040.35 + c * X - s * Z, color, light, kind)
    })
    if (ids.length === 4) m.quad(...ids)
    else m.indices.push(...ids)
  }
  function panel(x, v, w, y, h, color, light, kind) {
    const l = x - w / 2,
      r = x + w / 2
    face(
      [
        [l, y, v],
        [r, y, v],
        [r, h, v],
        [l, h, v],
      ],
      color,
      light,
      kind,
    )
  }
  function box(x, v, w, d, y, h, color) {
    const l = x - w / 2,
      r = x + w / 2,
      p = v - d / 2,
      q = v + d / 2
    panel(x, p, w, y, h, color, 0.8)
    panel(x, q, w, y, h, color, 0.94)
    face(
      [
        [l, y, p],
        [l, h, p],
        [l, h, q],
        [l, y, q],
      ],
      color,
      0.72,
    )
    face(
      [
        [r, y, p],
        [r, h, p],
        [r, h, q],
        [r, y, q],
      ],
      color,
      0.86,
    )
    face(
      [
        [l, h, p],
        [l, h, q],
        [r, h, q],
        [r, h, p],
      ],
      color,
      1.08,
    )
  }
  function point(x, v, y, r, h, color) {
    for (const t of sides) {
      face(
        [
          [x - r, y, v + t * r],
          [x + r, y, v + t * r],
          [x, h, v],
        ],
        color,
        t > 0 ? 0.96 : 0.75,
      )
      face(
        [
          [x + t * r, y, v - r],
          [x + t * r, y, v + r],
          [x, h, v],
        ],
        color,
        t > 0 ? 0.85 : 0.68,
      )
    }
  }
  function spire(x, v, y, r) {
    box(x, v, 2 * r, 2 * r, y, y + 2.5 * r, ash)
    box(x, v, 2.4 * r, 2.4 * r, y + 2.5 * r, y + 2.9 * r, recess)
    point(x, v, y + 2.9 * r, 1.16 * r, y + 10 * r, shadow)
    for (let j = 0; j < 5; j++) {
      const t = y + (3.4 + j * 1.25) * r
      point(x, v, t, r * (1.32 - j * 0.22), t + 1.2 * r, recess)
    }
  }
  // Each row of an archivolt has a radius, depth, stone tint and light factor.
  // Vary depth across the molding, not just along the face, for deep reveals.
  function arch(x, v, y, spring, rows, steps = 4) {
    for (const sign of sides) {
      const arc = (i, [r, d]) => {
        if (i < 0) return [x + sign * r, y, v + d]
        const t = (i * Math.PI) / (3 * steps)
        return [x + sign * r * (2 * Math.cos(t) - 1), spring + 1.48 * r * Math.sin(t), v + d]
      }
      for (let k = 1; k < rows.length; k++) {
        const lo = rows[k - 1],
          hi = rows[k]
        for (let i = y === spring ? 0 : -1; i < steps; i++) {
          face(
            [arc(i, lo), arc(i, hi), arc(i + 1, hi), arc(i + 1, lo)],
            hi[2],
            (hi[3] ?? 1) * (i % 2 === 0 ? 0.92 : 1),
          )
        }
      }
    }
  }
  function lancet(x, v, y, h, r, color = lead, steps = 2) {
    const spring = h - r * 1.282
    panel(x, v, 2 * r, y, spring, color)
    for (const side of sides) {
      const p = (i) => {
        const t = (i * Math.PI) / (3 * steps)
        return [x + side * r * (2 * Math.cos(t) - 1), spring + r * 1.48 * Math.sin(t), v]
      }
      for (let i = 0; i < steps; i++) face([[x, spring, v], p(i), p(i + 1)], color)
    }
    const rows = [
      [r, 0],
      [r * 1.08, 0.12, trim],
    ]
    if (r > 1) rows.push([r * 1.2, -0.1, recess])
    arch(x, v, y, spring, rows, steps)
  }
  function roundel(x, v, y, r, n = 16, color = lead) {
    const p = (i, r, d) => [
      x + r * Math.cos((i * 2 * Math.PI) / n),
      y + r * Math.sin((i * 2 * Math.PI) / n),
      v + d,
    ]
    for (let i = 0; i < n; i++) {
      face([[x, y, v], p(i, r, 0), p(i + 1, r, 0)], color)
      face(
        [p(i, r, 0), p(i + 1, r, 0), p(i + 1, r * 1.12, 0.09), p(i, r * 1.12, 0.09)],
        trim,
        i % 2 ? 0.95 : 0.84,
      )
    }
  }
  function rose(x, v, y, r, n) {
    roundel(x, v, y, r, 4 * n)
    // Petal-shaped tracery with contrasting inner lights and foiled outer rim.
    for (let i = 0; i < n; i++) {
      const t = (i * 2 * Math.PI) / n
      function p(u, w, d) {
        return [
          x + r * (u * Math.cos(t) - w * Math.sin(t)),
          y + r * (w * Math.cos(t) + u * Math.sin(t)),
          v + d,
        ]
      }
      const w = 1.58 / n
      for (const sign of sides) {
        const edge = (j) => p(0.13 + (0.72 * j) / 6, sign * w * Math.sin((Math.PI * j) / 6), 0.15)
        for (let j = 0; j < 6; j++) {
          const inside = (j) => {
            const q = (j + 0.3) / 6.6
            return p(0.16 + 0.65 * q, sign * w * 0.83 * Math.sin((Math.PI * j) / 6), 0.15)
          }
          face([edge(j), edge(j + 1), inside(j + 1), inside(j)], trim)
          face([inside(j), inside(j + 1), p(0.49, 0, 0.15)], i % 3 === 0 ? 0x92424c : 0x365985, 1, 9)
        }
      }
      const [X, Y] = p(0.858, 0, 0)
      roundel(X, v + 0.19, Y, r * 0.104, 8, i % 2 ? 0xb78951 : 0x516786)
      if (r < 2) continue
      const [A, B] = p(0.72 * Math.cos(Math.PI / n), 0.72 * Math.sin(Math.PI / n), 0)
      roundel(A, v + 0.21, B, r * 0.105, 8, 0x684151)
    }
    roundel(x, v + 0.26, y, r * 0.16, 2 * n, 0x926f47)
  }
  return { face, panel, box, point, spire, arch, lancet, roundel, rose }
}

const landing = 3.24
function portal({ panel, face, arch, box, lancet, rose, roundel, point }, x, r) {
  const center = x === 0,
    spring = landing + 0.96 * r,
    depth = 3.1
  // Deeply splayed archivolts surrounding the tympanum.
  const rows = [[0.56 * r, 0.16]]
  for (let i = 0; i < 5; i++) {
    const q = 0.56 + i * 0.088,
      d = 0.16 + i * 0.54
    rows.push(
      [(q + 0.02) * r, d + 0.29, shadow],
      [(q + 0.046) * r, d + 0.54, ash],
      [(q + 0.072) * r, d + 0.48, trim],
      [(q + 0.088) * r, d + 0.54, stone, 0.79],
    )
  }
  rows.push([r * 1.035, depth, trim], [r * 1.07, 0.01, recess])
  const divisions = center ? 8 : 5
  arch(x, 0, landing, spring, rows, divisions)
  lancet(x, 0.08, landing, spring + 0.748 * r, 0.58 * r, recess)
  for (const t of sides) {
    const u = x + t * r * 0.267
    lancet(u, 0.19, landing, spring + 0.27 * r, 0.235 * r, shadow, 5)
    // Fifteen small cast relief panels per leaf on the great bronze doors.
    panel(u, 0.23, r * 0.47, landing, spring - 0.25, lead)
    for (const side of sides) {
      const X = u + side * r * 0.113
      panel(X, 0.25, r * 0.216, landing + 0.08, spring - 0.36, bronze)
      for (let i = center ? -1 : 0; i <= (center ? 1 : 0); i++)
        for (let j = 0; j < 5; j++) {
          const Y = landing + 0.17 + (j * (spring - landing - 0.6)) / 5
          const U = X + i * r * 0.068
          panel(U, 0.28, (center ? 0.06 : 0.18) * r, Y, Y + 0.14 * r, lead)
          panel(
            U,
            0.31,
            (center ? 0.048 : 0.145) * r,
            Y + 0.06,
            Y + 0.13 * r,
            (j + i) % 2 ? 0x615740 : 0x524f42,
          )
        }
      box(X - side * r * 0.085, 0.34, 0.052, 0.11, landing + 1, landing + 1.52, 0xd6a74f)
    }
    box(u, 0.26, 0.5 * r, 0.22, spring - 0.23, spring, ash)
    for (let i = 0; i < 5; i++) {
      const col = x + t * r * (0.605 + i * 0.088),
        v = 0.7 + i * 0.54
      box(col, v, 0.18, 0.19, landing, spring, ash)
      box(col, v, 0.33, 0.29, spring - 0.28, spring + 0.05, trim)
      box(col, v, 0.36, 0.35, landing, landing + 0.95, stone)
      box(col, v, 0.43, 0.41, landing + 0.95, landing + 1.16, trim)
      // Slender niches and abstract faceted figures underneath their canopies.
      if (center) {
        box(col, v + 0.15, 0.27, 0.32, landing + 1.3, landing + 3.84, i % 2 ? ash : trim)
        point(col, v + 0.15, landing + 3.84, 0.19, landing + 4.13, trim)
        box(col, v + 0.15, 0.23, 0.26, landing + 4.09, landing + 4.5, ash)
        point(col, v + 0.15, landing + 4.48, 0.26, landing + 5.5, stone)
      }
    }
  }
  box(x, 0.32, 0.067 * r, 0.52, landing, spring + 0.16 * r, trim)
  for (let j = 1; j <= 6; j++)
    box(x, 0.34, 0.085 * r, 0.56, landing + j * r * 0.145, landing + j * r * 0.145 + 0.09, stone)
  if (center) rose(x, 0.52, spring + 0.405 * r, r * 0.272, 7)
  else roundel(x, 0.52, spring + 0.405 * r, r * 0.22, 12, shadow)
  // Fill the spandrels above the arch, closing back to the wall at the rake.
  const peak = spring + 2.58 * r
  for (const t of sides) {
    const p = (i) => {
      const a = (i * Math.PI) / (3 * divisions)
      return [x + t * r * 1.035 * (2 * Math.cos(a) - 1), spring + r * 1.035 * 1.48 * Math.sin(a), depth]
    }
    const top = [x, peak, depth],
      side = [x + t * r * 1.035, spring, depth]
    for (let i = 0; i < divisions; i++) face([p(i), p(i + 1), top], ash)
    face([top, side, [side[0], side[1], 0], [x, peak, 0]], stone, 0.75)
    face([top, side, [x + t * r * 1.12, spring, depth + 0.14], [x, peak + 0.7, depth + 0.14]], shadow)
    for (let j = 1; j <= 10; j++) {
      const u = x + (t * r * 1.1 * j) / 11,
        h = peak + 0.6 - ((peak + 0.6 - spring) * j) / 11
      point(u, depth + 0.14, h - 0.2, 0.21, h + 0.43, recess)
    }
  }
  roundel(x, depth + 0.04, spring + 1.78 * r, 0.205 * r, 14, recess)
  if (center)
    for (let i = 0; i < 7; i++)
      roundel(
        x + Math.sin((i * Math.PI * 2) / 7) * 0.134 * r,
        depth + 0.16,
        spring + (1.78 + 0.134 * Math.cos((i * Math.PI * 2) / 7)) * r,
        0.053 * r,
        6,
        shadow,
      )
  box(x, depth, 0.26, 0.34, peak - 0.15, peak + 1.82, recess)
  box(x, depth, 0.95, 0.3, peak + 1.09, peak + 1.34, recess)
}

function front(f) {
  const { box, face, arch, lancet, panel, rose, roundel, spire } = f
  box(0, -7.5, 60, 15, -1, 47.6, ash)
  box(0, -7.5, 60.8, 15.8, 47.6, 48.1, recess)
  box(0, -7.5, 61.2, 16, 48.1, 48.55, trim)
  box(0, 0.25, 59, 0.6, 25.5, 25.95, recess)
  box(0, 0.31, 59, 0.72, 25.95, 26.25, trim)
  box(0, 0.15, 59, 0.43, 20, 20.56, stone)
  for (let i = -14; i <= 14; i++) {
    const u = i * 2
    if (Math.abs(i) <= 2) continue
    lancet(u, 0.17, 20.56, 25.1, 0.79, recess)
    roundel(u, 0.32, 23.93, 0.39, 6, shadow)
    box(u - 1, 0.28, 0.21, 0.49, 20.56, 23.91, trim)
  }
  arch(
    0,
    0.05,
    27,
    35,
    [
      [6.7, 0],
      [6.85, 0.31, shadow],
      [7.25, 0.6, trim],
      [7.39, 0.72, recess],
      [7.61, 0.48, ash],
      [7.8, 0.18, shadow],
    ],
    9,
  )
  roundel(0, 0.08, 34.4, 6.56, 48, shadow)
  rose(0, 0.26, 34.4, 6.1, 12)
  for (const sign of sides) {
    const x = sign * 12
    lancet(x, 0.19, landing, 12.7, 2.52, shadow, 5)
    arch(
      x,
      0.29,
      landing,
      9.5,
      [
        [2, 0],
        [2.11, 0.85, stone],
        [2.22, 1.26, trim],
        [2.43, 1.44, recess],
        [2.65, 2, ash],
        [2.78, 0.02, shadow],
      ],
      6,
    )
    panel(x, 0.28, 3.15, landing, 8.65, bronze)
    for (const t of sides) {
      panel(x + 0.78 * t, 0.34, 1.48, landing + 0.08, 8.56, 0x442f27)
      box(x + 0.21 * t, 0.43, 0.075, 0.24, 4.48, 4.96, 0xe7be7e)
    }
    box(x, 1, 6.4, 2.1, 13.5, 14.03, recess)
    box(x, 1, 6.6, 2.23, 14.03, 14.35, trim)
    lancet(x, 0.16, 26.6, 41.85, 2.73, shadow, 6)
    for (const t of sides) lancet(x + t * 1.02, 0.33, 26.8, 35.76, 0.9, lead)
    roundel(x, 0.34, 37.25, 1.92, 16)
    for (let i = 0; i < 8; i++)
      roundel(
        x + 1.27 * Math.cos((i * Math.PI) / 4),
        0.51,
        37.25 + 1.27 * Math.sin((i * Math.PI) / 4),
        0.57,
        8,
        0x484350,
      )
    roundel(x, 0.21, 44.84, 1.22, 12, recess)
    const tower = sign * 22.38
    // Blind lancets, with small slit windows in the unfinished stone bays.
    for (const t of sides) {
      const u = tower + t * 1.92
      lancet(u, 0.13, 26.43, 40.5, 1.65, stone, 5)
      for (const k of sides) lancet(u + k * 0.83, 0.29, 27, 36.9, 0.66, ash)
      lancet(u + t * 0.81, 0.51, 32, 35.47, 0.235, lead)
      roundel(u, 0.32, 38, 1.01, 12, ash)
      for (const k of sides) lancet(u + 0.52 * k, 0.17, 42.19, 46.34, 0.406, sign === 1 ? lead : stone)
    }
    box(tower, 0.2, 11, 0.73, 41.43, 41.9, stone)
    box(tower, -7.6, 14.1, 14.3, 48.52, sign === 1 ? 61.7 : 49.5, sign === 1 ? ash : slate)
    if (sign === 1) {
      for (const t of sides) {
        const u = tower + 1.91 * t
        lancet(u, -0.3, 49.2, 58.89, 1.48, recess, 5)
        for (const k of sides) lancet(u + 0.64 * k, -0.17, 49.68, 56.73, 0.56)
        roundel(u, -0.08, 57.04, 0.49, 8, shadow)
      }
      box(tower, -7.5, 14.5, 14.8, 61.69, 62.12, recess)
    }
    for (const t of sides)
      for (const v of [-1.7, -12.9]) {
        const u = tower + 5.75 * t
        const h = sign === 1 ? 69 : 53.8
        box(u, v, 2.65, 3.67, 46.87, h - 0.41, stone)
        box(u, v, 2.88, 3.86, h - 2, h - 1.68, trim)
        box(u, v, 1.49, 3.94, 47.02, h, ash)
        if (sign === 1) box(u - t * 1.6, v, 1.45, 2.4, 60.8, 67, ash)
      }
    for (const col of [8.2, 16.32, 28.72]) {
      const u = col * sign,
        tall = col !== 8.2
      box(u, 1.54, 2.18, 3.65, -1, 21.32, ash)
      box(u, 1.1, 1.94, 2.57, 21.32, tall ? 48.6 : 47.5, stone)
      box(u, 0.41, 2.65, 1.12, 4.2, 47.55, stone)
      for (const y of [5.82, 9.2, 14.23, 20.84, 26.43, 35.87, 41.45, 47.24]) {
        const v = y < 21 ? 1.62 : 1.18
        box(u, v, 2.48, 2 * v + 0.22, y, y + 0.25, recess)
        box(u, v, 2.6, 2 * v + 0.32, y + 0.25, y + 0.45, trim)
      }
      spire(u, 2.92, 21.27, 0.79)
      lancet(u, 2.55, 27.23, 32.89, 0.6, ash)
    }
    portal(f, tower, 4.41)
  }
  portal(f, 0, 6.78)
  face(
    [
      [-9, 48.55, 0],
      [9, 48.55, 0],
      [0, 60.4, 0],
    ],
    stone,
  )
  for (const t of sides) {
    face(
      [
        [t * 9, 48.55, 0],
        [0, 60.4, 0],
        [0, 60.4, -2],
        [t * 9, 48.55, -2],
      ],
      trim,
    )
    lancet(t * 1.64, 0.17, 49.4, 52.88, 0.38)
  }
  face(
    [
      [-9, 48.55, -2],
      [9, 48.55, -2],
      [0, 60.4, -2],
    ],
    stone,
  )
  roundel(0, 0.21, 55.33, 1.14, 12, recess)
  box(0, 0.37, 0.22, 0.23, 54.52, 56.27, trim)
  box(0, 0.36, 1.22, 0.19, 55.4, 55.67, trim)
}

function steps({ box, face }) {
  box(0, 13.7, 60, 12, -1, 0.04, stone)
  box(0, 3.18, 60, 6.4, -1, landing, ash)
  for (let i = 0; i < 18; i++) {
    const h = landing - i * 0.18,
      v = 6.59 + i * 0.42
    box(0, v, 59.8, 0.42, -1, h, i % 2 ? stone : 0xbba992)
  }
  for (const t of sides) {
    const u = t * 8.15
    // Slender lamps on square plinths just below the central landing.
    box(u, 6, 0.87, 0.75, landing, 4.08, recess)
    box(u, 6, 0.16, 0.16, 4.08, 9.71, lead)
    box(u, 6, 0.62, 0.63, 9.52, 9.74, lead)
    box(u, 6, 0.74, 0.75, 10.51, 10.72, lead)
    for (const k of sides) {
      const p = (s, d, h) => [u + s * 0.24, h, 6 + d * 0.24]
      face([p(k, 1, 9.74), p(k, -1, 9.74), p(k, -1, 10.51), p(k, 1, 10.51)], 0xffdea0, 1, 9)
      face([p(1, k, 9.74), p(-1, k, 9.74), p(-1, k, 10.51), p(1, k, 10.51)], 0xffdea0, 1, 9)
    }
  }
}

function nave(m, { box, face }) {
  box(-2, -49.5, 43, 70, -1, 24, stone)
  box(-2, -49.4, 19, 70, -1, 44, ash)
  for (const t of sides) {
    const side = frame(m, -2, -49.5, (t * Math.PI) / 2)
    side.box(0, 21.5, 70, 0.8, 23.7, 24.42, trim)
    side.box(0, 9.5, 70, 0.96, 43.3, 44.2, recess)
    side.box(0, 21.55, 69.6, 0.42, 5, 5.44, ash)
    for (const [lo, hi, w, d] of [
      [24.42, 28, 21.8, 9.5],
      [44.2, 54, 9.92, 0],
    ]) {
      if (lo === 24.42)
        for (const u of [-35, 35])
          side.face(
            [
              [u, lo, w],
              [u, lo, d],
              [u, hi, d],
            ],
            stone,
          )
      const roof = (u, v, h) => [u, h, v]
      for (let j = 0; j < 40; j++) {
        const a = -35 + j * 1.75,
          b = a + 1.75
        side.face(
          [roof(a, w, lo), roof(b, w, lo), roof(b, d, hi), roof(a, d, hi)],
          slate,
          (t === 1 ? 0.97 : 0.77) + (j % 3) * 0.025,
        )
      }
    }
    for (let i = 0; i <= 8; i++) {
      const x = (i - 4) * 8.6,
        r = i % 2 ? 0.72 : 1.04
      side.box(x, 21.7, r * 2, 3.6, -1, 26.7, ash)
      side.box(x, 22.1, r * 2.31, 3.4, 21.5, 22, recess)
      side.box(x, 9.7, 1.32, 1.75, 27, 44.62, stone)
      side.spire(x, 22.1, 26.6, r)
      // Sloping bridge from outer pier to clerestory.
      const width = r * 0.86
      for (const k of sides) {
        const u = x + width * k
        side.face(
          [
            [u, 23, 22],
            [u, 26, 22],
            [u, 37, 9.5],
            [u, 32, 9.5],
          ],
          stone,
          0.87,
        )
      }
      side.face(
        [
          [x - width, 26, 22],
          [x + width, 26, 22],
          [x + width, 37, 9.5],
          [x - width, 37, 9.5],
        ],
        trim,
      )
      side.face(
        [
          [x - width, 23, 22],
          [x + width, 23, 22],
          [x + width, 32, 9.5],
          [x - width, 32, 9.5],
        ],
        recess,
      )
      if (i === 8) continue
      const u = x + 4.3
      for (const [v, y, h] of [
        [21.5, 6, 22.56],
        [9.5, 28.43, 42.7],
      ]) {
        side.lancet(u, v + 0.17, y, h, 2.43, recess, 3)
        for (const k of sides) side.lancet(u + k * 1.05, v + 0.31, y + 0.21, h - 4.95, 0.85, lead)
        side.roundel(u, v + 0.44, h - 3.24, 1.61, 8, 0x39404c)
        for (const k of sides) side.panel(u + k * 1.05, v + 0.47, 0.085, y + 0.42, h - 6, stone)
      }
    }
    for (const k of sides) side.lancet(k * 3.14 - t * 42, 30 + 2 * t + 0.18, 12, 29, 2.21, shadow)
  }
  for (const v of [-14.5, -84.5])
    face(
      [
        [-11.92, 44, v],
        [7.92, 44, v],
        [-2, 54, v],
      ],
      ash,
    )
}

// An unfinished north arm, the broad, shallow crossing dome, and radiating
// chapels on the east end. Leave the separate south-side buildings intact.
function eastEnd(m, { box, face, point }) {
  box(-2, -102.9, 36, 39, -1, 42.5, ash)
  box(-2, -102.9, 36.8, 39.8, 41.8, 43, stone)
  box(-2, -102.9, 33, 33.4, 43, 47.5, 0xa8765a)
  box(-32.4, -83.8, 25.2, 9, -1, 15, 0xa8765a)
  box(-32.4, -121, 25.2, 5.1, -1, 15.2, 0xb18264)
  box(-40.9, -103.4, 8, 31, -1, 12, stone)
  for (const t of sides) {
    const wall = frame(m, -2, -102.9, (t * Math.PI) / 2)
    for (let i = -2; i <= 2; i++) {
      wall.lancet(i * 6.4, 18.19, 19, 38.75, 2.39, shadow)
      wall.box(i * 6.4 + 2.94, 18.2, 1.1, 1.45, 0, 41.8, stone)
    }
  }
  const tau = Math.PI * 2
  for (let i = 0; i < 24; i++) {
    const p = (j, h, r) => [-2 + Math.cos((j * tau) / 24) * r, h, -102.9 + Math.sin((j * tau) / 24) * r]
    for (const [h, r, H, R] of [
      [47.5, 16, 51, 13.2],
      [51, 13.2, 53, 8],
    ]) {
      face([p(i, h, r), p(i + 1, h, r), p(i + 1, H, R), p(i, H, R)], 0x878176, i % 2 ? 0.92 : 1)
    }
    face([p(i, 53, 8), p(i + 1, 53, 8), p(i, 54, 0)], slate)
  }
  box(-2, -134, 47, 25, -1, 23.8, stone)
  box(-2, -133, 27.5, 24.5, -1, 40.5, ash)
  point(-2, -133, 40.5, 13.8, 49, slate)
  for (let i = -3; i <= 3; i++) {
    const turn = Math.PI - (i * Math.PI) / 8
    const chapel = frame(m, -2, -144, turn)
    chapel.box(0, 25.7, 10.63, 12.56, -1, 16.4 + Math.abs(i) * 0.2, ash)
    chapel.point(0, 25.7, 16.4 + Math.abs(i) * 0.2, 6.32, 24, slate)
    chapel.box(0, 15, 8.6, 12, -1, 22.7 + i * 0.04, stone)
    chapel.box(0, 7, 5.59, 12, -1, 37.9 + i * 0.04, ash)
    chapel.point(0, 7, 37.9 + i * 0.04, 5.96, 44.9, slate)
    for (let j = -1; j <= 1; j++) chapel.lancet(j * 2.73, 32.19, 5, 14.6, 0.96)
    chapel.lancet(0, 13.19, 25, 36, 1.81)
  }
}

export function cathedral() {
  const m = new Batch()
  const west = frame(m)
  front(west)
  nave(m, west)
  eastEnd(m, west)
  steps(west)
  return m.pack()
}
