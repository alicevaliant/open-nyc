import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { sweptRail } from '../../kit/profiles.js'
import { sashFrame } from '../../kit/sash.js'
import { dividedLight } from '../../kit/windows.js'

const trim = 0x514748,
  edge = 0x393335,
  shutter = 0x63575a,
  slate = 0x736e6a,
  cedar = [0x8d8984, 0x7d7977, 0x97938c, 0x8d847c, 0x877e76, 0x948d85, 0x807974],
  silver = [0xa09f9b, 0x858583, 0xb0afab, 0x9b9996, 0x858587, 0xa29f99, 0x94928f]

// Heights read back from the right of the rectified north face. The top and
// bottom courses have less exposed wood than the fifteen in between.
const laps = [0.72, 0.96, 1.33, 1.68, 2.06, 2.43, 2.81, 3.16, 3.51, 3.87,
  4.23, 4.58, 4.94, 5.3, 5.68, 6.07, 6.44, 6.64]

// A continuous dark joint at the lap; the vertical joints sit much closer
// to the surface. Clip the shadow with the boards at each opening.
function shakes(f, openings, width = 0.14, heights = laps) {
  const span = f.length
  for (let i = 0; i + 1 < heights.length; i++) {
    const a = heights[i], b = heights[i + 1]
    const palette = i < 2 || i >= heights.length - 5 ? cedar : silver
    const cuts = [a, b, ...openings.flatMap(([, v, , w]) => [v, w]).filter(t => t > a && t < b)]
    cuts.sort((p, q) => p - q)
    for (let j = 1; j < cuts.length; j++) {
      const v = cuts[j - 1], w = cuts[j]
      if (w - v < 0.001) continue
      const gaps = openings.filter(([, lo, , hi]) => lo < w && hi > v).flatMap(([l, , r]) => [l, r])
      const xs = [0, ...gaps, span]
      for (let k = 0; k < xs.length; k += 2) {
        const start = xs[k], end = xs[k + 1]
        panel(f, start, v, end, w, -0.005, 0x544e4e)
        const u = Math.max(v, a + 0.017), t = Math.min(w, b - 0.023)
        if (u >= t) continue
        let n = i * 17 + k
        for (let x = start; x < end;) {
          const r = Math.min(end, x + width + ((n * 13 + i) % 9) * 0.015)
          if (r - x > 0.014) {
            const z = y => (b - y) * 0.128
            f.face([[x, u, z(u)], [r - 0.004, u, z(u)], [r - 0.004, t, z(t)], [x, t, z(t)]], palette[n % palette.length])
          }
          x = r
          n++
        }
      }
    }
  }
}

// Broad, broken faces rather than four rows of square ashlar. The bevels
// fall back to the mortar bed; stone outlines are not individually surveyed.
function footing(f) {
  const stone = [0x747268, 0x8e8d83, 0x817e72, 0x868681, 0x6e6d64]
  for (let i = 0; i < 4; i++) {
    let x = 0
    for (let j = i * 7; x < f.length; j++) {
      const r = Math.min(f.length, x + 0.26 + (j * 17 % 11) * 0.03)
      const y = i * 0.164, d = 0.032 + j % 4 * 0.011, color = stone[j % stone.length]
      if (r - x > 0.12) {
        const skew = (j % 3 - 1) * 0.016
        const a = [x + 0.05, y + 0.036 + skew, d], b = [r - 0.055, y + 0.036 - skew, d]
        const l = [x, y + 0.08, 0], h = [r, y + 0.08, 0]
        f.face([a, b, [r - 0.045, y + 0.15, d], [x + 0.06, y + 0.154, d]], color)
        f.face([l, a, [x + 0.06, y + 0.154, d]], color, 0, 0.83)
        f.face([b, h, [r - 0.045, y + 0.15, d]], color, 0, 0.76)
        f.face([[x + 0.035, y, 0], [r - 0.04, y, 0], b, a], color, 0, 0.62)
      }
      x = r
    }
  }
}

function downpipe(f, x) {
  const metal = 0x949495
  f.box(x - 0.046, 0.15, 0.064, x + 0.046, 6.28, 0.156, metal)
  for (const y of [1.04, 3.52, 5.78]) f.box(x - 0.08, y, 0, x + 0.08, y + 0.046, 0.17, trim)
  // Step out under the fascia to meet the eave, rather than going through it.
  sweptRail(f, x, {
    path: [[0.11, 6.25], [0.46, 6.5]],
    section: [[-0.046, -0.054, trim], [0.046, -0.054, 0x777679], [0.046, 0.054, metal], [-0.046, 0.054, 0x777679]],
  })
  f.box(x - 0.046, 6.46, 0.414, x + 0.046, 7.08, 0.506, metal)
}

function sash(f, [l, y, r, h, count, leaves]) {
  const { box } = f
  for (const x of [l - 0.055, r]) box(x, y, -0.11, x + 0.055, h, 0.066, trim)
  box(l - 0.089, y - 0.068, -0.11, r + 0.089, y, 0.129, edge)
  box(l - 0.073, h, -0.11, r + 0.073, h + 0.061, 0.089, trim)
  sashFrame(f, l, y, r, h, {
    stiles: [0.023, -0.068, trim], rails: [0.024, -0.072, trim], at: [y, h - 0.024],
  })
  for (let n = 0; n < count; n++) {
    const a = l + (r - l) * n / count, b = l + (r - l) * (n + 1) / count
    const rows = h - y > 1.4 ? 6 : 4
    dividedLight(f, a, y, b, h, -0.105, leaves.length ? 0x61788b : 0x465258, {
      trim, edges: false,
      bars: [
        { rows, z: -0.072, half: i => i % (rows / 2) ? 0.009 : 0.024 },
        { columns: 3, z: -0.068, half: 0.01 },
      ],
    })
    if (n) box(a - 0.042, y, -0.094, a + 0.042, h, 0.036, trim)
  }
  for (const side of leaves) {
    const width = (r - l) / leaves.length
    const a = side < 0 ? l - 0.061 - width : r + 0.061, b = a + width
    box(a, y + 0.01, 0.032, b, h - 0.01, 0.089, shutter)
    if (h - y > 1.4) sashFrame(f, a, y + 0.116, b, h - 0.116, { stiles: [0.072, 0.08, 0.128, trim] })
    for (let n = 1; n < 4; n++) {
      const x = a + n * width / 4
      panel(f, x - 0.006, y + 0.05, x + 0.006, h - 0.05, 0.097, trim)
    }
    for (const v of [y + 0.079, h - 0.079, ...(h - y > 1.4 ? [(y + h) / 2] : [])]) {
      box(a + 0.006, v - 0.037, 0.086, b - 0.006, v + 0.037, 0.128, trim)
      const x = side < 0 ? b : a + 0.16
      panel(f, x - 0.16, v - 0.014, x, v + 0.014, 0.136, edge)
    }
  }
}

// Northern Boulevard: the six-point outline includes a low west annex.
// Depth is positive into the lot; the row frame uses the opposite sign.
export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  const { face, box } = f
  const w = 19.09
  const wall = { ...f, length: w,
    face: (pts, ...args) => face(pts.map(([x, y, z]) => [x, y, z - 1]), ...args),
    box: (l, y, z, r, h, d, ...args) => box(l, y, z - 1, r, h, d - 1, ...args),
  }
  const bays = [
    [2.16, 5.51, 2.88, 6.54, 1, [-1]],
    [5.23, 5.46, 6.38, 6.54, 2, [-1, 1]],
    [8.9, 5.44, 10.06, 6.54, 2, [-1, 1]],
    [12.78, 5.44, 13.95, 6.54, 2, [-1, 1]],
    [16.39, 5.47, 17.02, 6.54, 1, [1]],
    [11.66, 2.9, 12.74, 4.01, 2, []],
    [15.61, 1.8, 16.64, 3.83, 1, [-1, 1]],
  ]
  // Cut openings only into the observed face.
  box(0, -0.9, -14.27, w, 0.7, -1, 0x64615a)
  footing(wall)
  box(-0.04, 0.65, -14.3, w + 0.04, 0.73, -0.923, edge)
  box(0, 0.71, -14.27, w, 6.68, -1.15, cedar[1])
  for (const x of [0, w - 0.07]) box(x, 0.72, -1.17, x + 0.07, 6.64, -0.95, trim)
  shakes(wall, bays)
  // At the right of the photograph the laps turn the corner above the
  // low roof. Continue that material across the blind west return.
  const west = {
    length: 13.27,
    face: (pts, ...args) => face(pts.map(([x, y, z]) => [w + z + 0.009, y, -1 - x]), ...args),
  }
  shakes(west, [[0.27, 0.72, 7.5, 3.8]], 0.27)
  for (const bay of bays) sash(wall, bay)
  wall.box(17.4, 2.91, 0.024, 17.92, 3.38, 0.085, 0x374343)
  downpipe(wall, w - 0.135)
  const x = 0.1
  wall.box(x - 0.046, 0.15, 0.013, x + 0.046, 7.15, 0.119, 0x635e5f)
  box(-0.08, 6.64, -14.35, w + 0.08, 7.13, -0.92, trim)
  box(-0.46, 7.07, -14.75, 19.79, 7.21, -0.44, edge)
  box(-0.5, 7.19, -14.8, 19.83, 7.31, -0.4, trim)
  box(-0.52, 7.31, -14.82, 19.85, 7.35, -0.38, slate, 5)

  // The measured planes meet above the shallow perimeter flare.
  const a = [0.233, 7.35, -1.101], b = [19.048, 7.35, -1.101]
  const c = [19.048, 7.35, -14.117], d = [0.233, 7.35, -14.117]
  const e = [6.349, 12.764, -7.525], g = [12.718, 12.764, -7.525]
  face([a, b, g, e], slate, 5)
  face([d, c, g, e], slate, 5, 0.86)
  face([a, d, e], slate, 5, 0.91)
  face([b, c, g], slate, 5, 0.79)

  // Lower hipped cap over the projecting west bay.
  box(w, -0.9, -8.5, 21.06, 0.64, -1.27, 0x64615a)
  box(w, 0.64, -8.5, 21.06, 3.8, -1.27, 0x504a47)
  // Coarser continuation under the cap; do not infer additional openings.
  const low = Array.from({ length: 10 }, (_, i) => 0.65 + i * 0.35)
  shakes({
    length: 21.06 - w,
    face: (pts, ...args) => face(pts.map(([x, y, z]) => [w + x, y, z - 1.26]), ...args),
  }, [], 0.29, low)
  shakes({
    length: 8.5 - 1.27,
    face: (pts, color) => face(pts.map(([x, y, z]) => [21.07 + z, y, -1.27 - x]), color, 0, 0.86),
  }, [], 0.29, low)
  box(w, 3.75, -9.36, 21.64, 3.92, -0.89, trim)
  const p = [w, 5.15, -3.27], q = [w, 5.15, -7.1]
  const r = [21.64, 3.92, -0.89], s = [21.64, 3.92, -9.36]
  face([[w, 3.92, -0.89], p, r], slate, 5)
  face([p, q, s, r], slate, 5, 0.84)
  face([[w, 3.92, -9.36], q, s], slate, 5, 0.91)

  // The long low roof behind the hall is outside the wall outline.
  const shed = [[0.54, 4.55, -14.25], [19.04, 4.46, -14.25],
    [19.04, 3.81, -16.61], [0.54, 3.9, -16.61]]
  face(shed, slate, 5)
  for (let i = 0; i < 3; i++) {
    const a = shed[i + 1], b = shed[(i + 2) % 4]
    face([a, b, [b[0], b[1] - 0.14, b[2]], [a[0], a[1] - 0.14, a[2]]], trim)
  }
}
