import { rowFrame } from './row-frame.js'

// Langston Hughes Community Library. Local x runs east along Northern
// Boulevard. The measured roof climbs across the site, not front to back.
const brick = 0x975842, bed = 0xaa6950, shade = 0x522f28, joint = 0x594439
const iron = 0x302e2b, stone = 0x928d7d, copper = 0x985430, roof = 0x817d74

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function window(f, l, y, r, h, count = 1) {
  const { box } = f
  for (const x of [l, r - 0.047]) box(x, y, -0.17, x + 0.047, h, 0, shade)
  for (const t of [y, h - 0.048]) box(l, t, -0.17, r, t + 0.048, 0, shade)
  box(l - 0.027, y - 0.052, -0.165, r + 0.027, y + 0.006, 0.052, stone)
  const step = (r - l) / count
  for (let j = 0; j < count; j++) {
    const x = l + j * step
    panel(f, x, y, x + step, h, -0.155, y > 5 ? 0x627379 : 0x394647, 9.375)
  }
  for (let i = 0; i <= count; i++) {
    const x = l + i * step
    box(x - 0.044, y, -0.16, x + 0.044, h, -0.094, iron)
  }
  for (const t of [y + 0.035, h - 0.097]) box(l, t, -0.16, r, t + 0.068, -0.095, iron)
}

// Carry the four dark horizontal reveals around the corner, interrupted
// by both the low pair and the climbing run of little punched lights.
function masonry(f, w, windows) {
  const cuts = [...new Set([0.84, 1.64, 2.43, 3.2, 3.98, 10.59,
    ...windows.flatMap(([, y, , h]) => [y, h])])].sort((a, b) => a - b)
  const sorted = windows.slice().sort(([a], [b]) => a - b)
  f.box(0, -0.65, -0.21, w, 0.84, 0.018, joint)
  for (let i = 1; i < cuts.length; i++) {
    const y = cuts[i - 1], h = cuts[i]
    let l = 0
    function span(r) {
      if (r - l < 0.01) return
      panel(f, l, y, r, h, 0, brick)
      for (let j = Math.ceil((y + 0.01) / 0.078); j * 0.078 < h - 0.01; j++) {
        panel(f, l, j * 0.078, r, j * 0.078 + 0.01, 0.009, bed)
      }
      if ([0.84, 1.64, 2.43, 3.2, 3.98].includes(y)) f.box(l, y - 0.02, -0.05, r, y + 0.049, 0.026, joint)
    }
    for (const [a, b, c, d] of sorted) {
      if (b >= h || d <= y) continue
      span(a)
      l = c
    }
    span(w)
  }
  for (const bay of windows) window(f, ...bay)
}

function blade({ box, face }) {
  // The small copper-clad return and higher roof at the end of 100th Street.
  box(-1.64, -0.65, -14.36, 5.38, 12.14, -11.25, joint)
  box(-1.67, 12.14, -14.4, 5.43, 12.21, -11.19, roof, 5)
  for (let i = 0; i <= 9; i++) {
    const y = i * 1.25 - 0.36, h = y + 1.23
    face([[-1.66, y, -11.21], [0.26, y, -11.21], [0.26, h, -11.21], [-1.66, h, -11.21]], copper)
    face([[-1.66, y, -14.36], [-1.66, h, -14.36], [-1.66, h, -11.21], [-1.66, y, -11.21]], 0xaf6846)
  }
}

function canopy(f) {
  const { box, face } = f
  // Tilted left edge of the projecting screen. Continuous soffit above
  // the entry; folded perimeter and a separate grid of panel joints.
  const corner = (t, y, z) => [9.96 + 0.138 * (y - 4.19) + t * (22.76 - 0.138 * (y - 4.19)), y, z]
  const outline = (y, z) => [corner(0, y, z), corner(1, y, z)]
  const ring = (z) => [...outline(4.19, z), ...outline(9.09, z).reverse()]
  const a = ring(-0.04), b = ring(1.94)
  face(b, 0x995634)
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    face([a[i], b[i], b[j], a[j]], i === 2 ? roof : copper, i === 2 ? 5 : 0, i ? 0.88 : 0.6)
  }
  const rows = [4.19, 5.18, 6.42, 7.72, 8.81, 9.09]
  for (let i = 1; i < rows.length; i++) {
    const y = rows[i - 1] + 0.014, h = rows[i] - 0.012
    for (let j = 0; j < 6; j++) {
      const l = j / 6 + 0.0006, r = (j + 1) / 6 - 0.0006
      face([corner(l, y, 1.96), corner(r, y, 1.96), corner(r, h, 1.96), corner(l, h, 1.96)],
        [0xa05c39, copper, 0x9d5936][(i + j) % 3])
    }
    if (i > 1) {
      face([corner(0, y, 1.982), corner(1, y, 1.982), corner(1, y + 0.031, 1.982), corner(0, y + 0.031, 1.982)], 0x733f29)
    }
  }
  box(11.34, 4.104, 0, 32.44, 4.195, 1.52, iron)
}

function entrance(f) {
  const { box, face } = f
  // Elevated landing and its straight run along the lower brick courses.
  box(11.43, -0.58, -0.66, 16.38, 0.69, 1.45, stone)
  const height = (x) => (x - 2.34) * 0.0759
  face([[2.34, 0, 0], [11.43, 0.69, 0], [11.43, 0.69, 1.45], [2.34, 0, 1.45]], stone)
  face([[2.34, -0.62, 1.45], [11.43, -0.62, 1.45], [11.43, 0.69, 1.45], [2.34, 0, 1.45]], joint)
  for (const z of [0.134, 1.39]) {
    for (let j = 0; j <= 6; j++) {
      const x = 2.34 + 1.515 * j, y = height(x)
      box(x - 0.018, y, z - 0.019, x + 0.018, y + 1.08, z + 0.019, iron)
    }
    for (const y of [0.22, 0.42, 0.62, 0.82, 1.04]) {
      for (const offset of [0, 0.036]) {
        const p = z + offset
        face([[2.34, y, p], [11.43, y + 0.69, p], [11.43, y + 0.724, p], [2.34, y + 0.034, p]], iron)
      }
    }
  }
  // The near shop-like band is a gated library entrance, not a tenant.
  for (const x of [11.43, 16.28]) box(x, 0.68, -0.61, x + 0.1, 4.23, 0.025, shade)
  panel(f, 11.51, 0.69, 16.3, 4.21, -0.57, 0x303f40, 9.25)
  for (const x of [11.57, 12.84, 13.9, 14.96, 16.24]) box(x - 0.045, 0.69, -0.58, x + 0.045, 4.21, -0.47, iron)
  box(11.53, 2.91, -0.59, 16.27, 3.03, -0.45, iron)
  for (const x of [13.8, 14]) box(x, 1.5, -0.52, x + 0.035, 1.97, -0.366, stone)
  for (let i = 0; i <= 24; i++) panel(f, 11.54, 0.7 + 0.12 * i, 16.28, 0.723 + 0.12 * i, 0.081, 0x686d6a)
  for (let i = 0; i <= 26; i++) {
    const x = 11.54 + 0.181 * i
    box(x, 0.69, 0.045, x + 0.021, 3.62, 0.074, 0x636663)
  }
  box(16.32, -0.61, -0.55, 17.36, 4.16, 1.75, copper)
  box(16.32, -0.56, 1.69, 17.36, 0.83, 1.8, joint)
  box(17.35, -0.61, -0.18, 32.69, 0.82, 0.07, joint)
  for (let i = 0; i < 6; i++) {
    const l = 17.35 + 2.556 * i
    panel(f, l, 0.82, l + 2.556, 3.77, -0.11, 0x567477, i % 3 === 0 ? 9.25 : 9.375)
    box(l, 0.82, -0.135, l + 0.115, 3.8, 0.077, iron)
  }
  box(17.34, 3.005, -0.134, 32.7, 3.11, 0.081, iron)
  box(11.48, 3.73, -0.59, 32.7, 4.16, 0.165, 0x748683)
  box(17.39, -0.62, 0.26, 32.56, 0.81, 1.58, 0x554535)
  for (let i = 0; i < 25; i++) {
    const x = 17.49 + 0.6 * i, h = 1.38 + 0.11 * Math.sin(i * 5)
    const leaf = [0x41532f, 0x344a2c, 0x485736][i % 3]
    box(x, 0.78, 0.41, x + 0.59, h, 1.45, leaf)
    box(x + 0.08, h, 0.51, x + 0.53, h + 0.11, 1.31, leaf)
  }
}

function flag({ box, face }) {
  for (const y of [7.98, 8.54]) box(2.42, y, 0, 2.73, y + 0.112, 0.35, iron)
  box(2.54, 7.95, 0.26, 2.615, 13.77, 0.34, stone)
  box(2.507, 13.77, 0.239, 2.648, 13.9, 0.364, 0xc6a460)
  const p = (i, t) => [2.54 - i * 0.2, 13.55 - t * 1.05 - 0.56 * (i / 7) ** 0.68, 0.33 + 0.106 * Math.sin(i * 2)]
  for (let i = 0; i < 7; i++) {
    for (let j = 0; j < 13; j++) {
      const y = j / 13, h = (j + 1) / 13
      face([p(i, y), p(i + 1, y), p(i + 1, h), p(i, h)],
        i < 3 && j < 7 ? 0x182444 : j % 2 ? 0xeeeae1 : 0xa33230)
    }
  }
}

function roofs(f) {
  const { box, face, length: w } = f
  // Low decks and western equipment. A taller strip crosses only the
  // front arm of the L; the two rear terraces are much lower still.
  face([[0, 9.175, 0], [w, 9.175, 0], [36.04, 9.175, -14.15], [0.216, 9.175, -14.37]], roof, 5)
  for (const d of [2.02, 8.26]) {
    box(6.02, 9.17, -d - 2.46, 8.1, 11.04, -d, stone)
    box(5.96, 11.04, -d - 2.52, 8.17, 11.14, -d + 0.06, roof, 5)
  }
  const high = (x) => 9.637 + 0.08449 * x
  const cap = (x) => 10.65 + 0.091 * (x - 6.1)
  for (const [l, r, h] of [[0, 6.1, () => 10.65], [6.1, 33.39, cap], [33.39, w, () => 10.65]]) {
    const edge = (y, z) => [[l, h(l) + y, z], [r, h(r) + y, z]]
    face([[l, 8.93, -0.25], [r, 8.93, -0.25], ...edge(0, -0.25).reverse()], shade)
    face([[l, 10.59, 0], [r, 10.59, 0], ...edge(-0.03, 0).reverse()], brick)
    face([...edge(-0.08, 0.028), ...edge(0, 0.028).reverse()], stone)
    face([...edge(0, 0.028), ...edge(0, -0.25).reverse()], stone)
  }
  for (const x of [6.1, 33.39]) {
    face([[x, 9.16, -0.25], [x, 9.16, 0], [x, cap(x), 0], [x, cap(x), -0.25]], brick)
  }
  const l = 10.72, r = 33.39
  for (const x of [l, r]) {
    face([[x, 9.15, -14.15], [x, 9.15, 0], [x, high(x), 0], [x, high(x), -14.15]], brick)
  }
  face([[l, high(l), -14.15], [r, high(r), -14.15], [r, high(r), -0.15], [l, high(l), -0.15]], roof, 5)
  face([[l, 9.14, -14.15], [r, 9.14, -14.15], [r, high(r), -14.15], [l, high(l), -14.15]], brick)
  for (const [a, b, c, y] of [[16.59, 16.8, 28.46, 5.36], [28.46, 28.46, 36, 7.51]]) {
    const outline = [[a, -14.1], [c === 36 ? 36.05 : c, -14.1], [c, -28.8], [b, -28.74]]
    face(outline.map(([x, z]) => [x, y, z]), roof, 5)
    for (let i = 0; i < 4; i++) {
      const [x, z] = outline[i], [u, v] = outline[(i + 1) % 4]
      face([[x, -0.65, z], [u, -0.65, v], [u, y, v], [x, y, z]], brick)
    }
  }
}

export function draw(m, { ring }) {
  const front = rowFrame(m, ring[0], ring[1], -0.68)
  const side = rowFrame(m, ring[7], ring[0], -0.68)
  const { box, length: w } = front
  masonry(front, 11.48, [
    [1.24, 6.32, 3.76, 7.58, 2], [5.28, 6.32, 6.52, 7.58], [8.12, 6.32, 9.32, 7.58],
    [1.3, 1.64, 3.81, 3.2, 2], [4.49, 1.64, 5.04, 2.43], [5.74, 1.64, 6.3, 2.43],
    [6.99, 2.43, 7.55, 3.2], [8.52, 3.2, 9.08, 3.98],
  ])
  const s = side.length
  masonry(side, s, [
    [0.06, 6.32, 0.84, 7.58], [1.47, 6.32, 3.96, 7.58, 2],
    [s - 6.43, 6.32, s - 5.21, 7.58], [s - 2.99, 6.32, s - 1.75, 7.58],
    [s - 2.99, 1.64, s - 1.75, 3.2], [s - 5.42, 3.2, s - 4.76, 3.98],
    [s - 7.01, 3.2, s - 6.35, 3.98], [s - 10.22, 3.2, s - 9.56, 3.98], [0.06, 3.2, 0.51, 3.98],
  ])
  side.box(0, 10.59, -0.24, s, 10.65, 0.022, stone)
  box(11.48, 4.14, -0.22, 32.68, 10.59, 0, brick)
  box(32.68, -0.65, -0.206, w, 10.59, 0.002, brick)
  for (const y of [0.84, 1.64, 2.43, 3.2, 3.98]) box(32.68, y, 0, w, y + 0.061, 0.037, joint)
  box(36.0, -0.65, -14.23, w, 10.65, 0, brick)
  box(0.17, -0.65, -14.37, 16.65, 9.18, -14.12, brick)
  box(16.59, -0.65, -14.24, 36.04, 9.18, -14.02, brick)
  blade(front)
  roofs(front)
  entrance(front)
  canopy(front)
  flag(front)
}
