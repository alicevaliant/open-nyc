import { storefront } from './shop-kit.js'
import { Batch } from './tiles.js'

const iron = 0x322937,
  cream = 0xfff6d4,
  steel = 0xbabcb0,
  leaf = 0x1c5d36,
  red = 0xd31d37,
  wash = 0.25,
  lamp = 9

// Fruit cutouts in the green band of the box awning. The cherries hang in
// pairs; the little bunches of grapes taper down towards the red hem.
function mural({ face, stroke, disc }, x, d, motif) {
  function berry(a, h, r, c) {
    disc(a, h, d, r, c, wash)
    stroke(a - r * 0.52, h + r * 0.33, a - r * 0.29, h + r * 0.57, d + 0.007, r * 0.22, cream, wash)
  }
  if (motif === 'grapes') {
    for (let row = 0; row < 3; row++)
      for (let j = 0; j < 3 - row; j++) {
        berry(x + (j - 1 + row * 0.5) * 0.234, 3.57 - row * 0.159, 0.113, j % 2 ? 0x673064 : 0x43214d)
      }
    stroke(x, 3.675, x + 0.13, 3.84, d, 0.038, leaf, wash)
  } else if (motif === 'orange') {
    berry(x, 3.445, 0.295, 0xf57711)
    stroke(x, 3.72, x + 0.05, 3.81, d + 0.012, 0.04, leaf, wash)
  } else {
    for (const s of [-1, 1]) {
      berry(x + s * 0.217, 3.38, 0.205, s < 0 ? 0xb71c3d : 0xf54428)
      stroke(x + s * 0.217, 3.55, x + 0.04, 3.83, d + 0.012, 0.03, leaf, wash)
    }
  }
  for (const s of [-1, 1])
    face(
      [
        [x + 0.09, 3.79, d + 0.02],
        [x + 0.29 * s, 3.708, d + 0.02],
        [x + 0.47 * s, 3.81, d + 0.02],
        [x + 0.3 * s, 3.875, d + 0.02],
      ],
      s === 1 ? leaf : 0x47833f,
      wash,
    )
}

function valance(e, left, right, d, n) {
  const { panel, face } = e
  const width = right - left,
    mid = (right + left) / 2
  panel(mid, 3.1, d, width, 0.84, 0x9db843, 0, wash, 0xdce873)
  panel(mid, 2.44, d, width, 0.66, 0xa10f2e, 0, wash, red)
  panel(mid, 2.455, d + 0.008, width, 0.025, cream, 0, wash)
  const step = width / n
  for (let i = 0; i < n; i++) {
    const a = left + i * step
    face(
      [
        [a, 2.44, d],
        [a + 0.24 * step, 2.376, d],
        [a + 0.76 * step, 2.376, d],
        [a + step, 2.44, d],
      ],
      0xb41832,
      wash,
    )
  }
}

function awning(front, side) {
  const { panel, word } = front
  // Continuous fascia across the slight bend between the two tile walls.
  panel(0.5, 2.5, 1.41, 13.56, 1.44, 0x6a2831, 1.78)
  panel(6.8, 2.5, -0.37, 0.992, 1.44, 0x6a2831, 2.63)
  panel(6.8, 2.5, -3, 0.992, 1.44, 0x6a2831)
  valance(front, -6.28, 7.3, 1.42, 48)
  valance(side, -1.42, 3, 1, 16)
  for (const s of [-1, 1]) {
    mural(front, 3.08 * s, 1.435, 'cherries')
    mural(front, 4.34 * s, 1.435, 'grapes')
    mural(front, 5.6 * s, 1.435, 'orange')
  }
  mural(front, 6.76, 1.435, 'grapes')
  word('FOOD MARKET', 0, 3.285, 1.44, 4.24, 0.376, 0x15432a, wash)
  word('VALENTINO', 0.027, 2.549, 1.436, 4.69, 0.428, 0x690a22)
  word('VALENTINO', 0, 2.583, 1.454, 4.69, 0.428, cream, lamp)
  word('DELI   ITALIAN SPECIALTIES', -4.31, 2.707, 1.44, 3.52, 0.15, cream, lamp)
  word('FRESH FRUIT & VEGETABLES', 4.82, 2.7, 1.44, 4.08, 0.16, cream, lamp)
  side.word('VALENTINO', 0.79, 2.59, 1.02, 3.6, 0.39, cream, lamp)
  mural(side, -0.72, 1.015, 'grapes')
  mural(side, 0.28, 1.015, 'orange')
  mural(side, 1.3, 1.015, 'cherries')
  mural(side, 2.3, 1.015, 'orange')
  for (const x of [-5, -2.5, 0, 2.5, 5]) {
    panel(x, 2.417, 0.96, 1.74, 0.095, iron, 0.22)
    panel(x, 2.397, 0.925, 1.64, 0.036, cream, 0.15, lamp)
  }
}

function entrance({ panel, word, disc }) {
  panel(0, 0, 0.1, 12.56, 2.53, iron, 0.46)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = s * (1.975 + 1.2 * i)
      panel(x, 0.6, 0.111, 1.15, 1.78, 0x233b4e, 0, 9.375, 0xae634d)
      panel(x, 2.12, 0.158, 1.19, 0.063, steel, 0.058)
      panel(x, 2.198, 0.162, 0.84, 0.09, 0xffcc89, 0.065, lamp)
      panel(x, 2.074, 0.129, 1.15, 0.041, [leaf, cream, red][i % 3])
    }
    panel(6.2 * s, 0, 0.24, 0.16, 2.5, steel, 0.15)
    panel(1.28 * s, 0, 0.254, 0.14, 2.5, steel, 0.166)
    panel(0.588 * s, 0, 0.175, 1.156, 2.14, steel, 0.08)
    panel(0.588 * s, 0.226, 0.185, 1.04, 1.846, 0x305264, 0, 9.25, 0xb76943)
    panel(0.588 * s, 0.9, 0.195, 1.086, 0.1, red)
    for (const h of [0.82, 1.42]) panel(0.152 * s, h, 0.315, 0.053, 0.049, steel, 0.142)
    panel(0.152 * s, 0.82, 0.33, 0.044, 0.65, steel, 0.046)
  }
  word('66-64', 0, 2.197, 0.12, 0.91, 0.195, cream, lamp)
  panel(-0.6, 1.33, 0.2, 0.723, 0.358, iron)
  word('OPEN', -0.6, 1.421, 0.212, 0.58, 0.182, 0xff4a32, lamp)
  disc(0.6, 1.497, 0.199, 0.152, cream)
  disc(0.6, 1.497, 0.208, 0.128, leaf)
  word('IN', 0.6, 1.45, 0.22, 0.166, 0.098, cream)
}

function madison({ panel, word, disc }) {
  panel(1.45, 0, 0.23, 3.1, 2.5, iron, 0.27)
  for (const x of [0.7, 2.2]) {
    panel(x, 0.425, 0.24, 1.36, 1.85, 0x644136, 0, 9.25, 0xfaac63)
    panel(x, 0.334, 0.308, 1.41, 0.095, steel, 0.09)
    panel(x, 2.424, 0.773, 1, 0.086, iron, 0.176)
    panel(x, 2.405, 0.75, 0.92, 0.025, cream, 0.129, lamp)
  }
  for (const x of [0, 1.45, 2.93]) panel(x, 0, 0.3, 0.113, 2.5, steel, 0.094)
  panel(2.2, 0.89, 0.257, 0.91, 1.16, leaf, 0.025)
  disc(2.2, 1.662, 0.27, 0.28, cream, wash)
  disc(2.2, 1.662, 0.278, 0.24, red, wash)
  word('DELI', 2.2, 1.603, 0.29, 0.38, 0.116, cream, lamp)
  word('CHEESE', 2.2, 1.057, 0.27, 0.751, 0.15, cream, wash)
}

// The fruit sits in a tilted bed, with the lower half hidden by the tray.
function fruit({ face }, x, h, d, color, tall) {
  const rim = [],
    cap = []
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3,
      c = Math.cos(a),
      s = Math.sin(a)
    rim.push([x + 0.094 * c, h - 0.0475 * s, d + 0.095 * s])
    cap.push([x + 0.047 * c, h + tall - 0.021 * s, d + 0.042 * s])
  }
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6
    face([rim[i], rim[j], cap[j], cap[i]], color, wash, 0.88 + 0.18 * Math.sin(i))
  }
  for (const i of [0, 3]) face([cap[i], cap[i + 1], cap[i + 2], cap[(i + 3) % 6]], color, wash, 1.14)
}

const produce = [
  [0x99c233, 0xc4d742, '1.49'],
  [0xfcbe12, 0xffe549, '1.99'],
  [0xfa3337, 0xca1533, '2.49'],
  [0x6d264d, 0x9a3359, '2.99'],
  [0xff8721, 0xff5a0e, '1.49'],
  [0x549437, 0x76bb49, '1.99'],
  [0xff9352, 0xf84e39, '2.49'],
  [0xeca01c, 0xffc333, '1.99'],
]
function stand(e, x, i) {
  const { panel, face, word } = e
  const [dark, light, price] = produce[i]
  const wood = 0xad633a
  panel(x, 0, 0.92, 1.18, 0.72, 0x5c2e25, 0.64)
  for (let j = 0; j < 4; j++) panel(x, 0.055 + j * 0.164, 0.926, 1.17, 0.143, j % 2 ? wood : 0xc07a47)
  for (const s of [-1, 1]) panel(x + s * 0.529, 0.03, 0.95, 0.071, 0.689, 0xe3a05d, 0.035)
  const l = x - 0.587,
    r = x + 0.587
  face(
    [
      [l, 0.72, 0.92],
      [r, 0.72, 0.92],
      [r, 0.99, 0.38],
      [l, 0.99, 0.38],
    ],
    dark,
    wash,
    0.59,
  )
  for (const a of [l, r])
    face(
      [
        [a, 0.685, 0.38],
        [a, 0.685, 0.92],
        [a, 0.756, 0.92],
        [a, 1.026, 0.38],
      ],
      wood,
    )
  panel(x, 0.7, 0.38, 1.17, 0.344, wood, 0.046)
  for (let row = 0; row < 2; row++)
    for (let j = 0; j < 6; j++) {
      const d = 0.78 - 0.25 * row + 0.014 * Math.sin(4 * i + j)
      fruit(
        e,
        x + (j - 2.5) * 0.192,
        1.18 - 0.5 * d,
        d,
        (j + i + row) % 3 ? dark : light,
        0.089 + 0.033 * Math.sin(i + j * 3 + row),
      )
    }
  panel(x, 0.669, 0.98, 1.19, 0.117, leaf, 0.07)
  panel(x, 0.503, 1, 0.466, 0.24, cream, 0.08, wash)
  word(price, x, 0.559, 1.013, 0.398, 0.126, red, wash)
}

// The fitted grocery sign sits on the left tile wall. The storefront spans
// both lots from Jantar Deli to Madison St; take the chord of the two walls
// (the shared corner recedes 0.325 m), then return 3 m along Madison.
export function valentino() {
  const m = new Batch(),
    angle = 1.203627,
    u = Math.sin(angle),
    v = -Math.cos(angle)
  const front = storefront(m, 8994.41625, 783.44155, u, v)
  const side = storefront(m, 8992.1533, 777.5578, v, -u)
  entrance(front)
  awning(front, side)
  madison(side)
  for (let i = 0; i < 8; i++) {
    const x = 1.2 * (i - 3.5) + Math.sign(i - 3.5) * 1.375
    stand(front, x, i)
  }
  return m.pack()
}
