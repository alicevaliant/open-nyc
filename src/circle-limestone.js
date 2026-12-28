import { rowFrame } from './row-frame.js'

// The House, not the taller Broadway tower. The first terrace is 45.84 m
// above the CPW sidewalk. Keep the tile's five upper parts and their steps.
const grade = -0.68,
  stone = 0xe3d9c9,
  trim = 0xf0e5d3,
  seam = 0xb5aa9c,
  reveal = 0x514b43,
  metal = 0x25262a,
  bronze = 0x76604b
export const shells = { 113: { top: 45.84 + grade, color: stone, kind: 0 } }

// Four base rows, six tall tripartite bays, one break, three to the terrace.
const pitch = 3.23
const floor = (n) => (n === 1 ? grade : grade + 3.55 + (n - 2) * pitch)

function panel(f, x, y, w, h, z, color, kind = 0) {
  const a = x - w / 2,
    b = x + w / 2
  f.face(
    [
      [a, y, z],
      [b, y, z],
      [b, y + h, z],
      [a, y + h, z],
    ],
    color,
    kind,
  )
}

function courses(f) {
  const w = f.length
  panel(f, w / 2, grade, w, 0.53, 0.015, 0xbeb3a5)
  const course = (floor(5) - grade) / 24
  for (let i = 1; i < 24; i++) {
    const y = grade + i * course
    panel(f, w / 2, y, w, 0.022, 0.022, seam)
    if (i < 12 && w > 40) {
      for (let j = 0.5 + (i % 2) / 2; j < 44; j++) {
        panel(f, (j * w) / 44, y, 0.016, course, 0.019, 0xc8beb0)
      }
    }
  }
  for (const n of [3, 4, 5, 12, 15]) {
    const y = floor(n)
    panel(f, w / 2, y - 0.15, w, 0.23, 0.034, seam)
    if (n !== 3) f.box(0, y, 0, w, y + 0.12, n === 4 ? 0.32 : 0.18, trim)
  }
}

// A narrow punched opening, a paired sash or a broad three-light bay.
function light(f, x, n, width, divisions = [], stacked = false, door = false) {
  const y = floor(n) + (door ? 0 : stacked ? 0.15 : 0.49),
    h = door ? 2.84 : stacked ? 2.72 : 2.17,
    z = stacked ? 0.135 : 0.055,
    seed = Math.round(13 * x) + n * 17 + n * n,
    lit = seed % 9 < 2
  panel(f, x, y, width, h, z, reveal)
  panel(
    f,
    x,
    y + 0.05,
    width - 0.1,
    h - 0.14,
    z + 0.015,
    lit ? 0x918575 : [0x50606a, 0x6d838a, 0x7f9291, 0x425260][seed % 4],
    lit ? 9.25 : 9.375,
  )
  panel(f, x, y + h * 0.79, width, 0.065, z + 0.03, trim)
  for (const offset of divisions) {
    panel(f, x + offset * width, y, 0.08, h, z + 0.04, trim)
  }
  if (stacked) {
    panel(f, x, y + 0.26, width, 0.06, z + 0.03, trim)
    if (n !== 5 && n !== 12) {
      panel(f, x, y - 0.49, width, 0.46, 0.12, seam)
      for (let i = -4; i <= 4; i++)
        panel(f, x + (i * width) / 9, y - 0.45, width / 10, 0.38, 0.14, stone)
    }
  }
}

function balcony(f, x, y, w) {
  const a = x - w / 2,
    b = x + w / 2,
    count = Math.ceil(w / 1.75)
  f.box(a, y - 0.21, 0, b, y + 0.1, 0.62, stone)
  for (const h of [0.17, 1]) f.box(a, y + h, 0.48, b, y + h + 0.05, 0.56, metal)
  for (let i = 0; i <= count; i++) {
    const u = a + 0.18 + ((w - 0.36) * i) / count
    panel(f, u, y + 0.1, 0.045, 0.93, 0.54, metal)
    for (const sign of [-1, 1]) panel(f, u + sign * 0.13, y + 0.18, 0.03, 0.85, 0.535, metal)
    if (i === 0 || i === count || i % 3 === 0) {
      f.box(u - 0.12, y - 0.55, 0, u + 0.12, y - 0.21, 0.39, stone)
    }
  }
}

// Sweep the shouldered profile both over the door and along the canopy.
function arch(f, x, y, w, rise, z, depth, color, edge) {
  const profile = [0.03, 0.17, 0.45, 0.76, 0.9, 0.98, 1, 0.98, 0.9, 0.76, 0.45, 0.17, 0.03]
  function top(i, d) {
    return [x + w * (i / 12 - 0.5), y + rise * profile[i], d]
  }
  for (let i = 0; i < 12; i++) {
    const a = top(i, depth),
      b = top(i + 1, depth)
    f.face([[a[0], y - 0.18, depth], [b[0], y - 0.18, depth], b, a], color)
    f.face([a, b, top(i + 1, z), top(i, z)], color)
    f.face([a, b, [b[0], b[1] + 0.065, depth], [a[0], a[1] + 0.065, depth]], edge)
  }
}

// Narrow brass strokes on the valance; coordinates in a 4 × 6 letter grid.
function valance(f, x) {
  const letters = {
    F: [
      [0, 0, 0.5, 6],
      [0, 5.5, 4, 0.5],
      [0, 2.75, 3, 0.5],
    ],
    I: [[1.75, 0, 0.5, 6]],
    T: [
      [0, 5.5, 4, 0.5],
      [1.75, 0, 0.5, 6],
    ],
    E: [
      [0, 0, 0.5, 6],
      [0, 5.5, 4, 0.5],
      [0, 2.75, 3, 0.5],
      [0, 0, 4, 0.5],
    ],
    N: [
      [0, 0, 0.5, 6],
      [3.5, 0, 0.5, 6],
    ],
  }
  const k = 0.026,
    brass = 0xe2d7be
  for (const [i, letter] of [...'FIFTEEN'].entries()) {
    const a = x + (6 * i - 20) * k
    for (const [l, y, w, h] of letters[letter]) {
      panel(f, a + (l + w / 2) * k, 2.89 + y * k, w * k, h * k, 2.616, brass)
    }
    if (letter === 'N') {
      f.face(
        [
          [a, 3.046, 2.616],
          [a + 0.014, 3.046, 2.616],
          [a + 0.104, 2.89, 2.616],
          [a + 0.09, 2.89, 2.616],
        ],
        brass,
      )
    }
  }
}

function portal(f) {
  const x = f.length / 2,
    head = floor(3) - 1.4
  for (const [width, y, z, color] of [
    [4, head, 0.16, seam],
    [2.95, head - 0.5, 0.2, trim],
    [2.7, head - 0.6, 0.24, metal],
  ]) {
    panel(f, x, grade, width, y - grade - 0.18, z, color)
    arch(f, x, y, width, width * 0.25, z - 0.03, z, color, reveal)
  }
  f.box(x - 0.2, head + 0.88, 0.12, x + 0.2, head + 1.58, 0.36, stone)
  for (const sign of [-1, 1]) {
    const u = x + sign * 3.24
    f.box(u - 0.3, 1.88, 0, u + 0.3, 4.6, 0.12, metal)
    f.box(u - 0.33, 1.86, 0.11, u + 0.33, 2.96, 0.5, metal)
    f.face(
      [
        [u - 0.33, 1.86, 0.5],
        [u, 1.46, 0.31],
        [u + 0.33, 1.86, 0.5],
      ],
      bronze,
    )
    for (let i = -1; i <= 1; i++) {
      panel(f, u + i * 0.16, 1.92, 0.114, 0.98, 0.51, 0xbca57f, 9)
      panel(f, u + i * 0.16, 2.96, 0.026, 1.57, 0.14, bronze)
    }
    const leaf = x + sign * 0.61
    panel(f, leaf, grade, 1.2, 3.24, 0.27, bronze)
    panel(f, leaf, grade + 0.37, 1, 2.6, 0.29, 0x413b34, 9.25)
    f.box(leaf - sign * 0.44 - 0.03, 0.14, 0.28, leaf - sign * 0.44 + 0.03, 1.1, 0.38, 0xc7a266)
  }
  for (let i = -5; i <= 5; i++) panel(f, x + i * 0.21, 2.6, 0.033, 1.42, 0.28, bronze)
  f.box(x - 1.68, 2.55, 0, x + 1.68, 2.82, 2.61, metal)
  arch(f, x, 2.86, 3.35, 0.92, 0.28, 2.6, 0x383941, trim)
  valance(f, x)
}

function parkFront(f) {
  courses(f)
  const center = f.length / 2
  for (const sign of [-1, 1]) {
    const at = (x) => center + sign * x
    for (let n = 1; n <= 14; n++) {
      if (n >= 3) {
        for (const x of [0.94, 2.82]) light(f, at(x), n, 1.24, [], false, n === 5)
      }
      for (const x of [11.95, 13.95, 21.36, 23.36]) light(f, at(x), n, 1.27)
      for (const x of [16.48, 18.86]) light(f, at(x), n, 1.87, [0])
      for (const x of [7.66, 27]) {
        const u = at(x)
        if (n === 1) {
          light(f, u, 1, 1.64, [0])
          f.box(u - 1.07, 2.28, 0, u + 1.07, 2.47, 0.15, trim)
        } else if (n >= 12 && x === 27) {
          for (const dx of [-2.03, 0, 2.03]) light(f, u + dx, n, 1.63, [0])
        } else if (n <= 4 || n === 11) {
          for (const dx of [-1.65, 0, 1.65]) light(f, u + dx, n, 1.26)
        } else light(f, u, n, 4.52, [-0.21, 0.21], true)
      }
    }
    for (const x of [7.66, 27]) {
      const u = at(x)
      for (const [first, last] of [
        [5, 10],
        [12, 14],
      ]) {
        if (x === 27 && first === 12) continue
        f.box(u - 2.38, floor(first), 0, u + 2.38, floor(last + 1) - 0.21, 0.11, seam)
      }
      if (x !== 27) balcony(f, u, floor(12), 5)
    }
    balcony(f, at(27), floor(5), 5)
  }
  balcony(f, center, floor(5), 20.4)
  portal(f)
}

function streetReturn(f) {
  courses(f)
  for (let n = 1; n <= 14; n++) {
    const count = n <= 4 ? 7 : 6
    for (let i = 0; i < count; i++) {
      const x = (f.length * (i + 0.54)) / (count + 0.08),
        door = n === 1 && (i === 1 || i === 3)
      light(f, x, n, door ? 1.69 : 2.54, [-0.29, 0.29], false, door)
    }
  }
  balcony(f, f.length / 2, floor(3), f.length * 0.56)
}

export function limestone(m, { r }) {
  const wall = (i) => rowFrame(m, r[i + 1], r[i])
  parkFront(wall(11))
  streetReturn(wall(10))
  streetReturn(wall(12))
  // The south wall crosses a short, nearly collinear map seam at the west end.
  const end = wall(0)
  courses(end)
  for (let n = 1; n <= 10; n++) light(end, end.length / 2, n, 1.8, [0])
  for (const i of [1, 3, 5, 7, 9]) {
    const f = wall(i)
    for (let n = 2; n <= 14; n++) {
      for (let j = 0; j < 4; j++) {
        panel(f, (f.length * (j + 0.5)) / 4, floor(n) + 0.49, 1.7, 2.17, 0.06, 0x607077, 9.375)
      }
    }
  }
}
