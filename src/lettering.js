// Original sign capitals. Dimensions in hundredths of cap height. The side
// bearings stay fixed across weights so overprinted colours register exactly.
const widths = {
  A: 80,
  B: 70,
  C: 79,
  D: 77,
  E: 62,
  F: 59,
  G: 82,
  H: 72,
  I: 16,
  J: 60,
  K: 73,
  L: 58,
  M: 91,
  N: 74,
  O: 84,
  P: 68,
  Q: 84,
  R: 71,
  S: 68,
  T: 70,
  U: 73,
  V: 78,
  W: 107,
  X: 76,
  Y: 76,
  Z: 68,
  0: 70,
  1: 42,
  2: 65,
  3: 66,
  4: 71,
  5: 66,
  6: 68,
  7: 65,
  8: 68,
  9: 68,
  ' ': 26,
  '.': 16,
  ':': 16,
  "'": 17,
  '&': 83,
  '!': 16,
  '/': 50,
  '-': 42,
}

// Pull overhanging terminals and diagonals into their neighbours' whitespace.
function kern(pair) {
  if (/^(A[TVWY]|[TVWY]A|L[TVWY])$/.test(pair)) return -10
  if (/^([TVWY][CGOQS.]|[CGOQS][TVWY]|[FP]A|A[CGOQ]|[OC]A)$/.test(pair)) return -5
  return 0
}

// Centred at x, with baseline y and depth d. A null width keeps the natural aspect.
export function lettering({ face }, word, x, y, d, width, h, color, weight = 1, kind = 9) {
  const letters = [...word.toUpperCase().trim()]
  for (const ch of letters) if (!(ch in widths)) throw new Error(`Missing sign glyph: ${ch}`)
  if (!letters.length) return
  const advances = letters.map(
    (ch, i) => widths[ch] + (i + 1 < letters.length ? 15 + kern(ch + letters[i + 1]) : 0),
  )
  const span = advances.reduce((a, b) => a + b)
  // Stacked blade signs allocate the same box to a narrow I and a wide W.
  const fit = width == null ? h / 100 : width / span
  const scale = letters.length === 1 ? Math.min(fit, h * 0.013) : fit
  let pen = x - (scale * span) / 2
  const thickness = Math.max(8, Math.min(20, 15 * weight))
  for (const [i, ch] of letters.entries()) {
    const point = (a, b) => [pen + a * scale, y + (b * h) / 100, d]
    glyph(ch, widths[ch], thickness, h, (a, b, c, e) =>
      face([point(...a), point(...b), point(...c), point(...e)], color, kind),
    )
    pen += scale * advances[i]
  }
}

function glyph(ch, w, t, h, quad) {
  const m = w / 2,
    s = t * 0.89,
    quarter = h >= 0.7 ? 5 : h >= 0.38 ? 4 : 3
  // The first and third edges follow the stroke for raised enamel returns.
  function bar(l, b, r, y) {
    if (y - b > r - l) quad([r, b], [r, y], [l, y], [l, b])
    else quad([l, b], [r, b], [r, y], [l, y])
  }
  // Flat-cut diagonal with independent widths at the foot and head.
  const leg = (x, y, X, Y, a = t, b = a) => quad([x + a, y], [X + b, Y], [X, Y], [x, y])
  const stem = () => bar(0, 0, t, 100)
  const right = () => bar(w - t, 0, w, 100)
  const cross = () => bar(t, 51 - s / 2, w - t, 51 + s / 2)

  // Sample the two contours together: neighbouring facets share a full
  // edge, not overlapping square caps. Spend more facets on large signs.
  function ribbon(steps, pair) {
    let [a, b] = pair(0)
    for (let i = 1; i <= steps; i++) {
      const [c, d] = pair(i / steps)
      quad(a, c, d, b)
      a = c
      b = d
    }
  }
  function arc(x, y, rx, ry, start = 0, end = 360) {
    const steps = Math.ceil(((end - start) / 90) * (ry < 35 ? quarter - 1 : quarter))
    ribbon(steps, (k) => {
      const angle = ((start + (end - start) * k) * Math.PI) / 180
      const a = Math.cos(angle),
        b = Math.sin(angle)
      return [
        [x + rx * a, y + ry * b],
        [x + (rx - t) * a, y + (ry - s) * b],
      ]
    })
  }
  function bowl(b, y, r) {
    const x = r - (y - b) * 0.53
    bar(t, y - s, x, y)
    bar(t, b, x, b + s)
    arc(x, (b + y) / 2, r - x, (y - b) / 2, -90, 90)
  }
  switch (ch) {
    case 'A':
      leg(0, 0, m - t / 2, 100, t * 1.05, t)
      leg(w - t * 1.05, 0, m - t / 2, 100, t * 1.05, t)
      bar(18, 24, w - 18, 24 + s)
      break
    case 'B':
      stem()
      bowl(50 - s / 2, 100, w - 4)
      bowl(0, 50 + s / 2, w)
      break
    case 'C':
      arc(m, 50, m, 50, 31, 329)
      break
    case 'D':
      stem()
      bowl(0, 100, w)
      break
    case 'E':
    case 'F':
      stem()
      bar(t, 100 - s, w, 100)
      bar(t, 52 - s / 2, w - 6, 52 + s / 2)
      if (ch === 'E') bar(t, 0, w, s)
      break
    case 'G':
      arc(m, 50, m, 50, 31, 360)
      bar(43, 50 - s, w, 50)
      break
    case 'H':
      stem()
      right()
      cross()
      break
    case 'I':
      bar(m - Math.min(8, t / 2), 0, m + Math.min(8, t / 2), 100)
      break
    case 'J':
    case 'U': {
      const r = ch === 'J' ? 30 : 36
      arc(m, r, m, r, 180, 360)
      bar(w - t, r, w, 100)
      if (ch === 'U') bar(0, r, t, 100)
      break
    }
    case 'K':
      stem()
      quad([t, 44 - t * 1.64], [w, 100], [w - 1.31 * t, 100], [t, 44])
      leg(w - 1.23 * t, 0, 30 - t * 0.22, 57, 1.23 * t)
      break
    case 'L':
      stem()
      bar(t, 0, w, s)
      break
    case 'M':
      stem()
      right()
      leg(m - t / 2, 15, 0, 100, t, t * 1.18)
      leg(m - t / 2, 15, w - t * 1.18, 100, t, t * 1.18)
      break
    case 'N':
      stem()
      right()
      leg(w - 1.16 * t, 0, 0, 100, 1.16 * t)
      break
    case 'O':
    case 'Q':
    case '0':
      arc(m, 50, m, 50)
      if (ch === 'Q') leg(w - 1.24 * t, 0, 52 - t * 0.56, 32, 1.24 * t)
      break
    case 'P':
    case 'R':
      stem()
      bowl(39, 100, w - 1)
      if (ch === 'R') leg(w - 1.18 * t, 0, 30, 43, 1.18 * t)
      break
    case 'S': {
      // Each half sweeps from a flared terminal into the diagonal waist.
      for (const side of [1, -1]) {
        const p = (x, y) => [m + side * (x - m), 50 + side * (y - 50)]
        ribbon(quarter * 2, (k) => {
          const a = Math.cos(Math.PI * k),
            b = Math.sin(Math.PI * k)
          return [p(m + 33 * a, 72 + 28 * b), p(m + (33 - t) * a, 72 + (28 - s) * b)]
        })
        ribbon(quarter, (k) => {
          const u = 1 - k
          return [
            p(1 + 33 * k * k, 72 * u * u + 2 * k * u * (55 - s / 2) + k * k * (50 - s / 2)),
            p(1 + t + (33 - t) * k * k, 72 * u * u + 2 * k * u * (55 + s / 2) + k * k * (50 + s / 2)),
          ]
        })
      }
      break
    }
    case 'T':
      bar(0, 100 - s, w, 100)
      bar(m - t / 2, 0, m + t / 2, 100 - s)
      break
    case 'V':
      leg(m - t / 2, 0, 0, 100)
      leg(m - t / 2, 0, w - t, 100)
      break
    case 'W':
      for (const x of [0, m - t / 2]) {
        const a = (w - t) / 4
        leg(x + a, 0, x, 100)
        leg(x + a, 0, x + 2 * a, 100)
      }
      break
    case 'X':
      leg(0, 0, w - 1.19 * t, 100, 1.19 * t)
      leg(w - 1.19 * t, 0, 0, 100, 1.19 * t)
      break
    case 'Y':
      bar(m - t / 2, 0, m + t / 2, 41)
      leg(m - t / 2, 40, 0, 100, t, 1.16 * t)
      leg(m - t / 2, 40, w - 1.16 * t, 100, t, 1.16 * t)
      break
    case 'Z':
    case '7':
      bar(0, 100 - s, w, 100)
      if (ch === 'Z') bar(0, 0, w, s)
      leg(ch === 'Z' ? 0 : 9, ch === 'Z' ? s : 0, w - 1.2 * t, 100 - s, 1.2 * t)
      break
    case '1':
      bar(w - t, 0, w, 100)
      quad([0, 82 - s], [w - t, 100 - s], [w - t, 100], [0, 82])
      break
    case '2':
      arc(m, 69, m, 31, -45, 180)
      quad(
        [0, s],
        [1.35 * t, s],
        [m + m * Math.SQRT1_2, 69 - 31 * Math.SQRT1_2],
        [m + (m - t) * Math.SQRT1_2, 69 - (31 - s) * Math.SQRT1_2],
      )
      bar(0, 0, w, s)
      break
    case '3':
      arc(m, 75 - s / 4, m - 2, 25 + s / 4, -90, 163)
      arc(m, 25 + s / 4, m, 25 + s / 4, -163, 90)
      bar(23, 50 - s / 2, m, 50 + s / 2)
      break
    case '4':
      bar(43, 0, 43 + t, 100)
      bar(0, 23, w, 23 + s)
      leg(0, 23 + s, 43, 100, t * 1.2, t)
      break
    case '5':
      bar(4, 100 - s, w - 2, 100)
      bar(4, 48, 4 + t, 100 - s)
      arc(m, 32, m, 32, -160, 146)
      break
    case '6':
    case '9':
      if (ch === '6') {
        arc(m, 33, m, 33)
        arc(m, 58, m, 42, 18, 180)
        bar(0, 33, t, 58)
      } else {
        arc(m, 67, m, 33)
        arc(m, 42, m, 42, 198, 360)
        bar(w - t, 42, w, 67)
      }
      break
    case '8':
      arc(m, 73, m - 3, 27)
      arc(m, 28, m, 28)
      break
    case '&':
      arc(34, 76, 25, 24, -43, 224)
      arc(29, 28, 29, 28, 87, 311)
      leg(w - 1.33 * t, 0, 13, 62, 1.33 * t)
      leg(34, 7, 63, 49, t)
      break
    case "'":
      leg(0, 71, 3, 100, 10, 14)
      break
    case '/':
      leg(0, 0, w - t, 100)
      break
    case '-':
      bar(0, 43, w, 43 + s)
      break
    case ':':
    case '.':
    case '!':
      bar(0, 0, w, 16)
      if (ch === ':') bar(0, 54, w, 70)
      if (ch === '!') leg(3, 27, 0, 100, 10, w)
      break
  }
}
