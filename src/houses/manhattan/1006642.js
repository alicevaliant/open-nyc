import { rowFrame } from '../../row-frame.js'

const glass = 0x334753, dark = 0x232830, steel = 0xb5b7b9, bright = 0xe6e4dd, seam = 0x72777c
const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)

// All control points are [x, height, depth] from the East 7th Street wall.
function building(batch, ring) {
  const frame = rowFrame(batch, ring[0], ring[1], -0.68)
  const face = (pts, ...args) => frame.face(pts.map(([x, y, d]) => [x, y, -d]), ...args)
  const box = (l, y, d, r, h, rear, color, kind) => frame.box(l, y, -rear, r, h, -d, color, kind)
  return { face, box }
}

function shell({ face, box }) {
  // The recessed building behind the screen. The long slit exposes its dark glazing.
  box(0, 6.02, 0.26, 27.35, 28.54, 54.46, glass, 9.375)
  box(0, 28.54, 0.26, 27.35, 28.64, 54.46, 0x878689, 5)
  box(3.19, 28.64, 6.23, 28.47, 37.2, 54.46, 0x465564, 9.375)
  box(3.19, 37.2, 6.23, 28.47, 37.3, 54.46, 0x8f8b88, 5)
  for (const y of [10.2, 14.7, 19, 23.2, 27.55])
    box(27.35, y, 0.28, 27.44, y + 0.15, 54.42, dark)
  for (let d = 1; d < 54; d += 1.44)
    box(27.35, 6.04, d, 27.42, 28.52, d + 0.074, dark)
  for (const y of [30.45, 32.33, 34.28, 36.11])
    box(3.15, y, 6.14, 28.54, y + 0.135, 54.5, dark)
  for (let x = 3.25; x <= 28.4; x += 1.32)
    box(x, 29.9, 6.1, x + 0.101, 37.21, 6.27, dark)
  const plane = (x, d) => [x, 40.519 + 0.10949 * x + 0.00361 * d, d]
  const upper = [plane(7.8, 9), plane(19.5, 9), plane(19.5, 20.6), plane(15.3, 29), plane(7.8, 29)]
  for (let i = 0; i < upper.length; i++) {
    const a = upper[i], b = upper[(i + 1) % upper.length]
    face([a, b, [b[0], 37.3, b[2]], [a[0], 37.3, a[2]]], seam)
    if (i > 0 && i < upper.length - 1) face([upper[0], a, b], 0x929496, 5)
  }
  box(5, 37.3, 29, 26.64, 41.08, 32.4, 0xa7a7a1, 5)
  box(4, 37.3, 33, 7.34, 40.95, 46.8, 0x999b98, 5)
  for (const d of [33.25, 37, 40, 46.38, 50]) box(10.8, 37.3, d, 21.43, 38.8, d + 1.04, steel, 5)
}

// Subdivide the folding sheets in local panel coordinates; narrow joints and light
// catches follow the bends rather than floating in a separate flat overlay.
function panels({ face }, a, b, c, d, nx, ny, light = 1) {
  const at = (i, j) => lerp(lerp(a, b, i / nx), lerp(d, c, i / nx), j / ny)
  function panel(l, y, r, h, color, shade) {
    face([at(l, y), at(r, y), at(r, h), at(l, h)], color, 0, light * shade)
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const n = Math.floor(i * 37 + i * j * 3 + j * 47 + a[0] * 17 + a[1] * 7 + b[2] * 5)
    panel(i, j, i + 1, j + 0.022, seam, 0.93)
    panel(i, j + 0.022, i + 0.042, j + 1, seam, 1.11)
    const shade = 0.97 + (n % 7) * 0.01
    if (n % 13 < 2) {
      const cut = j + (n % 4 === 0 ? 0.47 : 0.54)
      panel(i + 0.042, j + 0.022, i + 0.5, cut, bright, 1.11)
      panel(i + 0.042, cut, i + 0.5, j + 1, steel, shade)
      panel(i + 0.5, j + 0.022, i + 1, j + 1, steel, shade)
    } else panel(i + 0.042, j + 0.022, i + 1, j + 1, steel, shade)
  }
}

function shortSide(m) {
  const { face } = m
  const toe = [17.61, 6, 0], lower = [25.34, 13.74, 0], upper = [28.77, 18.67, 0]
  const crown = [27.56, 30, 0], knee = [29.54, 14.62, 0], foot = [30.2, 6, 0]
  // Most of the short elevation has vertical joints. Fan only the narrow
  // end beside the cut, not the full span of the wall.
  panels(m, [0, 6, 0], [15, 6, 0], [15, 13.74, 0], [0, 13.74, 0], 15, 4, 0.73)
  panels(m, [15, 6, 0], toe, [21.48, 9.87, 0], [15, 9.87, 0], 5, 2, 0.75)
  panels(m, [15, 9.87, 0], [21.48, 9.87, 0], lower, [15, 13.74, 0], 8, 2, 0.81)
  panels(m, [0, 13.74, 0], lower, upper, [0, 18.67, 0], 26, 2, 0.91)
  panels(m, [0, 18.67, 0], upper, crown, [0, 30, 0], 27, 5)
  panels(m, toe, foot, knee, lower, 9, 4, 1.08)
  face([lower, knee, upper], 0x25364c, 9.375)
  face([lower, knee, [knee[0], knee[1] + 0.16, -0.04]], dark)
  face([[28.25, 14.39, -0.03], [28.36, 14.41, -0.03], [28.36, 18, -0.03], [28.25, 17.86, -0.03]], dark)
  face([upper, [30.16, 28.21, 0], crown], 0xbdbdc0)
  face([[0, 30, 0], crown, [27.56, 30, 0.23], [0, 30, 0.23]], bright)
  face([[0, 30, 0.23], [27.56, 30, 0.23], [27.56, 28.64, 0.23], [0, 28.64, 0.23]], seam)
  face([[0, 30, 0], [0, 30, 0.23], [0, 6, 0.23], [0, 6, 0]], seam)
  face([crown, [30.16, 28.21, 0], [30, 28.21, 18.6], [27.56, 30, 18.6]], 0x909197, 5)
  // The high glass corner interrupts the metalwork below the lattice.
  panels(m, [3.19, 28.68, 6], [22.9, 28.68, 6], [22.9, 34.37, 6], [3.19, 34.37, 6], 19, 3)
  panels(m, [3.19, 34.37, 6], [30, 34.37, 6], [30, 37.43, 6], [3.19, 37.43, 6], 26, 2)
  face([[22.9, 31.11, 6.02], [29.83, 31.11, 6.02], [29.83, 34.37, 6.02], [22.9, 34.37, 6.02]], glass, 9.375)
  for (let i = 0; i <= 5; i++) {
    const x = 22.9 + 1.375 * i
    m.box(x, 31, 5.91, x + 0.09, 34.37, 6.03, dark)
  }
  m.box(22.9, 32.63, 5.9, 29.92, 32.74, 6.05, dark)
  m.box(22.9, 30.92, 5.92, 29.92, 31.17, 8.6, dark)
}

function squareSide(m) {
  // A lower sweep with a kink at depth 37, and the returning lip over the
  // narrow glass ribbon. Render the folds with depth, not dark lines on a box.
  const hem = [[30.2, 6, 0], [29.93, 6, 16.84], [29.81, 6, 23.67], [29.59, 6, 36.88],
    [29.41, 6, 47.84], [29.29, 6, 54.68]]
  const sweep = [[29.54, 14.62, 0], [29.59, 15.19, 16.84], [29.6, 15.37, 23.67], [29.6, 12.44, 36.88],
    [29.52, 14.41, 47.84], [29.3, 14.45, 54.68]]
  const columns = [16, 6, 12, 10, 6]
  for (let i = 0; i < columns.length; i++) {
    const a = hem[i], b = hem[i + 1], c = sweep[i + 1], d = sweep[i]
    const u = lerp(a, d, 0.59), v = lerp(b, c, 0.59)
    if (i) u[0] -= 0.48
    v[0] -= 0.48
    panels(m, a, b, v, u, columns[i], 2, 1.04 - i * 0.045)
    panels(m, u, v, c, d, columns[i], 2, 1.12 - i * 0.035)
  }
  const left = [[sweep[0], sweep[1]], [[28.77, 18.67, 0], [28.66, 18.77, 18.05]],
    [[29.413, 23.08, 0], [29.04, 23.08, 18.65]], [[30.16, 28.21, 0], [30, 28.21, 18.6]]]
  for (let i = 0; i < 3; i++)
    panels(m, ...left[i], left[i + 1][1], left[i + 1][0], 17, 2, [1.08, 0.92, 0.99][i])
  const lip = [[29.25, 15.76, 25.6], [29.47, 13.59, 36.3], sweep[4], sweep[5]]
  const middle = [[28.46, 18.7, 26.71], [28.68, 18.7, 37.1], [28.9, 18.7, 47.84], [29.3, 18.7, 54.68]]
  const high = [[29.28, 29.7, 29.21], [29.35, 29.82, 37.1], [29.35, 29.92, 47.84], [29.32, 30, 54.68]]
  for (let i = 0; i < 3; i++) {
    panels(m, lip[i], lip[i + 1], middle[i + 1], middle[i], columns[i + 2], 2)
    panels(m, middle[i], middle[i + 1], high[i + 1], high[i], columns[i + 2], 5, 0.92)
  }
  // Recessed dark cleft and slit. Carry the underside back to the glass core.
  const edge = [...left.map((row) => row[1]), high[0], middle[0], ...lip.slice(0, 3)]
  for (let i = 0; i < edge.length - 1; i++) {
    const a = edge[i], b = edge[i + 1]
    m.face([a, b, [27.38, b[1], b[2]], [27.38, a[1], a[2]]], i === 3 ? seam : dark)
  }
  m.face([sweep[2], sweep[3], lip[1], lip[0]], 0x233d46, 9.375)
  m.face([sweep[3], sweep[4], lip[1]], 0x2c5557, 9.375)
  m.face([sweep[1], sweep[2], lip[0], [28.45, 18.7, 26.71]], dark)
  // The high slit opens only on the far half. The near return rises
  // out of the shadow into a short, angled facet above it.
  m.face([high[0], [30.04, 31.85, 29.5], [29.86, 34.8, 26.8], [28.46, 32.34, 24]], seam)
  m.face([[28.46, 32.34, 24], [29.86, 34.8, 26.8], [29.68, 32.12, 19.65]], 0x575963)
  m.face([high[0], high[3], [28.41, 30, 54.48], [28.41, 29.7, 29.21]], dark)
  m.face([[29.3, 6, 54.68], [29.32, 30, 54.68], [27.24, 30, 54.45], [27.24, 6, 54.45]], seam)
  const top = [[30, 34.37, 6], [29.68, 32.12, 19.65], [30.04, 31.85, 29.5], [29.74, 31.71, 54.68]]
  const end = [[30, 37.43, 6], [29.91, 37.43, 19.65], [29.87, 37.43, 29.5], [29.37, 37.43, 54.68]]
  for (let i = 0; i < 3; i++) {
    const a = top[i], b = top[i + 1]
    panels(m, a, b, end[i + 1], end[i], [13, 9, 23][i], 2)
    m.face([a, b, [28.4, b[1], b[2]], [28.4, a[1], a[2]]], dark)
  }
}

// Above the solid panels the outer edge is open to the sky.
function rim({ box, face }) {
  face([[28.47, 37.3, 6.2], [30, 37.43, 6], [29.37, 37.43, 54.68], [28.47, 37.3, 54.46]], seam)
  for (const h of [37.41, 40.16, 41.24]) {
    box(3.15, h, 5.9, 30.08, h + 0.124, 6.09, steel)
    box(3.15, h, 5.9, 3.29, h + 0.124, 54.52, steel)
    box(3.15, h, 54.39, 29.42, h + 0.124, 54.55, steel)
    face([[30.07, h, 6], [29.38, h, 54.68], [29.38, h + 0.124, 54.68], [30.07, h + 0.124, 6]], bright)
  }
  for (let i = 0; i <= 23; i++) {
    const x = 3.17 + i * 1.162
    box(x, 37.3, 5.97, x + 0.113, 41.34, 6.13, steel)
    box(x, 37.3, 54.39, x + 0.113, 41.34, 54.51, seam)
  }
  for (let i = 0; i <= 42; i++) {
    const x = 29.94 - 0.016 * i, d = 6 + 1.156 * i
    box(x, 37.3, d, x + 0.114, 41.34, d + 0.125, steel)
    box(3.17, 37.3, d, 3.28, 41.34, d + 0.125, seam)
    if (i % 4 === 0)
      face([[28, 37.26, d], [28, 37.26, d + 0.15], [x, 40.17, d + 0.15], [x, 40.17, d]], bright)
  }
}

function lobby({ box, face }) {
  box(0.1, -0.85, 2.61, 26.8, 6.01, 54.47, 0x28373d, 9.375)
  box(0, 5.83, 0, 29.23, 6, 54.56, dark)
  face([[29.23, 5.83, 0], [30.2, 5.83, 0], [29.29, 5.83, 54.68], [29.23, 5.83, 54.68]], dark)
  face([[30.2, 5.83, 0], [29.29, 5.83, 54.68], [29.29, 6, 54.68], [30.2, 6, 0]], seam)
  for (const y of [0.12, 3.14, 5.64]) {
    box(0.1, y, 2.48, 26.86, y + 0.097, 2.63, seam)
    box(26.76, y, 2.61, 26.9, y + 0.097, 54.42, seam)
  }
  for (let i = 0; i < 18; i++) {
    const x = 0.28 + i * 1.53
    box(x, 0, 2.47, x + 0.079, 5.81, 2.62, seam)
  }
  for (const x of [20.17, 23.23]) {
    box(x, 0.08, 2.11, x + 2.56, 3.2, 2.51, dark)
    for (const t of [0.1, 1.32]) {
      box(x + t, 0.18, 2.045, x + t + 1.12, 3.07, 2.14, glass, 9.375)
      box(x + t + 0.092, 0.94, 2.012, x + t + 0.134, 1.7, 2.09, steel)
    }
  }
  for (let i = 0; i < 33; i++) {
    const d = 2.66 + i * 1.56
    box(26.75, 0, d, 26.91, 5.82, d + 0.087, seam)
  }
  // Inclined dark glass at the corner of the recessed lobby.
  for (let i = 0; i < 4; i++) {
    const p = (k, y) => [27.63 + 0.18 * y, y, 2.18 + k * 2.08 - 0.32 * y]
    face([p(i, 0.09), p(i + 1, 0.09), p(i + 1, 5.86), p(i, 5.86)], i === 2 ? 0x466167 : glass, 9.375)
    face([p(i, 0), p(i + 0.06, 0), p(i + 0.06, 5.88), p(i, 5.88)].map(([x, y, d]) => [x + 0.06, y, d]), dark)
  }
  function strut(x, d, dx, dd, width) {
    const p = (i, y) => [x + dx * y / 5.9 + (i === 1 || i === 2 ? width : 0), y, d + dd * y / 5.9 + (i > 1 ? width : 0)]
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([p(i, -0.3), p(j, -0.3), p(j, 5.9), p(i, 5.9)], i % 2 ? steel : bright)
    }
  }
  strut(15.48, 0.64, -4.44, 0.11, 0.86)
  strut(16.35, 0.53, 5.78, 0.65, 1.16)
  for (const [d, dd, w] of [[3, -2.7, 0.57], [10.5, -4.2, 0.68], [13.6, 0.8, 0.8],
    [23.4, -8.31, 0.48], [30.6, -3.71, 0.82], [34.3, 0, 0.85], [48, -6, 0.91]])
    strut(27.44, d, 0.61, dd, w)
}

export function draw(batch, spec) {
  const m = building(batch, spec.ring)
  shell(m)
  lobby(m)
  shortSide(m)
  squareSide(m)
  rim(m)
}
