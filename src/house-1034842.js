import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

const limestone = 0xd8bfa2, pale = 0xe5cfb3, buff = 0xcab093, recess = 0x896e58
const dark = 0x352f30, glass = 0x647780, slate = 0x593a39, copper = 0x77968a

function panel({ face }, l, b, r, t, z, tint, kind = 0) {
  face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], tint, kind)
}

// Small rosettes on the corbels, balusters and dormer crests.
function rose({ face }, x, y, z, radius) {
  const rim = (i) => [x + radius * Math.cos(i * Math.PI / 6), y + radius * Math.sin(i * Math.PI / 6), z]
  for (let i = 0; i < 12; i++) {
    face([rim(i), rim(i + 1), [x, y, z + radius * 0.54]], i % 2 ? pale : buff)
  }
}

function bracket(f, x, h, width, height, depth) {
  const { face, box } = f
  const outline = [[0, 0], [0, depth], [0.28, depth], [0.45, depth * 0.61],
    [0.92, depth * 0.33], [1, depth * 0.46], [1, 0]].map(([r, z]) => [h - r * height, z])
  const l = x - width / 2, r = x + width / 2
  for (let i = 1; i < outline.length; i++) {
    const a = outline[i - 1], b = outline[i]
    face([[l, ...a], [r, ...a], [r, ...b], [l, ...b]], i % 2 ? buff : pale)
  }
  for (const u of [l, r]) {
    for (const [a, b, c, d] of [[0, 1, 2, 3], [0, 3, 4, 6], [4, 5, 6]]) {
      const ids = d == null ? [a, b, c] : [a, b, c, d]
      face(ids.map((i) => [u, ...outline[i]]), recess)
    }
  }
  box(l - 0.039, h - 0.073, -0.01, r + 0.039, h, depth + 0.044, pale)
  rose(f, x, h - height * 0.18, depth + 0.008, width * 0.46)
}

function balcony(f, b, half, z, count) {
  const { box } = f, x = 6.17, l = x - half, r = x + half
  for (const u of [l + 0.22, r - 0.22]) bracket(f, u, b - 0.24, 0.38, 1.32, z - 0.1)
  box(l - 0.07, b - 0.24, 0, r + 0.07, b - 0.12, z + 0.05, pale)
  box(l, b - 0.12, 0, r, b, z, buff)
  for (const u of [l, r - 0.34]) {
    box(u, b, 0, u + 0.34, b + 0.56, z, limestone)
    panel(f, u + 0.054, b + 0.08, u + 0.286, b + 0.48, z + 0.008, buff)
  }
  box(l - 0.04, b + 0.56, z - 0.26, r + 0.04, b + 0.67, z + 0.047, pale)
  for (let i = 0; i < count; i++) {
    const u = l + 0.34 + ((i + 0.5) * (2 * half - 0.68)) / count
    box(u - 0.048, b, z - 0.16, u + 0.048, b + 0.56, z - 0.024, buff)
    box(u - 0.083, b + 0.08, z - 0.21, u + 0.083, b + 0.16, z, limestone)
    rose(f, u, b + 0.34, z - 0.022, 0.117)
  }
}

function opening(f, [x, width, b, t], i) {
  const { box, face } = f, l = x - width / 2, r = x + width / 2
  const door = i === 1, z = door ? -0.62 : -0.19
  // A continuous return from the cut stone to the recessed leaf.
  for (const u of [l, r]) face([[u, b, z], [u, t, z], [u, t, 0], [u, b, 0]], recess)
  for (const y of [b, t]) face([[l, y, z], [r, y, z], [r, y, 0], [l, y, 0]], y === t ? recess : buff)
  for (const u of [l - 0.158, r]) {
    box(u, b - 0.07, -0.02, u + 0.158, t + 0.136, 0.071, pale)
    box(u, b, 0.06, u + 0.034, t + 0.14, 0.112, buff)
  }
  box(l, t - 0.102, z, r, t, z + 0.102, dark)
  box(l - 0.19, t, -0.02, r + 0.19, t + 0.143, 0.117, pale)
  box(l - 0.209, b - 0.104, -0.02, r + 0.209, b, door ? 0.05 : 0.18, buff)
  if (door) {
    panel(f, l, b, r, t, z, 0x211f22)
    for (const s of [-1, 1]) {
      const u = x + s * 0.39
      box(u - 0.293, 0.23, z, u + 0.293, 2.55, z + 0.041, dark)
      panel(f, u - 0.232, 0.33, u + 0.232, 2.48, z + 0.05, 0x222026)
      box(x + s * 0.092 - 0.016, 0.96, z, x + s * 0.092 + 0.016, 1.34, z + 0.133, 0xba9962)
    }
    rose(f, x, t + 0.27, 0.123, 0.229)
  } else panel(f, l, b, r, t, z, i < 3 ? 0x424240 : glass, 9.375)
  for (const u of [l, r - 0.061]) box(u, b, z, u + 0.061, t, z + 0.076, dark)
  if (i >= 6 && i <= 8) {
    for (const u of [l - 0.26, r + 0.22]) box(u, b, 0, u + 0.04, t + 0.29, 0.084, buff)
    box(l - 0.26, t + 0.25, 0, r + 0.26, t + 0.31, 0.101, buff)
  }
  const rail = t - (i < 3 ? 0.76 : i < 6 ? 0.89 : i < 9 ? 0.63 : 0.4)
  if (i >= 3 || door) box(x - 0.037, b, z, x + 0.037, rail, z + 0.069, dark)
  if (i >= 3 && i < 6) {
    const curve = (j) => [l + (j * width) / 12, rail + 0.119 * Math.cos((j / 6 - 1) * Math.PI)]
    for (let j = 0; j < 12; j++) {
      const [a, h] = curve(j), [c, y] = curve(j + 1)
      face([[a, h - 0.08, z + 0.1], [c, y - 0.08, z + 0.1],
        [c, y + 0.08, z + 0.1], [a, h + 0.08, z + 0.1]], dark)
    }
    box(x - 0.039, rail, z, x + 0.039, rail + 0.125, z + 0.061, dark)
    box(l - 0.49, t + 0.4, -0.02, r + 0.49, t + 0.52, 0.38, pale)
    for (let j = -2; j <= 2; j++) bracket(f, x + 0.57 * j, t + 0.4, 0.19, j % 2 ? 0.19 : 0.26, 0.27)
  } else box(l, door ? 2.59 : rail, z, r, door ? 2.73 : rail + 0.086, z + 0.094, dark)
}

function street(f, { openings }) {
  const { box, length: w } = f
  let base = -0.65
  for (const [start, end, top] of [[0, 3, 4.12], [3, 6, 9.52], [6, 9, 13.72], [9, 13, 18.32]]) {
    let left = 0
    const color = start ? limestone : 0xd4c3ae
    for (let i = start; i < end; i++) {
      const [x, width, b, t] = openings[i], l = x - width / 2, r = x + width / 2
      panel(f, left, base, l, top, 0, color)
      panel(f, l, base, r, b, 0, color)
      panel(f, l, t, r, top, 0, color)
      opening(f, openings[i], i)
      left = r
    }
    panel(f, left, base, w, top, 0, color)
    base = top
  }
  for (const [l, r] of [[0, 1.62], [3.46, 4.7], [7.65, 8.57], [10.61, w]]) {
    for (let j = 0; j < 6; j++) box(l, 0.62 * j, 0, r, 0.62 * j + 0.57, 0.074, 0xd8c9ba)
  }
  for (const [b, t, z] of [[3.53, 3.68, 0.13], [3.72, 3.83, 0.22], [3.83, 4.56, 0.09],
    [4.56, 4.69, 0.23], [17.09, 17.21, 0.16], [17.42, 17.51, 0.29],
    [17.94, 18.14, 0.61], [18.14, 18.32, 0.79]]) box(0, b, -0.012, w, t, z, pale)
  for (const l of [0, w - 0.72]) {
    for (let j = 0; j < 25; j++) box(l, 4.7 + 0.49 * j, 0, l + 0.72, 5.151 + 0.49 * j, 0.133, buff)
    bracket(f, l + 0.36, 17.94, 0.48, 1.17, 0.55)
  }
  balcony(f, 4.03, 1.82, 0.87, 11)
  balcony(f, 13.99, 1.71, 0.61, 7)
  for (let j = 1; j < 73; j++) box(j * w / 73 - 0.049, 17.21, 0, j * w / 73 + 0.049, 17.42, 0.209, buff)
  for (let j = 1; j <= 12; j++) bracket(f, 0.25 + j * (w - 0.5) / 13, 17.94, 0.31, 0.431, 0.49)
}

function dormer(f, x, half, paired) {
  const { box, face } = f, l = x - half, r = x + half
  const t = paired ? 20.94 : 20.62, y = t + 0.36, rise = paired ? 1.16 : 0.89
  box(l, 18.27, -0.95, r, y, 0.011, buff)
  panel(f, l + 0.28, 18.32, r - 0.28, t, 0.026, glass, 9.375)
  for (const u of [l + 0.23, r - 0.32, x - 0.045]) box(u, 18.33, 0, u + 0.09, t, 0.1, dark)
  if (paired) box(x - 0.105, 18.32, 0, x + 0.105, t, 0.138, pale)
  box(l + 0.21, t - 0.22, 0, r - 0.21, t, 0.095, dark)
  box(l + 0.21, t - 0.62, 0, r - 0.21, t - 0.54, 0.095, dark)
  for (const u of [l, r - 0.21]) {
    box(u, 18.32, 0, u + 0.21, y, 0.14, pale)
    bracket(f, u + 0.105, y, 0.22, 0.56, 0.23)
  }
  box(l, t, 0, r, t + 0.131, 0.16, pale)
  box(l - 0.06, y - 0.14, -0.82, r + 0.06, y, 0.3, pale)
  // A broad segmental head between the two steeper pointed ones.
  const crown = (j, s, z) => {
    const u = j / 8 - 1, a = paired ? Math.sqrt(1 - u * u) : 1 - Math.abs(u)
    return [x + half * s * u, y + rise * s * a, z]
  }
  for (let j = 0; j < 16; j++) {
    face([[x, y, 0.076], crown(j, 1, 0.076), crown(j + 1, 1, 0.076)], limestone)
    face([crown(j, 1, 0.24), crown(j + 1, 1, 0.24), crown(j + 1, 0.87, 0.24), crown(j, 0.87, 0.24)], pale)
    face([crown(j, 1, 0.24), crown(j + 1, 1, 0.24), crown(j + 1, 1, -0.77), crown(j, 1, -0.77)], buff)
    face([[x, y, -0.77], crown(j, 1, -0.77), crown(j + 1, 1, -0.77)], slate)
  }
  rose(f, x, y + 0.4, 0.18, 0.35)
  for (const s of [-1, 1]) rose(f, x + s * 0.392, y + 0.186, 0.126, 0.165)
}

function roof(f, ring) {
  const { box, face, length: w } = f, [a, b, c, d] = ring
  const scale = TILE / 4096, u = (b[0] - a[0]) * scale / w, v = (b[1] - a[1]) * scale / w
  function local([i, j]) {
    const x = (i - a[0]) * scale, z = (j - a[1]) * scale
    return [x * u + z * v, z * u - x * v]
  }
  const L = local(d), R = local(c)
  const left = (z) => [z * L[0] / L[1], z]
  const right = (z) => [w + z * (R[0] - w) / R[1], z]
  const at = ([x, z], h) => [x, h, z]
  function wall(a, b, y, h, color = 0xafa298) {
    face([at(a, y), at(b, y), at(b, h), at(a, h)], color)
  }
  function span(a, b, c, d, y, h) {
    face([at(a, y), at(b, y), at(c, h), at(d, h)], y === h ? 0x817b73 : slate, 5)
    for (const [p, q] of [[a, d], [b, c]]) face([at(p, -0.65), at(q, -0.65), at(q, h), at(p, y)], 0xb4a292)
  }
  span(left(0), right(0), right(-1.12), left(-1.12), 18.32, 21.52)
  span(left(-1.12), right(-1.12), right(-4.2), left(-4.2), 21.52, 21.52)
  wall(left(-4.2), right(-4.2), 21.52, 24.7)
  span(left(-4.2), right(-4.2), right(-22.8), left(-22.8), 24.7, 24.7)
  box(0.05, 21.46, -1.25, w - 0.07, 21.62, -0.98, copper)
  dormer(f, 2.38, 1.16, false)
  dormer(f, 6.17, 1.69, true)
  dormer(f, 9.86, 1.16, false)
  // Endpoints at the actual skew back line, not a rectangular extension.
  const rear = (x) => [x, L[1] + (R[1] - L[1]) * (x - L[0]) / (R[0] - L[0])]
  const front = [left(-22.8), [4.68, -22.8], [9.93, -22.8], right(-22.8)]
  const back = [L, rear(4.68), rear(9.93), R]
  const heights = [11.02, 6.09, 25.76]
  for (const [i, h] of heights.entries()) {
    face([at(front[i], h), at(front[i + 1], h), at(back[i + 1], h), at(back[i], h)], 0x847f7a, 5)
    wall(front[i], front[i + 1], h, 24.7)
    wall(back[i], back[i + 1], -0.65, h)
    wall(front[i], back[i], heights[i - 1] ?? -0.65, h)
  }
  wall(front[3], R, -0.65, heights[2])
  const block = (l, r, d, end, h) => box(l, 24.66, -end, r, h, -d, 0x908b83, 5)
  block(1.3, 6.9, 5.95, 17.55, 25.8)
  block(0.37, 6.09, 8.2, 12.57, 29.02)
  block(2.3, 5.21, 14.44, 17, 27.8)
  block(7.1, 9.55, 5.78, 17.33, 28.29)
  block(10.74, 12.09, 6.88, 18.2, 28.33)
  block(9.93, 12.3, 18.2, 22.8, 25.76)
  // Tapering cluster centered 10.2 m back, offset well left of the dormer.
  for (const dx of [-0.72, 0.72]) for (const dz of [-0.72, 0.72]) {
    box(1.84 + dx, 29.02, -10.28 + dz, 2.02 + dx, 30.32, -10.1 + dz, dark)
  }
  const ringPoint = (i, y, r = 1.36) => [1.93 + r * Math.cos(i * Math.PI / 10), y, -10.19 + r * Math.sin(i * Math.PI / 10)]
  for (let i = 0; i < 20; i++) {
    face([ringPoint(i, 30.27), ringPoint(i + 1, 30.27), ringPoint(i + 1, 34.98), ringPoint(i, 34.98)], i % 2 ? 0x876d58 : 0x927960)
    face([ringPoint(i, 34.98, 1.46), ringPoint(i + 1, 34.98, 1.46), [1.93, 35.78, -10.19]], 0x666769, 5)
    face([ringPoint(i, 30.27), ringPoint(i + 1, 30.27), [1.93, 30.27, -10.19]], dark)
    for (const y of [30.5, 31.9, 33.4, 34.67]) {
      face([ringPoint(i, y, 1.38), ringPoint(i + 1, y, 1.38), ringPoint(i + 1, y + 0.063, 1.38), ringPoint(i, y + 0.063, 1.38)], dark)
    }
  }
}

export function draw(m, { ring, fit }) {
  const f = rowFrame(m, ring[0], ring[1], -0.68)
  street(f, fit)
  roof(f, ring)
}
