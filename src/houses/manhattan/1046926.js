import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'

// The map's height belongs to the small rooftop core, not to the Fifth Avenue wall.
function envelope({ box, face, length }, [a, b, ...rest], { plate, core, peak, shed }) {
  const scale = TILE / 4096
  const u = (b[0] - a[0]) * scale / length, v = (b[1] - a[1]) * scale / length
  const outline = [a, b, ...rest].map(([x, z]) => [
    ((x - a[0]) * u + (z - a[1]) * v) * scale,
    ((z - a[1]) * u - (x - a[0]) * v) * scale,
  ])
  const at = (i, h) => [outline[i][0], h, outline[i][1]]
  for (let i = 0; i < outline.length; i++) {
    const j = (i + 1) % outline.length
    face([at(i, -1), at(j, -1), at(j, plate), at(i, plate)], i ? back : wall)
  }
  const tris = earcut(outline.flat())
  for (let i = 0; i < tris.length; i += 3) {
    face(tris.slice(i, i + 3).map(k => at(k, plate)), slate, 5)
  }
  box(5, plate - 0.1, -21.9, 10.93, core, -11.16, back)
  box(6.1, core - 0.1, -20.4, 9.7, peak, -14, slate)
  box(3, plate - 0.1, -25.5, 5.8, shed, -22.08, back)
}

const wall = 0xd1c6b7, back = 0xab9b89, stone = 0xe5d9c7, edge = 0xb6a68f
const slate = 0x465362, dark = 0x473f39, iron = 0x343337, glass = 0x374b68

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const { length: w, box, face } = f
  envelope(f, ring, fit)
  function panel(l, y, r, h, z, color, kind = 0) {
    face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
  }
  // Rounded shoulders above a transom. The back pane remains visible between
  // the raised return and the vertical ironwork.
  function light(x, y, h, half, radius, z = 0.03, door = false, thirds = false) {
    const l = x - half, r = x + half, spring = h - radius
    const color = door ? iron : glass, kind = door ? 0 : 9.375
    panel(l, y, r, spring, z, color, kind)
    if (radius < half) panel(l + radius, spring, r - radius, h, z, color, kind)
    for (const sign of [-1, 1]) {
      const jamb = x + sign * half, center = jamb - sign * radius
      const at = (i, t, d) => {
        const a = Math.PI * i / 10
        return [center + sign * (radius + t) * Math.cos(a), spring + (radius + t) * Math.sin(a), z + d]
      }
      const p = (i, t, d) => i < 0 ? [jamb + sign * t, y, z + d] : at(i, t, d)
      for (let i = -1; i < 5; i++) {
        if (i >= 0) face([[center, spring, z], at(i, 0, 0), at(i + 1, 0, 0)], color, kind)
        face([p(i, 0, 0), p(i + 1, 0, 0), p(i + 1, 0, 0.118), p(i, 0, 0.118)], dark)
        face([p(i, 0, 0.118), p(i + 1, 0, 0.118), p(i + 1, 0.093, 0.118), p(i, 0.093, 0.118)], stone)
        face([p(i, 0.093, 0.118), p(i + 1, 0.093, 0.118), p(i + 1, 0.093, -0.02), p(i, 0.093, -0.02)], edge)
      }
    }
    if (radius < half) box(l + radius, h, z - 0.02, r - radius, h + 0.093, z + 0.118, stone)
    if (!door) {
      for (const offset of thirds ? [-half / 3, half / 3] : [0]) {
        box(x + offset - 0.047, y, z - 0.01, x + offset + 0.047, h, z + 0.062, edge)
      }
    }
    const rail = h - (door ? 0.85 : 0.74)
    panel(l, rail - 0.086, r, rail + 0.025, z + 0.073, dark)
    panel(l, rail - 0.012, r, rail + 0.042, z + 0.078, edge)
    box(l - 0.19, y - 0.095, z - 0.05, r + 0.19, y, z + 0.234, stone)
  }
  function brow(x, y, half) {
    box(x - half, y, 0, x + half, y + 0.11, 0.24, stone)
    for (const s of [-1, 1]) {
      const a = x + half * s
      face([[a, y, 0.142], [a, y - 0.34, 0.142], [a + s * 0.16, y - 0.34, 0.142]], edge)
    }
  }
  function balcony(x, y, half, reach) {
    box(x - half, y - 0.23, 0, x + half, y - 0.1, reach - 0.09, edge)
    box(x - half - 0.08, y - 0.1, 0, x + half + 0.08, y, reach, stone)
    box(x - half - 0.05, y + 0.47, reach - 0.184, x + half + 0.05, y + 0.56, reach, stone)
    for (const s of [-1, 1]) {
      const a = x + (half - 0.14) * s
      box(a - 0.071, y + 0.47, 0, a + 0.071, y + 0.56, reach - 0.189, stone)
      box(a - 0.117, y - 0.61, 0, a + 0.117, y - 0.22, reach * 0.61, edge)
      box(a - 0.137, y - 0.37, 0, a + 0.137, y - 0.21, reach * 0.81, stone)
      box(a - 0.091, y, reach - 0.166, a + 0.091, y + 0.47, reach - 0.025, wall)
    }
    for (let i = -8; i <= 8; i++) {
      const a = x + i * (half - 0.31) / 8
      box(a - 0.036, y, reach - 0.128, a + 0.036, y + 0.47, reach - 0.049, wall)
    }
  }
  // The long sidewalk canopy is shortened at the modeled curb.
  function canopy() {
    const x = 7.63, d = 4.72
    const pt = (i, z) => [x + i * 0.235, 3.12 - i * i * 0.012, z]
    for (let i = -6; i < 6; i++) {
      face([pt(i, 0), pt(i, d), pt(i + 1, d), pt(i + 1, 0)], 0x837769)
      face([pt(i, d), pt(i + 1, d), [x + (i + 1) * 0.235, 2.41, d], [x + i * 0.235, 2.41, d]], 0x978b7e)
    }
    for (const a of [x - 1.41, x + 1.41]) {
      box(a - 0.027, 2.41, 0, a + 0.027, 2.69, d, 0x817468)
      box(a - 0.03, -0.08, d - 0.21, a + 0.03, 2.45, d - 0.15, iron)
    }
    box(x - 1.42, 2.367, d - 0.07, x + 1.42, 2.41, d + 0.02, iron)
  }
  const axes = [3.36, 7.6, 11.84]
  panel(0, -0.1, w, 0.26, 0.022, edge)
  panel(0.65, 0, 2, 2.25, 0.052, iron)
  for (let i = 0.68; i < 2; i += 0.14) panel(i, 0, i + 0.03, 2.24, 0.081, edge)
  brow(1.33, 2.28, 0.79)
  for (const x of axes) {
    const mid = x === axes[1]
    const ground = mid ? 1.17 : 0.814
    light(x, 0.08, mid ? 2.95 : 2.37, ground, ground, 0.034, true)
    for (const [y, h] of [[3.55, 5.9], [7, 9.49]]) {
      light(x, y, h, mid ? 1.28 : 1.23, mid ? 0.63 : 0.42, 0.041, false, y < 5)
      if (!mid) brow(x, h + 0.14, 1.45)
    }
    for (const [y, h] of fit.rows) {
      light(x, y, h, 1.141, 0.386)
      if (h < 34) brow(x, h + 0.165, 1.405)
    }
    balcony(x, mid ? 30.57 : 17.19, mid ? 1.39 : 1.62, mid ? 0.74 : 0.56)
  }
  for (const [y, d] of [[6.45, 0.265], [6.63, 0.18], [33.65, 0.29], [37.16, 0.46], [37.31, 0.82]]) {
    box(0, y, -0.018, w, y + 0.116, d, stone)
  }
  balcony(7.6, 6.79, 1.74, 0.63)
  for (const a of [6.04, 9.16]) {
    box(a - 0.1, 3.31, 0, a + 0.1, 10.11, 0.198, edge)
    for (const h of [6.1, 9.87]) box(a - 0.17, h, 0, a + 0.17, h + 0.2, 0.26, stone)
  }
  // Ground transoms and the short iron guards below the paired lights.
  for (const x of axes) {
    for (let i = -7; i <= 7; i++) {
      const a = x + 0.148 * i
      panel(a - 0.014, 10.48, a + 0.014, 10.96, 0.17, iron)
    }
    for (const y of [10.84, 10.94]) panel(x - 1.12, y, x + 1.12, y + 0.024, 0.174, iron)
    if (x !== axes[1]) {
      for (let i = -5; i <= 5; i++) {
        const a = x + 0.14 * i
        panel(a - 0.018, 0.086, a + 0.018, 1.444, 0.087, 0x837464)
      }
      for (const s of [-1, 1]) {
        const a = x + s * 0.93
        box(a - 0.073, 1.41, 0, a + 0.073, 1.578, 0.22, edge)
      }
    }
  }
  for (const x of [6.18, 9.02]) {
    box(x - 0.108, 0, 0, x + 0.108, 3.28, 0.31, edge)
    box(x - 0.063, 0.19, 0.303, x + 0.063, 3.24, 0.346, stone)
    box(x - 0.21, 0, 0, x + 0.21, 0.36, 0.4, wall)
  }
  for (const x of [6.53, 7.54, 8.55]) panel(x, 0.1, x + 0.085, 2.07, 0.104, 0x645449)
  for (const x of [6.38, 8.82]) panel(x, 0.92, x + 0.22, 1.21, 0.152, edge)
  brow(7.6, 10.17, 1.719)
  for (let i = -3; i <= 3; i++) {
    const a = 7.6 + 0.44 * i
    box(a - 0.066, 10.05, 0, a + 0.066, 10.18, 0.244, edge)
  }
  for (const [x, y] of [[7.6, 9.615], [11.84, 6.02]]) {
    for (const s of [-1, 1]) {
      face([[x, y, 0.21], [x + 0.64 * s, y, 0.21], [x, y + 0.28, 0.21]], edge)
      box(x - 0.04 + s * 0.5, y, 0, x + 0.04 + s * 0.5, y + 0.17, 0.24, stone)
    }
    box(x - 0.075, y - 0.04, 0, x + 0.075, y + 0.371, 0.29, stone)
  }
  canopy()
  // Three gabled, two-tier openings against the steep dark roof apron.
  for (const [[y, z], [h, d]] of [
    [[43.58, -0.1], [fit.ridge, -1.5]], [[fit.ridge, -1.5], [fit.plate, -2.59]],
  ]) {
    face([[0, y, z], [w, y, z], [w, h, d], [0, h, d]], slate, 5)
    for (const x of [0, w]) face([[x, y, z], [x, h, d], [x, 43.58, -1.52]], edge)
  }
  panel(0, 37.4, w, 43.74, 0.012, slate, 5)
  box(0, 37.4, -0.1, w, 37.97, 0.33, edge)
  for (let i = 0; i < 68; i++) panel(0.18 + i * 0.22, 37.45, 0.25 + i * 0.22, 37.91, 0.354, stone)
  for (const a of [0.4, 4.93, 5.79, 9.41, 10.27, 14.8]) {
    box(a - 0.162, 36.58, 0, a + 0.162, 37.18, 0.456, edge)
  }
  for (const x of axes) {
    const half = x === axes[1] ? 0.943 : 1.194
    box(x - half - 0.11, 37.93, -0.6, x + half + 0.11, 43.56, 0.187, wall)
    light(x, 38.12, 39.52, half, 0.31, 0.211)
    light(x, 40.27, 43.05, half, 0.26, 0.211)
    for (const y of [39.67, 43.27]) box(x - half - 0.29, y, -0.23, x + half + 0.29, y + 0.18, 0.47, stone)
    const top = [x, 45.24, 0.35]
    face([[x - half - 0.16, 43.45, 0.35], [x + half + 0.16, 43.45, 0.35], top], edge)
    for (const a of [x - half - 0.195, x + half + 0.195]) {
      box(a - 0.124, 37.97, -0.31, a + 0.124, 44.74, 0.389, stone)
      box(a - 0.16, 44.61, -0.23, a + 0.16, 44.92, 0.411, edge)
      face([[a, 43.42, 0.455], [x, 45.23, 0.455], [x, 45.57, 0.455], [a, 43.76, 0.455]], stone)
      face([[a, 43.76, 0.455], [x, 45.57, 0.455], [x, 45.57, -1.31], [a, 43.76, -1.31]], slate)
    }
    box(x - 0.093, 45.14, 0.162, x + 0.093, 45.93, 0.48, stone)
  }
}
