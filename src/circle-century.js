import { rowFrame } from './row-frame.js'

// 25 CPW. Local x runs north from W 62nd; depth into the courtyard is -z.
// Terrace levels and the six window stacks: surveys/circle-century.json.
const brick = 0xd0b996,
  limestone = 0xe2cda9,
  band = 0xaf9179,
  rust = 0x914f3b,
  bronze = 0x53372e,
  granite = 0xaa7e70,
  pitch = 3.03

export const shells = { 134: { top: 33, color: brick, kind: 0 } }

function panel(f, l, r, y, h, z, color, kind = 0) {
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

function pane(f, x, y, w, z, divisions = 1, height = 1.78) {
  const l = x - w / 2,
    r = x + w / 2,
    lit = Math.floor(x * 11 + y * 7) % 9 < 2
  panel(f, l, r, y, y + height, z, lit ? 0x767377 : 0x46505a, lit ? 9.25 : 9.375)
  if (divisions === 1) return
  for (let i = 1; i < divisions; i++) {
    const a = l + (w * i) / divisions
    panel(f, a - 0.033, a + 0.033, y, y + height, z + 0.012, bronze)
  }
  for (const a of [y + 0.27, y + height - 0.31]) panel(f, l, r, a, a + 0.058, z + 0.014, bronze)
}

// Five tilted casements over continuous rust-red brick spandrels. These
// living room sills are lower than the flat casements in the adjacent band.
function bow(f, x, rows) {
  const offset = [0.03, 0.19, 0.27, 0.27, 0.19, 0.03]
  for (let i = 0; i < 5; i++) {
    const l = x + (i - 2.5) * 0.46,
      r = l + 0.46,
      a = offset[i],
      b = offset[i + 1],
      top = 3.42 + pitch * (rows - 1) + 1.84
    f.face(
      [
        [l, 3.42, a],
        [r, 3.42, b],
        [r, top, b],
        [l, top, a],
      ],
      rust,
    )
    if (i) panel(f, l - 0.032, l + 0.032, 3.42, top, a + 0.02, bronze)
    for (let n = 0; n < rows; n++) {
      const y = 3.44 + n * pitch,
        h = y + 1.8
      f.face(
        [
          [l, y, a + 0.01],
          [r, y, b + 0.01],
          [r, h, b + 0.01],
          [l, h, a + 0.01],
        ],
        0x45505a,
        (n + Math.round(x)) % 4 ? 9.375 : 9.25,
      )
      if (n < 4)
        for (const t of [y + 0.26, h - 0.32]) {
          f.face(
            [
              [l, t, a + 0.024],
              [r, t, b + 0.024],
              [r, t + 0.06, b + 0.024],
              [l, t + 0.06, a + 0.024],
            ],
            bronze,
          )
        }
    }
  }
}

function portal(f, c) {
  const metal = 0xe2dcca,
    canopy = 0x3a2724
  f.box(c - 3.12, -0.68, 0, c + 3.12, 3.75, 0.14, granite)
  panel(f, c - 1.14, c + 1.14, -0.62, 2.45, 0.16, 0x322f29, 9.25)
  for (const side of [-1, 1]) {
    const x = c + side * 0.56,
      p = c + side * 2.14
    for (const u of [-0.53, -0.12, 0, 0.12, 0.53]) {
      panel(f, x + u - 0.024, x + u + 0.024, -0.62, 2.22, 0.19, metal)
    }
    for (let i = 0; i < 10; i++) panel(f, x - 0.55, x + 0.55, i * 0.23, i * 0.23 + 0.024, 0.2, metal)
    f.box(p - 0.84, -0.68, 0.15, p + 0.84, 0.12, 0.98, granite)
    for (const d of [-0.4, 0.4]) f.box(p + d - 0.32, 0.12, 0.25, p + d + 0.32, 1.49, 0.87, 0x354028)
    f.box(p - 0.03, -0.68, 3.55, p + 0.03, 2.54, 3.61, metal)
  }
  f.box(c - 2.22, 2.52, 0.1, c + 2.22, 2.97, 3.68, canopy)
  f.face(
    [
      [c - 2.22, 2.97, 3.68],
      [c + 2.22, 2.97, 3.68],
      [c, 3.35, 3.68],
    ],
    canopy,
  )
  for (const s of [-1, 1]) {
    const x = c + s * 2.22
    f.face(
      [
        [x, 2.97, 0.12],
        [x, 2.97, 3.68],
        [c, 3.35, 3.68],
        [c, 3.35, 0.12],
      ],
      canopy,
    )
  }
}

function park(f) {
  const w = f.length,
    c = w / 2
  panel(f, 0, w, -0.68, 0.05, 0.012, granite)
  panel(f, 0, w, 0.05, 6.06, 0.012, 0xd7bb94)
  portal(f, c)
  for (const s of [-1, 1]) {
    const x = (d) => c + s * d
    for (const d of [6.2, 10.4]) bow(f, x(d), 14)
    bow(f, x(22.7), 16)
    for (const d of [6.15, 10.3, 13.45, 17.35, 20.7, 23.75]) {
      pane(f, x(d), d === 17.35 ? -0.6 : 0.13, 2.04, 0.046, 4)
    }
    pane(f, x(28.1), -0.56, 6.32, 0.054, 6, 2.99)
    for (let n = 0; n < 16; n++) {
      const y = 3.76 + n * pitch
      if (n < 14) {
        const a = x(15.92)
        panel(f, a - 4.3, a + 4.3, y, y + 1.84, 0.028, band)
        panel(f, x(8.3) - 0.9, x(8.3) + 0.9, y, y + 1.84, 0.028, band)
        panel(f, a - 4.3, a + 4.3, y - 0.075, y, 0.054, limestone)
        if (s > 0) panel(f, c - 4.96, c + 4.96, y, y + 1.84, 0.028, band)
        pane(f, x(2.07), y, 2.13, 0.05, 4)
        pane(f, x(13.6), y, 0.81, 0.05)
        pane(f, x(15.76), y, 0.81, 0.05)
        pane(f, x(19.05), y, 2.12, 0.05, 4)
      }
      pane(f, x(c - 3.25), y, 6.48, 0.048, 8)
    }
  }
}

// The cross-street and court windows reuse the same pane on turned walls.
function wall(f, x, z, dx, dz) {
  return {
    face(points, ...rest) {
      f.face(
        points.map(([u, y, v]) => [x + dx * u - dz * v, y, z + dz * u + dx * v]),
        ...rest,
      )
    },
  }
}

function windows(f, l, r, y, n, z = 0.04) {
  for (let i = 0; i < n; i++) pane(f, l + ((r - l) * (i + 0.5)) / n, y, 1.27, z)
}

function balcony(f, l, r, y, z) {
  f.box(l, y - 0.29, z - 0.1, r, y, z + 1.07, limestone)
  panel(f, l, r, y + 0.83, y + 0.92, z + 1.03, bronze)
  const count = Math.round((r - l) / 0.72)
  for (let i = 0; i < count; i++) {
    const a = l + ((r - l) * i) / count,
      b = l + ((r - l) * (i + 1)) / count,
      h = i % 2 ? y : y + 0.83,
      k = i % 2 ? y + 0.83 : y,
      d = z + 1.03
    f.face(
      [
        [a, h, d],
        [b, k, d],
        [b, k + 0.09, d],
        [a, h + 0.09, d],
      ],
      bronze,
    )
  }
}

function terraces(f) {
  const w = f.length
  f.box(0, 32.98, -18.28, w, 46.2, 0, brick)
  for (const [y, top, inset] of [
    [46.2, 49.2, 1],
    [49.2, 52.2, 2.6],
    [52.2, 55.4, 4],
    [55.4, 59.4, 6],
  ]) {
    const x = inset < 4 ? 10.5 : inset - 1.5
    f.box(x, y, -18.28, w - x, top, -inset, brick)
    const edge = inset < 4 ? 10.5 : 0
    balcony(f, edge, w - edge, y, inset === 1 ? 0 : 1.5 - inset)
    windows(f, x, w - x, y + 0.55, 14, 0.04 - inset)
  }
  const court = wall(f, w, -18.28, -1, 0)
  for (let j = 10; j < 18; j++) windows(court, 15, w - 15, j * pitch + 3.76, 10)
}

function wing(f, side, north) {
  const w = f.length,
    x = north ? w : 0,
    s = north ? -1 : 1
  function mass(l, r, y, top, near, far) {
    f.box(north ? w - r : l, y, -far, north ? w - l : r, top, -near, brick)
  }
  mass(0, 10.5, 46.2, 52.2, 0, 18.28)
  mass(0, 15, 33, 52.2, 18.28, 26)
  mass(0, 22.5, 33, 52.2, 26, 46.3)
  mass(2.5, 15, 52.2, 55.4, 18.28, 26)
  mass(2.5, 22.5, 52.2, 55.4, 26, 46.3)
  mass(5.2, 21.1, 55.4, 59.4, 26, 46.3)
  mass(7, 19, 59.4, 62.8, 29.8, 40.2)
  mass(8, 13, 62.8, 69.4, 31.4, 38)
  mass(2.5, 14.5, 33, 36.5, 46.3, 71.5)
  mass(14.5, 19, 33, 36.5, 54.3, 68)
  mass(7, 18, 36.5, 39.7, 55.4, 64)
  mass(8, 13, 39.7, 43.1, 57.5, 62.4)
  const upper = wall(f, x, 0, 0, s),
    back = wall(f, x + s * 22.5, -26, 0, -s)
  for (const [y, near, far, inset] of [
    [33, 46.3, 73, 0],
    [52.2, 0, 46.3, 0],
    [55.4, 0, 46.3, 2.5],
  ]) {
    const a = x + s * (inset - 1),
      b = x + s * (inset + 0.1)
    f.box(Math.min(a, b), y - 0.26, -far, Math.max(a, b), y, -near, limestone)
  }
  panel(side, 0, side.length, -0.68, 3.6, 0.018, 0xd7bb94)
  for (let i = 0; i < 18; i++) {
    const t = 1.75 + i * 4.05
    pane(side, t, i % 5 === 2 ? -0.63 : 0.07, 2.2, 0.047, 3, 2.33)
  }
  for (let i = 0; i < 17; i++) {
    const y = 3.76 + i * pitch,
      lower = i < 10,
      frame = lower ? side : upper,
      z = i === 16 ? -2.46 : 0.045,
      u = (d) => (lower ? (north ? d : side.length - d) : -s * d)
    pane(frame, u(1.22), y, 2.4, z, 3)
    for (let j = 0; j < (lower ? 22 : 14); j++) {
      const a = u(4.12 + j * 3.16)
      // On 62nd the wrap is followed by two plain stacks, then two dark ones.
      const spandrel = !north && j < 4 && i < 16 ? i > 0 && j >= 2 : j % 8 < 2
      if (spandrel) panel(frame, a - 0.81, a + 0.81, y - 0.57, y + 2.23, z - 0.016, rust)
      pane(frame, a, y, j % 3 ? 1.4 : 1.71, z)
    }
    if (!lower) windows(back, north ? -20 : 0, north ? 0 : 20, y, 6)
  }
  windows(upper, north ? 26 : -46, north ? 46 : -26, 56.2, 6, -5.16)
  windows(upper, north ? 47 : -71, north ? 71 : -47, 33.9, 8, -2.46)
}

function tower(f, x, s) {
  // Broad front and narrower rear return over the open court.
  f.box(x - 9.6, 55.38, -18.24, x + 9.6, 95, -3.7, brick)
  f.box(x - 4.8 - s * 3, 55.38, -24.4, x + 4.8 - s * 3, 94.6, -18.24, brick)
  const center = [-4.1, -0.88, 0.88, 4.1]
  for (const u of center) {
    panel(f, x + u - 0.83, x + u + 0.83, 63.4, 94.6, -3.65, 0xa37961)
  }
  for (let i = 0; i < 11; i++) {
    const y = 60 + i * 3.14
    for (const u of center) pane(f, x + u, y, 1.39, -3.62, 2)
    for (const k of [-1, 1]) {
      const a = x + k * 8.04
      panel(f, a - 1.56, a + 1.56, y, y + 1.82, -3.65, band)
      pane(f, a - k * 0.5, y, 1.88, -3.6, 2)
      if (k === s) pane(f, x + k * 5.65, y, 1.12, -3.6)
      const side = wall(f, x + k * 9.6, -11, 0, -k)
      windows(side, -7.05, 7.05, y, 5)
    }
    const rear = wall(f, x - s * 3, -24.4, -1, 0)
    windows(rear, -4.8, 4.8, y, 3)
    windows(wall(f, x + s * 5.7, -18.24, -1, 0), -3.66, 3.66, y, 3)
    for (const k of [-1, 1]) {
      const flank = wall(f, x - s * 3 + 4.8 * k, -21.3, 0, -k)
      windows(flank, -3, 3, y, 2)
    }
  }
  // The tank enclosure is lighter, with deep vertical fluting on the
  // center of each face and projecting horizontal blades at its corners.
  f.box(x - 8.85, 95, -18.2, x + 8.85, 102.9, -4.61, brick)
  f.box(x - 5.35, 96, -18.39, x + 5.35, 105.55, -4.5, 0x9c8871)
  f.box(x - 8.94, 96, -15.65, x + 8.94, 105.1, -7.4, 0x9c8871)
  for (const k of [-1, 1]) {
    const a = x + 7.32 * k
    panel(f, a - 1.85, a + 1.85, 97.61, 102.81, -4.57, 0x897561)
    for (let i = 0; i < 4; i++) {
      const y = 98.34 + i * 1.28
      f.box(a - 2.01, y, -8.01, a + 2.01, y + 0.39, -4.04, limestone)
    }
    for (let i = -3; i <= 3; i++) {
      const b = x + 1.2 * i,
        d = -11.5 + i
      const z = k > 0 ? -4.58 : -19.1
      f.box(b - 0.38, 95, z, b + 0.38, 106, z + 0.82, limestone)
      f.box(x + k * 8.77 - 0.8, 96, d - 0.31, x + k * 8.77 + 0.8, 105.7, d + 0.31, limestone)
    }
  }
}

export function century(m, { r }) {
  const f = rowFrame(m, r[1], r[0])
  park(f)
  terraces(f)
  wing(f, rowFrame(m, r[2], r[1]), false)
  wing(f, rowFrame(m, r[0], r[29]), true)
  for (const i of [2, 7, 11, 16, 21, 25, 28]) {
    const court = rowFrame(m, r[i + 1], r[i])
    const bays = Math.round(court.length / 3.4)
    for (let j = 0; j < 10; j++) windows(court, 0, court.length, 3.76 + j * pitch, bays)
  }
  tower(f, 14.64, 1)
  tower(f, f.length - 14.64, -1)
}
