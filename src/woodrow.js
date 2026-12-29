import { rowFrame } from './row-frame.js'

// Woodrow United Methodist Church. x follows the portico to the right;
// positive z faces Woodrow Road. Heights are above the forecourt.
const white = 0xf6f3e9, clap = 0xe5e3dc, edge = 0xc9c8c2, reveal = 0xa5a5a1
const bronze = 0x584944, slate = 0x605d59, pewter = 0x999998
const center = 6.89

function panel({ face }, l, y, r, h, z, color, light = 1) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, 0, light)
}

// The bundled path stands 88 cm above the flat cemetery surface. Bring
// just the two verges up to the first riser, leaving the path exposed.
function verges({ face }) {
  for (const sign of [-1, 1]) {
    const a = [6.874 + sign * 0.955, -0.025, 0.965]
    const b = [6.874 + sign * 7.21, -0.025, 0.965]
    const c = [6.815 + sign * 0.955, -0.92, 4.46]
    const d = [6.815 + sign * 8.64, -0.92, 4.46]
    const e = [6.874 + sign * 8.64, -0.92, -0.51]
    const color = 0x94a967
    face([a, b, d, c], color, 8)
    face([b, e, d], color, 8)
    face([b, [b[0], -0.92, b[2]], e], color, 8)
  }
}

// One broad flight between paneled cheeks. The platform runs back to
// the two doors; no solid extrusion across the spaces between columns.
function steps({ box, face }) {
  box(-0.15, -1.13, -3.52, 13.97, 0.96, -0.14, reveal)
  box(-0.17, 0.96, -3.52, 13.99, 1.03, -0.12, edge)
  for (let i = 0; i < 4; i++) {
    const z = 1.09 - 0.305 * i, y = 0.08 + 0.236 * (i + 1)
    box(0.62, i ? y - 0.24 : -1.13, -0.14, 13.2, y - 0.038, z, clap)
    box(0.6, y - 0.038, -0.14, 13.22, y, z + 0.035, 0x9a968d)
  }
  for (const x of [0.23, 13.59]) {
    box(x - 0.39, -1.13, -0.14, x + 0.39, 0.99, 1.08, edge)
    box(x - 0.405, 0.99, -0.13, x + 0.405, 1.05, 1.11, white)
    box(x - 0.26, 0.31, 1.08, x + 0.26, 0.9, 1.098, clap)
  }
  for (const x of [0.82, 13]) {
    for (const z of [0.01, 0.9]) box(x - 0.022, 0.37, z - 0.022, x + 0.022, 1.82 - 0.68 * z, z + 0.022, white)
    const rail = (x, z) => [x, 1.83 - 0.68 * z, z]
    face([rail(x - 0.03, -0.12), rail(x + 0.03, -0.12), rail(x + 0.03, 1.04), rail(x - 0.03, 1.04)], white)
  }
}

function column({ box, face }, x) {
  const z = -0.31
  box(x - 0.38, 1.03, z - 0.38, x + 0.38, 1.135, z + 0.38, white)
  const profile = [[1.13, 0.36], [1.21, 0.36], [1.25, 0.337], [5.92, 0.296],
    [5.94, 0.321], [6.01, 0.321], [6.08, 0.382], [6.14, 0.382]]
  for (let i = 0; i < 16; i++) {
    const point = (j, [y, radius]) => [x + radius * Math.sin(j * Math.PI / 8), y, z + radius * Math.cos(j * Math.PI / 8)]
    const light = 0.85 + 0.14 * Math.cos((i + 2.5) * Math.PI / 8)
    for (let j = 1; j < profile.length; j++) {
      const a = profile[j - 1], b = profile[j]
      face([point(i, a), point(i + 1, a), point(i + 1, b), point(i, b)], white, 0, light)
    }
  }
  box(x - 0.418, 6.14, z - 0.418, x + 0.418, 6.235, z + 0.418, clap)
}

function portal(f, x) {
  const { box } = f
  box(x - 1.07, 1.03, -3.54, x + 1.07, 4.16, -3.48, slate)
  for (const sign of [-1, 1]) {
    const a = x + sign * 0.515, b = x + sign * 1.12
    box(b - 0.096, 1.03, -3.52, b + 0.096, 4.24, -3.16, clap)
    box(b - 0.044, 1.03, -3.16, b + 0.044, 4.19, -3.115, white)
    box(a - 0.505, 1.06, -3.48, a + 0.505, 4.13, -3.421, edge)
    for (const [l, h] of [[1.22, 2.01], [2.18, 3.96]]) {
      panel(f, a - 0.389, l, a + 0.389, h, -3.412, reveal)
      box(a - 0.353, l + 0.045, -3.41, a + 0.353, h - 0.045, -3.392, clap)
    }
    box(x + sign * 0.954 - 0.022, 2.55, -3.41, x + sign * 0.954 + 0.022, 2.68, -3.354, bronze)
  }
  box(x - 0.092, 1.89, -3.43, x - 0.029, 2.31, -3.308, bronze)
  box(x - 1.24, 4.14, -3.51, x + 1.24, 4.31, -3.14, white)
  box(x - 1.33, 4.31, -3.38, x + 1.33, 4.39, -3.06, clap)
}

function nave(f) {
  const { box, face } = f
  // The rear edge shifts about 33 cm right in the map. No side windows
  // are inferred from the face-on view through the cemetery.
  const left = (z) => -0.14 - 0.016 * z
  for (const side of [0, 14.01]) {
    const at = (z, y, offset = 0) => [left(z) + side + offset, y, z]
    const strip = (y, h, dx) => [at(-3.24, y, dx), at(-20.93, y, dx), at(-20.93, h, dx), at(-3.24, h, dx)]
    face(strip(-1.13, 7.55, 0), clap, 0, side ? 0.86 : 0.78)
    for (let j = 0; j < 40; j++) face(strip(1.03 + j * 0.16, 1.048 + j * 0.16, side ? 0.01 : -0.01), edge)
  }
  const l = left(-20.93)
  panel(f, l, -1.13, l + 14.01, 7.55, -20.93, clap, 0.82)
  face([[l, 7.55, -20.93], [7.22, 10.98, -20.93], [l + 14.01, 7.55, -20.93]], clap)
  const siding = (a, b, y) => {
    panel(f, a, y, b, 6.24, -3.24, clap, 0.78)
    for (let j = 1; j <= 32; j++) {
      const h = 1.03 + j * 0.16
      if (h > y) panel(f, a, h, b, h + 0.021, -3.219, 0xcacac5, 0.78)
    }
  }
  let start = left(-3.24)
  for (const x of [3.78, 10.45]) {
    siding(start, x - 1.07, 1.03)
    siding(x - 1.07, x + 1.07, 4.24)
    portal(f, x)
    start = x + 1.07
  }
  siding(start, left(-3.24) + 14.01, 1.03)
  box(6.64, 3.38, -3.238, 7.22, 3.85, -3.161, bronze)
  box(6.08, 5.48, -3.24, 7.76, 5.93, -3.19, 0xb2aba0)
}

function pediment(f) {
  const { box, face } = f
  box(-0.18, 6.23, -3.41, 13.98, 7.26, 0.1, clap)
  box(-0.23, 6.24, -0.21, 14.03, 6.34, 0.162, white)
  box(-0.26, 6.72, -0.17, 14.06, 6.78, 0.172, edge)
  box(-0.31, 7.24, -21.04, 14.28, 7.51, 0.26, white)
  box(-0.38, 7.49, -21.13, 14.34, 7.655, 0.342, edge)
  face([[-0.33, 7.65, 0.08], [center, 11.04, 0.08], [14.11, 7.65, 0.08]], clap)
  for (const sign of [-1, 1]) {
    // The ridge shifts slightly right as the church recedes.
    const peak = [center, 11.085, 0.435], back = [7.22, 11.045, -21.32]
    const eave = [center + sign * 7.37, 7.65, 0.435]
    const tail = [7.22 + sign * 7.37, 7.61, -21.32]
    face([peak, back, tail, eave], slate, 5)
    face([eave, tail, [tail[0], 7.49, tail[2]], [eave[0], 7.49, eave[2]]], reveal)
    const point = (x, y, z) => [center + sign * x, 11.085 - x * (3.435 / 7.37) - y, z]
    for (const [lo, hi, z, tint] of [[0, 0.094, 0.435, slate], [0.094, 0.235, 0.391, white],
      [0.235, 0.305, 0.32, reveal], [0.305, 0.424, 0.285, white]]) {
      const end = 7.37 - lo * 1.6
      face([point(0, lo, z), point(end, lo, z), point(end, hi, z), point(0, hi, z)], tint)
      face([point(0, hi, z), point(end, hi, z), point(end, hi, 0.075), point(0, hi, 0.075)], edge, 0, 0.73)
    }
  }
}

function louver(f, x) {
  const { face } = f
  const arc = (i, radius, z) => [x + radius * Math.cos(i * Math.PI / 16), 14.46 + radius * Math.sin(i * Math.PI / 16), z]
  panel(f, x - 0.49, 12.22, x + 0.49, 14.46, -0.194, slate)
  for (let i = 0; i < 16; i++) {
    face([[x, 14.46, -0.194], arc(i, 0.49, -0.194), arc(i + 1, 0.49, -0.194)], slate)
    face([arc(i, 0.49, -0.062), arc(i + 1, 0.49, -0.062), arc(i + 1, 0.594, -0.062), arc(i, 0.594, -0.062)], white)
    face([arc(i, 0.49, -0.062), arc(i, 0.49, -0.2), arc(i + 1, 0.49, -0.2), arc(i + 1, 0.49, -0.062)], reveal)
  }
  for (let j = 0; j < 26; j++) {
    const y = 12.23 + 0.105 * j
    const r = Math.sqrt(0.49 ** 2 - Math.max(0, y + 0.078 - 14.46) ** 2)
    face([[x - r, y, -0.082], [x + r, y, -0.082], [x + r, y + 0.078, -0.18], [x - r, y + 0.078, -0.18]], clap, 0, 0.83)
  }
}

// Each hipped skirt joins a smaller square above. Eight narrow facets
// continue from the upper cap to the foot of the cross.
function tower(f) {
  const { face, box } = f
  const z = -2.42
  function stage(radius, y, h, tint, rear = radius) {
    box(center - radius, y, z - rear, center + radius, h, z + radius, tint)
  }
  function slope(r, y, s, h, n, tint, rear = r) {
    const pt = (i, radius, height) => {
      const a = (i + 0.5) * 2 * Math.PI / n, length = radius / Math.cos(Math.PI / n)
      return [center + length * Math.sin(a), height, z + length * Math.cos(a) * (height === y && Math.cos(a) < 0 ? rear / r : 1)]
    }
    for (let i = 0; i < n; i++) {
      face([pt(i, r, y), pt(i + 1, r, y), pt(i + 1, s, h), pt(i, s, h)], tint, 5, 0.86 - 0.12 * Math.sin(2 * Math.PI * i / n))
    }
  }
  stage(2.194, 9.38, 11.89, clap, 2.51)
  stage(2.307, 11.89, 12.04, slate, 2.6)
  stage(2.345, 12.04, 12.23, edge, 2.64)
  stage(2.20, 12.23, 15.46, clap, 2.51)
  for (const dx of [-1.39, 0, 1.39]) louver(f, center + dx)
  for (const dx of [-2.085, -0.695, 0.695, 2.085]) {
    const x = center + dx
    box(x - 0.157, 12.23, -0.245, x + 0.157, 15.025, -0.029, white)
    box(x - 0.189, 14.396, -0.174, x + 0.189, 14.521, 0.002, edge)
  }
  stage(2.32, 15.025, 15.43, white, 2.62)
  stage(2.445, 15.43, 15.52, reveal, 2.71)
  stage(2.575, 15.52, 15.81, white, 2.845)
  stage(2.61, 15.81, 15.9, edge, 2.9)
  slope(2.61, 15.9, 1.025, 16.67, 4, 0x8a8980, 2.9)
  stage(1.036, 16.63, 18.29, clap, 1.26)
  for (let i = 1; i <= 9; i++) panel(f, 5.86, 16.65 + i * 0.16, 7.92, 16.68 + i * 0.16, -1.37, reveal)
  stage(1.134, 18.29, 18.43, reveal)
  stage(1.31, 18.43, 18.63, white, 1.48)
  slope(1.31, 18.63, 0.925, 18.94, 4, edge, 1.48)
  stage(0.932, 18.93, 19.01, edge)
  slope(0.895, 19, 0.069, 24.71, 8, pewter)
  slope(0.283, 23.29, 0.27, 23.36, 8, slate)
  box(6.838, 24.67, z - 0.052, 6.942, 26.04, z + 0.052, bronze)
  box(6.387, 25.503, z - 0.042, 7.393, 25.618, z + 0.042, bronze)
}

export function draw(m, { ring }) {
  const f = rowFrame(m, ring[0], ring[1], -0.9)
  verges(f)
  steps(f)
  nave(f)
  for (const x of [0.238, 4.72, 9.16, 13.56]) column(f, x)
  pediment(f)
  tower(f)
}
