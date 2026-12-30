import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { bars } from '../../kit/bars.js'
import { trimBands } from '../../kit/trim.js'
import { roundel } from '../../kit/roundels.js'

// St Dominic, looking across Unionport Road. The broad tower face in the
// photograph is the return toward the nave, not the narrow street face.
const brick = 0xab785b, shadow = 0x684537, stone = 0xcabda8, white = 0xede5d5
const shade = 0x928575, dark = 0x413830, pane = 0x303035, roof = 0x995338

// Circular moulding with a separate soffit, also used for the rose.
function arch({ face }, x, y, r, z, depth, t, color, fill) {
  const p = (i, radius, out) => [x + radius * Math.cos(i * Math.PI / 12), y + radius * Math.sin(i * Math.PI / 12), out]
  for (let j = 0; j < 12; j++) {
    const a = p(j, r, z), b = p(j + 1, r, z)
    face([a, b, p(j + 1, r + t, z), p(j, r + t, z)], color)
    face([a, b, p(j + 1, r, depth), p(j, r, depth)], dark, 0, 0.84)
    if (fill) face([[x, y, depth], p(j, r, depth), p(j + 1, r, depth)], fill, fill === pane ? 9.375 : 0)
  }
}

function oculus(f, x, y, r, z, depth, t, color, fill) {
  roundel(f, { x, y, segments: 48 }, ({ band, disc }) => {
    band(r, z, r + t, z, color)
    band(r, z, r, depth, dark, 0, 0.84)
    if (fill) disc(r, depth, fill, fill === pane ? 9.375 : 0)
  })
}

function slit(f, x, y, w, h) {
  panel(f, x - w - 0.06, y - 0.06, x + w + 0.06, y + h + 0.06, 0.034, stone)
  panel(f, x - w, y, x + w, y + h, 0.048, pane, 9.375)
  panel(f, x - w, y + h / 2, x + w, y + h / 2 + 0.037, 0.061, stone)
}

// Scattered changes of tone in the red-buff brick.
// Infer the course spacing rather than tracing individual bricks.
function masonry(f, a, b, top) {
  for (let i = 0; i < top / 0.085; i++) {
    const y = i * 0.085
    const n = (37 * i + 17 * i * i) % 109
    const x = a + (b - a - 0.262) * n / 109
    panel(f, x, y + 0.014, x + 0.239, y + 0.082, 0.013, i % 2 ? 0x986d54 : 0xbd8664)
  }
}

function towerFace(f, street) {
  masonry(f, 0, f.length, 24.72)
  const { box, length } = f, mid = length / 2
  for (const u of [0, length - 0.56]) {
    box(u, -0.62, -0.1, u + 0.56, 5.15, 0.085, stone)
    for (let i = 0; i < 5; i++) {
      const x = u ? u : u + 0.56
      box(x - 0.26, 0.52 + i * 0.96, 0, x + 0.26, 1 + i * 0.96, 0.09, stone)
    }
  }
  if (street) {
    box(mid - 0.62, -0.31, 0, mid + 0.62, 2.74, 0.061, shade)
    box(mid - 0.49, -0.3, 0.061, mid + 0.49, 2.57, 0.098, 0x395347)
    oculus(f, mid, 4.2, 0.22, 0.088, 0.04, 0.044, shade, stone)
    slit(f, mid, 15.28, 0.31, 0.75)
  } else {
    slit(f, mid, 1.88, 0.27, 1.4)
    slit(f, mid, 7.42, 0.19, 1.12)
  }
  for (const x of [0.42, length - 0.42]) box(x - 0.41, 5.48, -0.05, x + 0.41, 25.06, 0.086, brick)
  for (let i = 0; i < 6; i++) arch(f, mid + (i - 2.5) * 0.567, 20.53, 0.253, 0.081, 0.01, 0.073, brick)
  box(mid - 0.81, 17.79, -0.02, mid + 0.81, 17.91, 0.34, stone)
  for (const sign of [-1, 1]) {
    const x = mid + sign * 0.58
    box(x - 0.11, 17.56, 0, x + 0.11, 17.8, 0.26, shade)
    box(x - 0.072, 17.9, -0.04, x + 0.072, 19.48, 0.131, stone)
  }
  panel(f, mid - 0.51, 17.91, mid + 0.51, 19.4, 0.021, pane, 9.375)
  box(mid - 0.67, 19.37, -0.02, mid + 0.67, 19.52, 0.229, white)
  arch(f, mid, 19.52, 0.54, 0.179, 0.047, 0.151, white, stone)
  bars(f, { x: mid, count: 7, pitch: 0.234, first: -3 }, [[0.048, 17.91, 18.26, 0.19, 0.29, white]])
  box(mid - 0.82, 18.26, 0, mid + 0.82, 18.33, 0.314, white)

  // The three high arches have pale opaque infill in this view.
  box(mid - 1.72, 21.77, -0.04, mid + 1.72, 21.91, 0.142, white)
  for (const x of [mid - 1.13, mid, mid + 1.13]) {
    panel(f, x - 0.49, 21.91, x + 0.49, 23.54, 0.028, 0x88837c)
    arch(f, x, 23.54, 0.49, 0.188, 0.028, 0.128, stone, 0x88837c)
    for (let i = 0; i < 6; i++) panel(f, x - 0.49, 22.02 + i * 0.256, x + 0.49, 22.046 + i * 0.256, 0.047, shade)
  }
  bars(f, { x: mid, count: 4, pitch: 1.13, first: -1.5 }, [
    [0.078, 21.91, 23.54, -0.035, 0.15, white], [0.12, 23.43, 23.55, -0.035, 0.21, stone],
  ])
  bars(f, { x: mid, count: 11, pitch: 0.45, first: -5 }, [[0.124, 24.87, 25.09, 0, 0.188, stone]])
}

function cross({ box }, x, y, z, size) {
  box(x - size * 0.073, y - 0.13, z - 0.1, x + size * 0.073, y + size, z + 0.1, white)
  box(x - size * 0.33, y + size * 0.61, z - 0.115, x + size * 0.33, y + size * 0.76, z + 0.115, white)
}

function tower(f) {
  const { box, face } = f
  const course = (r, y, h, tint) => box(18.23 - r, y, 2.62 - r, 18.23 + r, h, 2.62 + r, tint)
  box(15.64, -0.81, -0.02, 20.82, 25.19, 5.21, brick)
  course(2.62, -0.8, 0.49, stone)
  course(2.71, 5.18, 5.46, white)
  course(2.77, 24.74, 24.87, stone)
  course(2.82, 25.06, 25.32, white)
  const corners = [[15.26, 25.32, 5.59], [21.2, 25.32, 5.59], [21.2, 25.32, -0.35], [15.26, 25.32, -0.35]]
  for (let j = 0; j < 4; j++) {
    const a = corners[j], b = corners[(j + 1) % 4]
    const at = (u, t) => [(a[0] + (b[0] - a[0]) * u) * (1 - t) + 18.23 * t,
      25.32 + 2.95 * t, (a[2] + (b[2] - a[2]) * u) * (1 - t) + 2.62 * t]
    face([a, b, at(0, 1)], roof, 0, j % 2 ? 0.83 : 1)
    for (let i = 1; i < 18; i++) {
      const p = (t, w) => {
        const [x, y, z] = at(i / 18 + w, t)
        return [x, y + 0.033, z]
      }
      face([p(0, 0), p(0, 0.012), p(0.92, 0.012), p(0.92, 0)], 0xc17352)
    }
  }
  cross(f, 18.23, 28.27, 2.62, 1.16)
}

function nave(f) {
  const { box, face } = f
  const ridge = [10.14, 19.03]
  for (const z of [0, -29.8]) {
    face([[0.46, -0.8, z], [19.14, -0.8, z], [19.14, 13.18, z], [0.46, 12.74, z]], brick)
    face([[0.46, 12.74, z], [19.14, 13.18, z], [...ridge, z]], brick)
  }
  for (const [x, y] of [[0.46, 12.74], [19.14, 13.18]]) {
    face([[x, -0.8, 0], [x, -0.8, -29.8], [x, y, -29.8], [x, y, 0]], brick, 0, 0.84)
    face([[x, y, 0], [x, y, -29.8], [...ridge, -29.8], [...ridge, 0]], roof, 0, x > 10 ? 0.97 : 0.84)
    const p = (t, h, z) => [x + t * (ridge[0] - x), y + t * (ridge[1] - y) + h, z]
    face([p(0, 0.17, 0.28), p(1, 0.17, 0.28), p(1, 0.17, -0.4), p(0, 0.17, -0.4)], stone)
    face([p(0, -0.04, 0.28), p(1, -0.04, 0.28), p(1, 0.17, 0.28), p(0, 0.17, 0.28)], white)
    for (let i = 0; i < 23; i++) {
      const t = i / 23, b = t + 0.02
      face([p(t, -0.32, 0.146), p(b, -0.32, 0.146), p(b, -0.01, 0.146), p(t, -0.01, 0.146)], shadow)
    }
  }
  cross(f, 10.22, 19.2, 0.035, 1.69)
  // Raised cluster on the low rear annex, not a second nave.
  box(-4.94, -0.81, -27.77, 0.47, 4.84, -21.65, brick)
  box(-3.21, 4.84, -26.91, -0.26, 5.67, -23.37, shade)
}

function wheel(f) {
  const { box, face } = f
  const cx = 10, y = 11.69
  oculus(f, cx, y, 1.97, 0.23, 0.025, 0.23, stone, pane)
  oculus(f, cx, y, 2.2, 0.355, 0.224, 0.115, white)
  oculus(f, cx, y, 0.26, 0.176, 0.043, 0.108, stone, pane)
  const petal = (i, r, w) => {
    const a = i * Math.PI / 6
    return [cx + r * Math.cos(a) - w * Math.sin(a), y + r * Math.sin(a) + w * Math.cos(a), 0.15]
  }
  for (let i = 0; i < 12; i++) {
    const p = (r, w) => petal(i, r, w)
    face([p(0.34, -0.043), p(1.99, -0.069), p(1.99, 0.069), p(0.34, 0.043)], stone)
    face([p(1.58, 0.045), p(1.92, 0.045), p(1.9, 0.43)], stone)
    face([p(1.58, -0.045), p(1.92, -0.045), p(1.9, -0.43)], stone)
  }
  for (let i = -2; i <= 2; i++) {
    const x = cx + i * 0.98
    panel(f, x - 0.374, 5.47, x + 0.374, 8.37, 0.038, pane, 9.375)
    for (const h of [6.52, 7.61]) panel(f, x - 0.374, h, x + 0.374, h + 0.049, 0.091, shade)
    arch(f, x, 8.37, 0.375, 0.173, 0.038, 0.124, stone, pane)
  }
  bars(f, { x: cx, count: 6, pitch: 0.98, first: -2.5 }, [[0.104, 5.51, 8.42, -0.04, 0.18, stone]])
  for (let i = 0; i < 4; i++) {
    const r = 2.56 + i * 0.155, z = 0.24 + i * 0.12
    arch(f, cx, y, r, z, i ? z - 0.12 : 0.016, 0.157, i % 2 ? white : stone)
    for (const s of [-1, 1]) {
      const x = cx + s * (r + 0.078)
      box(x - 0.077, 5.58, 0, x + 0.077, y, z, i % 2 ? white : stone)
      box(x - 0.097, 11.48, 0.161, x + 0.097, 11.72, z + 0.083, white)
    }
  }
}

function porch(f) {
  const { box, face } = f
  box(6.17, -0.72, 0, 13.83, 1.04, 2.24, shade)
  for (let j = 0; j < 6; j++) box(6.24, -0.72, 2.24 + j * 0.27, 13.76, 1.02 - j * 0.17, 2.51 + j * 0.27, stone)
  for (const x of [7.6, 10, 12.4]) {
    panel(f, x - 0.971, 1.03, x + 0.971, 4.29, 0.032, dark)
    arch(f, x, 3.82, 0.97, 0.121, 0.044, 0.166, shadow, dark)
    for (const s of [-1, 1]) {
      const u = x + 0.46 * s
      box(u - 0.44, 1.04, 0.034, u + 0.44, 3.64, 0.095, 0x4f352c)
      for (const y of [1.19, 2.07]) panel(f, u - 0.337, y, u + 0.337, y + (y < 2 ? 0.72 : 1.39), 0.116, 0x392921)
      box(x + s * 0.132 - 0.023, 2.01, 0.092, x + s * 0.132 + 0.023, 2.4, 0.174, 0xb39368)
    }
    arch(f, x, 3.69, 0.94, 2.07, 1.53, 0.122, white)
    arch(f, x, 3.69, 1.062, 2.144, 2.06, 0.125, stone)
    for (let i = 0; i < 12; i++) {
      const p = (j, z) => [x + 1.062 * Math.cos(Math.PI * j / 12), 3.69 + 1.062 * Math.sin(Math.PI * j / 12), z]
      for (const z of [1.53, 2.054]) {
        const a = p(i, z), b = p(i + 1, z)
        face([a, b, [b[0], 5.21, z], [a[0], 5.21, z]], stone, 0, z < 2 ? 0.84 : 1)
      }
    }
  }
  for (const x of [6.4, 8.8, 11.2, 13.6]) {
    box(x - 0.297, 1.04, 1.46, x + 0.297, 1.32, 2.13, shade)
    for (const u of [x - 0.121, x + 0.121]) {
      for (let i = 0; i < 10; i++) {
        const p = (j, y) => [u + 0.128 * Math.cos(j * Math.PI / 5), y, 1.88 + 0.141 * Math.sin(j * Math.PI / 5)]
        face([p(i, 1.32), p(i + 1, 1.32), p(i + 1, 3.55), p(i, 3.55)], stone, 0, 0.9 + 0.14 * Math.cos(i * Math.PI / 5))
      }
    }
    trimBands(f, x, x, [
      [3.55, 3.71, 0.278, 1.48, 2.109, white], [3.71, 5.21, 0.138, 1.53, 2.054, stone],
    ])
  }
  box(6.12, 5.21, -0.06, 13.88, 5.51, 2.169, stone)
  box(6.04, 5.51, -0.06, 13.96, 5.62, 2.243, white)
  for (const x of [6.51, 8.8, 11.2, 13.49]) {
    for (let j = 0; j < 3; j++) box(x - 0.022, 0.05, 2.26 + j * 0.735, x + 0.022, 1.95 - j * 0.44, 2.31 + j * 0.735, shade)
    const rail = (w, z, t) => [x + w, 1.96 - 0.6 * (z - 2.26) + t, z]
    face([rail(-0.027, 2.24, 0), rail(0.027, 2.24, 0), rail(0.027, 3.79, 0), rail(-0.027, 3.79, 0)], white)
    face([rail(0, 2.24, 0), rail(0, 2.24, -0.052), rail(0, 3.79, -0.052), rail(0, 3.79, 0)], stone)
  }
}

export function draw(batch, { ring: [a, b] }) {
  const f = rowFrame(batch, a, b, -0.68)
  const at = (x, z) => [a[0] + ((b[0] - a[0]) * x - (b[1] - a[1]) * z) / f.length,
    a[1] + ((b[1] - a[1]) * x + (b[0] - a[0]) * z) / f.length]
  nave(f)
  masonry(f, 0.46, 19.14, 12.71)
  wheel(f)
  porch(f)
  tower(f)
  towerFace(rowFrame(batch, at(15.64, 0.03), at(15.64, 5.21), -0.68), false)
  towerFace(rowFrame(batch, at(15.64, 5.21), at(20.82, 5.21), -0.68), true)
}
