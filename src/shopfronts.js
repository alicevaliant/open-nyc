import * as T from 'three'
import { Batch } from './tiles.js'

const palettes = [
  ['#1f4239', '#ffdf99'],
  ['#e7dbb6', '#792a2c'],
  ['#344961', '#f1ede6'],
  ['#782535', '#ffe7ad'],
  ['#212529', '#faf0d9'],
  ['#39605e', '#ffd28e'],
]
const generatedPaint = [
  ...palettes,
  ['#9f452c', '#fff3c8'],
  ['#e0b471', '#302937'],
  ['#462b3b', '#ffdec2'],
  ['#edece6', '#194d56'],
  ['#26556a', '#f3cc7f'],
  ['#28292c', '#e6b787'],
]

const customPaint = new Map([
  ["Rafy's Home Appliances", ['#203775', '#ff9039']],
  ["Marthita's", ['#1b191b', '#f1efdc']],
])
const dining = new Set(['cafe', 'restaurant', 'fast_food', 'bar', 'bakery', 'ice_cream'])

function lettering(ctx, left, top, base, ink, name, type) {
  ctx.fillStyle = base
  ctx.fillRect(left, top, 256, 64)
  ctx.fillStyle = ctx.strokeStyle = ink
  ctx.lineWidth = 1.5
  if (type === 1 || type === 2) ctx.strokeRect(left + 6, top + 6, 244, 52)
  if (type === 3) {
    for (const y of [8, 56]) ctx.fillRect(left + 18, top + y, 220, 1.5)
  }

  if (type === 2) {
    ctx.strokeRect(left + 9, top + 9, 238, 46)
    for (const x of [12, 241]) for (const y of [12, 49]) ctx.fillRect(left + x, top + y, 3, 3)
  }
  if (type === 0) {
    for (const x of [6, 245]) for (const y of [6, 53]) ctx.fillRect(left + x, top + y, 5, 5)
  }
  const italic = type === 4
  const serif = type === 1 || italic
  const text = serif ? name : name.toUpperCase()
  // Long names get two balanced lines instead of squeezing every letter to a sliver.
  const split = text.length > 20 && text.slice(0, -6).lastIndexOf(' ', Math.floor(text.length / 2) + 4)
  const lines = split > 5 ? [text.slice(0, split), text.slice(split + 1)] : [text]
  const height = lines.length === 2 ? 20 : text.length < 10 ? 37 : 31
  ctx.font = `${italic ? 'italic ' : ''}bold ${height}px ${serif ? 'Georgia,serif' : 'Arial,sans-serif'}`
  ctx.letterSpacing = type === 3 ? '3px' : type === 0 ? '1px' : '0px'
  lines.forEach((line, i) =>
    ctx.fillText(line, left + 128, top + (lines.length === 1 ? 33 : 22 + i * 22), 228),
  )
}

// Only refine generic map categories. These are illustrated window contents,
// not survey evidence, and must not affect signage, fabric or the doorway.
function windowUse(kind, name) {
  if (kind === 'laundry' && /\b(cleaners?|dry cleaning)\b/i.test(name))
    return /\b(laundromat|laundry)\b/i.test(name) ? 'mixed-laundry' : 'cleaners'
  if (kind === 'shop') {
    if (/\b(vintage|thrift)\b/i.test(name)) return 'clothing_store'
    if (/\b(wireless|phone repair|mobile phones?)\b/i.test(name)) return 'phones'
    if (/\bhardware\b/i.test(name)) return 'hardware'
    if (/\btattoos?\b/i.test(name)) return 'flash'
    if (/\bnails?\b/i.test(name)) return 'nails'
    if (/\b(deli|bodega|grocery)\b/i.test(name)) return 'deli'
  }
  return kind
}

// All objects sit between the shallowest back glass (0.16) and the frame
// (0.32). Keep two different displays, even on the narrowest fitted frontage.
function displayCase(quad, panel, a, b, kind, seed, second, trim) {
  const mid = (a + b) / 2,
    w = b - a
  const wood = seed & 1 ? 0xb37246 : 0x865038
  const ivory = 0xffedc8
  function tapered(x, y, h, base, top, depth, color, glow = 0) {
    quad(
      [
        [x - base / 2, y, depth],
        [x + base / 2, y, depth],
        [x + top / 2, y + h, depth],
        [x - top / 2, y + h, depth],
      ],
      color,
      1,
      glow,
    )
  }
  function shelf(y) {
    quad(
      [
        [a, y, 0.2],
        [b, y, 0.2],
        [b, y, 0.29],
        [a, y, 0.29],
      ],
      0xd5a674,
      1.08,
    )
    panel(a, b, y - 0.075, y, 0.29, wood)
  }
  function pendant(x) {
    const y = 1.11 + (seed % 4) * 0.055
    panel(x - 0.009, x + 0.009, y, 1.73, 0.195, 0x25201f)
    tapered(x, y, 0.18, 0.37, 0.11, 0.21, trim)
    panel(x - 0.13, x + 0.13, y - 0.045, y, 0.21, 0xffcd75, 9)
  }
  if (kind === 'cleaners' || (kind === 'mixed-laundry' && !second)) {
    // Tapered suit bags, with a ticket on each shoulder, hung from a rail.
    panel(a, b, 1.49, 1.53, 0.21, 0xc0c4c1)
    for (let j = 0; j < 2; j++) {
      const x = a + (w * (j + 0.5)) / 2,
        color = [0xb5cbd6, 0x637487, 0xe6ddca][(seed + j) % 3]
      panel(x - 0.014, x + 0.014, 1.32, 1.5, 0.22, ivory)
      tapered(x, 1.16, 0.2, w * 0.44, w * 0.12, 0.23, color)
      panel(x - w * 0.22, x + w * 0.22, j * 0.19, 1.16, 0.23, color)
      panel(x, x + 0.09, 0.99, 1.13, 0.24, 0xffbd6e)
    }
  } else if (kind === 'nails' && second) {
    // A manicure table with a task lamp and a low padded seat.
    tapered(mid, -0.14, 0.88, w * 0.53, w * 0.68, 0.19, 0xa65c66)
    panel(mid - w * 0.28, mid + w * 0.28, -0.15, 0.37, 0.23, 0xeaded4)
    panel(a, b, 0.32, 0.4, 0.27, ivory)
    panel(mid - 0.1, mid - 0.068, 0.4, 0.87, 0.23, 0xc49a64)
    tapered(mid - 0.084, 0.78, 0.12, 0.25, 0.1, 0.25, ivory, 9)
  } else if (kind === 'deli' && second) {
    // A stack of bread rolls on two trays behind the counter.
    panel(a, b, -0.15, 0.25, 0.23, 0x8d999d)
    for (const y of [0.25, 0.62]) {
      panel(a, b, y - 0.06, y, 0.25, ivory)
      for (let j = 0; j < 3; j++)
        tapered(a + (w * (j + 0.5)) / 3, y, 0.15, w * 0.29, w * 0.21, 0.24, 0xe8b06c)
    }
    panel(a, b, 0.95, 1, 0.26, 0xffe9ad, 9)
  } else if (kind === 'nails' || kind === 'deli') {
    // Polish under a light strip, or stacked cans in a deli cooler.
    const polish = kind === 'nails'
    const colors = polish
      ? [0xf18fa2, 0xb93653, 0xbd83c0, 0xe47757, 0xfad3c9]
      : [0xdb5334, 0xfbba47, 0x77b485, 0x7dc9db, 0xf2dfbb]
    panel(a, b, -0.15, 1.34, 0.19, polish ? 0x77414b : 0x162d37)
    panel(a, b, 1.31, 1.39, 0.215, polish ? 0xffd5d8 : 0xd4f8ff, 9)
    for (let row = 0; row < 2; row++) {
      const y = 0.11 + row * 0.58
      panel(a, b, y - 0.06, y, 0.27, ivory)
      for (let j = 0; j < 3; j++) {
        const x = a + (w * (j + 0.5)) / 3,
          color = colors[(seed + j + row * 2) % colors.length]
        if (polish) {
          tapered(x, y, 0.18, 0.23, 0.18, 0.24, color)
          panel(x - 0.046, x + 0.046, y + 0.18, y + 0.32, 0.24, 0x201927)
        } else {
          const r = Math.min(w * 0.145, 0.23)
          panel(x - r, x + r, y, y + 0.35, 0.24, color)
        }
      }
    }
  } else if (kind === 'hardware' || kind === 'phones') {
    const paint = kind === 'hardware'
    // Paint tins with silver lips, or lit phones on a stepped counter.
    panel(a, b, -0.15, 0.24, 0.24, paint ? wood : 0xe7e9de)
    const y = second ? 0.8 : 0.24
    if (second) panel(a, b, y - 0.06, y, 0.26, 0x506273)
    for (let i = 0; i < 3; i++) {
      const x = a + (w * (i + 0.5)) / 3,
        r = Math.min(w * 0.13, paint ? 0.22 : 0.123),
        color = [0x65b9bd, 0xf59a3a, 0xe04e37, 0x89a3df][(seed + i + Number(second)) % 4]
      panel(x - r, x + r, y, y + 0.43, 0.244, paint ? color : 0x191b2a)
      if (paint) panel(x - r, x + r, y + 0.37, y + 0.43, 0.25, 0xc6ced2)
      else panel(x - r * 0.85, x + r * 0.85, y + 0.06, y + 0.4, 0.25, color, 9)
    }
  } else if (kind === 'flash') {
    // Two framed sheets of four-point stars, above the sill.
    panel(a, b, -0.15, 1.65, 0.187, 0x291e29)
    panel(mid - 0.38 * w, mid + 0.38 * w, 0.24, 1.39, 0.22, ivory)
    for (const i of [-1, 1]) {
      const x = mid + w * 0.16 * i,
        y = i === 1 ? 0.66 : 0.99,
        ink = second === (i === 1) ? 0xbd3630 : 0x232336
      tapered(x, y - 0.28, 0.28, 0.01, w * 0.25, 0.24, ink)
      tapered(x, y, 0.28, w * 0.25, 0.01, 0.24, ink)
    }
  } else if (kind === 'grocery') {
    // Tilted wooden produce bins, each with a second, higher row of fruit.
    const fruit = [0xda5337, 0x9aba53, 0xffb23c, 0x659458]
    for (let i = 0; i < 3; i++) {
      const x = a + (w * (i + 0.5)) / 3,
        y = i === 1 ? 0.46 : 0.34
      const color = fruit[(i + seed) % fruit.length]
      tapered(x, -0.15, y + 0.15, w * 0.26, w * 0.31, 0.28, wood)
      tapered(x, y, 0.13, w * 0.3, w * 0.23, 0.27, color)
      tapered(x - 0.03, y + 0.13, 0.08, w * 0.17, w * 0.1, 0.225, color)
      panel(x - 0.075, x + 0.075, y - 0.09, y - 0.02, 0.295, ivory)
    }
  } else if (kind === 'bakery' && !second) {
    // Fanned baguettes in a paper-lined basket.
    for (let j = -2; j <= 2; j++) {
      const x = mid + j * 0.12,
        tip = mid + j * 0.21,
        y = 0.99 - Math.abs(j) * 0.12
      quad(
        [
          [x - 0.05, 0.28, 0.23],
          [x + 0.05, 0.28, 0.23],
          [tip + 0.05, y, 0.23],
          [tip - 0.05, y + 0.04, 0.23],
        ],
        j % 2 ? 0xe2953e : 0xf6be6e,
        1,
      )
      panel(tip - 0.035, tip + 0.035, y - 0.055, y - 0.034, 0.245, ivory)
    }
    tapered(mid, -0.15, 0.54, 0.5, 0.75, 0.26, wood)
    panel(mid - 0.4, mid + 0.4, 0.34, 0.43, 0.28, ivory)
  } else if (kind === 'cafe' && !second) {
    // Espresso machine, brew heads and a pair of porcelain cups on a counter.
    pendant(mid - w * 0.24)
    shelf(0.28)
    panel(mid - 0.37, mid + 0.37, 0.28, 0.79, 0.21, 0x9da6a3)
    panel(mid - 0.32, mid + 0.32, 0.32, 0.59, 0.226, 0x413434)
    panel(mid - 0.39, mid + 0.39, 0.7, 0.76, 0.24, trim)
    for (const x of [mid - 0.15, mid + 0.15]) {
      panel(x - 0.023, x + 0.023, 0.49, 0.59, 0.25, 0xd8bea0)
      tapered(x, 0.32, 0.115, 0.11, 0.16, 0.27, ivory)
    }
  } else if (kind === 'ice_cream' || kind === 'bakery' || (kind === 'fast_food' && !second)) {
    // Two glass-case trays, in pastel or toasted colors.
    for (const y of [0.09, 0.56]) {
      shelf(y)
      for (let j = 0; j < 4; j++) {
        const colors =
          kind === 'ice_cream' ? [0xe49692, 0x9fc89d, ivory] : [0xd88c49, 0xeeb16c, 0xa45434]
        tapered(
          a + (w * (j + 0.5)) / 4,
          y,
          0.1 + 0.05 * ((seed + j) % 2),
          w * 0.2,
          w * 0.13,
          0.24,
          colors[(seed + j) % 3],
        )
      }
    }
  } else if (kind === 'alcohol_shop' || kind === 'beer' || (kind === 'bar' && !second)) {
    shelf(0.38)
    for (let j = 0; j < 5; j++) {
      const x = a + (w * (j + 0.5)) / 5,
        y = 0.68 + ((j + seed) % 3) * 0.045
      tapered(x, 0.38, y - 0.38, 0.15, 0.105, 0.23, [0x578169, 0xbc713e, 0x963d46][(seed + j) % 3])
      panel(x - 0.029, x + 0.029, y, y + 0.12, 0.23, ivory)
    }
  } else if (kind === 'restaurant' && second && seed & 4) {
    // Linen half-curtain with a flower arrangement above the rod.
    panel(a, b, -0.15, 0.51, 0.265, ivory)
    panel(a, b, 0.49, 0.54, 0.28, wood)
    panel(a, b, 0.36, 0.39, 0.28, trim)
    tapered(mid, 0.54, 0.19, 0.2, 0.14, 0.235, 0x66a698)
    for (const offset of [-0.13, 0, 0.13]) {
      const h = offset === 0 ? 1.11 : 1.02
      const x = mid + offset
      quad(
        [
          [mid - 0.015, 0.69, 0.21],
          [mid + 0.015, 0.69, 0.21],
          [x + 0.015, h, 0.21],
          [x - 0.015, h, 0.21],
        ],
        0x7a995a,
        1,
      )
      tapered(x, h - 0.04, 0.11, 0.08, 0.14, 0.23, offset === 0 ? 0xffcc58 : 0xe56951)
    }
  } else if (dining.has(kind)) {
    // Pendant, pedestal table, candle and the two backs of a café banquette.
    pendant(mid)
    for (const x of [mid - w * 0.32, mid + w * 0.32]) {
      tapered(x, -0.15, 0.59, w * 0.21, w * 0.29, 0.2, wood)
      panel(x - w * 0.14, x + w * 0.14, 0.31, 0.42, 0.215, trim)
    }
    panel(mid - 0.05, mid + 0.05, -0.15, 0.24, 0.24, 0xad9179)
    panel(mid - w * 0.31, mid + w * 0.31, 0.18, 0.25, 0.27, ivory)
    tapered(mid, 0.25, 0.155, 0.08, 0.12, 0.245, 0xffae51, 9)
  } else if (kind === 'clothing_store') {
    panel(a, b, 1.32, 1.35, 0.22, 0xe2d0ad)
    for (let i = 0; i < 3; i++) {
      const x = a + (w * (i + 0.5)) / 3,
        coat = [0xab5042, 0xdcb775, 0x6c9d97][(seed + i) % 3]
      panel(x - 0.012, x + 0.012, 1.15, 1.32, 0.22, ivory)
      tapered(x, 0.22, 0.91, w * 0.27, w * 0.195, 0.235, coat)
      tapered(x, 0.87, 0.32, w * 0.32, w * 0.14, 0.25, coat)
    }
  } else if (kind === 'hairdresser') {
    // Gilt mirror, two sconces and an upholstered chair on its chrome foot.
    panel(mid - 0.4, mid + 0.4, 0.3, 1.47, 0.19, 0xb9986b)
    panel(mid - 0.36, mid + 0.36, 0.34, 1.43, 0.2, 0x94acb4)
    for (const x of [mid - 0.48, mid + 0.48]) panel(x - 0.03, x + 0.03, 0.84, 1.25, 0.215, ivory, 9)
    panel(mid - 0.24, mid + 0.24, -0.15, -0.09, 0.225, 0xb5b8b7)
    panel(mid - 0.05, mid + 0.05, -0.09, 0.23, 0.23, 0x878d92)
    tapered(mid, 0.21, 0.52, 0.5, 0.65, 0.255, 0x48242b)
    panel(mid - 0.38, mid + 0.38, 0.18, 0.31, 0.275, 0x824048)
  } else if (kind === 'art_gallery' || kind === 'cinema' || kind === 'theatre') {
    // A framed print under a picture light: two colour fields, a diagonal
    // and a small sun. Vary the composition across adjacent windows.
    const r = Math.min(0.57, w * 0.4),
      c = seed % 2 ? 0x265f71 : 0x924046
    panel(mid - r, mid + r, 0.13, 1.5, 0.201, 0x211f24)
    panel(mid - r + 0.042, mid + r - 0.042, 0.172, 1.458, 0.212, ivory)
    panel(mid - r * 0.78, mid + r * 0.78, 0.29, 1.32, 0.223, c)
    const l = mid - r * 0.78,
      b = mid + r * 0.78,
      y = second ? 0.48 : 0.94
    quad(
      [
        [l, 0.29, 0.234],
        [b, 0.29, 0.234],
        [b, 1.43 - y, 0.234],
        [l, y, 0.234],
      ],
      trim,
      1,
    )
    const sun = mid + (second ? -0.29 : 0.29) * r
    tapered(sun, 1, 0.09, 0.11, 0.27, 0.241, 0xff9e49)
    tapered(sun, 1.09, 0.09, 0.27, 0.11, 0.241, 0xffc659)
    panel(mid - 0.24, mid + 0.24, 1.56, 1.6, 0.25, ivory, 9)
    panel(mid + r - 0.14, mid + r, 0.018, 0.081, 0.215, ivory)
  } else if (kind === 'music' && !second) {
    // A record sliding out of its jacket.
    shelf(0.21)
    const r = Math.min(0.4, 0.3 * w),
      x = mid + 0.48 * r
    tapered(x, 0.21, r, r, 2 * r, 0.218, 0x232831)
    tapered(x, 0.21 + r, r, 2 * r, r, 0.218, 0x1a1c24)
    panel(x - 0.09, x + 0.09, 0.12 + r, 0.3 + r, 0.229, 0xf6ae4d)
    panel(mid - 1.48 * r, mid + 0.52 * r, 0.21, 0.21 + 2 * r, 0.24, trim)
    for (let i = 0; i < 3; i++) {
      const y = 0.24 + r * i * 0.42
      tapered(mid - 0.48 * r, y, r * 0.36, r * 1.52, r * 0.62, 0.25, 0x356683)
    }
    panel(mid - 1.24 * r, mid + 0.26 * r, 0.21 + 1.6 * r, 0.21 + 1.74 * r, 0.25, ivory)
  } else if (kind === 'laundry' || kind === 'mixed-laundry') {
    panel(a + 0.045, b - 0.045, -0.15, 0.62, 0.22, 0xe0ddd2)
    for (const x of [mid - w * 0.23, mid + w * 0.23]) {
      tapered(x, 0, 0.21, 0.22, 0.44, 0.245, 0x425b6a)
      tapered(x, 0.21, 0.21, 0.44, 0.22, 0.245, 0x395062)
      panel(x - 0.12, x + 0.12, 0.52, 0.58, 0.25, 0x313133)
    }
  } else if (kind === 'shop' && (seed >>> 3) % 3 === 1 && !second) {
    // Single feature piece on a plinth under a spotlight.
    pendant(mid)
    panel(mid - 0.3, mid + 0.3, -0.15, 0.24, 0.26, ivory)
    tapered(mid, 0.24, 0.22, 0.17, 0.4, 0.22, 0x619794)
    tapered(mid, 0.46, 0.2, 0.4, 0.14, 0.22, 0x71afaa)
    tapered(mid, 0.66, 0.14, 0.14, 0.21, 0.22, 0x7cbeb7)
  } else if (second || kind === 'books' || kind === 'pharmacy') {
    shelf(0.37)
    const colors = kind === 'pharmacy' ? [ivory, 0x6fbbbd] : [trim, 0x69988e, 0xc37956, 0x7c8fa8, ivory]
    for (let j = 0; j < 8; j++) {
      const x = a + ((j + 0.15) * w) / 8,
        y = 0.59 + 0.065 * ((j * 7 + seed) % 5)
      panel(x, x + w * 0.1, 0.37, y, 0.235, colors[(j + seed) % colors.length])
    }
  } else {
    // A splayed plant in a tapered terracotta pot.
    const x = mid + w * ((seed % 3) - 1) * 0.09
    for (let i = -2; i <= 2; i++) {
      const depth = 0.225 + i * 0.01,
        tip = x + i * 0.19,
        y = 1.12 - 0.13 * Math.abs(i)
      quad(
        [
          [x - 0.04, 0.24, depth],
          [x + 0.04, 0.24, depth],
          [tip + 0.08, y, depth - 0.02],
          [tip - 0.065, y - 0.08, depth - 0.02],
        ],
        i % 2 ? 0x4b8558 : 0x81a65f,
        1,
      )
    }
    tapered(x, -0.15, 0.45, 0.37, 0.52, 0.26, 0xbc6343)
    panel(x - 0.285, x + 0.285, 0.21, 0.32, 0.28, 0xe69764)
  }
}

// One canvas atlas and one text draw per cell. The painted faces and cases
// are original designs, not reproductions of business logos.
export function shopfronts(signs, mesh, material) {
  const m = new Batch()
  if (!signs.length) return mesh(m.pack(), material)
  if (signs.length > 256) throw new RangeError('Maximum 256 signs per cell')
  const rows = Math.ceil(signs.length / 8)
  const columns = Math.ceil(signs.length / rows)
  const canvas = document.createElement('canvas')
  canvas.width = columns * 256
  canvas.height = 64 * rows
  const ctx = canvas.getContext('2d'),
    pos = [],
    uv = [],
    indices = []
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (const [i, [x, z, angle, width, name, kind, style]] of signs.entries()) {
    const dx = Math.cos(angle),
      dz = Math.sin(angle),
      half = width / 2
    const point = ([u, h, d]) => [x - u * dx + d * dz, h, z - u * dz - d * dx]
    const appliances = name === "Rafy's Home Appliances"
    // The same wall can land in a different atlas slot after a neighboring edit.
    const hash = Math.imul(Math.round(x * 100), 73856093) ^ Math.imul(Math.round(z * 100), 19349663)
    const seed = (hash ^ (hash >>> 16)) >>> 0
    const start = m.indices.length
    const type = (seed >>> 4) % 5
    // A partial review may rely on the original contrasting color for the
    // unspecified half of a pair. Expand the palette on generated shops only.
    const choices = style ? palettes : generatedPaint
    const [paint, letters] = customPaint.get(name) ?? choices[seed % choices.length]
    // Only improvise shades on unstyled walls. An explicit 'none' or
    // even a palette-only review leaves the original silhouette alone.
    const shade = (seed >>> 13) % 8
    const generated = !style && !customPaint.has(name)
    const fabric = generated && shade < (dining.has(kind) || kind === 'grocery' ? 5 : 2)
    const {
      base = paint,
      ink = letters,
      awning = fabric ? (shade === 0 ? 'striped' : 'flat') : 'none',
    } = style ?? {}
    const tone = parseInt(base.slice(1), 16),
      frame = style?.frame ? parseInt(style.frame.slice(1), 16) : tone,
      trim = parseInt(ink.slice(1), 16)
    const left = (i % columns) * 256,
      top = Math.floor(i / columns) * 64
    lettering(ctx, left, top, base, ink, name, type)
    function label(...corners) {
      const a = pos.length / 3
      for (const corner of corners) pos.push(...point(corner))
      for (const [s, t] of [
        [2, 62],
        [254, 62],
        [254, 2],
        [2, 2],
      ])
        uv.push((s + left) / canvas.width, 1 - (t + top) / canvas.height)
      indices.push(a, a + 1, a + 2, a, a + 2, a + 3)
    }
    function quad(points, color, light, kind = 0, topColor = color) {
      m.quad(
        ...points.map((p, j) => {
          // Like rowFrame, anchor reflections locally so small changes in
          // an oblique pane's normal aren't multiplied by city coordinates.
          const anchor = generated && kind > 9.125 ? -(half + p[0] + 1) : 0
          return m.vertex(...point(p), j < 2 ? color : topColor, light, kind, anchor)
        }),
      )
    }
    const use = generated ? windowUse(kind, name) : kind
    const d = appliances ? 0.95 : generated ? 0.34 + ((seed >>> 23) % 3) * 0.05 : 0.34,
      bottom = 2.55,
      high = bottom + (generated ? 0.64 + 0.08 * ((seed >>> 19) % 5) : 0.83)
    // A shop point need not coincide with a procedural door bay. Give each
    // named shop a framed display and entrance directly below its sign.
    function panel(a, b, lo, hi, out, color, kind = 0) {
      quad(
        [
          [a, lo, out],
          [b, lo, out],
          [b, hi, out],
          [a, hi, out],
        ],
        color,
        0.93,
        kind,
      )
    }
    // Generated frames close under the transom instead of hiding a flat
    // backing plate behind the displays. Keep the reviewed kit untouched.
    if (generated) {
      quad(
        [
          [-half, 1.7, 0.04],
          [half, 1.7, 0.04],
          [half, 1.7, 0.32],
          [-half, 1.7, 0.32],
        ],
        frame,
        0.52,
      )
    } else panel(-half, half, -0.68, bottom, 0.15, frame)
    panel(-half, half, 1.73, bottom, generated ? 0.3 : 0.25, 0x495c62)
    panel(-half, half, 1.7, 1.8, 0.315, frame)
    panel(-half, half, bottom - 0.095, bottom, 0.315, frame)
    function side(u, lo, hi, back, front, color) {
      quad(
        [
          [u, lo, back],
          [u, lo, front],
          [u, hi, front],
          [u, hi, back],
        ],
        color,
        0.65,
      )
    }
    // Positive u runs to the right seen from the sidewalk. A fixed-width door
    // leaves the remainder for two picture windows, not extra-wide doors.
    const entry = style?.door ?? (appliances ? 'center' : undefined)
    const door = { left: 0, center: 1, right: 2 }[entry] ?? (seed >>> 8) % 3
    const stile = 0.1 + (seed % 3) * 0.015
    const doorWidth = 1.08 + ((seed >>> 10) % 4) * 0.04
    // Borrow width from the windows for the mouth of the entry, never
    // from the door leaf. Narrow bays have square rather than splayed sides.
    const bay = (width - 4 * stile - doorWidth) / 2
    const flare = generated ? Math.min(Math.max(0, bay - 1.08), 0.12 * ((seed >>> 26) % 3)) : 0
    const windowWidth = bay - flare
    const doorCenter = -half + stile + door * (windowWidth + stile) + flare + doorWidth / 2
    const warm = dining.has(kind)
    const lit = warm || (seed & 32) !== 0
    const glass = warm ? [0x4c3331, 0x554036, 0x3d3536] : [0x1f3541, 0x243636, 0x313142]
    const glazing = lit ? 9.25 : 9.375
    const sky = warm ? 0x796454 : 0x58717e
    // Return the glass around the corner, continuing the painted bulkhead
    // below it. Even the deepest recess stays in front of the uncut building.
    const windowBack = generated ? 0.11 + ((seed >>> 21) % 3) * 0.02 : 0.16
    function glazedReturn(rear, lip, back) {
      quad(
        [
          [rear, -0.68, back],
          [lip, -0.68, 0.32],
          [lip, -0.15, 0.32],
          [rear, -0.15, back],
        ],
        frame,
        0.65,
      )
      quad(
        [
          [rear, -0.15, back],
          [lip, -0.15, 0.32],
          [lip, 1.7, 0.32],
          [rear, 1.7, back],
        ],
        glass[seed % 3],
        0.77,
        glazing,
        sky,
      )
    }
    function jamb(u, outer, atDoor) {
      if (generated && atDoor) return // The pocket supplies the two splayed faces.
      // Use solid ends where stripes or strings of lamps need the triangles.
      if (generated && outer && awning !== 'striped' && !(kind === 'bar' && awning === 'flat')) {
        glazedReturn(u, u, 0)
        side(u, 1.7, bottom, 0, 0.32, frame)
      } else side(u, -0.68, bottom, outer ? 0 : windowBack - 0.01, 0.32, frame)
    }
    function pocket(a, b, back) {
      glazedReturn(a, a - flare, back)
      glazedReturn(b, b + flare, back)
      quad(
        [
          [a, -0.58, back],
          [b, -0.58, back],
          [b + flare, -0.68, 0.32],
          [a - flare, -0.68, 0.32],
        ],
        0xc7bba7,
        0.9,
      )
    }
    let edge = -half,
      display = 0
    for (let j = 0; j <= 3; j++) {
      const post = edge + stile
      panel(edge, post, -0.68, bottom, 0.32, frame)
      jamb(edge, j === 0, j === door + 1)
      jamb(post, j === 3, j === door)
      if (j === 3) break
      const isDoor = j === door
      const a = post + (isDoor ? flare : 0)
      const b = a + (isDoor ? doorWidth : windowWidth)
      edge = b + (isDoor ? flare : 0)
      const lo = isDoor ? -0.59 : -0.15
      const back = generated && isDoor ? 0.05 + ((seed >>> 28) % 3) * 0.025 : windowBack
      quad(
        [
          [a, lo, back],
          [b, lo, back],
          [b, 1.73, back],
          [a, 1.73, back],
        ],
        glass[seed % 3],
        1,
        glazing,
        sky,
      )
      if (isDoor) {
        if (generated) pocket(a, b, back)
        panel(a, b, -0.58, -0.44, back + 0.03, 0x988f7d)
        panel(a, b, 0.1, 0.17, back + 0.04, frame)
        panel(a + 0.11, a + 0.16, 0.17, 0.78, back + 0.08, 0xe5c58c)
        panel(a, b, 1.45, 1.49, back + 0.04, trim, 9)
      } else {
        panel(a, b, -0.68, -0.15, 0.305, frame)
        quad(
          [
            [a, -0.15, back],
            [b, -0.15, back],
            [b, -0.15, 0.335],
            [a, -0.15, 0.335],
          ],
          0xd9c9ac,
          1.12,
        )
        panel(a, b, -0.23, -0.15, 0.335, 0xa59b85)
        // Soft diagonal reflections on the back glass. On other blocks, a
        // contrasting transom bead instead. Keep room for reviewed railings.
        if (!style?.rail && seed & 128) {
          quad(
            [
              [a + 0.16, 1.04, 0.173],
              [a + 0.31, 1.04, 0.173],
              [a + 0.76, 1.69, 0.173],
              [a + 0.43, 1.69, 0.173],
            ],
            warm ? 0x755e51 : 0x526b74,
            1,
            lit ? 9 : 0,
            warm ? 0x988373 : 0x80969d,
          )
          // On generated shops spend these four triangles on the two
          // glazed returns instead, even under a seven-stripe awning.
          if (!generated)
            panel((a + b) / 2 - 0.026, (a + b) / 2 + 0.026, 1.8, bottom - 0.095, 0.285, frame)
        } else if (!style?.rail) {
          panel(a, b, 1.805, 1.85, generated ? 0.31 : 0.27, trim)
        }
        if (!appliances)
          displayCase(quad, panel, a, b, use, seed + display, display !== ((seed >>> 11) & 1), trim)
        display++
      }
    }
    if (appliances) {
      for (const x of [-2.72, -1.95, 2.44]) {
        if (Math.abs(x) + 0.34 > half || Math.abs(x - doorCenter) < doorWidth / 2 + 0.34) continue
        panel(x - 0.34, x + 0.34, -0.64, 1.19, 0.24, 0xb0b2b5)
        panel(x - 0.34, x + 0.34, 0.59, 0.625, 0.26, 0x393a41)
        panel(x - 0.3, x - 0.28, 0.22, 0.87, 0.27, 0x777980)
      }
    }
    if (style?.rail) {
      // Short guard on the window side; never cross the entry.
      const a = door === 2 ? -half + stile : half - stile - windowWidth,
        b = a + windowWidth
      const iron = 0x272d2e
      for (const y of [-0.45, 0.26]) panel(a, b, y, y + 0.05, 0.66, iron)
      for (const u of [a, b]) side(u, 0.26, 0.31, 0.32, 0.66, iron)
      for (let j = 0; j <= 4; j++) {
        const u = a + ((b - a - 0.035) * j) / 4
        panel(u, u + 0.035, -0.68, 0.3, 0.64, iron)
      }
    }
    if (style?.canopy === 'round') {
      const radius = doorWidth / 2 + 0.05
      function rib(j) {
        const angle = (Math.PI * j) / 6
        return [doorCenter + radius * Math.cos(angle), 2.01 + 0.51 * Math.sin(angle)]
      }
      for (let j = 0; j < 6; j++) {
        const [a, y] = rib(j),
          [b, h] = rib(j + 1)
        quad(
          [
            [a, y, 0.32],
            [b, h, 0.32],
            [b, h, 1.62],
            [a, y, 1.62],
          ],
          tone,
          0.62 + 0.2 * Math.min(j, 5 - j),
        )
        quad(
          [
            [a, y, 1.62],
            [b, h, 1.62],
            [b, h - 0.065, 1.62],
            [a, y - 0.065, 1.62],
          ],
          trim,
          0.92,
        )
      }
    }
    if (awning !== 'none') {
      // Inset the canvas at both ends. Continue each stripe down the valance,
      // finishing with one narrow contrasting binding below the fold.
      const span = width - 0.28,
        strips = awning !== 'striped' ? 1 : style?.rail || span < 6 ? 5 : 7,
        reach = 1.19 + ((seed >>> 18) % 4) * 0.11
      for (let j = 0; j < strips; j++) {
        const a = span * (j / strips - 0.5),
          b = span * ((j + 1) / strips - 0.5),
          color = j % 2 ? trim : tone
        quad(
          [
            [a, 2.21, reach],
            [b, 2.21, reach],
            [b, bottom, d],
            [a, bottom, d],
          ],
          color,
          1.06,
        )
        panel(a, b, 2.06, 2.21, reach, color)
      }
      panel(-span / 2, span / 2, 2.03, 2.06, reach, trim)
      for (const u of [-span / 2, span / 2])
        quad(
          [
            [u, bottom, d],
            [u, bottom - 0.09, d],
            [u, 2.06, reach],
            [u, 2.21, reach],
          ],
          tone,
          0.7,
        )
    }
    // Reuse the name's atlas slot on both sides of a bracket sign. Separate
    // faces make the text readable from either direction along the sidewalk.
    // Reserve ten triangles for the fascia and its four returns.
    let spare = 150 - (m.indices.length - start) / 3
    if (kind === 'bar' && awning === 'flat' && !style?.canopy && spare >= 22) {
      // A shallow drape of warm bulbs tucked under the shade.
      spare -= 22
      for (let j = -5; j <= 5; j++) {
        const x = j * width * 0.086,
          y = 1.78 + j * j * 0.008
        panel(x - 0.047, x + 0.047, y, y + 0.084, 0.62, 0xffc376, 9)
      }
    }
    if (generated && awning === 'none' && seed & 16 && spare >= 12) {
      const a = door === 2 ? half - 0.22 : -half + 0.22,
        b = a + 0.082
      const y = bottom - 0.27,
        h = y + 0.48,
        back = d + 0.095,
        tip = 1.69
      side(a, h, h + 0.052, 0.18, tip + 0.06, 0x292930)
      side(a, y + 0.11, y + 0.17, 0.18, back, tone)
      panel(a, b, y, h, tip, tone)
      panel(a, b, y, h, back, tone)
      label([a, y, back], [a, y, tip], [a, h, tip], [a, h, back])
      label([b, y, tip], [b, y, back], [b, h, back], [b, h, tip])
    } else if (generated && spare >= 8) {
      // A projecting painted cornice and fine metal pinstripe.
      const lip = d + 0.07
      panel(-half, half, high - 0.035, high + 0.068, lip, tone)
      panel(-half, half, high - 0.027, high - 0.008, lip + 0.006, trim)
      for (const h of [high - 0.035, high + 0.068])
        quad(
          [
            [-half, h, d],
            [half, h, d],
            [half, h, lip],
            [-half, h, lip],
          ],
          tone,
          h > high ? 1.08 : 0.58,
        )
    }
    label([-half, bottom, d], [half, bottom, d], [half, high, d], [-half, high, d])
    for (const h of [bottom, high])
      quad(
        [
          [-half, h, 0],
          [half, h, 0],
          [half, h, d],
          [-half, h, d],
        ],
        tone,
        h === bottom ? 0.55 : 1.1,
      )
    for (const u of [-half, half])
      quad(
        [
          [u, bottom, 0],
          [u, bottom, d],
          [u, high, d],
          [u, high, 0],
        ],
        tone,
        0.8,
      )
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const body = mesh(m.pack(), material)
  body.add(new T.Mesh(g, new T.MeshBasicMaterial({ map, side: T.DoubleSide })))
  return body
}
