import { Batch } from './tiles.js'
import { storefront } from './shop-kit.js'

// 410 Knickerbocker at Himrod, BIN 3074783. Orange canopy and market tables
// after The Independent Edition's January 2019 street view (IMG_7401):
// independent.marketreportblog.com/2020/04/snapshot-mr-lemon-bushwick-brooklyn-ny.html
// The lettering, citrus medallions, inventory and price cards are illustrative.
const ink = 0x252632,
  graphite = 0x383639,
  cream = 0xffedbe,
  metal = 0xb9c3c5,
  orange = 0xee6727,
  rust = 0x9c3f24,
  lamp = 9,
  spill = 0.25

function marquee({ panel, word, disc, stroke, face }) {
  panel(-0.42, 2.98, 0.27, 8.26, 1.02, ink, 0.25)
  panel(-0.42, 3.015, 0.285, 8.16, 0.94, graphite, 0, 0, 0x514943)
  for (const h of [3.065, 3.89]) panel(-0.42, h, 0.296, 8.06, 0.021, cream)
  for (const [x, h, d, color, light] of [
    [0.026, 3.2, 0.3, 0x17151a, 0],
    [0, 3.236, 0.322, cream, lamp],
  ]) {
    word('MR', x - 2.47, h, d, 1.42, 0.51, color, light)
    panel(x - 1.714, h - 0.032, d, 0.086, 0.086, color, 0, light)
    word('LEMON', x + 0.584, h, d, 3.55, 0.51, color, light)
  }
  for (const side of [-1, 1]) {
    const x = -0.42 + side * 3.41
    disc(x, 3.45, 0.3, 0.27, cream, lamp)
    disc(x, 3.45, 0.306, 0.235, 0xffb51a, spill)
    for (let i = 0; i < 4; i++) {
      const dy = 0.24 * Math.sin((i * Math.PI) / 4),
        dx = 0.24 * Math.cos((i * Math.PI) / 4)
      stroke(x - dx, 3.45 - dy, x + dx, 3.45 + dy, 0.316, 0.021, cream, lamp)
    }
    face(
      [
        [x, 3.69, 0.322],
        [x + side * 0.121, 3.81, 0.322],
        [x + side * 0.36, 3.81, 0.322],
        [x + side * 0.189, 3.69, 0.322],
      ],
      0x369548,
      spill,
      1,
      0xace066,
    )
  }
}

// The two canvas planes meet on the diagonal, at a common height all the way
// from the masonry corner to the projecting hem. Supply a flat lit soffit below.
function canopy({ face, panel, word }, side) {
  const l = side ? -1.32 : -4.56,
    r = side ? 5.18 : 3.77 + 1.32
  const backL = side ? -0.08 : l,
    backR = side ? r : 3.77 + 0.08
  face(
    [
      [l, 2.71, 1.32],
      [r, 2.71, 1.32],
      [backR, 3.02, 0.08],
      [backL, 3.02, 0.08],
    ],
    orange,
    spill,
    1,
    0xff9142,
  )
  face(
    [
      [l, 2.51, 1.32],
      [r, 2.51, 1.32],
      [backR, 2.51, 0.08],
      [backL, 2.51, 0.08],
    ],
    0xb6a594,
  )
  const end = side ? r : l
  face(
    [
      [end, 2.51, 0.08],
      [end, 2.51, 1.32],
      [end, 2.71, 1.32],
      [end, 3.02, 0.08],
    ],
    rust,
  )
  const mid = (l + r) / 2
  panel(mid, 2.49, 1.321, r - l, 0.22, 0xd75220, 0, spill, orange)
  panel(mid, 2.48, 1.33, r - l, 0.033, metal)
  if (!side) {
    word('410', -4.04, 2.556, 1.339, 0.54, 0.098, cream, lamp)
    word('MR. LEMON', -0.42, 2.544, 1.339, 1.85, 0.128, ink)
    word('24 HRS', 4.32, 2.556, 1.339, 0.92, 0.098, cream, lamp)
  }
  for (const x of side ? [0.95, 3.81] : [-3.3, -0.53, 2.29]) {
    panel(x, 2.455, 0.914, 1.65, 0.057, graphite, 0.19)
    panel(x, 2.424, 0.886, 1.55, 0.037, 0xfff5d1, 0.134, lamp)
  }
  for (const x of side ? [0.62, 4.89] : [-4.4, 3.55]) {
    panel(x, 3.735, 0.311, 0.081, 0.1, metal, 0.365)
    face(
      [
        [x - 0.014, 2.71, 1.312],
        [x + 0.014, 2.71, 1.312],
        [x + 0.014, 3.78, 0.3],
        [x - 0.014, 3.78, 0.3],
      ],
      metal,
    )
    face(
      [
        [x, 2.71, 1.3],
        [x, 2.71, 1.32],
        [x, 3.78, 0.31],
        [x, 3.78, 0.29],
      ],
      graphite,
    )
  }
}

function panes({ panel, stroke }, start, count, width) {
  for (let i = 0; i < count; i++) {
    const x = start + width * (i + 0.5)
    panel(x, 0.32, 0.115, width - 0.07, 1.862, 0x233740, 0, i % 2 ? 9.375 : 9.25, 0x865542)
    panel(x, 2.238, 0.122, width - 0.07, 0.265, 0x895738, 0, 9.25, 0xe3bc7c)
    panel(x, 0.242, 0.173, width, 0.077, metal, 0.084)
    for (const dx of [-0.036, 0.054])
      stroke(
        x + dx - width * 0.21,
        0.88,
        x + dx + width * 0.28,
        1.96,
        0.125,
        dx < 0 ? 0.065 : 0.022,
        0x95aba8,
      )
  }
  for (let i = 0; i <= count; i++) {
    const x = start + i * width
    panel(x, 0, 0.171, 0.065, 2.51, ink, 0.091)
    panel(x - 0.015, 0, 0.177, 0.013, 2.51, metal)
  }
}

function entry({ panel, word, stroke }) {
  // Double doors with kick plates, push rails and pulls.
  for (const side of [-1, 1]) {
    const x = -1.38 + side * 0.526
    panel(x, 0, 0.132, 1.04, 2.205, metal, 0.044)
    panel(x, 0.202, 0.144, 0.944, 1.951, 0x294450, 0, 9.25, 0xcf9162)
    panel(x, 0.028, 0.145, 0.938, 0.117, graphite)
    panel(x, 0.896, 0.182, 0.97, 0.089, metal, 0.052)
    const pull = x - side * 0.386
    for (const h of [0.923, 1.294]) panel(pull, h, 0.267, 0.043, 0.047, ink, 0.128)
    panel(pull, 0.894, 0.295, 0.045, 0.474, metal, 0.048)
    for (const h of [0.42, 1.66]) panel(x + side * 0.493, h, 0.173, 0.044, 0.166, graphite, 0.051)
  }
  panel(-1.38, 2.22, 0.126, 2.072, 0.285, graphite)
  word('410', -1.38, 2.29, 0.141, 0.51, 0.144, cream, lamp)
  for (const [x, text, color] of [
    [-3.514, 'JUICE', 0xffaa25],
    [2.689, 'OPEN', 0xff4568],
  ]) {
    panel(x, 1.571, 0.151, 1.51, 0.478, ink, 0.041)
    word(text, x, 1.71, 0.177, 1.182, 0.211, color, lamp)
    for (const h of [1.62, 1.999]) stroke(x - 0.673, h, x + 0.673, h, 0.179, 0.018, 0x65efff, lamp)
  }
}

const oak = 0xb48658,
  bark = 0x67422f
const stock = [
  ['APPLE', '1.49', 0xd4242b, 0xff7360],
  ['LIME', '.49', 0x579120, 0xb6ed36],
  ['LEMON', '.69', 0xf6ae0a, 0xfff775],
  ['ORANGE', '1.99', 0xeb5917, 0xffb428],
  ['MANGO', '1.29', 0xe55730, 0xffd352],
  ['KIWI', '.59', 0x906033, 0xc7ae72],
  ['PLUM', '2.49', 0x662357, 0xd87b9a],
  ['PEACH', '1.99', 0xef7947, 0xffcf89],
]

// Both the rind and its cut-off lower edge follow the tray pitch. Rotate
// the facets and vary their shading rather than stamp identical rows.
function fruit(face, x, d, seed, skin, blush) {
  const theta = seed * 1.71,
    r = 0.082 + 0.004 * Math.sin(seed)
  function point(j, scale, lift) {
    const t = theta + (j * Math.PI) / 4
    const v = d + scale * r * Math.sin(t)
    return [x + scale * r * Math.cos(t), tray(v) + lift * r, v]
  }
  const peak = point(0, 0, 1.24)
  if (seed % 6 === 0)
    face(
      [point(1, 0, 1.205), point(1, 0.47, 1.38), point(0, 0.79, 1.49), point(-1, 0.49, 1.31)],
      0x286837,
      spill,
      1,
      0x84c93c,
    )
  for (let j = 0; j < 8; j += 2) {
    const light = 0.86 + 0.18 * Math.cos(theta + (j * Math.PI) / 4) + 0.065 * Math.sin(seed)
    const left = point(j, 1, -0.035),
      right = point(j + 2, 1, -0.035),
      shoulder = point(j + 1, 0.8, 0.93)
    face([shoulder, left, point(j + 1, 1, -0.035), right], skin, spill, light, blush)
    face([shoulder, right, point(j + 3, 0.8, 0.93), peak], skin, spill, light + 0.07, blush)
  }
}

function tray(d) {
  return 0.73 + (0.951 - d) * 0.59
}

function stall({ panel, face, word, stroke }, x, i) {
  const [name, price, skin, blush] = stock[i]
  const left = x - 0.452,
    right = x + 0.452
  // Boarded bases, with a diagonal brace and timber lips on the tilted trays.
  panel(x, 0, 0.958, 0.902, 0.727, bark, 0.764)
  panel(x, 0, 0.194, 0.902, 0.727, bark)
  for (let n = -2; n <= 2; n++) panel(x + n * 0.179, 0.045, 0.967, 0.17, 0.63, n % 2 ? oak : 0xc09a72)
  stroke(left + 0.033, 0.08, right - 0.033, 0.65, 0.972, 0.066, 0x8a613e)
  panel(x, 0.041, 0.975, 0.901, 0.078, oak)
  panel(x, 0.657, 0.994, 0.902, 0.127, 0xd9b885, 0.062)
  panel(x, 0.727, 0.251, 0.902, 0.517, oak, 0.057)
  for (const a of [left, right]) {
    face(
      [
        [a, 0.71, 0.24],
        [a, 0.71, 0.956],
        [a, 0.786, 0.956],
        [a, 1.21, 0.24],
      ],
      oak,
    )
    panel(a + (a < x ? 0.04 : -0.04), 0.724, 1, 0.023, 0.018, ink)
  }
  face(
    [
      [left, tray(0.951), 0.951],
      [right, tray(0.951), 0.951],
      [right, tray(0.24), 0.24],
      [left, tray(0.24), 0.24],
    ],
    bark,
  )
  for (let row = 0; row < 4; row++)
    for (let j = -2; j <= 2; j++) {
      const seed = i * 43 + row * 5 + j
      fruit(face, x + j * 0.173 + 0.009 * Math.sin(seed), 0.34 + row * 0.165, seed, skin, blush)
    }
  const paper = [0xff9895, 0xc4ee5e, 0xf498ec, 0xffac55][i % 4]
  panel(x, 1.16, 0.281, 0.041, 0.312, bark, 0.046)
  panel(x, 1.261, 0.306, 0.552, 0.277, paper, 0.034, spill)
  word(name, x, 1.427, 0.317, 0.459, 0.076, ink)
  word(price, x, 1.302, 0.319, 0.371, 0.087, ink)
}

export function lemon() {
  const m = new Batch(),
    u = Math.sin(0.6327),
    v = -Math.cos(0.6327)
  // Harbor 14-4827-6160: mapped frontage -4.646 to +3.772 from the fitted
  // sign. Turn at the right jamb; the Himrod wall recedes another 4 cm.
  const front = storefront(m, 7071.67, 1589.93, u, v)
  const side = storefront(m, 7071.67 + 3.77 * v, 1589.93 - 3.77 * u, v, -u)
  front.panel(-0.42, 0, 0.093, 8.31, 3.012, graphite, 0.096)
  side.panel(2.539, 0, 0.094, 5.258, 3.012, graphite, 0.14)
  panes(front, -4.479, 1, 1.97)
  panes(front, -0.25, 2, 1.945)
  panes(side, 0.08, 3, 1.66)
  front.panel(3.726, 0, 0.192, 0.211, 2.51, ink, 0.232)
  entry(front)
  marquee(front)
  canopy(front, false)
  canopy(side, true)
  for (let i = 0; i < 4; i++) {
    stall(front, 0.297 + i * 0.945, i)
    stall(side, 0.617 + i * 0.945, i + 4)
  }
  return m.pack()
}
