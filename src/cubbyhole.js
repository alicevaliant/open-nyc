import { TILE } from './geo.js'
import { lettering } from './lettering.js'
import { storefront } from './shop-kit.js'

const green = 0x155747,
  pine = 0x103830,
  jade = 0x29775d,
  cream = 0xffefd0,
  brass = 0xe4ac60,
  iron = 0x272228,
  chalk = 0xece6d8,
  lamp = 9,
  glass = 9.25,
  rainbow = [0xf03a44, 0xff8739, 0xffcf43, 0x46bd76, 0x3689e2, 0xaf60c6]

// Painted behind the pane: irregular four-petalled flowers edged in ink.
function flowers({ face, disc }, x, width, count) {
  const colors = [0x55aaff, 0xe13545, 0xff91b2, 0xfbaa73, 0xa09be5]
  for (let i = 0; i < count; i++) {
    const a = x + ((i - (count - 1) / 2) * (width - 0.33)) / (count - 1),
      y = 1.17 + 0.072 * Math.cos(i * 2.8)
    // Stagger the paint slightly where the outer petals meet.
    const depth = 0.066 + (i % 2) * 0.004
    for (let j = 0; j < 4; j++) {
      const t = (j * Math.PI) / 2 + 0.54 + 0.28 * Math.sin(3.6 * i),
        u = Math.cos(t),
        v = Math.sin(t)
      for (const [r, d, c] of [
        [0.171, depth, iron],
        [0.153, depth + 0.007, colors[i % 5]],
      ]) {
        const p = (s, q) => [a + r * (u * s - v * q), y + r * (u * q + v * s), d]
        face([p(0, 0), p(0.65, 0.39), p(1, 0.2), p(1, -0.2)], c)
        face([p(0, 0), p(1, -0.2), p(0.65, -0.39), p(0.34, -0.25)], c)
      }
    }
    for (const side of [-1, 1])
      face(
        [
          [a, y - 0.109, 0.061],
          [a + side * 0.074, y - 0.132, 0.061],
          [a + side * 0.093, y - 0.213, 0.061],
          [a + side * 0.052, y - 0.191, 0.061],
        ],
        side === 1 ? 0x78c6a4 : 0x30938c,
      )
    disc(a, y, 0.086, 0.048, 0xffbd39)
  }
}

function windowBay(wall, x, width, count) {
  const { panel, stroke } = wall
  panel(x, 0.68, 0.046, width, 2.31, 0x281723, 0, glass, 0x82432e)
  // The slats stop short of the hanging decorations and points of light.
  for (let i = 0; i < 6; i++) panel(x, 2.54 + i * 0.068, 0.113, width, 0.055, pine)
  for (let i = 0; i < count * 3; i++) {
    const a = x + ((i + 0.5) / (count * 3) - 0.5) * width,
      y = 2.38 + 0.089 * Math.sin(3.81 * i)
    panel(a, y, 0.053, 0.068, 2.56 - y, [0x884533, 0x943649, 0xab7034, 0x335b42][i % 4])
    panel(a + 0.019, y - 0.036, 0.06, 0.025, 0.026, i % 2 ? 0xffac53 : cream, 0, lamp)
  }
  flowers(wall, x, width, count)
  panel(x, 0, 0.178, width, 0.68, green, 0.15)
  panel(x, 0.143, 0.19, width - 0.12, 0.42, pine)
  panel(x, 0.161, 0.196, width - 0.16, 0.382, 0x1b5e49)
  panel(x, 0.628, 0.233, width + 0.04, 0.08, jade, 0.206)
  for (const side of [-1, 1]) {
    panel(x + (side * width) / 2, 0, 0.201, 0.078, 3, green, 0.18)
    stroke(
      x + side * width * 0.33 - 0.085,
      1.48,
      x + side * width * 0.33 + 0.085,
      1.7,
      0.063,
      0.017,
      0xa48275,
    )
  }
}

function flags({ stroke, face }, start, width, count) {
  const height = (t) => 2.96 - 0.23 * Math.sin(t * Math.PI)
  for (let i = 0; i < count; i++) {
    const t = i / count,
      u = (i + 1) / count
    stroke(start + width * t, height(t), start + width * u, height(u), 0.253, 0.01, chalk)
    function point(k, drop) {
      const r = 0.18 + k * 0.11
      return [
        start + width * (t + r / count) + drop * 0.15,
        height(t) * (1 - r) + height(u) * r - drop,
        0.256 + drop * 0.18,
      ]
    }
    for (let j = 0; j < 6; j++)
      face([point(j, 0), point(j + 1, 0), point(j + 1, 0.155), point(j, 0.155)], rainbow[j])
  }
}

// Purple tubing spells CUBBY above HOLE around an open centre on West 4th.
function neon({ face, panel, word }) {
  for (const [text, row] of [
    ['CUBBY', 1],
    ['HOLE', -1],
  ]) {
    for (let i = 0; i < text.length; i++) {
      const angle = (i - (text.length - 1) / 2) * (row === 1 ? 0.56 : 0.67),
        u = Math.sin(angle),
        v = Math.cos(angle)
      const rotate = (points, c, k) =>
        face(
          points.map(([a, y, d]) => [
            -0.934 + a * v + u * (0.226 + row * y),
            1.98 - row * a * u + v * (row * 0.226 + y),
            d,
          ]),
          c,
          k,
        )
      lettering({ face: rotate }, text[i], 0, -0.066, 0.115, 0.097, 0.132, 0xe0a5ff, 1.3, lamp)
    }
  }
  panel(-3.35, 1.78, 0.097, 0.79, 0.368, iron)
  for (const h of [1.8, 2.12]) panel(-3.35, h, 0.105, 0.75, 0.014, 0x559bff, 0, lamp)
  for (const x of [-3.72, -2.98]) panel(x, 1.8, 0.105, 0.014, 0.32, 0x559bff, 0, lamp)
  for (const [i, letter] of [...'OPEN'].entries())
    word(letter, -3.59 + i * 0.162, 1.864, 0.115, 0.137, 0.194, rainbow[i], lamp)
}

function awning({ panel, face, word }) {
  panel(2.62, 3.284, 0.341, 4.59, 0.084, 0x50534b, 0.174)
  const left = 0.446,
    span = 4.43,
    d = 1.35
  for (let i = 0; i < 22; i++) {
    const a = left + (i * span) / 22,
      b = a + span / 22,
      c = i % 2 ? 0x21715e : 0x236c58
    face(
      [
        [a, 2.97, d],
        [b, 2.97, d],
        [b, 3.3, 0.3],
        [a, 3.3, 0.3],
      ],
      c,
    )
    const lip = (j) => [a + (j * (b - a)) / 4, 2.738 - 0.052 * Math.sin((Math.PI * j) / 4), d]
    for (let j = 0; j < 4; j++) {
      const p = lip(j),
        q = lip(j + 1)
      face([p, q, [q[0], 2.97, d], [p[0], 2.97, d]], green)
      face([p, q, [q[0], q[1] + 0.013, d + 0.005], [p[0], p[1] + 0.013, d + 0.005]], 0x50997b)
    }
  }
  const paint = [0xff9492, 0xffbb75, 0xffdf83, 0x85dee9, 0x79d389]
  for (const [i, ch] of [...'CUBBYHOLE'].entries())
    word(ch, 2.66 + (i - 4) * 0.17, 2.762, d + 0.009, 0.152, 0.18, paint[Math.min(i, 8 - i)], lamp)
}

function entrance({ panel, word }) {
  panel(1.217, 0, 0.047, 1.48, 2.95, iron)
  panel(1.217, 0, 0.367, 1.465, 0.104, 0xb8ad9f, 0.36)
  panel(1.086, 0.105, 0.094, 1.004, 2.105, green, 0.042)
  for (const x of [0.88, 1.292]) {
    panel(x, 0.292, 0.108, 0.364, 0.633, pine)
    panel(x, 0.319, 0.117, 0.313, 0.578, 0x18604b)
  }
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) {
      const x = 0.812 + i * 0.27,
        y = 1.088 + j * 0.338
      panel(x, y, 0.107, 0.242, 0.31, 0x462225, 0, glass, 0x916143)
      if (i + j === 3) continue
      panel(x, y + 0.031, 0.118, 0.187, 0.234, (i + j) % 2 ? 0x9dabb7 : chalk)
      panel(x, y + 0.155, 0.126, 0.153, 0.072, [0x936376, 0x31707c, 0x385378][i])
      for (const r of [0, 1, 2]) panel(x, y + 0.064 + r * 0.023, 0.126, 0.115, 0.009, iron)
    }
  word('281', 1.084, 1.92, 0.12, 0.196, 0.086, cream)
  panel(1.54, 0.88, 0.146, 0.05, 0.44, brass, 0.055)
  panel(1.54, 1, 0.212, 0.033, 0.202, brass, 0.074)
  panel(1.767, 0.25, 0.069, 0.236, 1.934, 0x3d3833, 0, glass)
  for (const h of [0.92, 1.38, 1.84]) panel(1.767, h, 0.092, 0.18, 0.371, chalk)
  // Louvered air conditioner above the green nine-light door.
  panel(1.213, 2.345, 0.28, 0.856, 0.45, 0xb5aca2, 0.239)
  panel(1.213, 2.394, 0.291, 0.738, 0.35, iron)
  for (let j = 0; j < 9; j++) panel(1.213, 2.421 + j * 0.035, 0.303, 0.726, 0.016, 0x675f59)
}

// Three rows of white hooded sash below the bracketed cornice. The pale
// attic is relief only: keep the map roof at world elevation 16 m.
function elevation({ panel, face }, left, right, bays, attic, brick) {
  const width = right - left,
    center = (left + right) / 2
  panel(center, -0.08, 0.019, width, 13.86, brick, 0.032)
  panel(center, 13.78, 0.024, width, 2.858, 0xc7c6c1, 0.035)
  for (let i = 0; i < 3; i++)
    for (const [j, x] of bays.entries()) {
      const y = 4.14 + 3.13 * i,
        h = 2.13 - i * 0.16
      panel(x, y, 0.079, 1.04, h, chalk, 0.067)
      panel(
        x,
        y + 0.076,
        0.089,
        0.89,
        h - 0.14,
        0x253447,
        0,
        (j + 2 * i) % 5 ? 9.375 : glass,
        (j + 2 * i) % 5 ? 0x606d7a : 0xb48147,
      )
      panel(x, y + h / 2, 0.102, 0.926, 0.048, chalk)
      panel(x, y - 0.09, 0.168, 1.18, 0.116, chalk, 0.155)
      panel(x, y + h - 0.016, 0.12, 1.244, 0.142, 0xd4ccb9, 0.11)
      panel(x, y + h + 0.119, 0.209, 1.381, 0.088, chalk, 0.192)
    }
  panel(center, 13.28, 0.21, width, 0.127, chalk, 0.204)
  for (let x = left + 0.25; x < right - 0.15; x += 0.57)
    panel(x, 13.39, 0.378, 0.163, 0.3, 0xe3dac9, 0.37)
  panel(center, 13.68, 0.504, width, 0.19, chalk, 0.5)
  for (const x of attic) {
    panel(x, 14.02, 0.211, 1.26, 1.923, chalk, 0.195)
    panel(x, 14.08, 0.224, 0.919, 1.61, 0x35485b, 0, 9.375)
    panel(x, 14.86, 0.242, 0.943, 0.051, chalk)
    face(
      [
        [x - 0.73, 15.91, 0.256],
        [x + 0.73, 15.91, 0.256],
        [x + 0.02, 16.26, 0.256],
        [x - 0.02, 16.26, 0.256],
      ],
      chalk,
    )
  }
}

function fireEscape({ panel, stroke, face }) {
  const red = 0x8a372c
  for (let i = 0; i < 4; i++) {
    const y = 3.86 + i * 3.13 + (i === 3 ? 0.67 : 0)
    panel(-6.94, y, 1.081, 3.985, 0.098, red, 1.076)
    panel(-6.94, y + 0.968, 1.08, 3.985, 0.047, red, 0.051)
    for (let j = 0; j <= 20; j++) panel(-8.92 + j * 0.198, y + 0.071, 1.065, 0.028, 0.915, red)
    for (const x of [-8.92, -4.96]) {
      panel(x, y + 0.95, 1.066, 0.041, 0.048, red, 1.044)
      for (let j = 0; j < 6; j++) {
        const d = 0.154 + j * 0.18
        face(
          [
            [x, y + 0.082, d],
            [x, y + 0.082, d + 0.03],
            [x, y + 0.95, d + 0.03],
            [x, y + 0.95, d],
          ],
          red,
        )
      }
    }
    if (i === 3) continue
    const rise = i === 2 ? 3.8 : 3.13
    for (const d of [0.4, 0.895]) stroke(-8.51, y + 0.074, -6.084, y + rise, d, 0.061, red)
    for (let j = 1; j < 14; j++)
      panel(-8.51 + (2.426 * j) / 14, y + (rise * j) / 14, 0.897, 0.178, 0.038, red, 0.51)
  }
}

export function cubbyhole(m) {
  // 14/4824/6158, BIN 1011062. Both street walls meet at (22,2371).
  // Positive right along W 12th, negative back up W 4th, from that corner.
  const s = TILE / 4096,
    x = 22 * s,
    z = (2371 - 8192) * s,
    len = Math.hypot(15, 2),
    front = storefront(m, x, z, 2 / len, 15 / len),
    side = storefront(m, x, z, -1, 0)
  elevation(front, -0.032, len * s, [1.226, 3.36, 5.622], [1.65, 5.27], 0xb65840)
  elevation(side, -28 * s, 0.024, [-11.22, -8.49, -5.91, -3.43, -1.04], [-5.91, -1.04], 0xa9513e)
  fireEscape(side)
  // Painted plinth, pipe and projecting vent beyond the West 4th windows.
  side.panel(-9.19, -0.07, 0.036, 6.941, 4.049, 0x893c36, 0.029)
  side.panel(-5.984, -0.06, 0.138, 0.112, 4.014, 0x73342d, 0.12)
  for (const h of [0.39, 2.354, 3.48]) side.panel(-5.984, h, 0.161, 0.149, 0.049, 0x542824, 0.127)
  side.panel(-11.341, 2.541, 0.42, 0.85, 0.47, 0xb1aa9c, 0.398)
  for (let i = 0; i < 7; i++) side.panel(-11.341, 2.602 + i * 0.049, 0.427, 0.732, 0.023, 0x656160)

  // Separate residential entrance on the right, beyond the brick pier.
  const { panel } = front
  panel(5.746, 0, 0.049, 1.27, 3.209, iron, 0.037)
  for (const a of [5.498, 5.992]) panel(a, 0.18, 0.062, 0.42, 2.307, 0x2c2928, 0, 9.375)
  panel(5.744, 2.708, 0.063, 1.114, 0.378, 0x4a4038, 0, 9.375)
  for (let i = -3; i <= 3; i++) panel(5.744 + i * 0.136, 2.707, 0.075, 0.016, 0.38, 0x967a52)
  panel(5.744, 2.883, 0.08, 1.12, 0.016, 0x967a52)
  panel(5.67, 1.009, 0.121, 0.032, 0.268, brass, 0.06)
  panel(5.89, 3.219, 0.106, 1.881, 0.729, 0xc3ac92, 0.094)
  panel(5.744, 0, 0.301, 1.369, 0.094, 0xb7ab9c, 0.294)

  panel(2.481, 4.006, 0.271, 5.324, 0.068, 0xc8c4b8, 0.265)
  panel(2.43, 2.969, 0.214, 5.304, 1.042, green, 0.213)
  for (const [a, width] of [
    [0.124, 0.737],
    [2.084, 0.29],
    [4.235, 0.211],
  ])
    panel(a, -0.066, 0.229, width, 3.039, green, 0.226)
  side.panel(-2.755, 2.972, 0.206, 5.938, 1.04, pine, 0.204)
  for (const [a, width] of [
    [-0.132, 0.669],
    [-1.724, 0.333],
    [-5.361, 0.7],
  ])
    side.panel(a, -0.067, 0.214, width, 3.04, pine, 0.212)
  windowBay(front, 3.178, 1.921, 7)
  windowBay(side, -3.451, 3.155, 10)
  windowBay(side, -1.008, 1.18, 4)
  entrance(front)
  awning(front)
  flags(front, 2.132, 2.083, 8)
  flags(side, -5.052, 4.775, 14)
  neon(side)
}
