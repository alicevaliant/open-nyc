import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { wallPlan } from '../../facades.js'

// 229 West 43rd Street. Local x increases east along the numbered street;
// depth increases toward 44th, where the photographed upper bays face.
const stone = 0xcbbdaf, cap = 0xe8dac5, band = 0xaf9f90, shadow = 0x73665d
const copper = 0x7ca497, seam = 0xa6bfb0, glass = 0x344957, bronze = 0x363d41

function body(batch, f, ring, fit) {
  const [[a, b], [c, e]] = ring
  const k = (TILE / 4096) ** 2 / f.length
  const p = ring.map(([x, z]) => [((x - a) * (c - a) + (z - b) * (e - b)) * k,
    ((x - a) * (e - b) - (z - b) * (c - a)) * k])
  const at = (i, d) => {
    const [x, y] = p[i], [u, v] = p[(i + 1) % p.length]
    return [x + (u - x) * (d - y) / (v - y), d]
  }
  const east = [84.3, 0], bend = [84.3, 26], end = at(3, 26)
  const levels = [23.35, 25.68, 27.7]
  const left = levels.map(d => at(15, d)), right = levels.map(d => [42.93, d])
  // Keep the ground outline and the three independent storefront slots.
  // Faces outside the photo use the city's generated masonry bay treatment.
  function volume(plan, h, joins) {
    const ids = earcut(plan.flat())
    for (let i = 0; i < ids.length; i += 3) {
      f.face(ids.slice(i, i + 3).map(j => [plan[j][0], h, -plan[j][1]]), 0x837f76, 5)
    }
    for (let i = 0; i < plan.length; i++) {
      const y = joins[i] ?? -0.62
      if (y >= h) continue
      const [x, d] = plan[i], [r, t] = plan[(i + 1) % plan.length]
      const length = Math.hypot(r - x, t - d)
      const width = t < 1 && d < 1 || t > 59 && d > 59 ? 14 : 0
      const { left, bays, code } = wallPlan(length, h - 0.68, 1, width, Math.round(h / 4), 1932)
      const [u, v] = ring[0], ux = (c - a) * k * 4096 / TILE, uz = (e - b) * k * 4096 / TILE
      const vertex = (X, Y, D, U) => batch.vertex(u * TILE / 4096 + ux * X + uz * D,
        Y - 0.68, v * TILE / 4096 + uz * X - ux * D, stone, Y < 0 ? 0.69 : 0.93, code, U)
      batch.quad(vertex(r, y, t, left), vertex(x, y, d, left + bays),
        vertex(x, h, d, left + bays), vertex(r, h, t, left))
    }
  }
  volume([p[0], east, bend, end, ...p.slice(4, 15), right[0], left[0]], fit.deck,
    { 1: fit.annex, 2: fit.annex, 14: 9.94, 15: 37.06 })
  volume([east, p[1], p[2], p[3], end, bend], fit.annex, { 4: fit.deck, 5: fit.deck })
  left.push(p[15])
  right.push(p[14])
  const heights = [37.06, 24.41, 9.94, 0]
  for (let i = 0; i < 3; i++) {
    volume([left[i], right[i], right[i + 1], left[i + 1]], heights[i],
      { 0: fit.deck, 1: fit.deck, 2: i === 2 ? -0.62 : heights[i + 1] })
  }
  for (const [l, a, r, b, top] of [[43.5, 23, 56, 50, 56.62], [56, 33, 82, 46, 56.5],
    [59.1, 21, 66.4, 30.2, 64.94], [55, 35, 63, 45, 61], [72, 36, 80, 42, 66]]) {
    f.box(l, fit.deck, -b, r, top, -a, 0x958a7f)
  }
}

function gallery(f, fit) {
  const { face, box } = f
  const { deck, peak, eave } = fit
  box(0.15, deck, -20.75, 83.1, eave, -7.25, stone)
  const ridge = [[6.2, peak, -14.05], [76.9, peak, -14.05]]
  for (const d of [7.25, 20.75]) {
    face([[6.2, eave, -d], [83.1, eave, -d], ridge[1], ridge[0]], copper, 0, d < 14 ? 1 : 0.78)
    for (let x = 7; x < 77; x += 1.05) {
      face([[x, eave + 0.04, -d], [x + 0.046, eave + 0.04, -d], [x + 0.046, peak + 0.04, -14.05], [x, peak + 0.04, -14.05]], seam)
    }
  }
  face([[83.1, eave, -7.25], [83.1, eave, -20.75], ridge[1]], copper)
  box(6.15, eave, -18.32, 21.48, 74.71, -13.99, 0x597281, 9.375)
  for (let i = 0; i <= 10; i++) box(6.15 + i * 1.52, 68.65, -18.41, 6.24 + i * 1.52, 74.75, -18.29, bronze)
  for (const [y, h, z, color] of [[52.8, 53.17, 0.19, band], [53.17, 53.4, 0.32, cap],
    [54.3, 54.54, 0.23, cap], [64.6, 64.84, 0.14, band], [65, 65.3, 0.24, cap],
    [65.7, 66, 0.38, cap], [66, 67.27, 0.03, stone], [67.27, 67.43, 0.13, cap]]) {
    box(0.14, y, -20.75 - z, 83.1, h, -20.57, color)
  }
  // Single, three triplets, a narrow pair and more triplets read in the
  // sunny run. The floor below the pair has one opening rather than two.
  const groups = [[2.8], [6.75, 8.42, 10.09], [12.76, 14.43, 16.1], [18.58, 20.25, 21.92],
    [24.7, 26.5], [29.65, 31.39, 33.13], [36.04, 37.78, 39.52], [42.43, 44.17, 45.91], [48.82, 50.56, 52.3]]
  for (const group of groups) {
    const l = group[0] - 0.84, r = group.at(-1) + 0.84
    for (const y of [56.86, 61.04]) {
      const upper = y > 60, h = y + 2.74
      const row = !upper && group.length === 2 ? [25.6] : group
      for (const x of row) {
        box(x - 0.65, y, -20.81, x + 0.65, h, -20.72, shadow)
        face([[x - 0.54, y + 0.13, -20.83], [x + 0.54, y + 0.13, -20.83], [x + 0.54, h - 0.1, -20.83], [x - 0.54, h - 0.1, -20.83]], glass, 9.375)
        box(x - 0.56, y + 1.21, -20.88, x + 0.56, y + 1.29, -20.81, band)
        if (upper) for (const a of [x - 0.78, x + 0.65]) box(a, y, -20.96, a + 0.13, h, -20.75, cap)
      }
      box(l, y - 0.13, -21.02, r, y, -20.75, cap)
      if (upper || row.length === 1) box(l, h, -21, r, h + 0.19, -20.75, cap)
    }
    box(r + 0.34, 54.54, -20.94, r + 0.8, 65, -20.73, stone)
    box(r + 0.2, 63.46, -21.06, r + 0.94, 64.08, -20.85, band)
    box(r + 0.16, 64.08, -21.16, r + 0.98, 64.3, -20.88, cap)
  }
  for (let x = 0.6; x < 55; x += 0.94) {
    face([[x - 0.26, 66.44, -20.79], [x, 66.12, -20.79], [x + 0.26, 66.44, -20.79], [x, 66.95, -20.79]], band)
    box(x - 0.09, 65.29, -20.96, x + 0.09, 65.7, -20.73, band)
  }
}

function west({ face, box }) {
  box(0.15, 66, -19.2, 6.2, 72.8, -8.72, stone)
  for (const [d, t] of [[7.25, 8.72], [20.75, 19.2]]) {
    face([[6.2, 66, -d], [6.2, 66, -14.05], [6.2, 74.95, -14.05]], copper)
    face([[0.15, 66, -d], [6.2, 66, -d], [6.2, 72.8, -t], [0.15, 72.8, -t]], stone)
    face([[0.15, 66, -d], [0.15, 66, -t], [0.15, 72.8, -t]], stone)
  }
  box(0.15, 72.8, -16.84, 6.2, 77.24, -11.03, copper)
  for (const [d, e] of [[19.2, 16.84], [8.72, 11.03]]) {
    face([[0.15, 72.8, -d], [6.2, 72.8, -d], [6.2, 77.24, -e], [0.15, 77.24, -e]], copper)
    face([[0.15, 72.8, -d], [0.15, 72.8, -e], [0.15, 77.24, -e]], copper)
    face([[6.2, 72.8, -d], [6.2, 72.8, -e], [6.2, 77.24, -e]], copper)
  }
  function panel(y, h, d, t, x, color, kind = 0) {
    face([[x, y, -d], [x, y, -t], [x, h, -t], [x, h, -d]], color, kind)
  }
  for (const y of [55.4, 64.72, 67.51, 72.7]) {
    box(-0.02, y, -20.71, 0.36, y + 0.17, -7.31, cap)
    for (let d = 8; d < 19.8; d += 0.81) {
      panel(y - 0.69, y - 0.06, d, d + 0.57, 0.12, band)
      face([[0.08, y - 0.63, -d - 0.28], [0.08, y - 0.38, -d - 0.05], [0.08, y - 0.1, -d - 0.28], [0.08, y - 0.38, -d - 0.51]], cap)
    }
  }
  for (let y = 55.7; y < 72.4; y += 0.72) panel(y, y + 0.018, 8.75, 19.15, 0.132, band)
  for (const d of [10, 17.91]) for (const y of [57.38, 61.42]) {
    panel(y, y + 2.4, d - 0.45, d + 0.45, 0.083, glass, 9.375)
    box(-0.06, y - 0.1, -d - 0.61, 0.16, y, -d + 0.61, cap)
    panel(y + 1.18, y + 1.24, d - 0.45, d + 0.45, 0.068, bronze)
  }
  for (let d = 11.8; d < 16.35; d += 0.76) for (const y of [61.82, 62.88]) {
    const diamond = (x, h, w, color) => face([[x, y - h, -d], [x, y, -d - w], [x, y + h, -d], [x, y, -d + w]], color)
    diamond(0.1, 0.54, 0.36, band)
    diamond(0.075, 0.4, 0.26, cap)
  }
  for (let i = 0; i < 21; i++) {
    const d = 11.04 + 0.289 * i
    box(0.05, 72.88, -d - 0.043, 0.17, 77.31, -d + 0.043, seam)
  }
  for (const d of [12.19, 14.1, 15.92]) {
    box(-0.03, 73.21, -d - 0.42, 0.17, 75.7, -d + 0.42, seam)
    panel(73.7, 75.37, d - 0.28, d + 0.28, -0.048, glass, 9.375)
    face([[-0.048, 75.37, -d - 0.28], [-0.048, 75.37, -d + 0.28], [-0.048, 75.67, -d]], bronze)
    panel(74.6, 74.66, d - 0.28, d + 0.28, -0.059, cap)
  }
}

function lantern({ face, box }) {
  const x = 52.8, z = -11.97
  // The west and north dormers and paired round heads are visible.
  // Carry their profiles around the two unseen sides of the square tower.
  const square = (y, h, r, color) => box(x - r, y, z - r, x + r, h, z + r, color)
  square(52.08, 75.18, 7.29, stone)
  square(75.18, 81.35, 6.29, stone)
  for (const [y, r, color] of [[67.3, 7.49, cap], [73, 7.45, band], [74.6, 7.56, cap], [75.1, 7.71, band],
    [77.2, 6.63, band], [80.3, 6.57, band], [81.23, 6.69, cap]]) square(y, y + 0.31, r, color)
  for (let i = 0; i < 4; i++) {
    function point(a, y, r) {
      return [[x + a, y, z + r], [x + r, y, z - a], [x - a, y, z - r], [x - r, y, z + a]][i]
    }
    const sheet = (l, y, r, h, d, t, color, kind = 0) => face([point(l, y, d), point(r, y, d), point(r, h, t), point(l, h, t)], color, kind)
    const hood = [[-6.32, 81.54, 6.32], [6.32, 81.54, 6.32], [1.47, 94.23, 1.47], [-1.47, 94.23, 1.47]]
    face(hood.map(p => point(...p)), copper, 0, [1, 0.84, 0.8, 0.87][i])
    for (let j = -6; j <= 6; j++) {
      face([point(j, 81.54, 6.36), point(j + 0.058, 81.54, 6.36), point(j * 0.23 + 0.04, 94.23, 1.51), point(j * 0.23, 94.23, 1.51)], seam)
    }
    for (const a of [-4.48, 0, 4.48]) {
      sheet(a - 0.75, 69.3, a + 0.75, 72.72, 7.32, 7.32, glass, 9.375)
      sheet(a - 0.96, 72.72, a + 0.96, 72.97, 7.45, 7.45, cap)
    }
    for (const a of [-2.6, 2.6]) {
      sheet(a - 0.68, 77.47, a + 0.68, 79.1, 6.35, 6.35, glass, 9.375)
      const arc = j => point(a + 0.68 * Math.cos(j * Math.PI / 8), 79.1 + 0.68 * Math.sin(j * Math.PI / 8), 6.35)
      for (let j = 0; j < 8; j++) face([point(a, 79.1, 6.35), arc(j), arc(j + 1)], glass, 9.375)
      sheet(a - 0.04, 77.47, a + 0.04, 79.7, 6.4, 6.4, bronze)
    }
    sheet(-1.05, 81.54, 1.05, 84.4, 6.36, 6.36, stone)
    sheet(-0.68, 81.54, 0.68, 84.05, 6.42, 6.42, bronze)
    face([point(-1.38, 84.4, 6.36), point(1.38, 84.4, 6.36), point(0, 85.74, 6.36)], cap)
    for (const sign of [-1, 1]) {
      const a = sign * 1.05
      face([point(a, 81.54, 6.36), point(a, 84.4, 6.36), point(a, 84.4, 4.85)], band)
      face([point(sign * 1.38, 84.4, 6.36), point(0, 85.74, 6.36), point(0, 85.74, 4.32), point(sign * 1.38, 84.4, 4.86)], band)
    }
  }
  // Openwork gallery and octagonal lantern with a shallow pointed cap.
  const p = (i, r, h) => [x + r * Math.cos(i * Math.PI / 4), h, z + r * Math.sin(i * Math.PI / 4)]
  for (let i = 0; i < 8; i++) {
    for (const [y, r, h, t, color] of [[93.89, 1.93, 94.28, 2.08, bronze], [94.28, 1.39, 97.9, 1.39, stone],
      [97.9, 1.52, 98.25, 1.54, seam], [98.25, 1.54, 99.28, 0.77, copper]]) {
      face([p(i, r, y), p(i + 1, r, y), p(i + 1, t, h), p(i, t, h)], color)
    }
    face([p(i, 0.77, 99.28), p(i + 1, 0.77, 99.28), [x, 99.69, z]], copper)
    const pane = (t, y) => p(i, 1.43, y).map((u, j) => u * (1 - t) + p(i + 1, 1.43, y)[j] * t)
    face([pane(0.18, 94.85), pane(0.82, 94.85), pane(0.82, 97.6), pane(0.18, 97.6)], glass, 9.375)
    face([p(i, 2, 95.05), p(i + 1, 2, 95.05), p(i + 1, 2, 95.16), p(i, 2, 95.16)], bronze)
    const [a, , b] = p(i, 2, 94.28)
    box(a - 0.04, 94.28, b - 0.04, a + 0.04, 95.16, b + 0.04, bronze)
  }
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  body(batch, f, ring, fit)
  gallery(f, fit)
  west(f)
  lantern(f)
}
