import { TILE } from './geo.js'
import { storefront } from './shop-kit.js'
import { Batch } from './tiles.js'

// 87 Third Ave, Brooklyn. The cornice, unequal window pairs, right-hand
// ironwork and loading platform follow this oblique view from the avenue:
// https://cdn.prod.website-files.com/62c33c61d648a71a901baade/63d30ae761107bf7f9816ec7_attachment%20%2820%29.webp
// The paint, lights, lettering and shutter design are an illustration.
const brick = 0xb96045,
  fired = 0x97432e,
  clay = 0xc97952,
  dark = 0x552f2b,
  green = 0x367964,
  patina = 0x73aa87,
  pine = 0x1c4944,
  iron = 0x25232a,
  steel = 0x514f52,
  cream = 0xffe6a8,
  amber = 0xffaf43,
  glow = 9,
  spill = 0.25,
  lit = 9.25,
  unlit = 9.375

function windowBay({ panel }, x, row, col) {
  const h = [5.89, 10.26, 13.8][row],
    height = row ? 2.38 : 3.04
  const w = row ? 1.15 : 2.58
  panel(x, h - 0.21, 0.32, 3.18, 0.21, green, 0.25)
  panel(x, h - 0.06, 0.35, 3.26, 0.06, patina, 0.26)
  panel(x, h + height, 0.28, 3.28, 0.38, green, 0.21)
  panel(x, h + height + 0.32, 0.31, 3.33, 0.06, patina)
  for (const side of [-1, 1]) {
    const edge = x + side * 1.29
    panel(edge, h - 0.42, 0.24, 0.24, 0.21, fired, 0.14)
    panel(edge, h + height - 0.19, 0.25, 0.22, 0.19, pine, 0.13)
  }
  for (const offset of row ? [-0.76, 0.76] : [0]) {
    const a = x + offset,
      warm = row === 2 ? offset < 0 || col === 1 : col === row
    panel(a, h, 0.125, w + 0.19, height, dark, 0.08)
    panel(a, h, 0.145, w, height, iron)
    panel(
      a,
      h + 0.09,
      0.16,
      w - 0.16,
      height - 0.18,
      warm ? 0x884831 : 0x283141,
      0,
      warm ? lit : unlit,
      warm ? 0xffd887 : 0x7599ad,
    )
    panel(a, h + height * 0.52, 0.196, w, 0.072, steel, 0.05)
    if (!row) {
      for (let k = -7; k <= 7; k++) panel(a + k * 0.157, h, 0.217, 0.033, height, iron)
      for (const t of [0.25, 0.76]) panel(a, h + height * t, 0.228, w, 0.045, iron)
    }
  }
}

function masonry(s, width) {
  const { panel } = s
  panel(0, -0.35, 0.055, width, 19.03, fired, 0.055, 0, brick)
  // Stagger a few contrasting stretchers within each course.
  for (let i = 0; i < 146; i++) {
    const h = 0.11 + i * 0.123
    panel(0, h, 0.065, width, 0.012, 0xb8694e)
    for (let j = 0; j < 6; j++) {
      const n = (i * i * 23 + j * 113 + i * j * 7) % 55
      panel(-8.13 + (j * 56 + n) * 0.048, h + 0.014, 0.071, 0.24, 0.102, n % 3 ? brick : clay)
    }
  }
  for (const x of [-7.93, -2.73, 2.73, 7.93]) {
    panel(x, -0.29, 0.18, 0.82, 17.16, brick, 0.14)
    for (let k = 0; k < 69; k++) panel(x, k * 0.246 + 0.11, 0.19, 0.82, 0.017, 0xa45437)
    panel(x, 16.53, 0.42, 0.92, 1.98, green, 0.29)
    for (let j = 0; j < 7; j++) panel(x, 16.58 + 0.19 * j, 0.45 + j * 0.04, 0.72, 0.12, patina, 0.35)
  }
  for (const [col, x] of [-5.34, 0, 5.34].entries()) {
    for (let i = 0; i < 3; i++) windowBay(s, x, i, col)
    for (const h of [4.86, 16.62]) {
      const color = h < 5 ? brick : green
      panel(x, h + 0.24, 0.27, 4.52, 0.21, color, 0.21)
      panel(x, h + 0.45, 0.35, 4.54, 0.11, patina, 0.29)
      for (let i = -3; i <= 3; i++) {
        panel(x + i * 0.62, h, 0.25, 0.33, 0.24, color, 0.19)
        panel(x + i * 0.62, h + 0.14, 0.31, 0.42, 0.1, h < 5 ? clay : patina, 0.24)
      }
    }
  }
  panel(0, 17.18, 0.29, width, 1.5, green, 0.245)
  for (const [h, d, c] of [
    [17.19, 0.4, pine],
    [17.35, 0.38, patina],
    [18.12, 0.41, pine],
    [18.27, 0.51, green],
    [18.42, 0.61, patina],
    [18.56, 0.69, green],
  ])
    panel(0, h, d, width, 0.12, c, d - 0.24)
}

function ironwork({ panel, stroke, face }) {
  for (const [i, h] of [5.7, 10.07, 13.8].entries()) {
    panel(5.34, h - 0.14, 1.15, 4.31, 0.14, iron, 1.06)
    panel(5.34, h + 0.84, 1.16, 4.31, 0.066, iron, 0.06)
    for (let k = -11; k <= 11; k++) panel(5.34 + k * 0.19, h, 1.14, 0.036, 0.84, iron)
    for (const a of [3.24, 5.34, 7.44]) {
      panel(a, h - 0.27, 1.16, 0.074, 0.33, steel, 1)
      face(
        [
          [a, h - 0.9, 0.13],
          [a, h - 0.81, 0.13],
          [a, h - 0.18, 1.06],
          [a, h - 0.27, 1.06],
        ],
        iron,
      )
      if (a !== 5.34) panel(a, h + 0.84, 1.15, 0.06, 0.066, iron, 1.05)
    }
    if (i === 2) continue
    const rise = i ? 3.73 : 4.37
    for (let k = 1; k < 15; k++)
      panel(3.92 + k * 0.19, h + (rise * k) / 15, 0.95, 0.22, 0.05, steel, 0.53)
    for (const d of [0.97, 0.4]) {
      stroke(3.92, h, 6.77, h + rise, d, 0.14, iron)
      stroke(3.92, h + 0.7, 6.77, h + rise + 0.7, d, 0.048, iron)
      for (let j = 0; j < 5; j++) panel(3.92 + j * 0.57, h + (j * rise) / 5, d, 0.046, 0.7, iron)
    }
  }
}

function dock({ panel, word, stroke }) {
  const concrete = 0xa89c8b,
    rail = 0xc1c0b9
  panel(0, -0.32, 1.18, 9.6, 0.93, concrete, 1.14)
  panel(0, 0.61, 1.19, 9.67, 0.07, amber, 1.1)
  for (const side of [-1, 1]) {
    for (let j = 0; j < 3; j++)
      panel(side * (4.94 + j * 0.29), -0.29, 1.17, 0.29, 0.8 - 0.17 * j, concrete, 1.05)
    stroke(side * 4.7, 1.5, side * 5.6, 0.89, 1.14, 0.059, rail)
    panel(side * 5.6, 0, 1.14, 0.055, 0.89, rail)
  }
  for (let i = -3; i <= 3; i++) panel(i * 1.57, 0.68, 1.13, 0.05, 0.82, rail, 0.05)
  for (const h of [1.05, 1.47]) panel(0, h, 1.14, 9.49, 0.049, rail, 0.05)
  // Lettering on the public rail, rather than reproducing a banner.
  panel(0, 0.75, 1.16, 3.2, 0.66, pine, 0.04)
  word('87 THIRD AVE', 0, 0.94, 1.18, 2.62, 0.28, cream, spill)
}

function ground(s) {
  const { panel, stroke, disc, word } = s
  for (const x of [-5.34, 0]) {
    panel(x, 0, 0.13, 2.68, 3.79, dark, 0.09)
    panel(x, 3.77, 0.38, 3.38, 0.43, x ? steel : green, 0.3)
    panel(x, 0.65, 0.17, 2.28, 3.07, iron)
    for (const a of [x - 0.55, x + 0.55]) {
      panel(a, 0.73, 0.19, 1.04, 2.35, x ? 0x734034 : pine)
      panel(a, 1.56, 0.21, 0.86, 1.36, 0x273441, 0, unlit, 0x7b979a)
      panel(a, 0.88, 0.214, 0.85, 0.48, x ? dark : green)
    }
    panel(x, 3.17, 0.2, 2.11, 0.42, x ? 0x4d6766 : 0xf9ae50, 0, x ? unlit : lit)
    for (const side of [-1, 1]) {
      const a = x + 1.76 * side
      panel(a, 3.3, 0.33, 0.36, 0.25, iron, 0.24)
      disc(a, 3.36, 0.34, 0.095, cream, glow)
    }
  }
  word('87', -5.34, 3.84, 0.4, 0.65, 0.3, cream, glow)
  panel(0, 3.65, 0.44, 4.29, 0.92, pine, 0.31)
  panel(0, 3.71, 0.46, 4.17, 0.8, iron)
  for (const h of [3.76, 4.44]) panel(0, h, 0.48, 4.04, 0.023, amber, 0, glow)
  word('NYC RESISTOR', 0, 3.91, 0.49, 3.72, 0.39, cream, glow)
  // Original PCB paths painted across a ribbed roll-up shutter.
  panel(5.34, 0.02, 0.14, 4.15, 4.19, iron, 0.1)
  panel(5.34, 0.13, 0.16, 3.9, 3.92, 0x24505c, 0, spill, 0x417775)
  for (let i = 0; i < 33; i++) panel(5.34, 0.19 + i * 0.118, 0.18, 3.9, 0.02, pine)
  for (const side of [-1, 1]) {
    panel(5.34 + side * 2.06, 0.02, 0.31, 0.18, 4.26, steel, 0.23)
    for (let i = 0; i < 4; i++) {
      const x = 5.34 + side * (0.48 + i * 0.35),
        h = 2.07 + side * (1.23 - i * 0.52),
        color = [amber, cream, 0x7cddd1, 0xff8566][i]
      stroke(x, h, 5.34 + side * 1.92, h, 0.21, 0.067, color, spill)
      stroke(x, h, x - side * 0.38, h - side * 0.37, 0.21, 0.067, color, spill)
      disc(x - side * 0.38, h - side * 0.37, 0.22, 0.134, color, spill)
      disc(x - side * 0.38, h - side * 0.37, 0.23, 0.061, pine)
    }
  }
  panel(5.34, 4.14, 0.5, 4.36, 0.36, patina, 0.41)
  dock(s)
}

export function resistor() {
  // Tile 14/4825/6161, feature 2481652922. Looking southeast from Third
  // Avenue, (46,3354) at left to (29,3387) at right. Keep the city shell.
  const m = new Batch(),
    scale = TILE / 4096,
    len = Math.hypot(33, 17)
  const s = storefront(m, (4096 + 37.5) * scale, (4096 + 3370.5) * scale, -33 / len, -17 / len)
  masonry(s, len * scale)
  ground(s)
  ironwork(s)
  return m.pack()
}
