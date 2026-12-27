import { rad } from './geo.js'
import { Batch } from './tiles.js'

// East 42nd Street. Origin is the south door on 14/4825/6157 (2651492860,
// first point 811,2868); x east along the frontage, d out toward Park Avenue.
// Footprint © OpenStreetMap contributors (ODbL). Keep the 46 m tile shell:
// proportions adapted to its roof, not survey dimensions. Exterior references:
// https://commons.wikimedia.org/wiki/File:GCT_exterior.jpg
// https://commons.wikimedia.org/wiki/File:Glory_of_Commerce_Highsmith.jpg
const c = Math.cos(29.3 * rad),
  s = Math.sin(29.3 * rad),
  sides = [-1, 1]
const granite = 0xcbbbad,
  ashlar = 0xd9caba,
  cream = 0xece1d1,
  shadow = 0x907e72,
  recess = 0x61544a,
  bronze = 0x413c39,
  glass = 0x394755,
  steel = 0x82918f,
  gold = 0xd9af61,
  lamp = 0xffd68f

function frame(m) {
  function face(points, color, light = 1, kind = 0) {
    const ids = points.map(([x, y, d]) =>
      m.vertex(2220.883 + x * c - d * s, y - 0.68, -4263.443 + x * s + d * c, color, light, kind),
    )
    if (ids.length === 3) m.indices.push(...ids)
    else m.quad(...ids)
  }
  function panel(x, d, w, lo, hi, color, kind = 0) {
    const a = x - w / 2,
      b = x + w / 2
    face(
      [
        [a, lo, d],
        [b, lo, d],
        [b, hi, d],
        [a, hi, d],
      ],
      color,
      1,
      kind,
    )
  }
  // Engaged blocks omit the blind face against the wall.
  function box(x, w, back, front, lo, hi, color) {
    const a = x - w / 2,
      b = x + w / 2
    const row = (y) => [
      [a, y, back],
      [a, y, front],
      [b, y, front],
      [b, y, back],
    ]
    const p = row(lo),
      q = row(hi)
    face(p, color, 0.57)
    face(q, color, 1.06)
    for (let i = 0; i < 3; i++) face([p[i], p[i + 1], q[i + 1], q[i]], color, [0.84, 1, 0.72][i])
  }
  function arc(x, y, n, profile, full = false) {
    for (let i = 0; i < n; i++) {
      const p = (j, [r, d]) => {
        const t = ((i + j) * Math.PI * (full ? 2 : 1)) / n
        return [x + r * Math.cos(t), y + r * Math.sin(t), d]
      }
      for (let k = 1; k < profile.length; k++) {
        const a = profile[k - 1],
          b = profile[k]
        const points = [p(0, a), p(0, b), p(1, b)]
        if (a[0]) points.push(p(1, a))
        face(points, b[2], i % 2 ? 1 : 0.96, b[3])
      }
    }
  }
  function stroke(x, y, u, v, w, d, color, kind) {
    const r = w / (2 * Math.hypot(u - x, v - y)),
      dx = (v - y) * r,
      dy = (x - u) * r
    face(
      [
        [x + dx, y + dy, d],
        [u + dx, v + dy, d],
        [u - dx, v - dy, d],
        [x - dx, y - dy, d],
      ],
      color,
      1,
      kind,
    )
  }
  return { panel, box, face, arc, stroke }
}

function windowBay({ box, panel, arc }, x) {
  const spring = 25.2
  panel(x, 0.52, 11.5, 8.5, spring, glass)
  arc(x, spring, 24, [
    [0, 0.52],
    [5.75, 0.52, glass],
    [5.76, 1.03, bronze],
    [5.9, 1.04, shadow],
    [6, 1.18, cream],
    [6.25, 0.7, recess],
    [6.6, 1.11, ashlar],
    [6.8, 1.11, cream],
    [6.9, 0.42, shadow],
  ])
  for (const sign of sides) {
    box(x + sign * 5.96, 0.44, 0.38, 1.02, 8.5, spring, granite)
    box(x + sign * 6.33, 1.16, 0.38, 1.2, 24.9, spring, cream)
  }
  // Thin verticals run up into the round head. Deeper mullions carry the
  // horizontal divisions; lights are set back behind the grilles.
  for (let j = -10; j <= 10; j++) {
    const u = j * 0.54,
      top = spring + Math.sqrt(5.71 ** 2 - u ** 2)
    panel(x + u, 0.57, 0.46, 8.6, top - 0.7, j % 4 === 1 ? 0x627586 : 0x485663)
    if (j % 3 === 0) {
      panel(x + u, 0.62, 0.42, 13.5, 14.15, 0xbf9667, 9)
      panel(x + u, 0.62, 0.42, 22.7, 23.03, lamp, 9)
    }
  }
  for (let j = -10.5; j <= 10.5; j++) {
    const u = j * 0.54,
      top = spring + Math.sqrt(5.75 ** 2 - u ** 2)
    panel(x + u, 0.68, 0.09, 8.5, top, steel)
  }
  for (let j = 0; j < 8; j++) {
    const y = 9.2 + j * 2.78,
      w = 2 * Math.sqrt(5.75 ** 2 - Math.max(0, y - spring) ** 2)
    box(x, w, 0.65, 0.86, y, y + 0.17, bronze)
    panel(x, 0.9, w, y + 0.14, y + 0.21, steel)
  }
  for (let k = 0; k < 4; k++)
    box(x, 1.03 + k * 0.17, 0.38, 1.42 + k * 0.13, 30.95 + k * 0.46, 31.41 + k * 0.46, shadow)
}

function column({ box, face }, x) {
  box(x, 2.86, 0.34, 2.65, 8.2, 10.25, ashlar)
  box(x, 2.98, 0.34, 2.71, 10.25, 10.52, cream)
  box(x, 2.04, 0.3, 1.19, 10.52, 32.42, granite)
  for (let i = 0; i < 28; i++) {
    const p = (j, y, radius) => {
      const t = (j / 28 - 0.5) * Math.PI
      return [x + radius * Math.sin(t), y, 1.19 + radius * Math.cos(t)]
    }
    const light = 0.91 + Math.cos((i / 28) * Math.PI) * 0.12
    function course(y, r, h, R, color) {
      face([p(i, y, r), p(i + 1, y, r), p(i + 1, h, R), p(i, h, R)], color, light)
    }
    course(10.52, 1.32, 10.88, 1.18, granite)
    const flute = (j, y, r) => p(j, y, j % 2 ? r - 0.07 : r)
    face(
      [
        flute(i, 10.88, 1.18),
        flute(i + 1, 10.88, 1.18),
        flute(i + 1, 31.85, 1.02),
        flute(i, 31.85, 1.02),
      ],
      i % 2 ? cream : granite,
      light,
    )
    course(31.85, 1.02, 32.42, 1.41, ashlar)
  }
  box(x, 2.9, 0.33, 2.69, 32.42, 32.74, shadow)
  box(x, 2.98, 0.33, 2.72, 32.74, 33, cream)
}

function colonnade(m) {
  const { panel, box, arc } = m
  box(0, 112.8, -0.1, 0.38, 0, 39.8, granite)
  // Narrow east return at the hotel party line.
  box(58.53, 4.24, -0.1, 0.36, -0.25, 46.68, shadow)
  box(58.54, 3.91, 0.31, 0.63, 0, 39.9, granite)
  for (const x of [-28, 0, 28]) windowBay(m, x)
  for (const sign of sides) {
    for (const u of [7.94, 10.96, 17.04, 20.06, 35.94]) column(m, sign * u)
    const x = sign * 14
    panel(x, 0.56, 4.02, 8.8, 24.05, bronze)
    for (let i = -3; i <= 3; i++) panel(x + i * 0.54, 0.6, 0.44, 9, 23.88, glass)
    for (let i = 0; i < 6; i++) panel(x, 0.66, 3.93, 9.2 + i * 2.78, 9.31 + i * 2.78, steel)
    box(x, 4.4, 0.36, 0.98, 24.05, 24.39, ashlar)
    arc(
      x,
      28.53,
      24,
      [
        [0, 0.54],
        [2, 0.54, glass],
        [2, 1.1, bronze],
        [2.31, 1.12, ashlar],
        [2.51, 0.38, shadow],
      ],
      true,
    )
    for (let j = -1; j <= 1; j++) {
      const r = Math.sqrt(4 - j * j)
      panel(x + j, 0.6, 0.09, 28.53 - r, 28.53 + r, steel)
      panel(x, 0.61, 2 * r, 28.48 + j, 28.58 + j, steel)
    }
    for (let i = -5; i <= 5; i++) {
      const u = x + i * 0.35,
        y = 25.32 + i * i * 0.064
      arc(
        u,
        y,
        7,
        [
          [0, 1.36],
          [0.38, 0.44, i % 2 ? shadow : cream],
        ],
        true,
      )
      arc(
        u,
        y + 0.39,
        7,
        [
          [0, 1.18],
          [0.26, 0.51, ashlar],
        ],
        true,
      )
    }
    box(sign * 38.6, 2.15, 0.36, 1.35, 9.25, 33, ashlar)
    box(sign * 48.05, 16.7, 0.36, 1.13, 8.36, 33, ashlar)
    for (let i = 0; i < 20; i++) panel(sign * 48.05, 1.17, 16.7, 9 + i * 1.2, 9.045 + i * 1.2, 0xb7a99d)
  }
}

function entrances(m) {
  const { panel, box, face } = m
  // Bronze vestibules, transom lights and a row of paired doors beneath
  // the approach to the viaduct. No supports added in the public sidewalk.
  box(0, 112.8, 0.3, 0.64, -0.32, 6.78, granite)
  for (const x of [-7, -3.5, 0, 3.5, 7]) {
    box(x, 3.17, 0.6, 0.89, 0, 5.19, bronze)
    for (const sign of sides) {
      const u = x + sign * 0.74
      panel(u, 0.96, 1.27, 0.41, 3.03, glass)
      panel(u, 0.97, 1.29, 0.14, 0.32, gold)
      panel(u, 0.96, 1.29, 3.38, 4.88, 0xf2b969, 9)
      panel(u, 1.04, 1.37, 1.09, 1.16, gold)
      box(x + sign * 0.18, 0.06, 0.93, 1.14, 0.94, 1.72, gold)
    }
    box(x, 3.38, 0.6, 1.17, 3.08, 3.26, bronze)
  }
  box(0, 18.7, 0.55, 3.79, 5.26, 6.15, 0x3d514f)
  box(0, 18.92, 0.53, 3.92, 6.15, 6.33, 0x729484)
  inscription(m, 'GRAND CENTRAL TERMINAL', 5.54, 0.52, 3.85, gold, 9)
  for (let i = -26; i <= 26; i++) panel(i * 0.35, 3.83, 0.14, 5.32, 5.42, lamp, 9)
  for (const x of [-8, -4, 0, 4, 8]) {
    face(
      [
        [x - 0.14, 5.2, 1.1],
        [x + 0.14, 5.2, 1.1],
        [x + 0.14, 5.2, 3.49],
        [x - 0.14, 5.2, 3.49],
      ],
      lamp,
      1,
      9,
    )
  }
  for (const sign of sides)
    for (const u of [17.1, 32.65, 48.2]) {
      const x = sign * u
      box(x, 13.95, 0.58, 0.78, 0, 5.28, bronze)
      for (let j = -4; j <= 4; j++) {
        const t = x + j * 1.51
        panel(t, 0.83, 1.38, 0.38, 3.94, j % 3 ? glass : 0x5c707b)
        panel(t, 0.84, 1.38, 3.57, 3.87, 0xedbf80, 9)
        panel(t, 0.83, 1.38, 4.48, 5.18, shadow)
      }
      box(x, 14.29, 0.58, 1.17, 5.28, 5.48, cream)
      for (let i = 0; i < 42; i++) {
        const a = x + (i - 21) * 0.34,
          b = a + 0.34,
          color = i % 2 ? 0xa62c3a : 0xcc4c52
        face(
          [
            [a, 3.5, 2.9],
            [b, 3.5, 2.9],
            [b, 4.61, 0.85],
            [a, 4.61, 0.85],
          ],
          color,
        )
        panel(a + 0.17, 2.9, 0.34, 3.21, 3.5, color)
      }
    }
  box(0, 113, 0.33, 3.36, 6.76, 7.12, ashlar)
  box(0, 113, 0.33, 3.54, 7.12, 7.33, cream)
  panel(0, 2.83, 112.8, 7.33, 8.44, recess)
  for (let j = -9; j <= 9; j++) {
    box(j * 6, 1.32, 0.35, 3.49, 7.33, 8.44, ashlar)
    if (j === 9) break
    for (let i = -3; i <= 3; i++) {
      const x = j * 6 + 3 + i * 0.62
      panel(x, 3.34, 0.26, 7.33, 8.44, granite)
      panel(x, 3.38, 0.4, 7.56, 7.88, cream)
    }
  }
  box(0, 113, 0.34, 3.56, 8.44, 8.7, cream)
}

// Monoline inscription, on the same 4 by 6 grid as the museum friezes.
const letters = {
  A: '002640 1232',
  C: '4536160501103041',
  D: '00063645413000',
  E: '46060040 0333',
  G: '45361605011030414323',
  I: '0040 2026 0646',
  L: '060040',
  M: '0006234640',
  N: '00064046',
  R: '00063645433303 2340',
  T: '0646 2620',
}
function inscription({ stroke }, text, y, scale = 1, d = 3.64, color = recess, kind = 0) {
  for (let k = 0; k < text.length; k++) {
    const x = ((k - text.length / 2) * 0.97 + 0.21) * scale
    for (const path of letters[text[k]]?.split(' ') ?? [])
      for (let i = 2; i < path.length; i += 2) {
        const p = (i) => [x + path[i] * 0.135 * scale, y + path[i + 1] * 0.144 * scale]
        stroke(...p(i - 2), ...p(i), 0.107 * scale, d, color, kind)
      }
  }
}

function entablature(m) {
  const { box, face, panel, arc } = m
  // Deep projecting cornice, modillions and recessed attic panels.
  box(0, 113, 0.31, 2.86, 33, 34.22, ashlar)
  box(0, 113.4, 0.31, 3.09, 34.18, 34.38, cream)
  box(0, 113.6, 0.31, 3.14, 34.38, 35.03, shadow)
  for (let j = -54; j <= 54; j++) box(j * 1.02, 0.49, 3.09, 3.67, 34.49, 35.04, granite)
  box(0, 114, 0.32, 3.78, 35.03, 35.27, cream)
  box(0, 114.6, 0.32, 3.91, 35.27, 35.59, 0x738580)
  box(0, 111.9, 0.32, 2.15, 35.59, 39.78, ashlar)
  for (const sign of sides) {
    for (const u of [21, 31, 41, 51]) {
      panel(sign * u, 2.25, 9.65, 36.31, 38.93, shadow)
      panel(sign * u, 2.29, 9.42, 36.47, 38.88, granite)
    }
    for (const u of [12.56, 51]) {
      const x = sign * u
      box(x, 5.64, 2.08, 2.52, 35.67, 39.87, granite)
      arc(
        x,
        37.75,
        16,
        [
          [0, 2.56],
          [1.32, 2.56, shadow],
          [1.47, 2.89, cream],
          [1.68, 2.51, granite],
        ],
        true,
      )
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * i) / 4
        arc(
          x + 1.67 * Math.cos(a),
          37.75 + 1.67 * Math.sin(a),
          6,
          [
            [0, 3.14],
            [0.41, 2.54, ashlar],
          ],
          true,
        )
      }
    }
  }
  box(0, 112.4, 0.15, 2.71, 39.78, 40.04, cream)
  box(0, 112.6, 0.15, 2.82, 40.04, 40.31, 0x597671)
  box(0, 19, 0.35, 3.21, 35.59, 40.17, ashlar)
  box(0, 17.68, 3.12, 3.38, 36.57, 39.63, shadow)
  box(0, 17.29, 3.33, 3.53, 36.72, 39.55, cream)
  inscription(m, 'GRAND CENTRAL', 38.27)
  inscription(m, 'TERMINAL', 37.08)
  // Standing seams on the oxidized metal roof rising to the bundled mass.
  for (let i = -28; i < 28; i++) {
    const x = i * 2
    face(
      [
        [x, 40.29, 2.36],
        [x + 2, 40.29, 2.36],
        [x + 2, 46.72, 0.22],
        [x, 46.72, 0.22],
      ],
      i % 2 ? 0x647873 : 0x5b736e,
    )
    face(
      [
        [x, 40.29, 2.36],
        [x, 40.29, 2.47],
        [x, 46.72, 0.33],
        [x, 46.72, 0.22],
      ],
      0x43615f,
    )
  }
}

const dial = 43.36

function clock(m) {
  const { face, arc, box, stroke } = m
  // Segmental pediment with a projecting archivolt and broken centre.
  box(0, 19.69, 2.43, 4.14, 39.98, 40.36, cream)
  for (let i = -12; i < 12; i++) {
    function point(j, dy, d) {
      const u = j / 12
      return [9.8 * u, 43.36 - 2.87 * u * u + dy, d]
    }
    const a = point(i, 0, 3.5),
      b = point(i + 1, 0, 3.5)
    face([[a[0], 40.3, 3.5], [b[0], 40.3, 3.5], b, a], ashlar)
    for (const [lo, hi, back, front, color] of [
      [0, 0.24, 3.5, 4.07, shadow],
      [0.24, 0.58, 4.07, 4.17, cream],
      [0.58, 0.86, 4.17, 4.28, granite],
      [0.86, 1.03, 4.28, 1.5, shadow],
    ])
      face(
        [point(i, lo, back), point(i + 1, lo, back), point(i + 1, hi, front), point(i, hi, front)],
        color,
      )
  }
  arc(
    0,
    dial,
    48,
    [
      [0, 4.79],
      [1.14, 4.79, 0x23558c, 9],
      [1.21, 4.79, gold, 9],
      [2.07, 4.79, 0x83b4ca, 9],
      [2.14, 4.83, gold, 9],
      [2.23, 4.94, recess],
      [2.31, 5.02, cream],
      [2.46, 4.96, shadow],
      [2.87, 4.95, ashlar],
      [2.89, 1.32, shadow],
    ],
    true,
  )
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6,
      x = Math.sin(a),
      y = Math.cos(a),
      text = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'][i]
    arc(
      x * 1.64,
      dial + y * 1.64,
      12,
      [
        [0, 4.86],
        [0.368, 4.86, 0x461f2c],
        [0.412, 4.86, gold, 9],
      ],
      true,
    )
    // Read radially, feet pointing in towards the hub.
    for (let j = 0; j < text.length; j++) {
      const offset = (j - (text.length - 1) / 2) * 0.134
      const p = (u, r) => [x * r + y * (offset + u), dial + y * r - x * (offset + u)]
      if (text[j] === 'I') stroke(...p(0, 1.4), ...p(0, 1.88), 0.047, 4.92, cream, 9)
      else
        for (const sign of sides)
          stroke(
            ...p(text[j] === 'X' ? -sign * 0.064 : 0, 1.4),
            ...p(sign * 0.064, 1.88),
            0.043,
            4.92,
            cream,
            9,
          )
    }
    stroke(0.36 * x, dial + 0.36 * y, 1.13 * x, dial + 1.13 * y, 0.022, 4.81, 0x14366c)
  }
  for (const [x, y] of [
    [-1.02, 0.62],
    [1.51, 0.99],
  ]) {
    stroke(-0.31 * x, dial - 0.31 * y, x, dial + y, 0.176, 5.09, bronze)
    stroke(-0.31 * x, dial - 0.31 * y, x, dial + y, 0.082, 5.15, gold, 9)
  }
  arc(
    0,
    dial,
    12,
    [
      [0, 5.32],
      [0.15, 5.22, gold, 9],
      [0.19, 5.2, bronze],
    ],
    true,
  )
}

function sculpture({ face, arc, box }) {
  // Compact, faceted studies of the silhouettes above the clock. Each row
  // gives the centre and radius of a section transverse to the gesture.
  function carve(color, path, n = 7) {
    const rings = path.map(([x, y, d, r], i) => {
      const a = path[i - 1] ?? path[i],
        b = path[i + 1] ?? path[i],
        t = Math.atan2(b[1] - a[1], b[0] - a[0])
      return Array.from({ length: n }, (_, j) => {
        const angle = (j * 2 * Math.PI) / n,
          w = r * Math.sin(angle)
        return [x - w * Math.sin(t), y + w * Math.cos(t), d + r * Math.cos(angle)]
      })
    })
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n
      for (let i = 1; i < rings.length; i++) {
        const a = rings[i - 1],
          b = rings[i]
        face([a[j], a[k], b[k], b[j]], color, 0.81 + 0.22 * Math.cos(((j + 0.1) * 2 * Math.PI) / n))
      }
      face([path[0], rings[0][j], rings[0][k]], color, 0.74)
      face([path.at(-1), rings.at(-1)[j], rings.at(-1)[k]], color)
    }
  }
  function head(x, y, d) {
    carve(
      ashlar,
      [
        [x, y - 0.52, d, 0.25],
        [x, y - 0.21, d, 0.46],
        [x, y + 0.32, d, 0.5],
      ],
      9,
    )
    carve(granite, [
      [x, y + 0.1, d, 0.64],
      [x, y + 0.53, d, 0.46],
      [x, y + 0.66, d, 0.16],
    ])
    carve(
      cream,
      [
        [x - 0.09, y - 0.12, d + 0.47, 0.103],
        [x, y + 0.13, d + 0.46, 0.07],
      ],
      5,
    )
  }
  // Smaller bronze silhouette on the balcony directly above the doors.
  box(0, 2.18, 0.54, 3.16, 8.61, 9.83, recess)
  carve(bronze, [
    [0, 9.79, 2.39, 0.38],
    [0, 11.81, 2.39, 0.57],
    [0, 12.67, 2.39, 0.33],
  ])
  carve(bronze, [
    [0, 12.53, 2.41, 0.21],
    [0, 12.91, 2.41, 0.29],
    [0, 13.16, 2.41, 0.14],
  ])
  carve(bronze, [
    [0.37, 12.28, 2.4, 0.18],
    [0.85, 11.72, 2.5, 0.15],
    [1.36, 11.59, 2.54, 0.1],
  ])
  carve(bronze, [
    [1.23, 9.79, 2.54, 0.044],
    [1.29, 11.62, 2.54, 0.044],
  ])
  // Cape and the eagle, its two fans spread behind the standing figure.
  carve(shadow, [
    [0, 45.45, 3.06, 1.4],
    [0, 49.58, 2.84, 1.5],
    [0, 52.66, 3, 1.84],
    [0, 53.28, 3, 0.44],
  ])
  for (const sign of sides) {
    for (let j = 0; j < 8; j++) {
      carve(
        granite,
        [
          [sign * 0.85, 49.49, 3.66, 0.36],
          [sign * (2.82 - 0.11 * j), 49.96 - 0.16 * j, 3.48, 0.53],
          [sign * (5.46 - j * 0.33), 49.77 - j * 0.21, 3.55, 0.08],
        ],
        5,
      )
    }
  }
  carve(granite, [
    [-1.24, 49.76, 3.58, 0.39],
    [-0.89, 48.85, 4.36, 0.48],
    [-1.13, 48.18, 4.9, 0.09],
  ])
  // Mercury: one straight leg, one swept back, arm extended, winged helmet.
  carve(cream, [
    [-0.34, 46.26, 4.88, 0.19],
    [-0.44, 47.8, 4.15, 0.29],
    [-0.64, 49.1, 4.1, 0.36],
    [-0.42, 50.64, 4.05, 0.61],
  ])
  carve(ashlar, [
    [2.06, 46.64, 3.44, 0.14],
    [1.45, 47.73, 4, 0.3],
    [1.01, 48.9, 4.53, 0.41],
    [0.38, 50.55, 4.07, 0.53],
  ])
  carve(
    ashlar,
    [
      [-0.26, 50.17, 3.91, 0.89],
      [-0.15, 51.06, 3.93, 0.67],
      [0, 52.16, 4, 1],
      [0, 52.87, 4, 0.36],
    ],
    10,
  )
  carve(granite, [
    [-0.76, 49.66, 4.4, 0.29],
    [0.07, 50.42, 4.61, 0.33],
    [0.64, 50.49, 4.38, 0.22],
  ])
  carve(cream, [
    [-0.68, 52.09, 4.11, 0.36],
    [-2.12, 52.35, 4.13, 0.23],
    [-3.41, 53.08, 4.08, 0.16],
    [-4.01, 53.2, 4.06, 0.07],
  ])
  carve(ashlar, [
    [0.64, 52.13, 4.04, 0.37],
    [1.65, 51.64, 4.06, 0.27],
    [2.43, 52.54, 4.69, 0.21],
  ])
  carve(ashlar, [
    [0, 52.53, 4.05, 0.35],
    [0, 53.14, 4.03, 0.29],
  ])
  carve(cream, [
    [-0.32, 46.45, 4.79, 0.22],
    [-0.58, 46.16, 5, 0.16],
  ])
  carve(cream, [
    [1.98, 46.73, 3.48, 0.21],
    [2.47, 46.41, 3.71, 0.17],
  ])
  carve(cream, [
    [-3.32, 53.04, 4.08, 0.15],
    [-3.62, 53.22, 4.08, 0.19],
    [-3.81, 53.41, 4.17, 0.09],
  ])
  head(0, 53.45, 4.01)
  for (const sign of sides) {
    carve(granite, [
      [sign * 0.31, 45.56, 2.8, 0.69],
      [sign * 1.71, 46.69, 2.91, 0.98],
      [sign * 1.47, 49.48, 2.43, 0.65],
    ])
    carve(ashlar, [
      [sign * 1.05, 50.82, 2.66, 0.19],
      [sign * 2.02, 51.74, 2.93, 0.47],
      [sign * 1.36, 52.86, 2.98, 0.29],
      [sign * 0.36, 53.08, 3, 0.19],
    ])
    carve(cream, [
      [sign * 0.44, 53.59, 4, 0.13],
      [sign * 0.69, 54.06, 3.94, 0.21],
      [sign * 0.77, 54.47, 3.92, 0.033],
    ])
    arc(
      2.69 + sign * 0.15,
      52.86,
      10,
      [
        [0.15, 4.85],
        [0.23, 4.85, granite],
      ],
      true,
    )
  }
  carve(shadow, [
    [1.66, 50.17, 4.31, 0.068],
    [2.99, 53.45, 4.87, 0.068],
  ])
  // Reclining Hercules with club and Minerva, writing tablet and globe.
  head(-4.86, 47.64, 4.3)
  carve(granite, [
    [-4.28, 44.45, 3.86, 0.81],
    [-4.14, 46.32, 3.95, 0.98],
    [-4.78, 47.37, 4.19, 0.41],
  ])
  carve(ashlar, [
    [-5.1, 46.47, 3.91, 0.39],
    [-6.14, 45.69, 4.14, 0.33],
    [-6.75, 46.04, 4.39, 0.19],
  ])
  carve(granite, [
    [-3.91, 46.76, 4, 0.34],
    [-2.87, 46.58, 4.35, 0.33],
    [-2.33, 45.99, 4.41, 0.21],
  ])
  carve(shadow, [
    [-7.7, 42.15, 3.67, 0.19],
    [-6.61, 46.28, 4.39, 0.09],
  ])
  for (const i of [0, 1])
    carve(ashlar, [
      [-4.01, 44.52, 3.82 + i, 0.47],
      [-6.03 + i, 44.79, 4 + i, 0.49],
      [-6.87 + i, 43.01, 4 + i, 0.16],
    ])
  head(4.47, 47.67, 4.32)
  carve(ashlar, [
    [4.32, 44.77, 3.72, 1.18],
    [4.2, 46.57, 4.12, 0.98],
    [4.54, 47.31, 4.2, 0.44],
  ])
  carve(granite, [
    [3.62, 46.54, 3.99, 0.43],
    [2.87, 45.69, 4.19, 0.36],
    [1.72, 46.3, 4.74, 0.17],
  ])
  carve(cream, [
    [5.03, 46.55, 3.81, 0.39],
    [5.78, 46.15, 4.13, 0.28],
  ])
  carve(cream, [
    [5.78, 46.15, 4.13, 0.2],
    [5.44, 47.06, 4.45, 0.15],
    [4.92, 47.47, 4.62, 0.17],
  ])
  for (const i of [0, 1, 2])
    carve(i === 1 ? granite : ashlar, [
      [3.14, 45.28, 3.69 + i * 0.43, 0.43],
      [6.26 - i * 0.68, 45.33, 3.62 + i * 0.49, 0.71],
      [7.53 - i * 0.55, 43.14, 3.72 + i * 0.47, 0.28],
    ])
  carve(ashlar, [
    [-6.71, 43.22, 4.03, 0.19],
    [-7.17, 42.61, 3.98, 0.17],
  ])
  carve(granite, [
    [-5.82, 43.16, 4.95, 0.21],
    [-6.46, 42.91, 4.45, 0.16],
  ])
  carve(shadow, [
    [5.48, 43.34, 3.68, 0.33],
    [7.49, 42.47, 3.67, 0.18],
  ])
  carve(granite, [
    [7.29, 43.99, 3.37, 0.43],
    [7.29, 44.98, 3.38, 0.91],
    [7.29, 45.79, 3.4, 0.28],
  ])
  for (const sign of sides)
    for (let i = 0; i < 14; i++) {
      const x = (i + 0.5) * 0.46,
        y = 40.8 + Math.sin(x * 1.2 - 2) * 0.33
      carve(
        i % 2 ? granite : shadow,
        [
          [sign * x, y, 3.96, 0.17],
          [sign * (x + 0.25), y + 0.27, 4.26, 0.27],
          [sign * (x + 0.43), y + 0.61, 4.01, 0.034],
        ],
        5,
      )
    }
}

export function terminal() {
  const batch = new Batch(),
    m = frame(batch)
  colonnade(m)
  entrances(m)
  entablature(m)
  clock(m)
  sculpture(m)
  return batch.pack()
}
