import { TILE } from './geo.js'
import { Batch } from './tiles.js'
import { wallPlan } from './facades.js'

// A streetscape study, not a survey. Edge endpoints from 14/4827/6160,
// ordered left to right from the pavement. Heights match the city records.
const scale = TILE / 4096
const brick = wallPlan(1, 3.3, 1, 0, 1).code // blank bond, no generated windows
const iron = 0x2c3035,
  stone = 0xc5b29a,
  shadow = 0x21242b,
  blue = 0x1573bb

// Wall metres: x along the edge, y above sidewalk, d toward the street.
function edge(m, a, b, c, e, height) {
  const width = Math.hypot(c - a, e - b) * scale
  const dx = ((c - a) * scale) / width,
    dz = ((e - b) * scale) / width
  const roof = height + 0.68
  function face(points, color, light = 0.96, kind = 0) {
    m.quad(
      ...points.map(([x, y, d]) =>
        m.vertex(
          (3 * 4096 + a) * scale + x * dx - d * dz,
          y - 0.68,
          b * scale + x * dz + d * dx,
          color,
          kind === brick ? light + 2 : light,
          kind,
          x / 2.45,
        ),
      ),
    )
  }
  // Flush paint is a single quad. Mouldings and hardware have real returns.
  function panel(x, y, d, w, h, color, depth = 0, kind = 0) {
    const l = x - w / 2,
      r = x + w / 2,
      t = y + h,
      back = d - depth
    face(
      [
        [l, y, d],
        [r, y, d],
        [r, t, d],
        [l, t, d],
      ],
      color,
      0.96,
      kind,
    )
    if (!depth) return
    face(
      [
        [l, y, d],
        [l, t, d],
        [l, t, back],
        [l, y, back],
      ],
      color,
      0.73,
    )
    face(
      [
        [r, y, d],
        [r, t, d],
        [r, t, back],
        [r, y, back],
      ],
      color,
      0.8,
    )
    face(
      [
        [l, t, d],
        [r, t, d],
        [r, t, back],
        [l, t, back],
      ],
      color,
      1.06,
    )
    face(
      [
        [l, y, d],
        [r, y, d],
        [r, y, back],
        [l, y, back],
      ],
      color,
      0.58,
    )
    if (back > 0.08 || d < 0 || y >= roof)
      face(
        [
          [l, y, back],
          [r, y, back],
          [r, t, back],
          [l, t, back],
        ],
        color,
        0.74,
      )
  }
  return { width, roof, panel, face }
}

// Paired bays with shallow stone hoods, offset lower sash shades and occasional A/C.
function sash(panel, x, y, n) {
  panel(x, y, 0.06, 1.1, 1.88, shadow)
  panel(x, y + 0.05, 0.07, 0.96, 1.75, n % 3 ? 0xc2c0b4 : 0x89837d)
  panel(x, y + 0.11, 0.08, 0.83, 1.63, n % 2 ? 0x38444e : 0x2a3540)
  panel(x, y + 0.16, 0.09, 0.82, 0.71, n % 5 ? 0x516271 : 0xe3b37c, 0, n % 5 ? 0 : 9)
  if (n % 3) panel(x, y + 1.72 - (n % 4) * 0.17, 0.09, 0.83, (n % 4) * 0.17 + 0.02, 0x8d847a)
  panel(x, y + 0.87, 0.1, 0.92, 0.064, 0xb9afa0)
  panel(x, y - 0.11, 0.19, 1.26, 0.12, stone, 0.16)
  panel(x, y + 1.87, 0.14, 1.28, 0.19, stone, 0.11)
  panel(x, y + 1.85, 0.15, 0.19, 0.27, 0xd8c8b0)
  if (n % 11 === 2) {
    panel(x, y, 0.41, 0.77, 0.44, 0xc9c8bc, 0.34)
    for (let j = 0; j < 5; j++) panel(x, y + 0.07 + j * 0.06, 0.42, 0.61, 0.029, 0x6e7474)
  }
}

function fireEscape({ panel, face, width }, y, pitch) {
  const x = width / 2
  for (const base of [y, y + pitch]) {
    panel(x, base - 0.09, 1.01, 4.26, 0.11, iron, 0.99)
    for (const h of [0.13, 0.94]) panel(x, base + h, 1.04, 4.33, 0.053, iron, 0.06)
    for (let j = -12; j <= 12; j++) panel(x + j * 0.174, base, 1, 0.035, 0.98, iron)
    for (const side of [-2.1, 2.1]) {
      panel(x + side, base + 0.94, 1, 0.065, 0.055, iron, 0.98)
      for (let j = 1; j < 6; j++) {
        const u = x + side,
          d = j * 0.16
        face(
          [
            [u, base, d],
            [u, base, d + 0.04],
            [u, base + 0.95, d + 0.04],
            [u, base + 0.95, d],
          ],
          iron,
        )
      }
    }
  }
  for (let j = 0; j < 13; j++) {
    const u = x - 1.3 + j * 0.2,
      h = y + (pitch * j) / 13
    face(
      [
        [u, h, 0.33],
        [u + 0.2, h, 0.33],
        [u + 0.2, h, 0.9],
        [u, h, 0.9],
      ],
      iron,
    )
  }
  for (const [d, h] of [
    [0.33, 0],
    [0.9, 0],
    [0.9, 0.72],
  ]) {
    const t = y + h
    face(
      [
        [x - 1.3, t, d],
        [x + 1.3, t + pitch, d],
        [x + 1.3, t + pitch + 0.08, d],
        [x - 1.3, t + 0.08, d],
      ],
      iron,
    )
  }
}

function cornice({ panel, width, roof }, trim) {
  const x = width / 2
  panel(x, roof - 0.87, 0.15, width, 0.13, trim, 0.12)
  panel(x, roof - 0.74, 0.12, width, 0.57, trim, 0.09)
  for (let j = 0; j < Math.floor(width * 2); j++)
    panel(((j + 0.5) * width) / Math.floor(width * 2), roof - 0.64, 0.29, 0.16, 0.41, trim, 0.17)
  panel(x, roof - 0.25, 0.41, width, 0.17, trim, 0.38)
  panel(x, roof - 0.08, 0.48, width, 0.15, 0x918b80, 0.74)
}

function walkup(m, edgeData, i) {
  const wall = edge(m, ...edgeData)
  const { width, roof, panel } = wall,
    mid = width / 2
  const pair = Math.floor(i / 2)
  const trim = [0x5a5952, 0x583933, 0x495154, 0x524b40, 0x47433c][pair]
  const clay = [0xe4bc8d, 0xf2cda5, 0xd7836a, 0xdda579, 0xdfaa86][pair]
  const pitch = (roof - 1.29) / 3
  panel(mid, -0.25, 0.04, width, roof + 0.25, clay, 0.045, brick)
  panel(mid, 0, 0.07, width, 0.78, 0x8e8274)
  panel(mid, 0.77, 0.17, width, 0.14, stone, 0.14)
  for (let floor = 0; floor < 3; floor++) {
    for (let j = 0; j < 4; j++) {
      const x = mid + (j - 1.5) * 1.55
      if (!floor && j === (i % 2 ? 3 : 0)) {
        panel(x, 0.45, 0.09, 1.37, 2.74, iron)
        panel(x, 0.51, 0.12, 1.14, 2.61, trim)
        panel(x, 2.75, 0.13, 0.97, 0.29, 0x6a777e)
        panel(x, 1.4, 0.13, 0.83, 1.18, 0x29353a)
        panel(x + 0.43, 1.27, 0.18, 0.045, 0.37, 0xc1ae7f, 0.06)
        panel(x, 3.18, 0.35, 1.64, 0.17, stone, 0.32)
        for (let k = 0; k < 3; k++)
          panel(x, k * 0.18, 1.02 - k * 0.29, 1.48, 0.18, 0x918574, 1 - k * 0.29)
      } else sash(panel, x, 1.22 + floor * pitch, 12 * i + j + 4 * floor)
    }
  }
  cornice(wall, trim)
  fireEscape(wall, pitch + 1.1, pitch)
  // Short capped flues just behind the parapet, not floor extensions.
  const x = i % 2 ? width - 0.65 : 0.65
  panel(x, roof, -2.1, 0.78, 1.03, 0x9d5942, 1.1)
  panel(x, roof + 1.03, -2, 0.9, 0.14, stone, 1.3)
}

function shutter(panel, x, w, h) {
  panel(x, 0, 0.11, w + 0.32, h + 0.17, iron, 0.08)
  panel(x, 0.13, 0.13, w, h - 0.13, 0x80878c)
  for (let j = 0.2; j < h; j += 0.115) panel(x, j, 0.14, w, 0.024, 0x51595e)
  for (const sign of [-1, 1]) {
    panel(x + sign * (w / 2 + 0.07), 0, 0.25, 0.12, h, 0x414346, 0.17)
    panel(x + sign * (w / 2 - 0.13), 0.25, 0.17, 0.18, 0.065, shadow, 0.04)
  }
  panel(x, h, 0.43, w + 0.55, 0.38, 0x50565a, 0.4)
}

function extractor({ panel, roof }, x) {
  panel(x, roof, -1.82, 1.93, 0.23, 0x575557, 1.64)
  panel(x, roof + 0.23, -1.94, 1.76, 1.14, 0xb2b5b0, 1.4)
  panel(x, roof + 1.37, -1.88, 1.87, 0.11, 0xe5ddca, 1.52)
  panel(x, roof + 0.33, -1.93, 1.51, 0.87, 0x373836)
  for (let i = 0; i < 7; i++) panel(x, roof + 0.37 + 0.12 * i, -1.91, 1.51, 0.066, 0x82847f)
}

function warehouse(wall, sign) {
  const { width, roof, panel } = wall
  const mid = width / 2
  panel(mid, -0.2, 0.04, width, roof + 0.2, 0xdb856b, 0.045, brick)
  panel(mid, roof - 0.12, 0.18, width, 0.19, 0x665e59, 0.32)
  panel(mid, 0, 0.07, width, 1.16, 0x676569)
  shutter(panel, mid + sign * 1.41, 4.69, 4.39)
  for (let i = 0; i < 3; i++) {
    const x = mid - sign * (1.76 + 0.92 * i)
    panel(x, 1.13, 0.12, 0.87, 3.23, shadow)
    for (let j = 0; j < 6; j++)
      panel(x, 1.21 + 0.52 * j, 0.14, 0.71, 0.47, (i + j) % 4 ? 0x495968 : 0x5b747a)
    panel(x, 1.07, 0.22, 0.88, 0.13, 0xb4ada5, 0.18)
  }
  const x = mid + sign * 1.41
  panel(x, 5.28, 0.58, 0.24, 0.11, iron, 0.54)
  panel(x, 5.15, 0.82, 0.66, 0.16, iron, 0.42)
  panel(x, 5.08, 0.79, 0.53, 0.09, 0xffd388, 0.35, 9)
  extractor(wall, mid - sign * 2.77)
}

function yard(m) {
  // Recess and two projecting wings of the industrial building next to the shops.
  // Blue gates and silver shutters: Jaffe Realty, 309 Starr St. (2022).
  warehouse(edge(m, 3189, 1568, 3203, 1551, 6.6), 1)
  warehouse(edge(m, 3203, 1551, 3216, 1534, 7.1), -1)
  for (const wall of [
    edge(m, 3193, 1586, 3200, 1577, 6.6),
    edge(m, 3200, 1577, 3189, 1568, 6.6),
    edge(m, 3216, 1534, 3227, 1542, 7.1),
    edge(m, 3227, 1542, 3234, 1533, 7.1),
  ]) {
    const { width, roof, panel } = wall,
      x = width / 2
    panel(x, -0.2, 0.04, width, roof + 0.2, 0xe69575, 0.045, brick)
    panel(x, 0, 0.07, width, 4.2, 0x88888a)
    panel(x, 0, 0.08, width, 0.49, 0x525150)
    panel(x, roof - 0.12, 0.18, width, 0.19, 0x665e59, 0.32)
    panel(x, 0, 0.12, 1.42, 2.74, iron, 0.08)
    panel(x, 0.05, 0.14, 1.28, 2.61, 0x47494e)
    panel(x, 1.31, 0.15, 0.62, 0.97, shadow)
    for (let j = -2; j <= 2; j++) panel(x + j * 0.12, 1.31, 0.17, 0.04, 0.97, 0x878879)
    panel(x + 0.51, 0.96, 0.23, 0.063, 0.37, 0xc9c4be, 0.1)
    panel(x, 2.72, 0.71, 1.78, 0.16, 0x414245, 0.68)
    for (let j = 0; j < 4; j++) {
      const u = ((j + 0.5) * width) / 4
      panel(u, 4.84, 0.08, width / 4 - 0.21, 1.18, iron)
      for (let k = 0; k < 4; k++)
        panel(
          u + (k % 2 ? 1 : -1) * (width / 16 - 0.05),
          4.91 + Math.floor(k / 2) * 0.53,
          0.09,
          width / 8 - 0.17,
          0.46,
          k === j ? 0x678296 : 0x3b505e,
        )
    }
  }
  const { width, panel, face } = edge(m, 3200, 1577, 3227, 1542, 7.1)
  // The deep setback extends beyond the street tile's sidewalk.
  for (let i = 0; i < 6; i++) {
    const a = (i * width) / 6,
      b = ((i + 1) * width) / 6
    face(
      [
        [a, 0, -6.6],
        [b, 0, -6.6],
        [b, 0, 0.15],
        [a, 0, 0.15],
      ],
      i % 2 ? 0xaaa598 : 0xb2ac9e,
    )
  }
  // Gates pulled back to the sides. Keep the middle of the loading court clear.
  for (const side of [-1, 1]) {
    const x = width / 2 + side * (width / 2 - 2.32)
    for (const y of [0.17, 1.23, 2.64]) panel(x, y, 0.12, 4.47, 0.11, blue, 0.16)
    for (let i = -13; i <= 13; i++) panel(x + 0.164 * i, 0.19, 0.1, 0.05, 2.79, blue, 0.07)
    for (const s of [-1, 1]) {
      panel(x + s * 2.22, 0, 0.16, 0.17, 2.88, blue, 0.24)
      const u = x + s * 1.93
      panel(u, 0, -0.63, 0.17, 1.17, 0xfeb937, 0.17)
      panel(u, 0.93, -0.62, 0.18, 0.13, iron, 0.19)
    }
  }
}

// Original painted wall: a dawn chorus for the low market corner. Curved
// feathers are tapered ribbons rather than a photo, business sign or tag.
function sunrise({ panel, face: paint, width }) {
  const face = (points, color) =>
    paint(
      points.map(([u, v, layer]) => [u, v, 0.05 + layer * 0.3]),
      color,
    )
  const sky = 0x163851,
    yolk = 0xffb636,
    coral = 0xfa6046,
    mint = 0x55cdb0,
    plum = 0x772b56
  const x = width / 2
  panel(x, 0.32, 0.064, width - 0.42, 3.83, sky)
  function arc(u, v, d, r, t, start, end, color, taper = 0) {
    const point = (a, radius) => [u + radius * Math.cos(a), v + radius * Math.sin(a), d]
    const n = Math.ceil((end - start) * 5)
    for (let j = 0; j < n; j++) {
      const a = start + ((end - start) * j) / n,
        b = start + ((end - start) * (j + 1)) / n
      const h = (k) => r - t * (1 - (taper * k) / n)
      face([point(a, r), point(b, r), point(b, h(j + 1)), point(a, h(j))], color)
    }
  }
  function disc(u, v, d, radius, color) {
    // Offset by half a step so the two end strips have nonzero width.
    function point(j, sign) {
      const a = (Math.PI * (j + 0.5)) / 16
      return [u + radius * Math.cos(a), v + sign * radius * Math.sin(a), d]
    }
    for (let j = 0; j < 15; j++)
      face([point(j, 1), point(j + 1, 1), point(j + 1, -1), point(j, -1)], color)
  }
  // Around the sun, flight paths curl into a long, multicolored tail.
  for (let j = 0; j < 5; j++) {
    arc(
      x - 6.5,
      2.5,
      0.077 + j * 0.005,
      2.01 - j * 0.32,
      0.29,
      -3.56,
      -0.24,
      [coral, yolk, mint, 0x29889a, plum][j],
      0.45,
    )
    arc(
      x - 3.55,
      1.14,
      0.11 + j * 0.005,
      2.89 - j * 0.38,
      0.33,
      0.05,
      3.21,
      [mint, 0x328ba5, coral, plum, yolk][j],
      0.69,
    )
  }
  disc(x, 2.23, 0.14, 1.84, yolk)
  arc(x + 0.17, 2.39, 0.15, 1.46, 0.15, -1.33, 2.78, 0xffe1a1, 0.7)
  for (let j = 0; j < 3; j++) disc(x - 0.97 + 0.38 * j, 3.46 + j * 0.09, 0.16 + 0.01 * j, 0.37, coral)
  disc(x - 0.16, 2.23, 0.19, 0.47, 0xd34945)
  disc(x - 1.48, 1.89, 0.2, 1.33, sky)
  disc(x - 0.59, 2.84, 0.21, 0.79, sky)
  face(
    [
      [x - 0.07, 3.13, 0.22],
      [x + 0.96, 2.76, 0.22],
      [x + 0.04, 2.65, 0.22],
      [x - 0.12, 2.83, 0.22],
    ],
    0xfff0ce,
  )
  disc(x - 0.38, 3.09, 0.23, 0.18, 0xfff0ce)
  disc(x - 0.35, 3.09, 0.24, 0.095, plum)
  for (let j = 0; j < 3; j++)
    arc(
      x - 1.65,
      2.35,
      0.22 + j * 0.01,
      1.5 - j * 0.34,
      0.23,
      -2.79,
      -0.23,
      [mint, coral, yolk][j],
      0.86,
    )
  for (let j = 0; j < 5; j++) {
    const u = x + 2.39 + j * 1.44
    arc(u, 2.23, 0.08, 0.65, 0.34, -1.24, 1.24, [mint, coral, yolk, plum, mint][j], 0.57)
    disc(u, 3.67 - 0.23 * (j % 2), 0.09, 0.15, yolk)
    disc(u, 0.72 + 0.23 * (j % 2), 0.09, 0.15, coral)
  }
}

function market(m) {
  const wall = edge(m, 3155, 1635, 3182, 1600, 4.2)
  const { width, roof, panel } = wall
  panel(width / 2, -0.2, 0.04, width, roof + 0.2, 0xd5cdc3, 0.045)
  panel(width / 2, roof - 0.17, 0.28, width, 0.21, iron, 0.46)
  sunrise(wall)
  for (let j = 0; j < 4; j++) {
    const x = ((j + 0.5) * width) / 4
    panel(x, 4.29, 0.5, 0.12, 0.1, iron, 0.48)
    panel(x, 4.15, 0.63, 0.61, 0.17, iron, 0.32)
    panel(x, 4.1, 0.59, 0.53, 0.06, 0xffdfb8, 0.23, 9)
  }
  extractor(wall, 3)
  extractor(wall, 6)
  const bay = edge(m, 3182, 1600, 3193, 1586, 4)
  const mid = bay.width / 2
  bay.panel(mid, -0.25, 0.04, bay.width, bay.roof + 0.25, 0xd1c4ac, 0.045)
  bay.panel(mid, bay.roof - 0.18, 0.24, bay.width, 0.18, 0x49575b, 0.45)
  shutter(bay.panel, mid, 4.3, 3.57)
}

export function starr() {
  const m = new Batch()
  const fronts = [
    [3365, 1436, 3355, 1449, 10.6],
    [3355, 1449, 3345, 1461, 11.2],
    [3339, 1470, 3329, 1482, 11],
    [3329, 1482, 3320, 1494, 10.9],
    [3312, 1503, 3303, 1516, 11.2],
    [3303, 1516, 3293, 1528, 11.3],
    [3287, 1537, 3276, 1550, 10.7],
    [3276, 1550, 3267, 1562, 11.1],
    [3260, 1570, 3251, 1583, 11.3],
    [3251, 1583, 3241, 1595, 11.5],
  ]
  fronts.forEach((data, i) => walkup(m, data, i))
  // Gates set just behind the opening of each narrow side court.
  for (let i = 1; i < fronts.length - 1; i += 2) {
    const { width, panel } = edge(m, fronts[i][2], fronts[i][3], fronts[i + 1][0], fronts[i + 1][1], 0)
    for (const h of [0.12, 1.55]) panel(width / 2, h, -0.18, width, 0.07, iron, 0.08)
    for (let j = 0.1; j < width; j += 0.17) panel(j, 0.09, -0.19, 0.036, 1.72, iron, 0.04)
  }
  const corner = edge(m, 3408, 1470, 3365, 1436, 10.6)
  const { panel, width, roof } = corner
  panel(width / 2, -0.2, 0.04, width, roof + 0.2, 0xe4bc8d, 0.05, brick)
  panel(width / 2, 0, 0.07, width, 0.78, 0x8e8274)
  panel(width / 2, 0.77, 0.17, width, 0.14, stone, 0.14)
  cornice(corner, 0x5a5952)
  for (const x of [2.2, 4.1, 9.1, 10.8, 15.8, 20.2, 22.1])
    for (let j = 0; j < 3; j++) sash(panel, x, 1.22 + (j * (roof - 1.29)) / 3, Math.floor(x) + j)
  yard(m)
  market(m)
  return m.pack()
}
