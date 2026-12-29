import { interior } from './shop-interior.js'
import { hudson } from './shop-openings.js'
import { lettering } from './lettering.js'

const steel = 0x28212d,
  brass = 0xbb8650,
  violet = 0xac52e7,
  silk = 0xf5d9aa
const lit = 9,
  washed = 0.25

function canopy(f) {
  const { box, face, panel, rail } = f
  // Taut strips wrapped over a projecting roller. The triangular ends stay
  // open: the sash and lights are visible from the Morton Street corner.
  for (let j = 0; j < 18; j++) {
    const a = 0.09 + j * 0.51,
      b = a + 0.51
    face(
      [
        [a, 3.33, 0.1],
        [b, 3.33, 0.1],
        [b, 2.57, 1.68],
        [a, 2.57, 1.68],
      ],
      j % 2 ? 0x655861 : 0x695b61,
      washed,
    )
    face(
      [
        [a, 3.36, 0.1],
        [a + 0.021, 3.36, 0.1],
        [a + 0.021, 2.6, 1.68],
        [a, 2.6, 1.68],
      ],
      0x81737a,
    )
  }
  box(0.04, 3.28, -0.04, 9.31, 3.4, 0.23, steel)
  box(0.08, 2.33, 1.62, 9.28, 2.58, 1.69, 0x65535b, washed)
  panel(0.09, 2.33, 9.27, 2.356, 1.7, 0xc3a384, washed)
  lettering(f, 'HENRIETTA HUDSON', 3.49, 2.39, 1.711, 2.32, 0.125, silk, 1, washed)
  for (const x of [0.12, 2.68, 4.32, 6.81, 9.21]) {
    box(x - 0.027, 2.52, 0.1, x + 0.027, 2.57, 1.65, steel)
    face(
      [
        [x, 2.15, 0.08],
        [x, 2.21, 0.08],
        [x, 2.58, 1.63],
        [x, 2.52, 1.63],
      ],
      steel,
    )
  }
  // The light string sags between the wall brackets behind the valance.
  for (let i = 0; i < 24; i++) {
    const x = 0.16 + i * 0.375
    const h = (j) => 2.55 - 0.245 * Math.sin((Math.PI * (j % 8)) / 8)
    rail(x, h(i), x + 0.375, h(i + 1), 0.85, 0.017, steel)
    box(x - 0.022, h(i) - 0.06, 0.83, x + 0.022, h(i), 0.87, steel)
    const y = h(i) - 0.09
    face(
      [
        [x - 0.046, y, 0.85],
        [x, y - 0.058, 0.85],
        [x + 0.046, y, 0.85],
        [x, y + 0.055, 0.85],
      ],
      0xffdf96,
      lit,
    )
    face(
      [
        [x, y, 0.804],
        [x, y - 0.058, 0.85],
        [x, y, 0.896],
        [x, y + 0.055, 0.85],
      ],
      silk,
      lit,
    )
  }
}

function lounge(f) {
  const { box, panel, ring, face } = f
  box(0, 0, -2.84, 9.45, 0.05, 0, 0x6a4941)
  box(0, 2.88, -2.83, 9.45, 3.3, 0, 0x392433)
  panel(0, 0.05, 9.45, 2.88, -2.81, 0x492349, washed)
  f.shelves(0.22, 2.67, 1.06, [0x90b49b, 0x706199, 0xb94e49, 0x2a888c])
  box(0.2, 0, -2, 2.6, 1.1, -1.44, 0x552d2c)
  box(0.14, 1.1, -2.1, 2.68, 1.18, -1.38, brass, washed)
  // Violet light, scalloped banquette and brass pendants are a reading
  // of the window glow, not a measured interior plan.
  for (let j = 0; j < 18; j++) {
    const x = 4.41 + j * 0.261
    box(x, 0.4, -2.73, x + 0.244, 1.33, -2.48, j % 2 ? 0x9d375e : 0xaa446d, washed)
  }
  box(4.41, 0.33, -2.6, 9.12, 0.56, -1.89, 0xba566e, washed)
  for (let j = 0; j < 3; j++) {
    const x = 5.12 + j * 1.64
    box(x - 0.03, 0.03, -1.74, x + 0.03, 0.75, -1.68, steel)
    box(x - 0.43, 0.74, -2.02, x + 0.43, 0.81, -1.38, brass, washed)
    box(x - 0.01, 2.2, -1.7, x + 0.01, 2.89, -1.68, brass)
    for (let i = 0; i < 8; i++) {
      const p = (k, h, r) => [
        x + r * Math.sin((k * Math.PI) / 4),
        h,
        -1.69 + r * Math.cos((k * Math.PI) / 4),
      ]
      face(
        [p(i, 2.24, 0.055), p(i + 1, 2.24, 0.055), p(i + 1, 2, 0.19), p(i, 2, 0.19)],
        i % 2 ? 0xe59e66 : 0xffcc8d,
        lit,
      )
    }
    box(x - 0.08, 1.963, -1.76, x + 0.08, 2, -1.61, silk, lit)
  }
  for (const x of [3.02, 4.09, 6.29, 8.96]) {
    panel(x, 0.07, x + 0.035, 2.65, -2.78, violet, lit)
    panel(x + 0.06, 0.07, x + 0.095, 2.65, -2.78, 0xf799df, lit)
  }
  for (const x of [3.39, 3.77]) ring(x, 1.88, -2.76, 0.32, 0.032, 0xff83e7, lit)
  box(0, 2.66, -2.17, 9.42, 2.7, -2.1, violet, lit)
}

export function henrietta() {
  const f = interior(hudson)
  const { box, panel, pane, face } = f
  lounge(f)
  const w = hudson.width
  box(0, 2.65, -0.14, w, 3.31, 0.115, 0x443542)
  for (const [a, b] of [
    [0.09, 2.7],
    [4.31, 6.81],
    [6.81, 9.25],
  ]) {
    const mid = (a + b) / 2
    box(a, 0, -0.2, b, 0.46, 0.11, 0x734b41)
    for (let j = 1; j <= 5; j++) panel(a, j * 0.078, b, j * 0.078 + 0.009, 0.116, 0xb09a85)
    panel(mid - 0.65, 0.065, mid + 0.65, 0.36, 0.12, 0x151322)
    for (let j = -6; j <= 6; j++)
      panel(mid + j * 0.1, 0.065, mid + j * 0.1 + 0.02, 0.36, 0.13, 0x6e5a56)
    box(a, 0.42, -0.11, b, 0.5, 0.24, 0x967764)
    pane(a, 0.48, b, 2.7, 0.038)
    panel(a, 0.52, b, 1.01, 0.028, 0x988d84, washed)
    for (const x of [a, mid, b]) box(x - 0.037, 0.5, -0.075, x + 0.037, 2.73, 0.12, steel)
    box(a, 2.45, -0.055, b, 2.5, 0.119, brass)
    for (const x of [a + 0.14, b - 0.14]) {
      face(
        [
          [x - 0.1, 2.66, -0.31],
          [x + 0.1, 2.66, -0.31],
          [x + 0.04, 0.48, -0.23],
          [x - 0.06, 0.48, -0.23],
        ],
        0x7d3452,
        washed,
      )
    }
  }
  // Dark returns, pulled-back entry and a separate threshold at the door.
  for (const x of [0, 2.65, 4.23, 6.74, 9.19]) {
    box(x, 0, -0.72, x + 0.126, 2.73, 0.182, steel)
    panel(x + 0.016, 0.15, x + 0.033, 2.58, 0.19, brass)
  }
  box(2.75, 0, -0.79, 4.28, 0.105, 0.22, 0xa78475)
  box(2.75, 0.11, -0.77, 4.28, 0.43, -0.62, 0x402936)
  pane(2.77, 0.42, 4.24, 2.66, -0.68)
  for (const x of [2.77, 3.5, 4.18]) box(x, 0.12, -0.74, x + 0.05, 2.7, -0.61, brass, washed)
  for (const x of [3.39, 3.63]) box(x, 0.76, -0.67, x + 0.03, 1.33, -0.54, brass, washed)
  panel(2.77, 2.22, 4.24, 2.68, -0.66, steel)
  lettering(f, '438', 3.51, 2.29, -0.64, 0.42, 0.16, silk)
  // Slim standing ledges and the wide brick reveal at the corner.
  for (const x of [1.39, 5.56, 8.02]) {
    box(x - 0.26, 0, 0.48, x + 0.26, 0.055, 0.88, steel)
    box(x - 0.034, 0, 0.65, x + 0.034, 1.05, 0.72, brass, washed)
    box(x - 0.51, 1, 0.36, x + 0.51, 1.075, 0.96, 0x995335, washed)
    box(x + 0.24, 1.08, 0.61, x + 0.34, 1.2, 0.71, 0xffba62, lit)
  }
  box(w - 0.15, 0, -0.14, w + 0.425, 3.34, 0.12, 0x714339)
  for (let i = 0; i < 40; i++) {
    const y = i * 0.083
    panel(w - 0.15, y, w + 0.425, y + 0.009, 0.126, 0xae8f76)
    for (let x = w - 0.14 + (i % 2) * 0.1; x < w + 0.41; x += 0.2)
      panel(x, y, x + 0.009, y + 0.083, 0.127, 0x986956)
  }
  canopy(f)
  return f.finish()
}
