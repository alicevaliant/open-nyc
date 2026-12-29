import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'
import { lettering } from './lettering.js'

// Vanderbilt, East 93rd. Front-left = the east party wall. Positive z faces the street.
const ashlar = 0xded5c2, trim = 0xf2e8d5, sand = 0xc9bda8, joint = 0x998d7a
const slate = 0x566169, lead = 0x394548, iron = 0x282829, sash = 0xa39375
const axes = [3.25, 6.95, 10.64]

function panel({ face }, l, b, r, h, z, color, kind = 0) {
  face([[l, b, z], [r, b, z], [r, h, z], [l, h, z]], color, kind)
}

function guard(f, x, b, half) {
  const { box, face } = f, w = half + 0.16
  for (const t of [b + 0.06, b + 0.63]) box(x - w, t, 0.182, x + w, t + 0.038, 0.225, iron)
  for (const a of [x - w, x + w]) {
    box(a - 0.021, b, 0.18, a + 0.021, b + 0.67, 0.228, iron)
    box(a - 0.02, b + 0.63, -0.02, a + 0.02, b + 0.673, 0.18, iron)
  }
  for (let i = -1; i <= 1; i++) {
    const a = x + i * w / 2
    box(a - 0.012, b + 0.096, 0.184, a + 0.012, b + 0.632, 0.217, iron)
  }
  // Mirrored scrolls winding down from the handrail.
  for (let j = 0; j < 4; j++) {
    const a = x + w * (j - 1.5) / 2
    function point(i, off) {
      const angle = i * Math.PI / 8
      const r = 0.269 - 0.009 * i + off
      return [a + (j % 2 ? 1 : -1) * 0.82 * r * Math.sin(angle), b + 0.37 + r * Math.cos(angle), 0.205]
    }
    for (let i = 0; i < 23; i++) face([point(i, 0), point(i + 1, 0), point(i + 1, 0.024), point(i, 0.024)], iron)
  }
}

function opening(f, l, b, r, h, color) {
  const depth = b < 1 ? -0.24 : -0.29, { box, face } = f
  const rim = [[l, b], [r, b], [r, h], [l, h]]
  for (let j = 0; j < 4; j++) {
    const a = rim[j], c = rim[(j + 1) % 4]
    face([[...a, 0], [...c, 0], [...c, depth], [...a, depth]], sand, 0, [1.03, 0.83, 0.53, 0.75][j])
  }
  panel(f, l, b, r, h, depth, color, b < 1 ? 0 : 9.375)
  if (l < 1) return // dark slot at the cropped left foot
  const x = (l + r) / 2, w = (r - l) / 2
  if (b < 1) {
    for (let j = 0; j < 9; j++) {
      const a = l + 0.062 + j * (r - l - 0.124) / 8
      box(a - 0.018, 0, -0.083, a + 0.018, h, -0.039, iron)
    }
    for (const y of [0.16, 1.06]) box(l, y, -0.084, r, y + 0.04, -0.025, iron)
    // Shallow segmental heads over the bars.
    const top = (i) => [l + i * w / 5, h + 0.114 * (1 - ((i - 5) / 5) ** 2), 0.015]
    for (let i = 0; i < 10; i++) face([top(i), top(i + 1), [x, h - 0.025, 0.015]], iron)
    return
  }
  for (const a of [l, x - 0.049, r - 0.065]) box(a, b, depth, a + (a === l || a > x ? 0.065 : 0.098), h, -0.172, sash)
  for (const y of [b, h - 0.94, h - 0.076]) box(l, y, depth, r, y + 0.074, -0.168, sash)
  for (let j = 1; j < 3; j++) {
    const y = b + j * (h - b - 0.94) / 3
    panel(f, l, y, r, y + 0.035, -0.228, sand)
  }
  box(l - 0.18, b - 0.106, -0.024, r + 0.18, b, 0.252, trim)
  guard(f, x, b, w)
  // A narrow block over the upper lights; deeper clustered carving below.
  const wedge = (a, y, t, u, d, color) => {
    const p = [[x - a, y, d], [x + a, y, d], [x + t, u, d], [x - t, u, d]]
    face(p, color)
    for (let j = 0; j < 4; j++) {
      const v = p[j], w = p[(j + 1) % 4]
      face([v, w, [w[0], w[1], 0], [v[0], v[1], 0]], sand)
    }
  }
  wedge(0.083, h, 0.21, h + 0.51, 0.09, trim)
  if (b < 4) {
    for (const s of [-1, 1]) {
      box(x + s * 0.13 - 0.066, h + 0.28, 0.08, x + s * 0.13 + 0.066, h + 0.44, 0.192, sand)
      box(x + s * 0.111 - 0.07, h + 0.404, 0.082, x + s * 0.111 + 0.07, h + 0.52, 0.217, trim)
    }
    wedge(0.044, h + 0.062, 0.087, h + 0.39, 0.239, ashlar)
    wedge(0.106, h + 0.431, 0.042, h + 0.603, 0.166, trim)
  }
}

function street(f) {
  const { length: w, box } = f
  const holes = [[0.38, -0.18, 1.36, 1.96, 0x423c34]]
  for (const [i, x] of axes.entries()) {
    holes.push([x - 0.69, -0.16, x + 0.69, 1.172, 0x2e3434])
    const half = i === 0 ? 0.725 : 0.757
    holes.push([x - half, 2.25, x + half, 5.83, 0x344047])
    const upper = i === 0 ? 0.717 : 0.769
    holes.push([x - upper, 7.16, x + upper, 10.62, [0x586568, 0x434f58, 0x78919b][i]])
  }
  const levels = [...new Set([-1.4, 12.15, ...holes.flatMap(([, b, , h]) => [b, h])])].sort((a, b) => a - b)
  for (let i = 1; i < levels.length; i++) {
    const y = levels[i - 1], t = levels[i], cuts = [0, w]
    for (const [l, b, r, h] of holes) if (b <= y && t <= h) cuts.push(l, r)
    cuts.sort((a, b) => a - b)
    for (let j = 0; j < cuts.length; j += 2) {
      const l = cuts[j], r = cuts[j + 1]
      panel(f, l, y, r, t, 0, ashlar)
      for (let q = 0.27; q < 11.6; q += 0.39) {
        if (q >= y && q < t) panel(f, l, q, r, Math.min(t, q + 0.018), 0.007, q < 2 ? joint : 0xd1c8b7)
      }
    }
  }
  for (const light of holes) opening(f, ...light)
  for (const l of [0.03, w - 1.31]) {
    for (const base of [2.25, 6.82]) {
      for (let i = 0; i < 10; i++) {
        const y = base + i * 0.412
        box(l, y, -0.016, l + 1.28, y + 0.38, 0.082, 0xe6ddc9)
      }
      box(l - 0.02, base + 4.12, -0.012, l + 1.3, base + 4.21, 0.131, trim)
    }
  }
  for (const [y, h, z, color] of [
    [1.97, 2.03, 0.148, sand], [2.03, 2.25, 0.244, trim],
    [6.55, 6.62, 0.117, joint], [6.62, 6.79, 0.204, trim],
    [11.02, 11.13, 0.167, sand], [11.13, 11.51, 0.126, ashlar],
    [11.51, 11.65, 0.228, trim], [11.65, 11.83, 0.291, sand],
    [11.83, 12.01, 0.387, trim], [12.01, 12.15, 0.444, sand],
  ]) box(0, y, -0.02, w, h, z, color)
  lettering(f, '60', w - 0.325, 1.76, 0.019, 0.25, 0.155, iron, 1, 0)
}

function attic(f, front) {
  const { face, box, length: w } = f
  // Slate courses recede behind the pierced parapet. The three dormer
  // cheeks bridge from the hood to this inclined plane.
  const pitch = (y) => -0.49 - (y - 12.15) * 1.27 / (front - 12.15)
  for (let j = 0; j < 24; j++) {
    const y = 12.15 + (front - 12.15) * j / 24, h = 12.15 + (front - 12.15) * (j + 1) / 24
    const row = (t, extra) => [[0, t, pitch(t) + extra], [w, t, pitch(t) + extra]]
    const [a, b] = row(y, 0.023), [c, d] = row(h, 0)
    face([a, b, d, c], j % 3 ? slate : 0x617079)
    const [l, r] = row(y, 0)
    face([a, b, r, l], lead)
  }
  for (const a of [0, w]) face([[a, 12.15, pitch(12.15)], [a, front, -1.76], [a, 12.15, -1.76]], slate)
  box(0, front - 0.24, -1.79, w, front - 0.09, -1.52, lead)
  box(0, front - 0.09, -1.81, w, front + 0.045, -1.46, 0x81918d)
  box(0, 12.15, -0.49, w, 12.28, 0.092, trim)
  box(0, 13.04, -0.39, w, 13.19, 0.059, trim)
  let end = 0
  for (const x of axes) {
    const l = x - 1.26, r = x + 1.26
    box(end, 12.28, -0.35, l, 13.04, -0.016, ashlar)
    end = r
    for (let j = 0; j < 10; j++) {
      const a = l + 0.126 + 0.252 * j
      const profile = [[12.28, 0.102], [12.36, 0.102], [12.52, 0.052], [12.66, 0.098], [12.82, 0.049], [13.04, 0.098]]
      for (let k = 1; k < profile.length; k++) {
        const at = ([y, s], side) => [a + side * s, y, -0.093 + s]
        const p = profile[k - 1], q = profile[k]
        face([at(p, -1), at(p, 1), at(q, 1), at(q, -1)], trim, 0, k % 2 ? 0.86 : 1)
        for (const s of [-1, 1]) face([at(p, s), at(q, s), [a + s * q[1], q[0], -0.23], [a + s * p[1], p[0], -0.23]], sand)
      }
    }
    panel(f, x - 0.627, 12.97, x + 0.627, 14.61, -0.596, 0x485661, 9.375)
    for (const a of [x - 0.695, x + 0.614]) box(a, 12.84, -1.437, a + 0.081, 14.62, -0.428, lead)
    box(x - 0.036, 12.96, -0.597, x + 0.036, 14.75, -0.511, sand)
    for (let i = 0; i < 12; i++) {
      const arc = (k, width, y, z) => [x + width * (k - 6) / 6, y - 0.265 * ((k - 6) / 6) ** 2, z]
      const p = (k) => arc(k, 0.63, 14.78, -0.419), q = (k) => arc(k, 0.872, 15.01, -0.36)
      face([p(i), p(i + 1), q(i + 1), q(i)], lead)
      face([q(i), q(i + 1), arc(i + 1, 0.872, 15.01, -1.5), arc(i, 0.872, 15.01, -1.5)], slate)
      face([p(i), p(i + 1), arc(i + 1, 0.63, 14.78, -0.6), arc(i, 0.63, 14.78, -0.6)], 0x262d31)
      face([arc(i, 0.63, 14.78, -0.596), arc(i + 1, 0.63, 14.78, -0.596), [x, 14.51, -0.596]], 0x485661, 9.375)
    }
  }
  box(end, 12.28, -0.35, w, 13.04, -0.016, ashlar)
}

function shell(f, ring, fit) {
  const { face, box } = f, { front, central, shoulder, rear, side } = fit
  const [a, b] = ring, unit = TILE / 4096
  const u = (b[0] - a[0]) * unit / f.length, v = (b[1] - a[1]) * unit / f.length
  const [A, B, C, D, E, F] = ring.map(([x, z]) => {
    const i = (x - a[0]) * unit, j = (z - a[1]) * unit
    return [u * i + v * j, v * i - u * j]
  })
  const at = ([x, d], y) => [x, y, -d]
  function wall(p, q, h, bottom = -1.4, tint = sand) {
    face([at(p, h), at(q, h), at(q, bottom), at(p, bottom)], tint, 0, 0.81)
  }
  function roof(p, q, r, s, h) {
    face([p, q, r, s].map((point) => at(point, h)), 0x8b8681, 5)
  }
  const along = (p, q, d) => [p[0] + (q[0] - p[0]) * (d - p[1]) / (q[1] - p[1]), d]
  const left = (d) => along(A, F, d), right = (d) => along(D, E, d)
  const breakL = left(17.7), breakR = right(17.7), sideL = [C[0], 17.7]
  const lipL = left(1.76), lipR = along(B, C, 1.76)
  roof(A, B, lipR, lipL, 12.15)
  wall(A, lipL, 12.15)
  wall(B, lipR, 12.15)
  wall(lipL, breakL, front)
  wall(lipR, C, front)
  wall(C, sideL, front, side)
  roof(lipL, lipR, C, left(C[1]), front)
  roof(left(C[1]), C, sideL, breakL, front)
  // Lower roof within the notch, not a full-height extrusion to the lot edge.
  roof(C, D, breakR, sideL, side)
  wall(C, D, side, -1.4, 0x6f6456)
  wall(D, breakR, side)
  for (let j = 0; j < 5; j++) {
    box(14.015, j ? 0.155 * j : -0.26, -3.04, 16.71, 0.155 * (j + 1), -1.36 - j * 0.293, sand)
  }
  box(13.92, 6.86, -3.12, 16.99, 7.04, -2.68, trim)
  box(14.01, side - 0.02, -17.72, 16.98, 15.22, -14.91, sand)
  const start = [15.48, 17.7]
  const finish = [15.48, E[1] + (F[1] - E[1]) * (15.48 - E[0]) / (F[0] - E[0])]
  wall(breakL, start, rear, side)
  wall(start, finish, rear, 3.69)
  wall(finish, F, rear)
  wall(F, breakL, rear)
  roof(breakL, start, finish, F, rear)
  wall(breakR, E, 3.69)
  wall(E, finish, 3.69)
  roof(start, breakR, E, finish, 3.69)
  function raised(l, d, r, back, top) {
    const p = [l, d], q = [r, d], s = [l, back], t = [r, back]
    roof(p, q, t, s, top)
    for (const [a, b] of [[p, q], [q, t], [t, s], [s, p]]) wall(a, b, top, front)
  }
  raised(0, 7.84, 9.43, 14.36, central)
  raised(0, 14.36, 12.94, 17.7, shoulder)
  raised(2.65, 16.17, 4.71, 19.76, 22.71)
  for (const [l, d, r, back, h] of [[0.04, 3.8, 1.02, 5.71, 20.04], [12.61, 3.25, 13.77, 6.03, 19.98]]) {
    box(l, front, -back, r, h - 0.39, -d, ashlar)
    box(l - 0.03, h - 0.39, -back - 0.09, r + 0.03, h - 0.22, -d + 0.09, trim)
    for (let j = 0; j < 3; j++) {
      const t = d + (back - d) * (j + 0.5) / 3
      box(l + 0.17, h - 0.22, -t - 0.2, r - 0.17, h + 0.2, -t + 0.2, joint)
    }
  }
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(f, ring, fit)
  street(f)
  attic(f, fit.front)
}
