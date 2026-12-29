import { rowFrame } from './row-frame.js'
import { lettering } from './lettering.js'

const stucco = 0xd6c5ad, ledge = 0xe7d9c7, terra = 0xb38a72, bronze = 0x473730,
  iron = 0x25282b, cream = 0xf4eede, slate = 0x354456

function panel({ face }, l, y, r, h, z, color, kind = 0, light = 1) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind, light)
}

// Segmental heads. The underside of the arch runs back to the glazing
// (or entrance), not just to the face of the wall.
function arch({ face }, l, r, spring, rise, top, z, back, color, dark) {
  const point = (i, d) => {
    const t = i / 8
    return [l + (r - l) * t, spring + rise * 4 * t * (1 - t), d]
  }
  for (let i = 0; i < 8; i++) {
    const a = point(i, z), b = point(i + 1, z)
    const c = point(i, back), d = point(i + 1, back)
    face([a, b, [b[0], top, z], [a[0], top, z]], color)
    face([a, b, d, c], color, 0, 0.57)
    face([c, d, [d[0], spring - 0.066, back], [c[0], spring - 0.066, back]], dark)
  }
}

function light(f, left, right, y, crown, w, tall) {
  const { box, face } = f
  const h = crown - 0.078
  const back = -0.153
  arch(f, left, right, h, 0.078, crown + 0.113, 0, back, stucco, iron)
  for (const x of [left, right]) {
    face([[x, y, 0], [x, h, 0], [x, h, back], [x, y, back]], stucco, 0, 0.61)
  }
  face([[left, y, back], [right, y, back], [right, y, 0], [left, y, 0]], ledge)
  panel(f, left, y, right, h - 0.066, back, tall ? 0x4a5359 : 0x505c68, 9.375)
  for (const x of [left, right - 0.052]) {
    panel(f, x, y, x + 0.052, h - 0.03, back + 0.033, iron)
  }
  const mid = (h + y) / 2
  for (const a of [y, mid, h - 0.107]) panel(f, left, a, right, a + 0.056, back + 0.035, iron)
  for (let i = 1; i <= 2; i++) {
    const x = left + w * i / 3
    panel(f, x - 0.014, y, x + 0.014, h - 0.088, back + 0.016, iron)
    for (const b of [mid, y]) {
      const rail = b + (mid - y) * i / 3
      panel(f, left, rail, right, rail + 0.026, back + 0.019, iron)
    }
  }
  box(left - 0.082, y - 0.099, -0.021, right + 0.082, y, 0.084, ledge)
}

// Nine unobscured spring positions and the bay behind the lamp constrain
// the grid. The far two bays and the highest rank are inferred repeats.
const bays = [1.26, 3.34, 5.43, 7.57, 9.52, 11.56, 13.64, 15.73, 17.6, 19.58, 21.59, 23.51]
function elevation(f) {
  const { length, box } = f
  for (const [sill, crown, w, bottom] of [
    [2.21, 5.05, 0.973, 2.09], [6.30, 8.49, 0.986, 5.163], [9.67, 11.65, 0.944, 8.603],
  ]) {
    panel(f, 0, bottom, length, sill, 0, stucco)
    let edge = 0
    for (const x of bays) {
      const l = x - w / 2, r = x + w / 2
      panel(f, edge, sill, l, crown + 0.113, 0, stucco)
      const base = sill < 3 && x > 19 ? 3.214 : sill
      if (base > sill) panel(f, l, sill, r, base, 0, stucco)
      light(f, l, r, base, crown, w, sill < 3)
      edge = r
    }
    panel(f, edge, sill, length, crown + 0.113, 0, stucco)
  }
  panel(f, 0, 11.763, length, 13.25, 0, stucco)
  for (const x of [0.08, 6.38, 12.58, 18.55, 24.52]) {
    box(x - 0.056, 2.035, -0.02, x + 0.056, 11.92, 0.046, ledge)
  }
  for (const x of [9.52, 13.64, 21.59]) {
    for (const y of [5.4, 5.93]) box(x - 0.465, y, -0.01, x + 0.465, y + 0.03, 0.039, ledge)
  }
  box(0, 2.026, -0.018, length, 2.12, 0.06, 0xb2947c)
  box(0, 9.233, -0.012, length, 9.293, 0.049, ledge)
  box(0, 11.89, -0.02, length, 12.014, 0.285, 0x997f68)
  box(0, 12.014, -0.02, length, 12.14, 0.467, ledge)
}

function theater(f) {
  const { box } = f
  const z = 1.46
  box(19.15, -0.49, -0.008, 20.46, 2.855, z, terra)
  box(23.28, -0.49, -0.008, 24.52, 2.855, z, terra)
  for (const [l, r] of [[19.15, 20.46], [23.28, 24.52]]) {
    box(l, 1.96, 1.45, r, 1.99, 1.503, 0x906952)
  }
  arch(f, 20.46, 23.28, 1.99, 0.25, 2.855, z, 0.015, terra, bronze)
  panel(f, 20.46, -0.4, 23.28, 1.928, 0.015, bronze)
  for (const l of [20.87, 21.89]) {
    box(l, -0.12, 0.01, l + 0.94, 1.86, 0.045, 0x725444)
    box(l + 0.712, 0.85, 0.041, l + 0.744, 1.14, 0.084, iron)
  }
  for (const [y, h, over, tint] of [[2.855, 2.925, 0.07, 0xcbb5a0], [2.925, 3.01, 0.106, cream],
    [3.01, 3.067, 0.086, 0xd5c8b8], [3.067, 3.214, 0.157, cream]]) {
    box(19.15 - over, y, -0.01, 24.52 + over, h, z + over, tint)
  }
  lettering(f, 'THEATER', 21.87, 2.445, 1.476, 0.982, 0.147, iron, 1, 0)
}

function blade(f) {
  // Readable from the north, on the outward face of the hanging board.
  const { box } = f
  box(21.491, 5.66, -0.024, 21.61, 5.819, 0.07, iron)
  box(21.533, 5.707, 0.07, 21.567, 5.741, 3.26, iron)
  for (const z of [1.14, 3.08]) box(21.532, 5.5, z, 21.568, 5.72, z + 0.035, iron)
  box(21.514, 4.57, 1, 21.586, 5.522, 3.23, slate)
  for (const y of [4.565, 5.502]) box(21.504, y, 1, 21.596, y + 0.02, 3.23, ledge)
  const side = {
    face: (points, ...rest) => f.face(points.map(([x, y, z]) => [z, y, 2.115 - x]), ...rest),
  }
  for (const [s, y, w, h] of [
    ['BROOKLYN', 5.298, 1.65, 0.154], ['MUSIC SCHOOL', 5.082, 2.08, 0.159],
    ['AND', 4.904, 0.474, 0.108], ['PLAYHOUSE', 4.659, 1.885, 0.164],
  ]) lettering(side, s, 0, y, 21.602, w, h, cream, 1, 0)
}

function globe({ box, face }, x, y, z) {
  box(x - 0.062, y - 0.32, z, x + 0.062, y - 0.053, z + 0.054, iron)
  box(x - 0.026, y - 0.24, z, x + 0.026, y - 0.195, z + 0.314, iron)
  box(x - 0.032, y - 0.226, z + 0.26, x + 0.032, y - 0.1, z + 0.324, iron)
  const p = (i, dy, r) => [x + r * Math.cos(i * Math.PI / 4), y + dy, z + 0.292 + r * Math.sin(i * Math.PI / 4)]
  for (let i = 0; i < 8; i++) {
    const a = p(i, 0, 0.117), b = p(i + 1, 0, 0.117)
    for (const sign of [-1, 1]) {
      const c = p(i + 1, 0.083 * sign, 0.082), d = p(i, 0.083 * sign, 0.082)
      face([a, b, c, d], cream, 9)
      face([d, c, p(0, 0.116 * sign, 0)], cream, 9)
    }
  }
}

function rail(f, l, r, z) {
  const { box, face } = f
  box(l, -0.25, z - 0.115, r, 0.095, z + 0.115, 0x98918b)
  for (const y of [0.13, 1.014]) box(l, y, z - 0.019, r, y + 0.034, z + 0.019, iron)
  for (const x of [l + 0.041, r - 0.041]) {
    box(x - 0.039, 0.095, z - 0.039, x + 0.039, 1.164, z + 0.039, iron)
    box(x - 0.054, 1.112, z - 0.054, x + 0.054, 1.153, z + 0.054, iron)
  }
  const n = Math.round((r - l) / 0.23)
  for (let j = 1; j < n; j++) {
    const x = l + (r - l) * j / n
    panel(f, x - 0.011, 0.16, x + 0.011, 1.02, z, iron)
    const circle = (i, radius) => [x + radius * Math.cos(i * Math.PI / 4), 0.56 + radius * Math.sin(i * Math.PI / 4), z + 0.01]
    for (let i = 0; i < 8; i++) {
      face([circle(i, 0.054), circle(i + 1, 0.054), circle(i + 1, 0.036), circle(i, 0.036)], iron)
    }
  }
}

function school(f) {
  const { box } = f
  panel(f, 0, -1.33, f.length, 2.09, 0, terra)
  // Low lights and a second dark entrance just visible past the tree.
  for (const x of [5.43, 11.56, 15.73, 17.6]) {
    box(x - 0.592, 0.13, -0.01, x + 0.592, 1.52, 0.038, bronze)
    panel(f, x - 0.53, 0.19, x + 0.53, 1.45, 0.047, 0x434343, 9.375)
    box(x - 0.024, 0.14, 0.04, x + 0.024, 1.498, 0.066, iron)
  }
  panel(f, 2.55, -0.16, 4.15, 1.82, 0.015, iron)
  arch(f, 2.55, 4.15, 1.82, 0.15, 2.02, 0.121, 0.018, terra, iron)
  // Smaller recessed opening between the black canopy and lamp brackets.
  box(7.67, -0.32, -0.01, 8.4, 2.28, 0.48, terra)
  box(10.38, -0.32, -0.01, 11.12, 2.28, 0.48, terra)
  arch(f, 8.4, 10.38, 1.54, 0.205, 2.28, 0.48, 0.04, terra, iron)
  panel(f, 8.4, 0, 10.38, 1.49, 0.04, iron)
  for (const x of [8.49, 9.46]) panel(f, x, 0.127, x + 0.839, 1.432, 0.054, 0x3c474b, 9.375)
  box(7.25, 2.26, -0.019, 11.51, 2.434, 0.897, iron)
  box(7.22, 2.417, -0.019, 11.54, 2.47, 0.922, slate)
  for (const x of [13.72, 14.99]) {
    box(x - 0.593, 1.49, -0.016, x + 0.593, 2.85, 0.126, iron)
    panel(f, x - 0.55, 1.53, x + 0.55, 2.806, 0.141, 0x854055)
    panel(f, x - 0.52, 1.73, x + 0.52, 2.663, 0.153, cream)
  }
  for (const x of [7.91, 10.825]) globe(f, x, 1.682, 0.479)
  for (const x of [19.625, 23.893]) globe(f, x, 2.518, 1.455)
  for (const [l, r] of [[0.12, 2.4], [4.26, 8.28], [10.48, 19.8], [23.41, 24.36]]) rail(f, l, r, 1.664)
}

function roof({ length, face, box }) {
  const h = (x, d) => 12.472 + 0.00216 * x - 0.08344 * d
  const point = (x, d) => [x, h(x, d), -d]
  const a = point(0, 0), b = point(length, 0)
  const c = point(length - 0.199, 11.01), d = point(-0.199, 11.01)
  face([a, b, c, d], 0x90837c, 5)
  const foot = ([x, , z]) => [x, -1.33, z]
  for (const [l, r] of [[b, c], [c, d], [d, a]]) {
    face([l, r, foot(r), foot(l)], 0x986e56, 0, 0.88)
  }
  // Front parapet, narrow overhanging shelf at twelve metres and raised
  // returns in two strips running back from the facade divisions.
  box(0, 12.44, -0.287, length, 13.25, -0.002, stucco)
  box(-0.025, 13.199, -0.31, length + 0.025, 13.288, 0.042, ledge)
  for (const [x, z, w, depth, top] of [
    [6.54, 2.79, 0.55, 1.05, 13.57], [6.53, 8.27, 0.52, 1.52, 13.42],
    [12.63, 3.07, 0.79, 0.84, 13.43], [12.59, 8.56, 0.55, 0.62, 13.49],
  ]) {
    box(x - w / 2, 11.63, -z - depth / 2, x + w / 2, top, -z + depth / 2, 0x926552)
    box(x - w / 2 - 0.034, top, -z - depth / 2 - 0.034, x + w / 2 + 0.034, top + 0.065,
      -z + depth / 2 + 0.034, 0xb4a893)
  }
  const high = (z) => 13 + (z - 4.92) * 0.69
  const slope = (x, z) => [x, high(z), -z]
  const cap = [slope(11.31, 4.92), slope(12.68, 4.92), slope(12.68, 6.77), slope(11.31, 6.77)]
  face(cap, 0x89776c, 5)
  for (let i = 0; i < 4; i++) {
    const p = cap[i], q = cap[(i + 1) % 4]
    face([p, q, [q[0], 11.82, q[2]], [p[0], 11.82, p[2]]], 0x987462)
  }
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  roof(f)
  elevation(f)
  school(f)
  theater(f)
  blade(f)
}
