import { interior } from './shop-interior.js'
import { fifth } from './shop-openings.js'
import { lettering } from './lettering.js'

const blue = 0x1646c9,
  cobalt = 0x1037b2,
  edge = 0x447af6,
  iron = 0x191b28
const brass = 0xe9b746,
  cream = 0xffefce,
  lamp = 9,
  paint = 0.25

// Folded cloth fans hanging from the sign and the shutter hood. Ridges
// project past the next fold; the lower ones follow the hood, not the wall.
function bunting({ face }, x, y, d, r) {
  const stripes = [0xe33457, 0xff831d, 0xffda42, 0x2ba871, 0x2871ec, 0x8c40bb]
  function point(i, band) {
    const a = (i * Math.PI) / 16,
      size = r * (0.28 + 0.12 * band)
    return [
      x + size * Math.cos(a),
      y - size * Math.sin(a) * 0.84,
      d + (i % 2) * 0.053 + band * 0.007,
    ]
  }
  for (let i = 0; i < 16; i++) {
    for (const [j, color] of stripes.entries()) {
      face(
        [point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1)],
        color,
        paint,
        i % 2 ? 0.66 : 1.12,
      )
    }
  }
}

// 363 Fifth Avenue. Use the blue enclosure in the Staniloff view. The
// inner door is still present a full vestibule length behind the outer one.
export function gingers() {
  const f = interior(fifth)
  const { box, face, panel, pane, sidePane, ring } = f
  const w = fifth.width
  box(0, 0, -2.78, w, 0.065, 0.12, 0x674234)
  box(0, 2.67, -2.8, w, 3.55, 0.07, iron)
  box(1.42, 0, -2.84, 1.58, 2.98, 0.13, iron)
  // Separate residential stair at left, fluted jambs and a backlit number.
  panel(0, 0, 1.42, 2.75, -0.21, iron)
  box(0, 0, -0.25, 1.5, 0.15, 0.35, 0x68504a)
  panel(0.17, 0.29, 1.25, 2.14, -0.17, 0xf6d18b, paint)
  for (let j = 1; j < 6; j++) panel(0.15, 0.27 + j * 0.31, 1.26, 0.31 + j * 0.31, -0.16, iron)
  panel(0.68, 0.27, 0.74, 2.17, -0.15, iron)
  panel(0.1, 2.24, 1.34, 2.69, -0.14, cream, lamp)
  lettering(f, '363', 0.72, 2.37, -0.12, 0.42, 0.15, 0x9d712e, 1, paint)
  for (const x of [0, 1.32, w - 0.12]) {
    box(x, 0, -0.24, x + 0.12, 3.04, 0.19, iron)
    for (let i = 0; i < 3; i++) panel(x + i * 0.04, 0.23, x + i * 0.04 + 0.013, 2.91, 0.2, 0x63575a)
    box(x - 0.03, 0, 0.1, x + 0.15, 0.2, 0.23, iron)
  }

  // Two display bays around the recessed inner door. Clear glass, yellow
  // borders, the long counter, ceiling battens and lit shelves behind it.
  box(1.56, 2.6, -2.79, 6, 2.66, 0, 0xa86135, paint)
  for (let i = 0; i < 9; i++) box(1.57, 2.53, -i * 0.31 - 0.11, 6, 2.61, -i * 0.31, 0x63312a)
  f.shelves(1.66, 5.88, 1.08, [0x2da597, 0xce7736, 0x627ccd, 0x9b313f, 0xa3b354])
  box(1.58, 0, -1.98, 5.78, 1.03, -1.52, 0x633032)
  box(1.58, 1.03, -2.04, 5.83, 1.13, -1.44, 0xd2864c, paint)
  for (const x of [2, 2.65, 4.69, 5.41]) {
    box(x - 0.035, 0, -1.13, x + 0.035, 0.73, -1.06, brass)
    box(x - 0.2, 0.72, -1.27, x + 0.2, 0.81, -0.91, 0xbf3739, paint)
  }
  for (const [a, b] of [
    [1.57, 3.34],
    [4.48, 5.96],
  ]) {
    box(a, 0, -0.21, b, 0.84, 0.12, blue, paint)
    box(a, 0.81, -0.08, b, 0.88, 0.16, brass, paint)
    pane(a, 0.87, b, 2.58, -0.025)
    for (const x of [a, b - 0.065]) box(x, 0.81, -0.16, x + 0.065, 2.62, 0.09, brass, paint)
  }
  for (const x of [3.34, 4.39]) box(x, 0, -0.39, x + 0.09, 2.62, 0.19, cobalt, paint)
  box(3.38, 0, -0.37, 4.4, 0.8, -0.28, blue, paint)
  pane(3.38, 0.8, 4.4, 2.49, -0.31)
  for (const x of [3.39, 4.31]) box(x, 0.8, -0.37, x + 0.08, 2.53, -0.27, brass, paint)
  panel(1.66, 0.9, 3.25, 1.3, -0.055, 0x161830)
  for (let i = 0; i < 10; i++) {
    const x = 1.78 + 0.143 * i,
      y = 1.08 + Math.sin(i * 2) * 0.064
    ring(x, y, -0.04, 0.077, 0.02, [0xfca26c, 0x52cbcc, 0x9071bc][i % 3], paint)
  }
  ring(2.39, 1.85, -0.45, 0.26, 0.018, 0x61ffdc, lamp)
  lettering(f, '363', 2.39, 1.78, -0.44, 0.34, 0.134, 0xffac85)
  for (const [j, ch] of [...'OPEN'].entries())
    lettering(f, ch, 3.03, 2.32 - j * 0.145, -0.26, 0.089, 0.113, 0xff5260)

  // Soft-sided sidewalk vestibule: offset entrance in the left cheek.
  const l = 3.25,
    r = 5.1,
    d = 1.42
  box(l, 0, 0.14, r, 0.06, d - 0.06, 0x282433)
  box(l, 0, d - 0.05, r, 1.02, d, cobalt, paint)
  face(
    [
      [l, 0, d + 0.008],
      [r, 1, d + 0.008],
      [l, 1, d + 0.008],
    ],
    blue,
    paint,
  )
  for (const x of [l, r]) {
    box(x - 0.028, 0, 0.15, x + 0.028, 1.02, d - 0.018, blue, paint)
    sidePane(
      [
        [x, 1, 0.17],
        [x, 1, d],
        [x, 2.36, d],
        [x, 2.36, 0.17],
      ],
      cream,
    )
    face(
      [
        [x, 2.33, 0.14],
        [x, 2.62, 0.14],
        [x, 2.4, d],
        [x, 2.31, d],
      ],
      blue,
      paint,
    )
    for (const z of [0.14, d - 0.05]) box(x - 0.044, 0, z, x + 0.044, 2.39, z + 0.09, blue, paint)
  }
  face(
    [
      [l, 2.65, 0.1],
      [r, 2.65, 0.1],
      [r, 2.4, d + 0.04],
      [l, 2.4, d + 0.04],
    ],
    edge,
    paint,
  )
  pane(l, 1, r, 2.36, d - 0.025)
  box(l, 2.31, d - 0.06, r, 2.41, d + 0.035, blue, paint)
  box(4.14, 1, d - 0.06, 4.22, 2.34, d + 0.02, blue, paint)
  box(l - 0.08, 0.87, 0.33, l - 0.02, 1.17, 0.365, brass)
  for (const x of [3.71, 4.65]) {
    ring(x, 1.69, d, 0.224, 0.019, 0xe7e6d9, paint)
    ring(x, 1.69, d, 0.18, 0.009, 0xdadcde, paint)
    lettering(f, 'G', x, 1.58, d, 0.195, 0.22, cream, 1, paint)
  }

  box(1.45, 2.59, -0.02, w, 2.94, 0.4, blue, paint)
  box(0, 2.91, 0.02, w, 3.48, 0.3, 0xf3b539, paint)
  for (const y of [2.91, 3.45]) box(-0.03, y, 0.08, w + 0.03, y + 0.05, 0.355, 0xb56a28, paint)
  lettering(f, "GINGER'S BAR", 3.75, 3.028, 0.315, 3.03, 0.32, 0x90302a, 1.28, paint)
  lettering(f, "GINGER'S BAR", 3.73, 3.055, 0.337, 3.03, 0.32, 0xd42d23, 1.08, paint)
  for (const x of [1.54, 5.62]) bunting(f, x, 3.44, 0.356, 0.44)
  for (const x of [2.62, 4.78]) bunting(f, x, 2.94, 0.424, 0.455)
  for (const x of [2.39, 5.04]) {
    box(x - 0.021, 3.66, 0, x + 0.021, 3.7, 0.76, iron)
    box(x - 0.021, 3.53, 0.71, x + 0.021, 3.68, 0.76, iron)
    for (let j = 0; j < 12; j++) {
      const p = (i, t, h) => [
        x + t * Math.cos((i * Math.PI) / 6),
        h,
        0.74 + t * Math.sin((i * Math.PI) / 6),
      ]
      face([p(j, 0.06, 3.58), p(j + 1, 0.06, 3.58), p(j + 1, 0.19, 3.45), p(j, 0.19, 3.45)], iron)
    }
    box(x - 0.09, 3.426, 0.65, x + 0.09, 3.46, 0.83, cream, lamp)
  }
  return f.finish()
}
