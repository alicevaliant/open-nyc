import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { twoCenteredLancet } from '../../kit/two-centered-lancet.js'

// Chapel of the Good Shepherd. Local x runs SW across the two porches;
// negative z follows the ridge SE to the apse, not along Main Street.
const brick = 0xa9553d, rub = 0x867064, stone = 0xa5836b, cut = 0xc19979
const slate = 0x493a43, lead = 0x778888, trim = 0x604434, iron = 0x302d2d
const flint = [0x554f4c, 0x776a60, 0x716766, 0x625e5b, 0x84756b]

// Pointed head from jambs to crown, with the two centres on the spring line.
function head(f, x, y, r, rise, z, back, rim, color, interior) {
  const segments = 8, spacing = 'height'
  const { points: inner } = twoCenteredLancet({ halfSpan: r, rise, segments, spacing })
  const { points: outer } = twoCenteredLancet({ halfSpan: r + rim, rise: rise + rim, segments, spacing })
  const at = ([dx, dy], sign, depth) => [x + sign * dx, y + dy, depth]
  for (const sign of [-1, 1]) {
    for (let i = 0; i < segments; i++) {
      const a = at(inner[i], sign, z), b = at(inner[i + 1], sign, z)
      const u = at(inner[i], sign, back), v = at(inner[i + 1], sign, back)
      f.face([a, b, at(outer[i + 1], sign, z), at(outer[i], sign, z)], color, 0, i % 3 ? 1 : 0.92)
      f.face([a, b, v, u], trim)
      f.face([[x, y, back], u, v], interior)
    }
  }
}

function lancet(f, x, sill, h, r, z, tint = 0x504744) {
  const y = sill + h - r * 1.3
  panel(f, x - r, sill, x + r, y, z, tint, 9.25)
  for (const a of [x - r - 0.106, x + r]) f.box(a, sill, z - 0.04, a + 0.106, y, z + 0.075, stone)
  head(f, x, y, r, 1.3 * r, z + 0.075, z, 0.106, stone, tint)
  f.box(x - r - 0.145, sill - 0.085, z - 0.06, x + r + 0.145, sill, z + 0.11, cut)
  panel(f, x - 0.018, sill, x + 0.018, y, z + 0.012, lead)
}

function porch({ face, box }, x) {
  const f = { face, box }, lo = x - 1.64, hi = x + 1.64
  // Deep shadow behind two unobstructed pointed reveals, not flush door decals.
  box(lo, 0.41, -1.74, hi, 4.38, -1.34, 0x38231d)
  for (const s of [-1, 1]) {
    const a = s < 0 ? lo : x + 1.01
    box(a, -1.15, -1.51, a + 0.63, 3.62, -0.035, brick)
    box(a, -0.13, -0.28, a + 0.63, 2.76, 0.027, stone)
    box(a - 0.045, 2.68, -0.37, a + 0.685, 2.79, 0.084, cut)
    for (let i = 1; i < 6; i++) panel(f, a, 0.45 * i, a + 0.63, 0.45 * i + 0.015, 0.032, rub)
    const inner = x + s * 1.006
    face([[inner, 0.45, 0], [inner, 2.78, 0], [inner, 2.78, -1.35], [inner, 0.45, -1.35]], 0x36221b)
    const j = x + s * 1.035
    box(j - 0.045, 0.43, -0.063, j + 0.045, 2.71, 0.075, cut)
    const roof = (u, b, depth = 0) => [x + s * u * 1.84, 5.84 - u * 2.23 - depth, b]
    // Valley on the rising shed, then a short return out to the gutter.
    face([roof(0, -0.22), roof(0.57, -0.22), roof(0.57, -1.8), roof(0, -4.03)], slate)
    face([roof(0.57, -0.22), roof(1, -0.22), roof(1, -1.71), roof(0.57, -1.8)], slate)
    face([roof(0, 0.11), roof(1, 0.11), roof(1, 0.11, 0.21), roof(0, 0.11, 0.21)], cut)
    face([roof(0, 0.11), roof(1, 0.11), roof(1, -0.22), roof(0, -0.22)], stone)
    face([[x + s * 1.64, 3.59, -0.041], [x + s * 1.64, 3.59, -1.8],
      [x + s * 1.64, 3.88, -1.8], [x + s * 1.64, 3.88, -0.041]], brick)
    box(x + s * 1.735 - 0.06, 3.48, -1.81, x + s * 1.735 + 0.06, 3.57, -0.14, lead)
    face([[x, 4.11, -0.022], [x + s * 1.66, 3.52, -0.022], [x, 5.73, -0.022]], brick)
    face([[x, 4.11, -0.022], [x + s * 0.94, 3.04, -0.022], [x + s * 1.66, 3.52, -0.022]], brick)
    face([[x + s * 0.94, 3.04, -0.022], [x + s * 1.01, 2.75, -0.022], [x + s * 1.66, 3.52, -0.022]], brick)
  }
  head(f, x, 2.78, 1.01, 1.17, 0.052, -0.68, 0.2, cut, 0x271b17)
  box(x - 0.135, 3.65, -0.11, x + 0.135, 4.07, 0.11, stone)
  box(x - 0.085, 5.74, -0.18, x + 0.085, 6.47, 0.042, rub)
  for (const [h, half] of [[5.92, 0.16], [6.24, 0.23], [6.48, 0.09]]) {
    box(x - half, h, -0.22, x + half, h + 0.116, 0.06, stone)
  }
  box(x - 1.19, -1.12, -1.63, x + 1.19, 0.48, 0.34, rub)
  for (let i = 0; i < 3; i++) box(x - 1.19, -1.13, 0.33 + i * 0.32, x + 1.19, 0.36 - i * 0.12, 0.66 + i * 0.32, stone)
  for (const a of [x - 1.13, x + 1.13]) {
    for (const z of [0.13, 0.61, 1.18]) box(a - 0.026, 0.064, z - 0.026, a + 0.026, 1.23 - z * 0.26, z + 0.026, iron)
    for (const y of [0.85, 1.215]) for (const t of [a - 0.018, a + 0.018]) {
      face([[t, y, 0.1], [t, y - 0.3, 1.2], [t, y - 0.26, 1.2], [t, y + 0.04, 0.1]], iron)
    }
  }
}

function right(f, x) {
  return {
    face(points, ...args) {
      f.face(points.map(([d, y, t]) => [x + t, y, -d]), ...args)
    },
    box(a, y, z, b, h, t, c) {
      f.box(x + z, y, -b, x + t, h, -a, c)
    },
  }
}

// Split faces rather than whole blocks for the rough courses below the brick.
function foundation(f, a, b, h) {
  f.box(a, -1.11, -0.11, b, h, 0.036, rub)
  for (let i = 0; i < Math.floor(h / 0.208); i++) {
    let l = a
    for (let j = 0; l < b - 0.035; j++) {
      const k = (j * 7 + i * 3 + i * j) % 5
      const r = Math.min(b, l + 0.33 + 0.098 * k)
      panel(f, l + 0.012, 0.208 * i, r, 0.208 * i + 0.192, 0.046, flint[k])
      l = r
    }
  }
  f.box(a, h - 0.083, -0.07, b, h + 0.013, 0.092, stone)
}

function wing(f) {
  const { box, face } = f
  box(-0.08, -1.14, -7.35, 9.16, 4.42, -1.62, brick)
  const h = d => 3.6 + 0.566 * d
  const point = (x, d, dy = 0) => [x, h(d) + dy, -d]
  for (const x of [-0.08, 9.16]) {
    face([[x, 4.37, -1.62], [x, 4.37, -7.28], point(x, 7.28), point(x, 1.62)], brick)
  }
  face([point(-0.27, 1.46), point(9.35, 1.46), point(9.35, 7.22), point(-0.27, 7.22)], slate)
  for (const x of [-0.27, 9.35]) {
    face([point(x, 1.46), point(x, 7.22), point(x, 7.22, -0.21), point(x, 1.46, -0.21)], cut)
  }
  box(-0.28, 4.31, -1.64, 9.36, 4.45, -1.42, lead)
  for (const x of [1.54, 7.5]) porch(f, x)
  const side = right(f, 9.16)
  foundation(right(f, 9.14), 0.065, 1.61, 0.79)
  box(9.34, -0.88, -7.22, 11.16, 2.21, -7.135, rub)
  for (let i = 0; i < 10; i++) {
    const split = 9.96 + (i % 3) * 0.15
    panel(f, 9.37, i * 0.21, split, i * 0.21 + 0.192, -7.11, flint[i % 5])
    panel(f, split + 0.022, i * 0.21, 11.15, i * 0.21 + 0.192, -7.11, flint[(2 * i + 1) % 5])
  }
  box(9.34, 2.1, -7.22, 11.16, 2.23, -7.05, stone)
  for (const [a, b, y] of [[1.6, 3.94, 0.93], [3.94, 5.38, 1.34], [5.38, 7.2, 2.24]]) foundation(side, a, b, y)
  for (const [d, y] of [[3.23, 2.35], [4.86, 3.17], [6.48, 3.97]]) lancet(side, d, y, 1.8, 0.252, 0.032, 0x68605a)
  lancet(side, 6.45, 0.4, 1.36, 0.32, 0.107)
  side.box(1.65, 0, 0.093, 1.73, 4.53, 0.18, lead)
}

function rose(f) {
  // Canopy hides most divisions; concentric reveals and stylised spokes only.
  const p = (i, r, z) => [4.95 + r * Math.cos(i), 9.83 + r * Math.sin(i), z]
  const n = Math.PI / 16
  for (let i = 0; i < 32; i++) {
    const a = i * n, b = a + n
    f.face([p(0, 0, -7.07), p(a, 1.63, -7.07), p(b, 1.63, -7.07)], i % 3 ? 0x475359 : 0x646a6b, 9.25)
    f.face([p(a, 1.63, -7.07), p(b, 1.63, -7.07), p(b, 1.63, -6.94), p(a, 1.63, -6.94)], trim)
    for (const [r, outer] of [[0.45, 0.54], [1.63, 1.81]]) {
      f.face([p(a, r, -6.94), p(b, r, -6.94), p(b, outer, -6.94), p(a, outer, -6.94)], cut)
    }
    if (i % 4 === 0) f.face([p(a - 0.08, 0.48, -6.95), p(a + 0.08, 0.48, -6.95),
      p(a + 0.031, 1.67, -6.95), p(a - 0.031, 1.67, -6.95)], stone)
  }
}

function nave(f) {
  const { box, face } = f
  box(-1.26, -1.16, -32.38, 11.1, 7.86, -7.17, brick)
  for (const d of [7.17, 32.38]) {
    face([[-1.26, 7.85, -d], [11.1, 7.85, -d], [4.84, 15.76, -d]], brick)
  }
  for (const x of [-1.62, 11.46]) {
    const pt = (t, d, y = 0) => [4.84 + t * (x - 4.84), 15.76 - 8.37 * t + y, -d]
    face([pt(0, 7.06), pt(0, 32.48), pt(1, 32.48), pt(1, 7.06)], slate)
    face([pt(0, 7.06), pt(0, 32.48), pt(1, 32.48), pt(1, 7.06)].map(([a, h, z]) => [a, h - 0.11, z]), slate)
    face([pt(0, 7.04), pt(1, 7.04), pt(1, 7.04, -0.23), pt(0, 7.04, -0.23)], stone)
    box(x - 0.054, 7.22, -32.5, x + 0.054, 7.41, -7.03, lead)
  }
  rose(f)
  const side = right(f, 11.1)
  foundation(side, 7.17, 32.38, 2.21)
  // The first paired bay and masonry pier inform the repetition out of sight.
  for (let i = 0; i < 5; i++) {
    const d = 10.08 + 4.89 * i
    for (const j of [d - 0.73, d + 0.73]) lancet(side, j, 3.48, 2.72, 0.415, 0.037, 0x686373)
    lancet(side, d, 0.47, 1.32, 0.334, 0.116)
    side.box(d - 1.36, 3.34, 0, d + 1.36, 3.43, 0.138, stone)
    const a = d - 2.6
    side.box(a - 0.25, -1.12, 0.015, a + 0.25, 6.65, 0.36, brick)
    for (const y of [2.19, 3.52, 5.73, 6.63]) side.box(a - 0.29, y, -0.01, a + 0.29, y + 0.13, 0.4, stone)
    for (let j = 0; j < 5; j++) for (let k = 0; k < 3; k++) {
      const s = d - 0.95 + 0.155 * j + k % 2 * 0.06
      panel(side, s, 2.93 + k * 0.117, s + 0.073, 3 + k * 0.117, 0.044, 0x41271d)
    }
  }
}

// Eight facets through a clipped square. The tower and central flèche are
// separate scan peaks; the camera does not see the SE tower's ornament.
function spire(f, x, d, r, eave, peak) {
  const p = (i, y) => {
    const a = (i + 0.5) * Math.PI / 4
    return [x + r * Math.cos(a) / Math.cos(Math.PI / 8), y, -d + r * Math.sin(a) / Math.cos(Math.PI / 8)]
  }
  for (let i = 0; i < 8; i++) {
    f.face([p(i, eave), p(i + 1, eave), [x, peak, -d]], slate, 0, 0.82 + 0.15 * Math.sin(i))
    f.face([p(i, eave), p(i + 1, eave), p(i + 1, eave - 0.34), p(i, eave - 0.34)], lead)
  }
}

function east(f) {
  const { box, face } = f
  const arc = [[0.25, 32.28], [10.23, 32.28], [10, 36.2], [9.1, 38.33], [5.95, 40.58], [2.19, 39.68], [0.25, 36.15]]
  for (let i = 0; i < arc.length; i++) {
    const [x, d] = arc[i], [u, v] = arc[(i + 1) % arc.length]
    face([[x, -1.16, -d], [u, -1.16, -v], [u, 8.41, -v], [x, 8.41, -d]], brick)
    face([[x, 8.41, -d], [u, 8.41, -v], [4.84, 15.28, -34.8]], slate)
  }
  box(-3.59, -1.17, -32.23, -1.24, 5.74, -26.43, brick)
  face([[-3.62, 5.74, -32.24], [-3.62, 5.74, -26.41], [-1.24, 7.42, -26.41], [-1.24, 7.42, -32.24]], slate)
  face([[-3.59, 5.73, -26.43], [-1.24, 7.42, -26.43], [-1.24, 5.73, -26.43]], brick)
  box(-3.36, -1.17, -36.13, 0.59, 17.77, -32.09, brick)
  for (const y of [7.48, 12.4, 17.64]) box(-3.47, y, -36.24, 0.7, y + 0.21, -31.98, stone)
  spire(f, -1.41, 34.11, 2.08, 17.84, 26.5)
  box(3.95, 14.05, -20.85, 5.71, 17.29, -19.09, lead)
  for (const x of [3.93, 5.71]) {
    for (let i = 0; i < 5; i++) box(x - 0.025, 16.08 + i * 0.18, -20.69, x + 0.04, 16.18 + i * 0.18, -19.25, iron)
  }
  spire(f, 4.83, 19.97, 1.18, 17.46, 20.68)
}

export function draw(batch, { ring }) {
  const [a] = ring
  const f = rowFrame(batch, a, [a[0] - 31, a[1] + 46], -1.96)
  nave(f)
  wing(f)
  east(f)
  // Meet the plaza substrate, not the distant raised paths.
  f.box(-0.56, -0.12, -1.61, 9.62, 0.035, 1.86, 0x996653)
}
