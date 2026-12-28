import { rowFrame } from './row-frame.js'
import { lettering } from './lettering.js'

// Module counts and left-to-right runs from surveys/circle-museum.json.
// Keep the 45 m map ledge; the inset mechanical cap is a separate map part.
const ledge = 45,
  base = 4.3,
  grade = -0.68
export const shells = { 34: { top: ledge, color: 0xe8e5db, kind: 0 } }

// Clip in ceramic modules, not metres: the H spans two unequal map facets.
function wall(m, r, edge, start, end) {
  const f = rowFrame(m, r[edge + 1], r[edge]),
    pitch = f.length / (end - start),
    x = (i) => (i - start) * pitch
  function strip(l, b, r, t, d, color, kind = 0) {
    const a = x(Math.max(l, start)),
      c = x(Math.min(r, end))
    if (c > a)
      f.face(
        [
          [a, b, d],
          [c, b, d],
          [c, t, d],
          [a, t, d],
        ],
        color,
        kind,
      )
  }
  return { ...f, x, strip, start, end, pitch }
}

function ceramic({ strip, start, end }) {
  const glaze = [0xece9e2, 0xe6e5dd, 0xeae8dd, 0xe9e7df, 0xe4e3dd]
  for (let i = start; i < end; i++) {
    strip(i, base, i + 1, ledge, 0.013, glaze[i % glaze.length])
    strip(i, base, i + 0.035, ledge, 0.03, 0xd4d0c9)
  }
  // 6-inch tile height. Pick out every second joint above the lower gallery.
  for (let i = 1; i * 0.1524 < ledge - base; i += i < 33 ? 1 : 2) {
    const y = base + i * 0.1524
    strip(start, y - 0.017, end, y, 0.021, 0xdcd9d0)
  }
}

// Fritted lights alternate with thin dark slots. The horizontal cuts are
// narrower at the outer face than the openings through the structural wall.
function ribbon({ strip }, left, right, heights) {
  heights.forEach((y, i) => {
    strip(left, y - 0.155, right, y + 0.155, 0.089, 0x18212a)
    for (let j = left + 1; j < right; j++)
      strip(j - 0.024, y - 0.155, j + 0.024, y + 0.155, 0.097, 0x545e62)
    const x = i % 2 ? left : right - 1,
      b = i ? heights[i - 1] + 0.155 : base
    strip(x, b, x + 1, y - 0.155, 0.05, 0x37454a)
    strip(x + 0.044, b, x + 0.956, y - 0.155, 0.062, 0x97b3bb, 9.375)
    strip(x, b + 0.81, x + 1, b + 0.85, 0.07, 0x576366)
  })
}

function glazing({ strip }, left, right, bottom, top) {
  strip(left, bottom, right, top, 0.042, 0x617989)
  for (let i = left; i < right; i++) {
    strip(i + 0.031, bottom, i + 0.969, top, 0.054, bottom === base ? 0xa0b6bb : 0x617989, 9.375)
    // Clear dining floor set between much paler screened windows.
    if (bottom <= 36.1 && top >= 40.1) {
      const lit = i % 4 === 2
      strip(i + 0.043, 36.1, i + 0.957, 40.1, 0.065, lit ? 0x705b51 : 0x354f62, lit ? 9.25 : 9.375)
      strip(i + 0.043, 39.51, i + 0.957, 40.1, 0.07, 0x2a3b45)
      strip(i + 0.043, 36.1, i + 0.075, 40.1, 0.073, 0x9ca4a4)
    }
  }
  for (const y of [6, 9.2, 14.05, 18.85, 24.1, 28.25, 32.15, 36.1, 40.1, 41.4])
    if (y > bottom && y < top) strip(left, y - 0.028, right, y + 0.028, 0.077, 0x536373)
}

// Silhouettes in the glass wrap, not an open colonnade. Round heads ghost
// through the frit; the stems and flared shoulders show below the transom.
function arcade(f, columns) {
  const { strip, start, end, x, face } = f
  strip(start, grade, end, 2, 0.04, 0x42555d, 9.375)
  strip(start, 2, end, base, 0.04, 0xa6bcbf, 9.375)
  for (const c of columns) {
    const a = x(c)
    strip(c - 0.34, grade, c + 0.34, 1.15, 0.056, 0xc2bcaa)
    face(
      [
        [x(c - 0.34), 1.15, 0.056],
        [x(c + 0.34), 1.15, 0.056],
        [x(c + 0.91), 2, 0.056],
        [x(c - 0.91), 2, 0.056],
      ],
      0xc2bcaa,
    )
    const rim = (i) => [
      a + 0.91 * Math.sin((i * Math.PI) / 6),
      3.12 + Math.cos((i * Math.PI) / 6),
      0.052,
    ]
    for (let i = 0; i < 12; i++) face([[a, 3.12, 0.052], rim(i), rim(i + 1)], 0xb6c9c8)
  }
  for (let i = start; i < end; i++) {
    strip(i, grade, i + 0.065, base, 0.075, 0x39484d)
    strip(i, grade, i + 0.018, base, 0.079, 0x92a2a5)
  }
  f.box(0, base - 0.045, 0.035, f.length, base, 0.115, 0x625e58)
  strip(start, grade, end, grade + 0.14, 0.083, 0x88847b)
}

function entry(f) {
  const { strip, box, x } = f
  strip(11, grade, 19, base, 0.09, 0x192730)
  for (let i = 11; i < 19; i++) {
    strip(i + 0.05, grade, i + 0.95, 2.34, 0.1, 0x485c61, 9.375)
    if (i >= 13 && i < 17) {
      const u = x(i % 2 ? i + 0.84 : i + 0.16)
      box(u - 0.023, 0.08, 0.105, u + 0.023, 1.47, 0.21, 0xe0d6bd)
    }
  }
  for (const i of [11, 19]) box(x(i) - 0.06, grade, 0.082, x(i) + 0.06, base, 0.32, 0x585955)
  box(x(11), 2.38, 0.106, x(19), 2.51, 0.42, 0x919591)
  lettering(f, 'MUSEUM OF ARTS AND DESIGN', x(15), 3.04, 0.12, 6.8 * f.pitch, 0.29, 0xf9f7ee)
}

export function museum(m, { r }) {
  const east = wall(m, r, 2, 0, 30),
    west = wall(m, r, 4, 0, 16),
    rear = wall(m, r, 3, 0, 40),
    front = wall(m, r, 1, 0, 20),
    bend = wall(m, r, 0, 20, 30)
  for (const f of [east, west, rear, front, bend]) ceramic(f)
  arcade(east, [2, 6.25, 10.5, 14.75, 19, 23.25, 27.5])
  arcade(west, [2, 6, 10, 14])
  // Rear not covered by the photo set. Continue only the wrap and ceramic grid.
  arcade(rear, [2, 6.5, 11, 15.5, 20, 24.5, 29, 33.5, 38])
  arcade(front, [2, 6, 10])
  arcade(bend, [22, 25.25, 28.5])
  entry(front)
  for (const f of [front, bend]) {
    ribbon(f, 10, 23, [9.2, 14.05, 18.85, 24.1])
    glazing(f, 3, 10, 28.25, ledge)
    glazing(f, 10, 17, 36.1, 40.1)
    glazing(f, 17, 23, 24.1, ledge)
    glazing(f, 27, 30, base, 24.1)
    f.strip(0, 28.1, 10, 28.4, 0.089, 0x18212a)
    f.strip(27, 23.95, 30, 24.25, 0.089, 0x18212a)
  }
  ribbon(east, 1, 18, [9.2, 14.05, 18.85, 24.1])
  glazing(east, 27, 30, base, 28.25)
  glazing(east, 0, 10, 28.25, ledge)
  glazing(east, 15, 18, 24.1, ledge)
  for (const [l, h] of [
    [0, 10],
    [27, 30],
  ])
    east.strip(l, 28.1, h, 28.4, 0.089, 0x18212a)
  const sign = east.x(25.5)
  east.box(sign - 0.43, base, 0.04, sign + 0.43, 14.5, 0.16, 0xbb251f)
  const vertical = {
    face: (p, ...args) =>
      east.face(
        p.map(([x, y, z]) => [sign + y, 9.4 - x, z]),
        ...args,
      ),
  }
  lettering(vertical, 'MUSEUM OF ARTS AND DESIGN', 0, -0.25, 0.18, 9.5, 0.5, 0xfff5ee)
  glazing(west, 3, 8, 24.1, ledge)
  west.strip(0, 23.95, 8, 24.25, 0.089, 0x18212a)
  ribbon(west, 13, 16, [9.2, 14.05, 18.85, 24.1, 28.25, 32.15])
  for (let i = 0; i < 60; i++) {
    const y = 32.33 + i * 0.21
    west.strip(13, y, 16, y + 0.09, 0.05, 0x908d7f)
  }
}
