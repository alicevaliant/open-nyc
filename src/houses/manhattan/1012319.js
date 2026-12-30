import { rowFrame } from '../../row-frame.js'

// 154 Eleventh Avenue. The two window ranks turn both corners, but the
// photo only covers the west end of the long West 22nd Street wall.
const panelTop = 4.22
const brick = 0xa4563c, stone = 0xe7d8b9, cap = 0xf5ebd2, shadow = 0x73604f
const metal = 0xbebeb2, seam = 0x605e59, rail = 0xdad8c9

function rect({ face }, a, y, b, h, d, color, kind = 0) {
  face([[a, y, d], [b, y, d], [b, h, d], [a, h, d]], color, kind)
}

// Cut from a solid wall strip, keeping the returns visibly deep at the corner.
function recess(f, a, y, b, h, d, color, kind) {
  const loop = (z) => [[a, y, z], [b, y, z], [b, h, z], [a, h, z]]
  const outer = loop(0), inner = loop(-d)
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    f.face([outer[i], outer[j], inner[j], inner[i]], shadow, 0, [1, 0.82, 0.53, 0.74][i])
  }
  rect(f, a, y, b, h, -d, color, kind)
}

function windowRank(f, axes, y, h) {
  const { box, length } = f
  let last = 0
  for (const x of axes) {
    const a = x - 0.456, b = x + 0.456
    rect(f, last, y, a, h, 0, brick)
    last = b
    recess(f, a, y, b, h, 0.156, 0x7795a1, 9.375)
    for (const s of [-1, 1]) {
      const e = x + s * 0.456, m = e + s * 0.092
      box(m - 0.092, y, -0.018, m + 0.092, h, 0.033, stone)
      const step = (h - y) / 9
      for (let i = 0; i < 9; i += 2) {
        const t = e + s * 0.218
        rect(f, t - 0.054, y + step * i, t + 0.054, y + step * (i + 1), 0.039, cap)
      }
      box(e - 0.026, y, -0.163, e + 0.026, h, -0.107, metal)
    }
    box(a, y, -0.165, b, y + 0.054, -0.091, metal)
    box(a, h - 0.054, -0.165, b, h, -0.091, metal)
    box(a - 0.184, h, -0.014, b + 0.184, h + 0.354, 0.046, stone)
    box(a - 0.238, h + 0.354, -0.02, b + 0.238, h + 0.431, 0.122, cap)
  }
  rect(f, last, y, length, h, 0, brick)
}

function panel(f, a, b, count) {
  const { box } = f
  recess(f, a, 0, b, panelTop, 0.213, 0x9faeac, 9.375)
  const h = panelTop - 0.334
  box(a, h, -0.22, b, panelTop, -0.044, metal)
  for (let i = 1; i < count; i++) {
    const x = a + (b - a) * i / count
    box(x - 0.029, 0, -0.22, x + 0.029, h, -0.152, rail)
  }
  for (let i = 0; i <= 6; i++) {
    const y = (h - 0.067) * i / 6
    box(a, y, -0.22, b, y + 0.067, -0.126, rail)
  }
}

function column({ box }, x) {
  box(x - 0.164, 0, -0.215, x + 0.164, panelTop, 0.037, metal)
  for (const a of [x - 0.133, x + 0.133]) box(a - 0.016, 0, 0.027, a + 0.016, panelTop, 0.053, seam)
  for (const y of [0.14, 2.42]) box(x - 0.182, y, -0.012, x + 0.182, y + 0.068, 0.062, rail)
}

function avenue(f) {
  const { box, length } = f
  const posts = [1.88, 6.37, 12.53, 18.71]
  for (const [i, x] of posts.entries()) {
    if (i) panel(f, posts[i - 1] + 0.16, x - 0.16, i === 1 ? 4 : 6)
    column(f, x)
  }
  rect(f, 0, 0, 1.72, panelTop, 0, 0x683829)
  for (const y of [0.72, 1.88, 3.04]) box(0, y, -0.01, 1.72, y + 0.029, 0.027, metal)
  box(0, panelTop, -0.022, 18.91, panelTop + 0.396, 0.259, metal)
  box(0, panelTop + 0.396, -0.022, 18.91, panelTop + 0.53, 0.29, rail)

  // Narrow dark leaf next to the gridded panels; separate shutter farther south.
  rect(f, 18.87, 0, 19.14, panelTop, 0, brick)
  recess(f, 19.14, 0, 20.34, 3.93, 0.234, 0x465158, 9.375)
  box(19.14, 2.45, -0.244, 20.34, 2.54, -0.136, metal)
  box(19.23, 0.87, -0.246, 19.28, 1.43, -0.082, rail)
  rect(f, 20.34, 0, 22.78, panelTop, 0, brick)
  recess(f, 22.78, 0, 25.88, 3.93, 0.372, 0x707878, 0)
  for (let i = 1; i < 35; i++) rect(f, 22.78, 0.105 * i, 25.88, 0.105 * i + 0.022, -0.354, 0x999c94)
  for (const [a, b] of [[19.14, 20.34], [22.78, 25.88]]) rect(f, a, 3.93, b, panelTop, 0, brick)
  rect(f, 25.88, 0, length, panelTop, 0, brick)
}

function streetWall(f, side) {
  const { box, length } = f
  const axes = side === 0 ? Array.from({ length: 13 }, (_, i) => 1.28 + 2.028 * i)
    : side === 1 ? [1.41, 3.54] : [9.39, 7.36, 5.33, 3.3, 1.27].map(x => length - x)
  rect(f, 0, -1.2, length, 0, 0, shadow)
  if (side === 0) avenue(f)
  else if (side === 4) {
    const a = length - 5.72, b = length - 1.6
    rect(f, 0, 0, a, panelTop, 0, brick)
    panel(f, a, b, 4)
    rect(f, b, 0, length, panelTop, 0, brick)
    box(a - 0.12, panelTop, -0.021, length, panelTop + 0.53, 0.26, metal)
  } else rect(f, 0, 0, length, panelTop, 0, brick)
  for (const [y, h] of [[panelTop, 5.35], [7.7, 9.17], [11.5, 13.47]]) rect(f, 0, y, length, h, 0, brick)
  windowRank(f, axes, 5.35, 7.7)
  windowRank(f, axes, 9.17, 11.5)
  for (const y of [5.35, 9.17, 12.39]) box(0, y - 0.105, -0.18, length, y + 0.018, 0.051, stone)
  box(0, 12.56, -0.065, length, 13.3, 0.167, metal)
  for (const [y, h, d, color] of [[12.52, 12.58, 0.215, seam], [12.58, 12.64, 0.243, rail],
    [13.15, 13.25, 0.315, seam], [13.25, 13.34, 0.362, rail], [13.34, 13.47, 0.411, metal]]) {
    box(0, y, -0.01, length, h, d, color)
  }
}

function roof({ face, box }) {
  // Laser edge and deck differ by about half a metre. Join the inset
  // deck to the lower cornice without cutting across the oblique corner.
  const edge = [[0, 0], [26.73, 0], [31.328, 1.962], [31.451, 31.328], [0.46, 31.604]]
  const inset = [[0.73, 0.72], [26.6, 0.72], [30.61, 2.44], [30.73, 30.61], [1.16, 30.88]]
  const at = ([x, d], h) => [x, h, -d]
  for (let i = 0; i < edge.length; i++) {
    const j = (i + 1) % edge.length
    face([at(edge[i], 13.47), at(edge[j], 13.47), at(inset[j], 14), at(inset[i], 14)], seam)
    face([at(inset[i], 14), at(inset[j], 14), [15, 14, -15]], 0x85817b, 5)
  }
  // The two most coherent raised returns. Shape and finish are estimates.
  for (const [x, r, d, end, y] of [[12.1, 15.85, 4.8, 13.55, 16.65], [17.04, 21.91, 3.63, 13.94, 18.21]]) {
    box(x, 13.98, -end, r, y - 0.09, -d, 0xa39d90)
    box(x - 0.065, y - 0.09, -end - 0.065, r + 0.065, y, -d + 0.065, 0x777977)
  }
}

export function draw(batch, { ring }) {
  for (const [i, a] of ring.entries()) {
    const f = rowFrame(batch, a, ring[(i + 1) % ring.length], -0.68)
    if (i === 0) roof(f)
    if (i === 2 || i === 3) rect(f, 0, -1.2, f.length, 13.47, 0, brick)
    else streetWall(f, i)
  }
}
