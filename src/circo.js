import { storefront } from './shop-kit.js'
import { Batch } from './tiles.js'

const pine = 0x075146,
  bottle = 0x052d30,
  shadow = 0x121f29,
  jade = 0x1e7562,
  cream = 0xfff3ce,
  chrome = 0xa3b5bb,
  pewter = 0x50656d,
  gold = 0xe4a14b,
  ruby = 0xbc193e,
  mint = 0x80ffd0,
  coral = 0xff5645,
  neon = 9,
  washed = 0.25

// Channels and their thinner luminous tubes share a spine. The lowercase
// is a leaning brush hand with a raised baseline (room for descenders).
const spines = {
  C: '67685828170602205061',
  I: '1858 3830 1050',
  R: '10184867554414 3460',
  O: '185867615010010718',
  "'": '3826',
  S: '665818070514546361501001',
  p: '1610 15265665534212',
  a: '6556261513224253666273',
  s: '65562615144453421203',
  t: '3913225263 0757',
  r: '1612 14265665',
  y: '161322425366514010',
  h: '1912 14264655526273',
  o: '265665534222131526',
  B: '00084867554404 4463615000',
  A: '001728485760 1454',
  K: '0800 680460',
  E: '68080060 0454',
  Y: '083468 3430',
}
function tubing({ stroke }, text, left, step, cursive = false) {
  const red = cursive || text === 'BAKERY'
  const color = red ? coral : mint,
    metal = red ? 0x741833 : bottle
  for (const ch of text) {
    const dx = step / 9,
      dy = cursive ? 0.069 : 0.072
    const point = (x, y) => [
      left + dx * (+x + 1 + (cursive ? (y - 2) * 0.33 : 0)),
      (cursive ? 3.487 : 3.53) + dy * y,
    ]
    if (ch !== ' ')
      for (const line of spines[ch].split(' ')) {
        for (let i = 0; i + 3 < line.length; i += 2) {
          const a = point(line[i], line[i + 1]),
            b = point(line[i + 2], line[i + 3])
          stroke(...a, ...b, 0.243, cursive ? 0.071 : 0.109, metal)
          stroke(...a, ...b, 0.256, cursive ? 0.026 : 0.034, color, neon)
        }
      }
    left += step * (ch === "'" || ch === ' ' ? 0.55 : 1)
  }
}

// The cream fascia continues around the corner, above the ribbed green skin.
function cladding({ panel }, left, right) {
  const w = right - left,
    center = (right + left) / 2
  panel(center, 0, 0.14, w, 3.3, bottle, 0.14)
  panel(center, 0, 0.173, w, 0.145, pewter, 0.036)
  for (let i = 0; i < Math.floor(w / 0.092); i++) {
    const x = left + i * 0.092
    panel(x + 0.039, 0.145, 0.146, 0.078, 2.91, pine, 0, 0, bottle)
    panel(x + 0.007, 0.145, 0.151, 0.014, 2.91, jade)
  }
  panel(center, 3.29, 0.218, w, 1.02, 0xe8cb96, 0.218, washed, cream)
  for (let x = left + 0.52; x < right; x += 0.52) panel(x, 3.3, 0.225, 0.012, 0.98, 0xc2a57d)
  panel(center, 4.29, 0.238, w, 0.042, pewter, 0.238)
  panel(center, 4.315, 0.242, w, 0.016, cream)
}

function marquee(e) {
  const { panel, word } = e
  tubing(e, "CIRCO'S", -3.69, 0.53)
  tubing(e, 'pastry shop', -0.12, 0.354, true)
  // Upper wall blade with a folded cap, suspended above the marquee.
  for (const h of [4.48, 6.64, 8.76]) panel(0, h, 0.19, 0.25, 0.092, pewter, 0.19)
  panel(0, 4.43, 0.16, 0.54, 4.59, bottle)
  panel(0, 4.43, 0.51, 0.54, 4.59, bottle, 0.35)
  for (const x of [-0.25, 0.25]) panel(x, 4.44, 0.517, 0.024, 4.55, jade)
  panel(0, 8.99, 0.53, 0.58, 0.055, chrome, 0.39)
  for (const [i, ch] of [...'DOLCERIA'].entries())
    word(ch, 0, 8.52 - i * 0.553, 0.53, 0.409, 0.354, cream, neon)
  // Knickerbocker canopy and the corner coffee tab.
  panel(-0.02, 2.83, 0.78, 7.98, 0.479, bottle, 0.66, 0, pine)
  panel(-0.02, 3.28, 0.79, 7.98, 0.026, jade)
  panel(-0.02, 2.844, 0.787, 7.98, 0.013, chrome)
  for (const x of [-2.43, -0.18, 2.25]) panel(x, 2.808, 0.65, 1.5, 0.028, cream, 0.065, neon)
  panel(-3.975, 2.29, 0.006, 0.432, 1.03, bottle)
  panel(-3.975, 2.29, 0.816, 0.432, 1.03, pine, 0.81)
  for (const [i, ch] of [...'COFFEE'].entries())
    word(ch, -3.975, 3.141 - i * 0.159, 0.826, 0.177, 0.105, cream, neon)
  word('312', -3.31, 2.975, 0.801, 0.58, 0.169, cream, neon)
  word("CIRCO'S PASTRY SHOP", -0.35, 2.975, 0.801, 3.83, 0.17, cream, neon)
  word('SINCE 1945', 2.77, 2.998, 0.801, 2.036, 0.143, cream)
}

// Piped swags, fruit and a pedestal for each wedding cake on the window glass.
function cake({ panel, stroke, disc }, x, tiers, ribbon) {
  panel(x, 1.14, 0.263, 0.38, 0.041, chrome, 0, washed)
  panel(x, 1.18, 0.263, 0.085, 0.103, chrome, 0, washed, cream)
  panel(x, 1.28, 0.268, 0.676, 0.035, cream, 0, washed)
  for (let i = 0; i < tiers; i++) {
    const w = 0.59 - 0.116 * i,
      y = 1.312 + i * 0.202
    panel(x, y, 0.266, w, 0.203, 0xe0af79, 0, washed, cream)
    panel(x, y + 0.014, 0.27, w, 0.026, ribbon, 0, washed)
    panel(x, y + 0.176, 0.27, w + 0.025, 0.024, cream, 0, neon)
    const n = 5 - i
    for (let j = 0; j < n; j++) {
      const a = x - w / 2 + (j * w) / n,
        b = a + w / n
      stroke(a, y + 0.16, (a + b) / 2, y + 0.107, 0.274, 0.014, cream, neon)
      stroke((a + b) / 2, y + 0.107, b, y + 0.16, 0.274, 0.014, cream, neon)
    }
  }
  const top = 1.312 + tiers * 0.202
  for (const a of [-1, 1]) {
    stroke(x, top, x + 0.069 * a, top + 0.064, 0.27, 0.03, 0x58945e, washed)
    disc(x + 0.045 * a, top + 0.032, 0.276, 0.048, ribbon, washed)
  }
  disc(x, top + 0.066, 0.281, 0.038, ruby, washed)
}
function windows(e) {
  const { panel, word, stroke, face, disc } = e
  for (const [x, w, sill] of [
    [-2.39, 2.66, 1.14],
    [2.54, 2.55, 0.96],
  ]) {
    panel(x, sill - 0.09, 0.245, w + 0.09, 2.9 - sill, pewter, 0.11)
    panel(x, sill, 0.254, w, 2.763 - sill, 0x263e48, 0, 9.25, 0x826043)
    for (const a of [x - w / 2, x + w / 2]) panel(a, sill, 0.283, 0.029, 2.776 - sill, chrome, 0.044)
    panel(x, sill - 0.077, 0.34, w + 0.1, 0.075, chrome, 0.2)
    panel(x, sill - 0.03, 0.347, w + 0.1, 0.019, cream)
    panel(x, 2.388, 0.261, w - 0.28, 0.27, shadow)
    word(x < 0 ? 'ICE CREAM CAKES' : 'SPUMONI - GELATI', x, 2.457, 0.269, w - 0.43, 0.133, coral, neon)
    for (const a of [-0.8, 0.8]) panel(x + a, 2.65, 0.267, 0.016, 0.119, shadow)
    for (const a of [-1, 1]) {
      const p = x + (w / 2 - 0.34) * a
      stroke(p - 0.155, 1.957, p + 0.069, 2.281, 0.263, 0.047, 0x9f9484)
      stroke(p - 0.064, 1.957, p + 0.16, 2.281, 0.263, 0.019, 0xbca48b)
    }
  }
  // Deep stainless lower display with a second, low pane.
  panel(-2.39, 0.144, 0.331, 2.75, 0.916, chrome, 0.2)
  panel(-2.39, 0.24, 0.341, 2.65, 0.755, pewter)
  panel(-2.39, 0.295, 0.35, 2.54, 0.638, 0x496777, 0, 9.375, 0xabbec7)
  for (const y of [0.19, 0.266, 0.96, 1.023]) panel(-2.39, y, 0.355, 2.705, 0.017, cream)
  // Rainbow cookie stacks on paper trays.
  for (const x of [-3.16, -2.39, -1.62]) {
    panel(x, 0.298, 0.355, 0.658, 0.102, cream, 0, washed)
    for (let row = 0; row < 3; row++)
      for (let j = 0; j < 3 - row; j++) {
        const a = x + (j - 1 + row * 0.5) * 0.184
        for (const [i, c] of [0x66332b, 0x85bf73, cream, 0xe36b74, 0x643321].entries())
          panel(a, 0.4 + row * 0.125 + i * 0.025, 0.358, 0.171, 0.025, c, 0, washed)
      }
  }
  cake(e, -3.21, 3, ruby)
  cake(e, -2.39, 4, gold)
  cake(e, -1.57, 2, 0xea7965)
  // Painted waffle cones under the gelati sign, with a small vent below.
  for (const [i, c] of [0xee9aab, 0xb8754e, 0xb1ca72].entries()) {
    const x = 1.82 + 0.72 * i
    face(
      [
        [x - 0.015, 1.116, 0.268],
        [x + 0.015, 1.116, 0.268],
        [x + 0.17, 1.647, 0.268],
        [x - 0.17, 1.647, 0.268],
      ],
      0xad562b,
      washed,
      1,
      gold,
    )
    for (let j = 1; j < 5; j++)
      for (const s of [-1, 1])
        stroke(
          x - s * j * 0.028,
          1.16 + j * 0.083,
          x + s * j * 0.034,
          1.193 + j * 0.103,
          0.273,
          0.012,
          cream,
          washed,
        )
    disc(x, 1.726, 0.278, 0.198, c, washed)
    disc(x - 0.061, 1.81, 0.283, 0.044, cream, neon)
    disc(x + 0.032, 1.924, 0.285, 0.053, ruby, washed)
  }
  panel(2.22, 0.203, 0.182, 0.59, 0.43, bottle, 0.045)
  for (let i = 0; i < 8; i++) panel(2.22, 0.242 + i * 0.048, 0.19, 0.512, 0.02, shadow)
}

function entrance({ panel, word, disc, stroke }) {
  panel(-0.115, 0, 0.181, 1.79, 2.83, shadow, 0.06)
  panel(-0.115, 0, 0.218, 1.672, 2.576, chrome, 0.05)
  panel(-0.115, 2.228, 0.227, 1.59, 0.302, 0x9d5d39, 0, 9.25, 0xffdc89)
  panel(-0.115, 2.64, 0.206, 0.73, 0.049, cream, 0, neon)
  for (const x of [-0.765, 0.535]) panel(x, 0.157, 0.225, 0.276, 2.009, 0x28343d, 0, 9.375)
  panel(-0.115, 0.066, 0.234, 1, 2.121, pewter, 0.025)
  panel(-0.115, 0.223, 0.241, 0.918, 1.884, 0x252336, 0, 9.25, 0x62412f)
  panel(-0.115, 0.912, 0.27, 0.936, 0.066, chrome, 0.032)
  for (const side of [-1, 1]) {
    stroke(-0.115, 1.716, -0.115 + side * 0.25, 1.467, 0.25, 0.011, gold)
    panel(-0.115 + side * 0.493, 0.27, 0.244, 0.013, 1.806, chrome)
  }
  panel(-0.115, 1.234, 0.257, 0.664, 0.24, cream)
  panel(-0.115, 1.25, 0.263, 0.632, 0.208, ruby)
  word('OPEN', -0.115, 1.298, 0.27, 0.53, 0.114, cream, neon)
  word('312', -0.115, 1.833, 0.253, 0.43, 0.169, cream, neon)
  for (const y of [0.87, 1.35]) panel(0.276, y, 0.364, 0.043, 0.041, gold, 0.13)
  panel(0.276, 0.87, 0.38, 0.034, 0.512, cream, 0.043)
  disc(0.276, 0.756, 0.252, 0.037, gold)
  panel(-0.765, 1.314, 0.239, 0.252, 0.289, cream)
  word('A', -0.765, 1.37, 0.247, 0.188, 0.166, 0x225189)
  panel(-0.115, 0, 0.46, 1.73, 0.061, pewter, 0.327)
}

function bakery(e) {
  const { panel, word } = e
  cladding(e, -5.46, 0)
  tubing(e, 'BAKERY', -4.745, 0.68)
  // Reverse of the coffee tab faces down Hart Street.
  for (const [i, text] of ['EST. 1945', 'CAKES', 'COOKIES', 'PASTRIES'].entries())
    word(text, 0.407, 3.096 - i * 0.206, 0.222, 0.686, 0.111, cream, neon)
  panel(-2.74, 3.14, 0.29, 5.44, 0.182, bottle, 0.16)
  panel(-2.74, 1.065, 0.213, 2.06, 1.4, chrome, 0.078)
  panel(-2.74, 1.139, 0.222, 1.93, 1.25, 0x1a2735, 0, 9.375, 0x735651)
  panel(-2.74, 1.056, 0.31, 2.13, 0.056, cream, 0.181)
  panel(-2.74, 2.37, 0.488, 2.26, 0.246, pine, 0.356)
  panel(-2.74, 2.589, 0.497, 2.26, 0.036, jade)
  panel(-2.74, 1.49, 0.23, 1.68, 0.569, bottle)
  word("CIRCO'S", -2.74, 1.794, 0.24, 1.33, 0.182, cream, neon)
  word('EST. 1945', -2.74, 1.572, 0.24, 1.079, 0.112, gold, neon)
}

export function circo() {
  const m = new Batch(),
    e = storefront(m, 6798.01, 1384.29, Math.sin(0.666), -Math.cos(0.666))
  cladding(e, -4.14, 4.023)
  windows(e)
  entrance(e)
  marquee(e)
  // A 41 by 54 tile-unit edge runs back from the left jamb.
  const len = Math.hypot(41, 54)
  bakery(storefront(m, 6801.142, 1386.75, 54 / len, 41 / len))
  return m.pack()
}
