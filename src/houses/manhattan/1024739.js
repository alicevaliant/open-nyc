import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { rectReveal } from '../../kit/sash.js'

const limestone = 0xcebfaa, ivory = 0xe4d6bb, shade = 0xa59987, joint = 0x776a60
const slate = 0x736e6c, sash = 0x786456, iron = 0x403b38, pane = 0x52616d, bronze = 0x9a7846

// Coordinates are measured from the left end of the street edge;
// positive z projects above the sidewalk. The taller west roof is set back.
function mass({ face, box }) {
  box(-2.72, -0.59, -30.7, 15.44, 25.95, -5.7, shade)
  box(5.82, 25.91, -13.76, 11.36, 27.9, -10.36, slate)
  box(15.44, -0.58, -30.94, 37.55, 18.73, -5.68, shade)
  box(19.57, 18.68, -18.51, 28.16, 20.72, -13.54, slate)
  box(34.13, 18.69, -28.1, 37.48, 21.8, -24.04, joint)
  box(37.55, -0.55, -30.9, 39.16, 8.79, -5.72, shade)
  box(0, -0.55, -5.76, 37.3, 16.86, 0, limestone)
  // The bright lip, dark bed and lower fillet turn onto a blind east wall.
  // Keep the upper corner at 17 m and the mouldings inside the side gap.
  for (const [y, h, projection, color] of [
    [15.98, 16.11, 0.14, ivory], [16.11, 16.29, 0.08, shade],
    [16.29, 16.41, 0.2, ivory], [16.41, 16.7, 0.12, limestone],
    [16.7, 16.82, 0.17, joint], [16.82, 17, 0.25, ivory],
  ]) box(-0.05, y, -5.67, 37.3 + projection, h, projection, color)
  // Low shoulders under the hipped central roof.
  face([[0, 17, 0], [37.3, 17, 0], [37.3, 18.58, -5.7], [0, 18.58, -5.7]], slate)
  for (const x of [0, 37.3]) face([[x, 16.86, 0], [x, 17, 0], [x, 18.58, -5.7], [x, 16.86, -5.7]], shade)
  box(4.69, 16.8, -5.71, 32.03, 18.33, 0.34, shade)
  const a = [4.69, 18.33, 1.4], b = [32.03, 18.33, 1.4]
  const c = [25.15, 22.04, -5.65], d = [11.78, 22.04, -5.65]
  const l = [4.69, 18.33, -5.65], r = [32.03, 18.33, -5.65]
  face([a, b, c, d], slate)
  face([a, d, l], slate, 0, 0.83)
  face([b, r, c], slate, 0, 0.91)
  face([l, d, c, r], joint)
}

function arc({ face }, x, y, inner, outer, z, color, full = false, kind = 0) {
  const p = (i, r) => [x + r * Math.cos(i * Math.PI / 16), y + r * Math.sin(i * Math.PI / 16), z]
  for (let i = 0; i < (full ? 32 : 16); i++) {
    const edge = [p(i, inner), p(i, outer), p(i + 1, outer)]
    if (inner) edge.push(p(i + 1, inner))
    face(edge, color, kind)
  }
}

function arch(f, x) {
  const { box, face } = f
  // Door pair, projecting horizontal transom and glazed fan above it.
  box(x - 1.28, 6.4, 0.35, x + 1.28, 9.32, 0.452, joint)
  for (const d of [-1, 1]) {
    const s = x + d * 0.57
    panel(f, s - 0.49, 6.55, s + 0.49, 9.23, 0.465, pane, 9.375)
    box(s - 0.041, 6.54, 0.45, s + 0.041, 9.24, 0.516, sash)
    box(s - 0.5, 8.48, 0.452, s + 0.5, 8.545, 0.524, sash)
  }
  box(x - 1.27, 9.25, 0.38, x + 1.27, 9.53, 0.68, ivory)
  panel(f, x - 1.08, 9.53, x + 1.08, 11.47, 0.475, pane, 9.375)
  arc(f, x, 11.47, 0, 1.08, 0.475, pane, false, 9.375)
  for (const d of [-1, 1]) {
    const u = x + d * 1.26
    box(u - 0.18, 9.53, 0.36, u + 0.18, 11.47, 0.655, limestone)
    box(u - 0.22, 11.31, 0.36, u + 0.22, 11.47, 0.717, ivory)
    box(u - 0.205, 9.62, 0.636, u + 0.205, 10.18, 0.697, shade)
  }
  for (const [l, r, z, color] of [[0.66, 0.73, 0.529, sash], [1.04, 1.14, 0.575, sash], [1.14, 1.45, 0.653, ivory], [1.45, 1.52, 0.606, shade]]) {
    arc(f, x, 11.47, l, r, z, color)
  }
  for (const d of [-0.695, 0, 0.695]) box(x + d - 0.032, 9.5, 0.47, x + d + 0.032, d ? 11.47 : 12.53, 0.554, sash)
  for (const y of [10.5, 11.41]) box(x - 1.08, y, 0.47, x + 1.08, y + 0.066, 0.561, sash)
  face([[x - 0.14, 12.51, 0.71], [x + 0.14, 12.51, 0.71], [x + 0.25, 13.17, 0.71], [x - 0.25, 13.17, 0.71]], ivory)
  // Small upper vent, deep sill, and shadow line below.
  box(x - 1.06, 13.87, 0.36, x + 1.06, 15.52, 0.53, shade)
  panel(f, x - 0.84, 14.02, x + 0.84, 15.41, 0.55, iron)
  for (const d of [-0.51, 0, 0.51]) box(x + d - 0.036, 14, 0.54, x + d + 0.036, 15.45, 0.584, sash)
  box(x - 1.17, 13.72, 0.37, x + 1.17, 13.94, 0.739, ivory)
  for (const d of [-0.97, 0.97]) box(x + d - 0.144, 13.39, 0.39, x + d + 0.144, 13.72, 0.651, shade)
}

function arcade(f) {
  const { box } = f
  box(4.74, 6.32, -0.08, 31.62, 17.11, 0.393, limestone)
  for (let i = 0; i < 5; i++) arch(f, 9.6 + i * 4.5)
  for (let i = 0; i <= 5; i++) {
    const x = 7.35 + i * 4.5
    box(x - 0.675, 7.51, 0.36, x + 0.675, 15.77, 0.86, ivory)
    for (const [y, h, w, z, c] of [[6.4, 7.5, 0.88, 0.98, shade], [7.5, 7.71, 0.9, 1, ivory], [7.71, 8.02, 0.79, 0.951, limestone], [15.2, 15.41, 0.78, 0.92, shade], [15.41, 15.83, 0.91, 1.02, limestone], [15.83, 16.04, 1.06, 1.08, ivory]]) {
      box(x - w, y, 0.39, x + w, h, z, c)
    }
  }
  for (const x of [4.99, 31.37]) box(x - 0.2, 6.38, 0.34, x + 0.2, 16.28, 0.7, ivory)
  // Continuous frieze and the deep, regularly bracketed cornice.
  for (const [y, h, z, color] of [[16.01, 16.22, 1.01, ivory], [16.22, 16.98, 0.76, limestone], [16.98, 17.16, 1.06, ivory], [17.16, 18.09, 0.84, shade], [18.09, 18.26, 1.49, limestone], [18.26, 18.4, 1.54, ivory]]) {
    box(4.7, y, 0.3, 32.05, h, z, color)
  }
  for (let i = 0; i < 51; i++) {
    const l = 4.85 + i * 0.535
    box(l, 17.43, 0.81, l + 0.25, 18.09, 1.16, limestone)
    box(l - 0.019, 17.76, 1.16, l + 0.269, 18.08, 1.41, ivory)
  }
  for (const x of [1.8, 34.15]) {
    const y = x < 5 ? 14.25 : 13.7
    arc(f, x, y, 0, 0.78, 0.05, joint, true)
    arc(f, x, y, 0.74, 0.95, 0.16, ivory, true)
    box(x - 1.26, 12.06, 0, x + 1.26, 12.33, 0.32, ivory)
    panel(f, x - 0.97, 7.61, x + 0.97, 12.06, 0.055, shade)
    for (const d of [-1, 1]) box(x + d - 0.103, 7.52, 0, x + d + 0.103, 12.09, 0.159, ivory)
  }
}

function balcony({ box }) {
  box(4.68, 6.16, 0, 31.64, 6.45, 1.52, shade)
  box(4.64, 6.28, 1.51, 31.68, 6.46, 1.6, ivory)
  for (let i = 0; i < 18; i++) {
    const x = 5.08 + i * 1.54
    box(x - 0.21, 5.57, 0, x + 0.21, 6.17, 0.83, shade)
    box(x - 0.25, 5.89, 0.81, x + 0.25, 6.18, 1.24, limestone)
  }
  for (let i = 0; i <= 150; i++) {
    const x = 4.7 + i * 26.9 / 150, r = i % 5 ? 0.019 : 0.045
    box(x - r, 6.45, 1.39, x + r, 7.45, 1.49, iron)
  }
  for (const y of [6.51, 7.32, 7.44]) {
    box(4.65, y, 1.37, 31.66, y + 0.06, 1.52, iron)
    for (const x of [4.7, 31.6]) box(x - 0.047, y, 0, x + 0.047, y + 0.06, 1.37, iron)
  }
  for (const x of [4.7, 31.6]) {
    for (let i = 1; i < 8; i++) box(x - 0.05, 6.45, i * 0.178, x + 0.05, 7.45, i * 0.178 + 0.038, iron)
  }
}

// The final pier stands between the last door group and the gap to the
// next frontage. Continue the bed joints around its exposed outside edge.
function pier({ box }, x, end) {
  const right = end ? 37.4 : x + 0.87
  const back = end ? -0.46 : 0
  box(x, -0.47, back, right, 4.28, 0.31, shade)
  for (let i = 0; i < 8; i++) {
    const y = i * 0.49
    box(x - 0.025, y, back + 0.02, right + 0.025, y + 0.46, 0.392, ivory)
  }
  box(x - 0.044, 3.92, back, right + 0.044, 4.13, 0.42, limestone)
  box(x - 0.11, 4.13, back - 0.03, right + 0.11, 4.34, 0.49, ivory)
}

function entry(f) {
  const { box } = f
  // The eastern sets of doors are the clearest. Carry their division into
  // the shadow beneath the canopy; omit advertising and light boxes.
  for (let i = 0; i < 9; i++) {
    const x = 2.05 + i * 4.05
    box(x - 1.54, 0, 0, x + 1.54, 3.56, 0.052, joint)
    // Broad pale transoms sit behind a deep dark frame, not flush with the piers.
    const l = x - 1.42, r = x + 1.42
    panel(f, l, 2.84, r, 3.49, 0.068, 0xc4aa83, 9.25)
    rectReveal(f, l, 2.84, r, 3.49, { from: 0.068, to: 0.21, color: sash, light: [1, 0.8, 0.54, 0.74] })
    rectReveal(f, l - 0.1, 2.74, r + 0.1, 3.6, { from: 0.04, to: 0.21, color: iron })
    panel(f, l - 0.1, 2.74, r + 0.1, 2.84, 0.21, iron)
    for (const a of [l - 0.1, r]) panel(f, a, 2.84, a + 0.1, 3.49, 0.21, iron)
    panel(f, l - 0.1, 3.49, r + 0.1, 3.6, 0.21, iron)
    for (const t of [-0.94, 0, 0.94]) {
      const l = x + t
      box(l - 0.46, 0, 0.04, l + 0.46, 2.74, 0.114, sash)
      panel(f, l - 0.35, 0.32, l + 0.35, 2.57, 0.126, 0x98704d, 9.25)
      box(l - 0.37, 0.98, 0.12, l + 0.37, 1.053, 0.175, bronze)
    }
    pier(f, x + 1.59, i === 8)
    // Discrete points of light beneath the canopy; spacing is inferred.
    for (const u of [x - 0.82, x + 0.82]) {
      box(u - 0.14, 4.26, 2.59, u + 0.14, 4.33, 2.87, joint)
      box(u - 0.088, 4.245, 2.642, u + 0.088, 4.28, 2.818, 0xffdfab, 9)
    }
  }
  box(1.06, 4.38, -0.03, 37.7, 4.89, 3.52, bronze)
  box(1, 4.32, -0.04, 37.74, 4.44, 3.58, limestone)
  box(1.02, 4.9, -0.01, 37.72, 5, 3.56, bronze)
  box(1.1, 4.86, 0.05, 37.69, 4.91, 3.55, shade)
  // Narrow divisions run back along the gold end fascia above the last pier.
  for (let i = 0; i < 17; i++) {
    const z = 0.084 + i * 0.203
    box(37.68, 4.48, z, 37.733, 4.867, z + 0.094, 0xd6ac5e)
  }
  for (let i = 0; i < 180; i++) {
    const x = 1.15 + i * 0.203
    panel(f, x, 4.48, x + 0.094, 4.867, 3.548, 0xd6ac5e)
  }
}

export function draw(m, { ring: [a, b] }) {
  const f = rowFrame(m, a, b, -0.68)
  mass(f)
  arcade(f)
  balcony(f)
  entry(f)
}
