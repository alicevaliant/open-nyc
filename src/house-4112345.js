import { rowFrame } from './row-frame.js'

const trim = 0x514748,
  edge = 0x393335,
  shutter = 0x63575a,
  slate = 0x736e6a,
  cedar = [0x8c8177, 0x837b73, 0x988d80, 0x8d827a, 0x847e79, 0x908981, 0x807872]

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// Individual shakes follow the seventeen visible laps. Split each course
// around the reveals; the dark bed shows under the projecting bottom edge.
function shakes(f, y, h, openings) {
  const span = f.length
  for (let i = 0; i < 17; i++) {
    const a = y + (h - y) * i / 17, b = y + (h - y) * (i + 1) / 17
    const cuts = [a, b, ...openings.flatMap(([, v, , w]) => [v, w]).filter(t => t > a && t < b)]
    cuts.sort((p, q) => p - q)
    for (let j = 1; j < cuts.length; j++) {
      const v = cuts[j - 1], w = cuts[j]
      if (w - v < 0.001) continue
      const gaps = openings.filter(([, lo, , hi]) => lo < w && hi > v).flatMap(([l, , r]) => [l, r])
      const xs = [0, ...gaps, span]
      for (let k = 0; k < xs.length; k += 2) {
        const start = xs[k], end = xs[k + 1]
        panel(f, start, v, end, w, -0.069, 0x5b5149)
        let n = i * 17 + k
        for (let x = start; x < end;) {
          const r = Math.min(end, x + 0.14 + ((n * 13 + i) % 9) * 0.015)
          const u = v === a ? v + 0.019 : v
          if (r - x > 0.014 && w > u + 0.002) {
            const z = t => (b - t) * 0.095
            f.face([[x, u, z(u)], [r - 0.005, u, z(u)], [r - 0.005, w, z(w)], [x, w, z(w)]], cedar[n % cedar.length])
          }
          x = r
          n++
        }
      }
    }
  }
}

function sash(f, [l, y, r, h, count, leaves]) {
  const { box } = f
  for (const x of [l - 0.055, r]) box(x, y, -0.11, x + 0.055, h, 0.066, trim)
  box(l - 0.089, y - 0.068, -0.11, r + 0.089, y, 0.129, edge)
  box(l - 0.073, h, -0.11, r + 0.073, h + 0.061, 0.089, trim)
  for (let n = 0; n < count; n++) {
    const a = l + (r - l) * n / count, b = l + (r - l) * (n + 1) / count
    panel(f, a, y, b, h, -0.105, leaves.length ? 0x61788b : 0x465258, 9.375)
    const rows = h - y > 1.4 ? 6 : 4
    for (let i = 0; i <= rows; i++) {
      const v = y + i * (h - y) / rows, t = i % (rows / 2) ? 0.009 : 0.024
      panel(f, a, v - t, b, v + t, -0.072, trim)
    }
    for (let i = 0; i <= 3; i++) {
      const x = a + i * (b - a) / 3, t = i % 3 ? 0.01 : 0.023
      panel(f, x - t, y, x + t, h, -0.068, trim)
    }
    if (n) box(a - 0.042, y, -0.094, a + 0.042, h, 0.036, trim)
  }
  for (const side of leaves) {
    const width = (r - l) / leaves.length
    const a = side < 0 ? l - 0.061 - width : r + 0.061, b = a + width
    box(a, y + 0.01, 0.032, b, h - 0.01, 0.089, shutter)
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
  // Cut openings only into the observed face. Keep the blind returns plain.
  box(0, -0.9, -14.27, w, 0.7, -1, 0x64615a)
  for (let i = 0; i < 4; i++) {
    let l = 0
    for (let j = i; l < w; j++) {
      const r = Math.min(w, l + 0.24 + (j * 17 % 11) * 0.03)
      if (r - l > 0.024) wall.box(l, 0.17 * i, 0, r - 0.012, 0.17 * i + 0.15, 0.039 + (j % 4) * 0.01, cedar[j % 7])
      l = r
    }
  }
  box(-0.04, 0.65, -14.3, w + 0.04, 0.73, -0.923, edge)
  box(0, 0.71, -14.27, w, 6.68, -1.15, cedar[1])
  for (const x of [0, w - 0.07]) box(x, 0.72, -1.17, x + 0.07, 6.64, -0.95, trim)
  shakes(wall, 0.72, 6.64, bays)
  for (const bay of bays) sash(wall, bay)
  wall.box(17.4, 2.91, 0.024, 17.92, 3.38, 0.085, 0x374343)
  for (const x of [0.1, w - 0.135]) wall.box(x - 0.046, 0.15, 0.013, x + 0.046, 7.15, 0.119, 0x635e5f)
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
  box(w, 0.64, -8.5, 21.06, 3.8, -1.27, cedar[2])
  // Carry the siding rhythm around the visible return, without adding openings.
  for (let i = 0; i < 9; i++) {
    const h = 0.65 + i * 0.35
    panel(f, w, h, 21.06, h + 0.33, -1.245, cedar[(i * 3) % 7])
    face([[21.09, h, -1.27], [21.09, h, -8.5], [21.09, h + 0.33, -8.5], [21.09, h + 0.33, -1.27]], cedar[i % 7], 0, 0.82)
  }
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
