import { TILE } from './geo.js'
import { Batch } from './tiles.js'

const iron = 0x202228,
  black = 0x13191f,
  brick = 0xe4e1d8,
  cream = 0xfff3d9,
  sky = 0x59cae1,
  gold = 0xf5b42b,
  scarlet = 0xca4630,
  light = 9

// Condensed painted strokes, 4 by 6, with separate pen lifts for the bars.
const letters = {
  A: '002640 1333',
  B: '00063645443303 3342413000',
  C: '461605011040',
  D: '00062645412000',
  E: '46060040 0333',
  F: '460600 0333',
  G: '461605011030414323',
  H: '0006 0343 4046',
  I: '2026',
  K: '0006 0146 1340',
  L: '060040',
  M: '0006234640',
  N: '00064046',
  O: '103041453616050110',
  P: '00063645443303',
  R: '00063645443303 2340',
  S: '461605041332413000',
  T: '0646 2620',
  U: '060110304146',
  W: '0601234146',
  Y: '062346 2320',
  Z: '06460040',
  3: '063645432343413000',
  2: '0516364542010040',
  1: '152620 0040',
  '-': '0343',
}

// BIN 3072636, the shared corner at 3330,1409 in 14/4827/6160. Coordinates
// are metres right from the corner, above the pavement and out toward the curb.
function elevation(batch, dx, dz) {
  const x = ((3 * 4096 + 3330) * TILE) / 4096,
    z = (1409 * TILE) / 4096,
    length = Math.hypot(dx, dz),
    u = dx / length,
    v = dz / length
  function face(points, color, shade = 0.94, kind = 0) {
    batch.quad(
      ...points.map(([a, h, d]) =>
        batch.vertex(x + a * u - d * v, h - 0.68, z + a * v + d * u, color, shade, kind),
      ),
    )
  }
  // Centre, sill and front plane. Flush paint or glass costs just two triangles.
  function panel(a, h, d, w, height, color, depth = 0, kind = 0) {
    const l = a - w / 2,
      r = a + w / 2,
      b = d - depth,
      t = h + height
    face(
      [
        [l, h, d],
        [r, h, d],
        [r, t, d],
        [l, t, d],
      ],
      color,
      0.95,
      kind,
    )
    if (!depth) return
    face(
      [
        [l, h, b],
        [l, h, d],
        [l, t, d],
        [l, t, b],
      ],
      color,
      0.7,
    )
    face(
      [
        [r, h, b],
        [r, h, d],
        [r, t, d],
        [r, t, b],
      ],
      color,
      0.8,
    )
    face(
      [
        [l, t, b],
        [r, t, b],
        [r, t, d],
        [l, t, d],
      ],
      color,
      1.08,
    )
    face(
      [
        [l, h, b],
        [r, h, b],
        [r, h, d],
        [l, h, d],
      ],
      color,
      0.57,
    )
    if (b > 0.1 || h > 5.35)
      face(
        [
          [l, h, b],
          [r, h, b],
          [r, t, b],
          [l, t, b],
        ],
        color,
        0.74,
      )
  }
  function stroke(x, y, X, Y, d, w, color, kind = 0) {
    const size = Math.hypot(X - x, Y - y),
      s = w / (size * 2),
      a = (X - x) * s,
      b = (Y - y) * s
    // Slightly inset caps keep the corners of joins from growing spikes.
    const k = 0.6
    face(
      [
        [x - a * k - b, y - b * k + a, d],
        [X + a * k - b, Y + b * k + a, d],
        [X + a * k + b, Y + b * k - a, d],
        [x - a * k + b, y - b * k - a, d],
      ],
      color,
      1,
      kind,
    )
  }
  function word(text, x, y, d, h, color, weight = 0.115, kind = 0) {
    const k = h / 6
    const advance = (c) => (c === 'I' ? 3 : c === ' ' ? 4 : 6.4)
    let pen = x - ([...text].reduce((s, c) => s + advance(c), 0) * k) / 2
    for (const c of text) {
      const offset = pen + (advance(c) / 2 - 2) * k
      if (c !== ' ')
        for (const line of letters[c].split(' ')) {
          for (let i = 0; i < line.length - 2; i += 2)
            stroke(
              offset + line[i] * k,
              y + line[i + 1] * k,
              offset + line[i + 2] * k,
              y + line[i + 3] * k,
              d,
              weight * h,
              color,
              kind,
            )
        }
      pen += advance(c) * k
    }
  }
  function wall(a, b) {
    const x = (a + b) / 2,
      w = b - a
    panel(x, -0.35, 0.05, w, 5.71, brick, 0.12, -1)
    panel(x, -0.22, 0.072, w, 0.5, 0xb8b5ac, 0.03)
    for (let i = 0; i < 6; i++) panel(x, 0.58 + i * 0.57, 0.065, w - 1.6, 0.091, iron)
    for (let i = 0; i < 17; i++) panel(x, 3.88 + i * 0.086, 0.059, w, 0.011, 0xcecbc2)
    panel(x, 5.36, 0.072, w, 0.65, brick, 0.32)
    panel(x, 5.96, 0.13, w, 0.095, 0xc5c1b9, 0.46)
  }
  function shop(x, w, n, door, name, paint = iron, ink = cream) {
    const step = w / n
    panel(x, -0.15, 0.105, w + 0.16, 3.92, black, 0.062)
    panel(x, 3.06, 0.215, w + 0.17, 0.69, paint, 0.12)
    panel(x, 3.73, 0.24, w + 0.21, 0.052, 0x484746, 0.17)
    if (name) word(name, x, 3.266, 0.229, Math.min(0.28, (w - 0.46) / name.length), ink)
    for (let i = 0; i < n; i++) {
      const a = x + (i - (n - 1) / 2) * step
      const bottom = i === door ? 0.15 : 0.27
      panel(a, bottom, 0.118, step - 0.068, 3 - bottom, [0x283437, 0x253037, 0x2e3538][i % 3], 0, 9.25)
      panel(a, 1.65, 0.121, step - 0.075, 1.34, 0x35454b, 0, 9.25)
      panel(a, 2.33, 0.123, step - 0.081, 0.65, i % 2 ? 0x49595d : 0x455458, 0, 9.25)
      const glint = 1.67 + 0.08 * Math.sin(a)
      stroke(a - step * 0.32, glint, a + step * 0.29, glint + 0.119, 0.127, 0.016, 0x647778)
      stroke(a - step * 0.302, glint + 0.045, a - step * 0.099, glint + 0.088, 0.127, 0.012, 0x576869)
      panel(a + step / 2, 0, 0.182, 0.062, 3.08, iron, 0.08)
      if (i === door) {
        panel(a, 2.38, 0.178, step, 0.077, iron, 0.07)
        panel(a - step / 2 + 0.135, 0.9, 0.27, 0.04, 0.42, 0xb9b7a9, 0.16)
        panel(a, 0, 0.285, step + 0.1, 0.055, 0x8a8b89, 0.21)
      } else if (name) {
        panel(a, 0.77, 0.133, step - 0.08, 0.13, 0x846649)
        panel(a, 2.22, 0.133, 0.3, 0.05, 0xffca86, 0, light)
      }
    }
  }
  return { face, panel, stroke, word, shop, wall, width: (length * TILE) / 4096 }
}

// The bakery’s own contact photo shows four menu strips, a pane full of
// flyers, bistro furniture and a woven lawn chair. The drawings are original.
function bakery({ panel, stroke, shop, word }) {
  const center = -11.55,
    enamel = 0x076c8b,
    azure = 0x219eb6,
    chrome = 0xbcb9ad,
    paper = [0xeabf9b, cream, 0x88c3be, 0xb07b8c, 0xb7c57b]
  shop(center, 6, 6, 5, '')
  word('KINGS KOLACHE', center, 3.268, 0.23, 0.28, cream, 0.16, 0.25)
  for (let i = 0; i < 4; i++) {
    const x = center - 2.5 + i
    panel(x, 2.1, 0.139, 0.92, 0.218, 0xdeeee4, 0, 0.25)
    word(['KOLACHE', 'PASTRIES', 'TACOS', 'COFFEE'][i], x, 2.164, 0.15, 0.097, enamel, 0.16)
    panel(x, 2.68, 0.143, 0.118, 0.3, iron)
    panel(x, 2.64, 0.148, 0.2, 0.065, 0xffcb80, 0, light)
    // A blue and white tiled counter under shallow trays.
    for (let j = 0; j < 6; j++) {
      const a = x + (j - 2.5) * 0.145
      panel(a, 0.65, 0.132, 0.14, 0.14, cream)
      stroke(a - 0.042, 0.68, a + 0.042, 0.76, 0.136, 0.026, 0x44699a)
      stroke(a + 0.042, 0.68, a - 0.042, 0.76, 0.136, 0.026, 0x44699a)
    }
    for (let row = 0; row < 2; row++) {
      const y = 0.84 + row * 0.23
      panel(x, y, 0.132, 0.85, 0.045, chrome)
      for (let j = 0; j < 5; j++) {
        const a = x + (j - 2) * 0.157
        panel(a, y + 0.053, 0.138, 0.13, 0.061, 0xc47e3e, 0, 0.25)
        panel(a, y + 0.097, 0.141, 0.11, 0.037, 0xe8ac56, 0, 0.25)
        panel(a, y + 0.115, 0.145, 0.05, 0.022, j % 2 ? scarlet : cream)
      }
    }
    stroke(x - 0.33, 1.23, x - 0.13, 1.43, 0.145, 0.019, 0x6d878d)
    stroke(x - 0.25, 1.24, x - 0.16, 1.33, 0.145, 0.012, 0x6d878d)
  }
  const pane = center + 1.5
  word('KINGS', pane, 2.08, 0.15, 0.119, cream, 0.14)
  word('KOLACHE', pane, 1.948, 0.15, 0.078, cream)
  for (const sign of [-1, 1]) {
    stroke(pane, 2.33, pane + sign * 0.306, 2.235, 0.15, 0.015, cream)
    stroke(pane, 1.825, pane + sign * 0.306, 1.92, 0.15, 0.015, cream)
  }
  for (let i = 0; i < 28; i++) {
    const x = pane + ((i % 4) - 1.5) * 0.216 + 0.016 * Math.cos(i),
      y = 0.443 + Math.floor(i / 4) * 0.194 + 0.024 * Math.sin(i)
    panel(x, y, 0.135, 0.165 + 0.03 * Math.sin(i), 0.165, paper[(i * 3) % 5])
    panel(x, y + 0.12, 0.142, 0.12, 0.023, iron)
    panel(x, y + 0.023, 0.143, 0.086, 0.062, [enamel, scarlet, black][i % 3])
  }
  panel(center + 2.56, 1.54, 0.153, 0.52, 0.21, azure)
  word('OPEN', center + 2.56, 1.593, 0.16, 0.098, cream, 0.15, light)
  panel(center + 2.56, 1.16, 0.149, 0.29, 0.24, cream)
  for (let i = 0; i < 4; i++) panel(center + 2.56, 1.2 + i * 0.045, 0.153, 0.18, 0.012, enamel)
  // Café furniture set tight to the wall, not in the walking lane.
  for (const a of [-13.75, -12.35, -10]) {
    const woven = a === -10,
      color = woven ? chrome : azure
    for (const x of [a - 0.205, a + 0.205]) {
      for (const d of [0.299, 0.785]) panel(x, 0, d, 0.028, 0.43, color, 0.025)
      panel(x, 0.42, 0.3, 0.028, 0.464, color, 0.028)
    }
    panel(a, 0.405, 0.79, 0.47, 0.034, woven ? gold : sky, 0.535)
    for (let i = 0; i < 5; i++) {
      panel(a, 0.54 + i * 0.072, 0.313, 0.44, 0.055, woven ? (i % 2 ? scarlet : cream) : sky, 0.021)
      if (woven) panel(a + (i - 2) * 0.093, 0.5, 0.318, 0.062, 0.385, i % 2 ? gold : cream)
    }
  }
  for (const x of [-13.05, -10.62]) {
    const color = x < -12 ? sky : gold
    panel(x, 0.655, 0.928, 0.53, 0.044, color, 0.54)
    for (const d of [0.432, 0.871])
      for (const side of [-1, 1])
        stroke(x - side * 0.208, 0.019, x + side * 0.208, 0.651, d, 0.026, color)
    panel(x + 0.06, 0.699, 0.69, 0.09, 0.123, cream, 0.085)
    panel(x + 0.06, 0.815, 0.699, 0.101, 0.018, iron, 0.103)
  }
  // Café wire, hung between brackets just below the fascia.
  const y = (i) => 3.15 - 0.403 * Math.sin((i * Math.PI) / 12)
  for (const x of [-14.8, -8.3]) panel(x, 3.11, 0.875, 0.042, 0.052, black, 0.78)
  for (let i = 0; i < 12; i++) {
    const x = -14.8 + (i * 6.5) / 12
    stroke(x, y(i), x + 6.5 / 12, y(i + 1), 0.85, 0.013, black)
    if (i % 2) {
      panel(x, y(i) - 0.075, 0.875, 0.04, 0.083, iron, 0.05)
      panel(x, y(i) - 0.144, 0.89, 0.068, 0.077, 0xffdfa4, 0.074, light)
    }
  }
}

function wine({ shop, panel }, x) {
  shop(x, 4.1, 4, 2, 'STARR WINES', brick, iron)
  for (const u of [-1.54, -0.51, 1.54]) {
    for (let i = 0; i < 7; i++) {
      const a = x + u + (i - 3) * 0.12
      panel(a, 0.935, 0.143, 0.084, 0.213, [0x4c5a39, 0x813a29, 0x606438][i % 3])
      panel(a, 1.144, 0.147, 0.032, 0.09, 0x536347)
      panel(a, 0.99, 0.15, 0.075, 0.072, i % 2 ? cream : gold)
    }
  }
}

function canopy({ panel, face }, x, w, color) {
  const l = x - w / 2,
    r = x + w / 2
  face(
    [
      [l, 2.98, 0.203],
      [r, 2.98, 0.203],
      [r, 2.63, 1.16],
      [l, 2.63, 1.16],
    ],
    color,
  )
  panel(x, 2.45, 1.17, w, 0.185, color, 0.051)
  for (const a of [l, r])
    face(
      [
        [a, 2.98, 0.203],
        [a, 2.45, 0.203],
        [a, 2.45, 1.16],
        [a, 2.63, 1.16],
      ],
      color,
      0.69,
    )
}

// Bay order and proportions from Olmsted's 321 Starr ground-floor plan
// (p. 3). The mapped bakery POI is near its east jamb, not its centre.
function starr(e) {
  const { panel, stroke, shop, word } = e
  shop(-68.22, 3.96, 4, 1, 'LOWBROW', 0x352b3c)
  for (let j = 0; j < 12; j++)
    panel(-67.225 + j * 0.075, 0.94, 0.14, 0.062, 0.34, [gold, scarlet, sky, cream][j % 4])
  for (const x of [-60.77, -48.28]) {
    shop(x, 6.85, 6, 3, 'TONG', 0x203731, 0xf3c47d)
    canopy(e, x, 6.95, 0x243a32)
    for (const u of [-2.8, -1.7, -0.53, 1.7, 2.8]) {
      panel(x + u, 1.78, 0.304, 0.32, 0.414, 0xbb4935, 0.18)
      for (let j = 0; j < 6; j++) panel(x + u, 1.815 + j * 0.065, 0.312, 0.31, 0.013, 0x792e25)
      panel(x + u, 1.729, 0.316, 0.128, 0.055, gold, 0.114, light)
    }
  }
  // Recessed steel service shutter; frosted glazing on the next unit.
  panel(-54.48, 0, 0.148, 3.23, 3.44, iron, 0.12)
  for (let j = 0; j < 33; j++) panel(-54.48, 0.07 + j * 0.098, 0.161, 2.95, 0.086, 0x667073)
  panel(-54.48, 3.305, 0.341, 3.47, 0.426, 0x414748, 0.297)
  shop(-40.22, 6.12, 6, 4, '', 0x475a62)
  for (let j = 0; j < 6; j++) if (j !== 4) panel(-42.77 + j * 1.02, 0.4, 0.149, 0.92, 1.28, 0x9baaaa)
  shop(-33.14, 6.12, 6, 2, 'ZA-YA', 0x2a2621)
  for (let j = 0; j < 10; j++) {
    const a = -35.86 + j * 0.6
    panel(a, 1.95, 0.31, 0.58, 0.48, 0x913e30, 0.03)
    stroke(a - 0.05, 2.06, a + 0.06, 2.314, 0.336, 0.047, cream)
  }
  shop(-26.47, 5.2, 5, 2, 'METROROCK')
  canopy(e, -26.47, 5.34, iron)
  for (let j = 0; j < 19; j++)
    panel(-28.917 + 0.271 * j, 2.475, 1.185, 0.089, 0.133, j % 3 ? gold : scarlet)
  shop(-20.87, 4.15, 4, 0, 'NYC FILM LAB', 0x292728)
  for (let i = 0; i < 3; i++) {
    const x = -21.39 + i * 1.04
    panel(x, 1.16, 0.14, 0.68, 0.96, cream)
    panel(x, 1.35, 0.145, 0.59, 0.7, [0xaf725b, 0x647884, 0x987e48][i])
    stroke(x - 0.24, 1.55, x + 0.161, 1.93, 0.15, 0.052, iron)
  }
  shop(-16.71, 1.876, 2, 0, '321')
  canopy(e, -16.71, 2.16, black)
  panel(-15.32, 1.44, 0.092, 0.39, 1.254, iron, 0.045)
  for (let j = 0; j < 3; j++) word('321'[j], -15.32, 2.363 - j * 0.27, 0.101, 0.194, cream)
  // Shallow planters keep the through route clear even by the café chairs.
  for (const a of [-62.5, -58.55, -50.52, -46.05, -21.28, -14.96, -7.84]) {
    panel(a, 0, 0.71, 0.51, 0.361, 0x87513b, 0.47)
    panel(a, 0.347, 0.736, 0.56, 0.06, 0xb17455, 0.52)
    for (let i = 0; i < 16; i++) {
      const theta = 2.4 * i,
        stem = 0.19 + 0.31 * Math.abs(Math.cos(theta))
      const d = 0.473 + 0.184 * Math.sin(theta)
      const x = a + 0.22 * Math.cos(theta)
      stroke(x, 0.398, x, 0.41 + stem, d, 0.015, 0x3d573b)
      stroke(
        x,
        stem + 0.35,
        x + Math.cos(theta) * 0.147,
        0.51 + stem,
        d,
        0.078,
        [0x86a946, 0x436931, 0x598341][i % 3],
      )
    }
  }
  bakery(e)
  wine(e, -4.46)
}

function cypress(e) {
  const { panel, shop } = e
  wine(e, 4.01)
  shop(10.44, 5.13, 5, 2, 'EMPANADA CITY', 0x883832)
  for (let i = 0; i < 2; i++) {
    const x = 8.945 + 2.99 * i
    panel(x, 1.17, 0.149, 0.57, 0.77, 0xf6cd83)
    panel(x, 1.34, 0.159, 0.442, 0.31, 0xb44833)
  }
  shop(16.48, 4.62, 4, 1, 'PRECYCLE', iron, cream)
  panel(16.48, 3.739, 0.612, 4.72, 0.161, 0x2d6b85, 0.53)
  shop(23.88, 6.52, 6, 2, '')
  canopy(e, 23.88, 6.58, iron)
}

// The Plasky 321 Starr aerial shows the tall climbing hall set back behind
// the terrace, a run of compressors and a striped awning over checkerboard.
function rooftop({ panel, face }) {
  const slate = 0x505459,
    concrete = 0xcccac2
  const floor = 5.36
  panel(-40, floor, -10.66, 50, 8.25, brick, 15.4)
  panel(-40, 13.6, -10.57, 50.22, 0.16, slate, 15.59)
  panel(-40, 13.75, -10.72, 49.92, 0.083, concrete, 15.3)
  for (let i = 0; i < 4; i++) {
    const d = -12.15 - 3.58 * i
    panel(-40, 13.833, d, 47, 0.125, 0x93a7ac, 2.08)
    for (let j = 0; j < 19; j++) panel(-62.5 + j * 2.5, 13.943, d, 0.08, 0.025, brick, 2.08)
  }
  for (let i = 0; i < 8; i++) panel(-17 - i * 6.28, 8.72, -10.61, 0.85, 2.53, 0x485e65)
  for (let i = 0; i < 5; i++) panel(-14.98, 7.5, -11.88 - 2.88 * i, 0.048, 3.86, 0x41555a, 1.52)
  for (const d of [-10.81, -25.88]) {
    panel(-40, 14.68, d, 49.72, 0.052, slate, 0.047)
    for (let j = 0; j <= 24; j++) panel(-64.82 + 2.067 * j, 13.79, d, 0.045, 0.89, slate, 0.047)
  }
  panel(-23.75, floor, -5.75, 26, 4.12, concrete, 4.96)
  panel(-23.75, 9.42, -5.61, 26.23, 0.143, slate, 5.15)
  panel(-12, floor, -7.176, 9, 4.12, brick, 17.14)
  panel(-12, 9.42, -7.08, 9.27, 0.132, iron, 17.28)
  for (let i = 0; i < 7; i++) {
    const x = -15.8 - i * 2.95
    panel(x, 9.56, -7.41, 1.84, 1.46, brick, 1.15)
    panel(x, 9.66, -7.39, 1.37, 1.23, 0x626763)
    for (let j = 0; j < 6; j++) panel(x, 9.73 + 0.19 * j, -7.37, 1.3, 0.042, concrete)
    panel(x, 5.54, -5.59, 1.71, 3.26, 0x3d4a4f)
    panel(x, 5.54, -5.58, 0.055, 3.26, brick)
  }
  for (let i = 0; i < 10; i++) {
    const d = -9.79 - i * 0.84
    face(
      [
        [-7.45, 8.93, d],
        [-7.45, 8.93, d - 0.84],
        [-5.62, 8.11, d - 0.84],
        [-5.62, 8.11, d],
      ],
      i % 2 ? scarlet : gold,
    )
    panel(-5.64, 7.92, d, 0.047, 0.19, i % 2 ? scarlet : gold, 0.845)
  }
  for (let i = 0; i < 10; i++)
    for (let j = 0; j < 28; j++) {
      const x = -7.35 + 0.68 * i,
        d = -6 - j * 0.68
      face(
        [
          [x, 5.395, d],
          [x, 5.395, d - 0.68],
          [x + 0.68, 5.395, d - 0.68],
          [x + 0.68, 5.395, d],
        ],
        (i + j) % 2 ? brick : slate,
      )
    }
  // Cedar troughs and a broken silhouette of clipped hedges.
  for (const x of [-6, -14, -22, -30, -38, -46, -54, -62]) {
    panel(x, floor, -0.57, 7, 0.68, 0x82654c, 0.75)
    for (let j = 0; j < 9; j++)
      panel(
        x + (j - 4) * 0.753,
        6,
        -0.52,
        0.751,
        0.36 + 0.14 * Math.cos(x + j),
        [0x69884a, 0x536a45, 0x789653][j % 3],
        0.85,
      )
  }
}

export function kolache() {
  const batch = new Batch()
  const front = elevation(batch, 96, -124),
    side = elevation(batch, -50, -39)
  front.wall(-front.width, 0)
  side.wall(0, side.width)
  starr(front)
  cypress(side)
  rooftop(front)
  return batch.pack()
}
