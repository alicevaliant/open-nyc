import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { lettering } from '../../lettering.js'

const ash = 0xb49e92, joint = 0x766963, stone = 0xd5c4ae, band = 0x98887d
const pewter = 0x878385, metal = 0xb8ada0, iron = 0x343336, glass = 0x829bae

// West-facing portico frame: right is toward Melbourne Avenue.
function pier(f, l, r, n) {
  const { box } = f
  box(l, -0.54, -1.25, r, 3.22, -0.02, 0x938178)
  for (let j = 0; j < 16; j++) {
    const y = j * 3.22 / 16
    for (let i = 0; i < n; i++) {
      const x = l + (r - l) * i / n
      panel(f, x + 0.007, y, x + (r - l) / n - 0.007, y + 0.19, 0, j < 4 ? pewter : ash)
    }
  }
  // A short vertical lip below the pitched wash on the darker plinth.
  const a = l - 0.038, b = r + 0.038
  box(a, 0.69, -0.12, b, 0.76, 0.1, stone)
  f.face([[a, 0.76, 0.1], [b, 0.76, 0.1], [b, 0.92, 0], [a, 0.92, 0]], stone, 0, 1.06)
  for (const x of [a, b]) f.face([[x, 0.76, 0], [x, 0.76, 0.1], [x, 0.92, 0]], stone, 0, 0.82)
}

function gate({ face, box }) {
  for (const x of [2.41, 5.04, 7.66]) box(x - 0.055, 0.71, -6.48, x + 0.055, 3.03, -6.34, iron)
  for (const y of [0.78, 2.9]) box(2.42, y, -6.46, 7.66, y + 0.086, -6.32, iron)
  for (let i = 1; i < 46; i++) {
    if (i === 23) continue
    const x = 2.41 + i * 5.25 / 46
    box(x - 0.012, 0.85, -6.41, x + 0.012, 2.92, -6.38, iron)
  }
  // Preserve the paired circular silhouettes, not the fine pictorial infill.
  for (const x of [3.73, 6.35]) {
    const at = (i, r) => [x + 1.18 * r * Math.cos(i * Math.PI / 16), 1.88 + r * Math.sin(i * Math.PI / 16), -6.3]
    for (let i = 0; i < 32; i++) face([at(i, 1), at(i, 0.95), at(i + 1, 0.95), at(i + 1, 1)], iron)
  }
}

function steps({ box, face }) {
  box(0, -0.52, -15.52, 9.75, 0.71, -1.5, band)
  box(2.4, -0.48, -1.51, 4.18, 1.17, 0, band)
  for (let i = 0; i < 5; i++) {
    const y = (i + 1) * 0.142, z = -0.3 * i
    box(4.18, -0.48, z - 0.3, 7.66, y, z, stone)
    box(4.18, y - 0.022, z - 0.1, 7.66, y + 0.008, z + 0.022, pewter)
    for (const x of [4.91, 6.79]) box(x - 0.094, y - 0.104, z - 0.02, x + 0.094, y - 0.046, z + 0.012, iron)
  }
  for (const x of [4.15, 5.91, 7.58]) {
    for (const z of [-0.17, -1.7]) box(x - 0.029, z < -1 ? 0.71 : 0.14, z, x + 0.029, z < -1 ? 1.63 : 0.94, z + 0.06, metal)
    const ends = (z, y) => [[x - 0.03, y, z], [x + 0.03, y, z], [x + 0.03, y + 0.06, z], [x - 0.03, y + 0.06, z]]
    const a = ends(0, 0.86), b = ends(-1.64, 1.61)
    for (let i = 0; i < 4; i++) face([a[i], b[i], b[(i + 1) % 4], a[(i + 1) % 4]], metal)
    box(x - 0.03, 1.61, -2, x + 0.03, 1.67, -1.64, metal)
  }
  for (const y of [1.29, 1.4, 1.51, 1.62]) box(2.4, y, -0.13, 4.15, y + 0.041, -0.084, metal)
  for (const x of [2.5, 3.53]) box(x, 1.17, -0.16, x + 0.043, 1.66, -0.115, metal)
}

function portico(f) {
  const { box } = f
  pier(f, 0, 2.41, 6)
  pier(f, 7.66, 9.76, 5)
  box(7.66, 0.71, -6.45, 9.74, 3.22, -1.24, ash)
  box(0.07, 3.22, -6.45, 9.7, 4.4, 0.008, 0xc6b4a6)
  box(0, 3.22, -0.18, 9.76, 3.38, 0.09, stone)
  box(0, 4.24, -0.26, 9.76, 4.4, 0.076, stone)
  box(0.065, 4.39, -6.41, 9.69, 4.68, -0.5, pewter)
  box(2.4, 2.984, -6.4, 7.68, 3.23, -6, band)
  for (const [x, y, d, color] of [[5.02, 3.589, 0.023, joint], [5, 3.615, 0.045, 0xe9c38b]]) {
    lettering(f, 'TOWNSEND HARRIS HIGH SCHOOL', x, y, d, 5.76, 0.26, color, 1, 0)
  }
  steps(f)
  gate(f)
}

// The row directly behind the beam has individual pale heads, not the
// continuous band of glazing above it. Set the lights back in the masonry.
function lowerBay(f, x) {
  const l = x - 1.24, r = x, wall = -15.23, masonry = 0xb7abaa, lintel = 0xdbd9d1
  for (const [a, b] of [[l - 0.38, l], [r, r + 0.38]]) {
    panel(f, a, 4.48, b, 8.44, wall, masonry)
  }
  panel(f, l, 4.48, r, 5.22, wall, masonry)
  panel(f, l, 7.27, r, 8.44, wall, masonry)
  rectReveal(f, l, 5.22, r, 7.27, { from: wall, to: -15.42, color: band, light: [1, 0.82, 0.6, 0.75] })
  panel(f, l, 5.22, r, 7.27, -15.42, iron)
  panel(f, l + 0.07, 5.86, r - 0.07, 7.18, -15.39, 0x768592, 9.375)
  sashFrame(f, l, 5.22, r, 7.27, {
    stiles: [0.07, -15.35, metal], rails: [0.07, -15.35, metal], at: [5.79, 6.75, 7.18], inset: 0.07,
  })
  f.box(l - 0.31, 7.27, wall, r + 0.31, 7.43, -15.18, lintel)
  for (const a of [l - 0.31, r]) panel(f, a, 6.97, a + 0.31, 7.27, -15.18, lintel)
}

function classrooms(f) {
  // Extend the observed 2.04 m pitch only across the central section.
  f.box(-12.5, 4.36, -15.56, 14.35, 4.48, -15.18, metal)
  for (let i = -5; i <= 7; i++) lowerBay(f, -0.68 + i * 2.04)
  for (const y of [8.44, 12.4, 16.36, 20.32]) {
    f.box(-12.5, y - 0.08, -15.56, 14.35, y, -15.17, metal)
    f.box(-12.5, y + 1.97, -15.56, 14.35, y + 2.05, -15.23, metal)
    for (let i = -5; i <= 7; i++) {
      const x = -0.68 + i * 2.04
      // Narrow dark panels have only the lower rail. The upper divider
      // stops at the stile of the broad light.
      panel(f, x - 1.28, y, x + 0.76, y + 1.97, -15.41, 0x454854)
      panel(f, x - 1.19, y + 0.56, x, y + 1.97, -15.36, glass, 9.375)
      for (const a of [x - 1.31, x]) f.box(a, y, -15.44, a + 0.12, y + 1.97, -15.26, metal)
      panel(f, x - 1.19, y + 0.49, x + 0.73, y + 0.56, -15.3, metal)
      panel(f, x - 1.19, y + 1.24, x, y + 1.3, -15.3, metal)
    }
  }
}

function roofs({ box, face }) {
  // x along Melbourne; negative z into the site. Heights relative to
  // the 149th Street entrance. Three independent sloping planes.
  function slope(l, r, near, far, h) {
    const a = [[l, -0.54, -near], [r, -0.54, -near], [r, -0.54, -far], [l, -0.54, -far]]
    const b = a.map(([x, , z]) => [x, h(x, -z), z])
    face(b, pewter)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([a[i], a[j], b[j], b[i]], ash, 0, i % 2 ? 0.86 : 1)
    }
  }
  slope(14.3, 25.7, 3.5, 94.5, (x, d) => 22.46 + 0.227 * x + 0.0026 * d)
  box(25.7, -0.55, -94.48, 31.81, 28.78, -3.51, band)
  box(31.81, -0.53, -94.43, 38.07, 23.93, -3.54, ash)
  box(28.3, 23.92, -58, 34.4, 32.48, -32.2, pewter)
  for (const d of [11.9, 80.6]) box(31.8, 23.91, -d - 5.85, 38.1, 27, -d, band)
  box(27.2, -0.55, -3.56, 36.14, 10.7, 2.26, ash)
  box(27.16, 10.68, -3.54, 36.19, 11.75, 2.31, band)
  box(-0.39, -0.57, -32.56, 14.31, 6.7, 0, ash)
  box(-0.42, 6.68, -32.61, -0.14, 7.94, 0.06, band)
  for (const z of [-32.59, -0.25]) box(-0.16, 6.69, z, 14.3, 7.93, z + 0.3, band)
  for (const y of [0.7, 5.81, 7.8]) {
    box(-0.49, y, -32.64, -0.1, y + 0.16, 0.09, stone)
    for (const z of [-32.62, -0.25]) box(-0.11, y, z, 14.32, y + 0.155, z + 0.33, stone)
  }
  box(5.85, 6.68, -5.62, 14.29, 10.6, -2.1, ash)
  box(2.18, 6.69, -12.21, 14.3, 15.22, -5.6, ash)
  slope(4.37, 14.3, 12.21, 27.6, (_, d) => 15.48 - 0.188 * d)
  slope(1.78, 14.3, 54.8, 81.3, (_, d) => 0.21 * d - 3.9)
  box(0.29, -0.54, -91.64, 14.3, 15.24, -81.3, ash)
  box(1.38, -0.55, -101.2, 22.67, 10.7, -91.61, ash)
  box(0.25, 15.21, -91.41, 4.53, 19.43, -81.5, band)
}

export function draw(m, { ring: [a, b] }) {
  const street = rowFrame(m, a, b, -0.68)
  roofs(street)
  const u = (b[0] - a[0]) / street.length, v = (b[1] - a[1]) / street.length
  const point = d => [a[0] + d * v - 1.2 * u, a[1] - d * u - 1.2 * v]
  const west = rowFrame(m, point(42.3), point(32.54), -0.68)
  classrooms(west)
  portico(west)
}
