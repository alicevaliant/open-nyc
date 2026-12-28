import { rowFrame } from './row-frame.js'

// Heights in metres. The two parallelograms, not their enclosing site,
// carry the lanterns. Evidence and edge assignments: surveys/circle-twins.json.
const glass = (top) => ({ top, color: 0x52718c, kind: 2 })
const stone = 0x928d88,
  joint = 0x514f51,
  steel = 0xabbac2,
  dark = 0x192c40,
  warm = 9.25,
  cool = 9.375

export const shells = {
  17: { top: 14, color: stone, kind: 1 },
  28: { top: 34, color: stone, kind: 0 },
  33: { top: 42, color: 0x445a6c, kind: 0 },
  36: { top: 46, color: 0x436476, kind: 0 },
  43: glass(55),
  44: glass(55),
  48: glass(76),
  56: glass(102),
  57: glass(96),
  58: glass(96),
  60: glass(107),
  80: glass(191),
  81: glass(191),
  82: { top: 0, color: stone, kind: 0 },
  83: glass(228),
  84: glass(228),
}

function pane(f, l, y, r, h, z, color, kind = 0) {
  f.face(
    [
      [l, y, z],
      [r, y, z],
      [r, h, z],
      [l, h, z],
    ],
    color,
    kind,
  )
}

function brace(f, l, y, r, h, z, color) {
  f.face(
    [
      [l, y, z],
      [r, h, z],
      [r, h + 0.22, z],
      [l, y + 0.22, z],
    ],
    color,
  )
}

// Unroll the arc first: five architectural bays do not correspond to five
// equal map chords. Split the horizontal layers at each footprint crease.
function arcade(frames, bays, columns, corner = false) {
  const span = frames.reduce((sum, f) => sum + f.length, 0),
    pitch = span / bays
  let start = 0
  for (const f of frames) {
    function strip(l, y, r, h, z, color, kind) {
      const a = Math.max(0, l - start),
        b = Math.min(f.length, r - start)
      if (a + 0.003 < b) pane(f, a, y, b, h, z, color, kind)
    }
    function trim(l, y, r, h, depth, color) {
      const a = Math.max(0, l - start),
        b = Math.min(f.length, r - start)
      if (a + 0.003 < b) f.box(a, y, 0.04, b, h, depth, color)
    }
    strip(0, -0.68, span, 34, 0.045, stone)
    for (let y = 0; y < 34; y += 1.16) strip(0, y, span, y + 0.04, 0.06, joint)
    for (let i = 0; i < bays; i++) {
      const l = pitch * (i + 0.15),
        r = pitch * (i + 0.85)
      if (r <= start || l >= start + f.length) continue
      strip(l - 0.16, -0.68, r + 0.16, 31.6, 0.08, dark)
      // A storefront, five high lights and the recessed upper ribbon above.
      for (let j = 0; j < 6; j++) {
        const y = -0.68 + j * 5.4,
          h = y + 4.65
        const lit = !j || (i * 2 + j) % 7 === 1
        strip(
          l,
          y,
          r,
          h,
          0.11,
          lit ? 0xb69f84 : [0x455968, 0x647d8e, 0x91adc3][Math.floor(j / 2)],
          lit ? warm : cool,
        )
        strip(l, h - 1.42, r, h - 1.32, 0.16, dark)
        strip(l, h, r, h + 0.1, 0.16, steel)
      }
      for (let k = 1; k < columns; k++) {
        const x = l + ((r - l) * k) / columns
        strip(x - 0.07, -0.68, x + 0.07, 31.55, 0.19, dark)
        strip(x, -0.68, x + 0.035, 31.55, 0.21, steel)
      }
      trim(l - 0.32, -0.68, l - 0.16, 31.6, 0.28, 0x706d68)
      trim(r + 0.16, -0.68, r + 0.32, 31.6, 0.28, 0xafa9a2)
      trim(l - 0.32, 31.6, r + 0.32, 31.84, 0.28, joint)
      trim(l, 4.03, r, 4.36, 0.83, steel)
      strip(l, 3.92, r, 4.03, 0.84, joint)
      for (let k = 0; k < columns; k++) {
        const x = l + ((r - l) * (k + 0.5)) / columns
        strip(x - 0.46, -0.68, x + 0.46, 1.63, 0.15, 0x504b4d, cool)
        strip(x - 0.4, 0.15, x + 0.4, 1.54, 0.17, 0x8d867b, warm)
        strip(x - 0.065, 3.15, x + 0.065, 3.27, 0.18, 0xffe6ad, 9)
      }
    }
    if (corner) {
      // Three-storey, fine-framed glass end bay turns onto 60th.
      const a = span - pitch * 0.82
      strip(a, -0.68, span, 19.8, 0.35, 0x587381, cool)
      for (let i = 0; i < 6; i++) {
        const x = a + ((span - a) * i) / 6
        strip(x, -0.68, x + 0.09, 19.8, 0.38, steel)
      }
      for (let i = 1; i <= 10; i++) strip(a, i * 2 - 0.4, span, i * 2 - 0.3, 0.4, steel)
      trim(a, 4.4, span, 4.73, 1.95, dark)
    }
    f.box(0, 33.68, 0, f.length, 34, 0.32, joint)
    start += f.length
  }
}

function ribbon(f, bottom, top, rows) {
  const w = f.length,
    n = Math.round(w / 1.75)
  pane(f, 0, bottom, w, top, 0.04, 0x7694ac, cool)
  for (let k = 1; k < n; k++) {
    const x = (w * k) / n
    pane(f, x - 0.055, bottom, x + 0.055, top, 0.1, dark)
  }
  for (let k = 0; k < rows; k++) {
    const y = bottom + ((top - bottom) * k) / rows
    pane(f, 0, y, w, y + 0.15, 0.14, dark)
  }
  f.box(0, top - 0.3, 0, w, top, 0.26, steel)
}

function greatRoom(f) {
  const w = f.length,
    l = (w - 26) / 2,
    r = w - l
  // The viewer is opaque. Layer the side galleries, warm soffit and bridge
  // under the fine net rather than pretending to model a walkable interior.
  pane(f, l, -0.68, r, 41, 0.06, 0x425364, cool)
  for (let j = 0; j < 3; j++) {
    const y = j * 5.4 - 0.68
    pane(f, l + 2, y, r - 2, y + 4.5, 0.1, j ? 0xa68c69 : 0xe5bd84, warm)
    pane(f, l, y + 4.5, r, y + 4.95, 0.11, 0xbfb5a2)
    for (let k = 0; k < 11; k++) {
      const x = l + 2.9 + k * 2
      pane(f, x, y + 3.85, x + 0.3, y + 4, 0.15, 0xffdfaf, 9)
    }
  }
  for (const x of [l + 1, r - 4]) {
    brace(f, x, 0, x + 3, 14, 0.2, dark)
    brace(f, x + 0.28, 0, x + 3.28, 14, 0.2, steel)
  }
  pane(f, l, 18, r, 22, 0.12, 0xb7a791, warm)
  for (let k = 1; k <= 5; k++) {
    const x = l + (26 * k) / 6
    if (k === 3) pane(f, x - 0.11, 18, x + 0.11, 22, 0.16, dark)
    else brace(f, x + (3 - k) * 0.6, 18, x, 21.8, 0.16, dark)
  }
  pane(f, l, 22, r, 23, 0.17, 0x2b3540)
  pane(f, l, 23, r, 40, 0.13, 0x647989, cool)
  for (let i = 1; i <= 8; i++) {
    for (let j = 0; j < 5; j++) {
      const x = w / 2 + (i - 4.5) * (2.3 + j * 0.24),
        y = 27 + j * 2.85
      pane(f, x - 0.09, y, x + 0.09, y + 0.16, 0.19, 0xffdcaa, 9)
    }
  }
  // Nominal outer panes 1.22 m wide x 2.14 m high (sbp). The truss
  // occupies the remaining height; clamp plates mark the cable crossings.
  for (let i = 1; i < 21; i++) {
    const x = l + (26 * i) / 21
    pane(f, x - 0.065, -0.68, x + 0.065, 40, 0.24, steel)
    for (let j = 1; j < 19; j++) {
      const y = j * 2.14 - 0.68
      pane(f, x - 0.098, y - 0.09, x + 0.098, y + 0.09, 0.29, dark)
    }
  }
  for (let j = 1; j < 19; j++) {
    const y = j * 2.14 - 0.68
    pane(f, l, y - 0.06, r, y + 0.06, 0.26, steel)
  }
  for (let i = 0; i <= 10; i++) {
    const x = l + i * 2.6
    f.box(x - 0.09, -0.68, 0.31, x + 0.09, 5.5, 0.55, dark)
  }
  f.box(l, 5.4, 0, r, 5.86, 2.45, dark)
  pane(f, l, 5.72, r, 5.86, 2.47, steel)
  for (const x of [0, r]) f.box(x, -0.68, 0, x + l, 44.32, 0.53, joint)
  f.box(l, 40, -0.85, r, 44.32, 0.27, 0x728492)
  for (let k = 0; k < 6; k++) {
    const a = l + (k * 26) / 6,
      b = a + 26 / 6
    pane(f, a, 40, a + 0.18, 44.32, 0.36, steel)
    brace(f, a, k < 3 ? 44 : 40, b, k < 3 ? 40 : 44, 0.38, steel)
  }
}

function lantern(f) {
  const w = f.length
  pane(f, 0, 210, w, 228, 0.08, 0x30465a)
  // Six dark glass leaves. Their silver leading edges run down past the
  // lantern to the shoulder; only the five inner seams are illuminated.
  for (let k = 0; k < 6; k++) {
    const x = (w * k) / 6,
      r = (w * (k + 1)) / 6
    f.face(
      [
        [x, 210, 0.13],
        [r, 210, 0.62],
        [r, 228, 0.62],
        [x, 227.4, 0.13],
      ],
      0x648298,
      cool,
    )
    for (let y = 212; y < 228; y += 3) pane(f, x, y, r, y + 0.18, 0.65, dark)
    f.box(x, 191, 0, x + 0.28, 228, 0.86, steel)
    if (k) pane(f, x, 192, x + 0.28, 227, 0.9, 0x9ccaff, 9)
  }
}

export function twins(m, { part, r }) {
  const edge = (i) => rowFrame(m, r[i + 1], r[i])
  if (part === 28) {
    arcade([28, 27, 26, 25, 24].map(edge), 5, 5)
    arcade([edge(20)], 1, 5)
    arcade([edge(19)], 3, 3, true)
    for (const i of [18, 32]) {
      const f = edge(i)
      ribbon(f, -0.68, 7, 3)
      for (let j = 0; j < 4; j++) ribbon(f, 9 + j * 6, 13 + j * 6, 3)
    }
  } else if (part === 33) {
    greatRoom(edge(23))
    for (const i of [15, 19, 26, 28, 31, 34, 37]) ribbon(edge(i), 34, 42, 5)
  } else if (part === 36) {
    for (const i of [0, 1, 2]) {
      const f = edge(i),
        w = f.length
      ribbon(f, -0.68, 45, 13)
      for (let j = 0; j < 13; j++) {
        const y = j * 3.45
        brace(f, 0, j % 2 ? y : y + 3.2, w, j % 2 ? y + 3.2 : y, 0.31, steel)
      }
      f.box(0, 44.94, -0.2, w, 46, 1, joint)
    }
  } else if (part === 83 || part === 84) {
    lantern(edge(2))
    lantern(edge(0))
  }
}
