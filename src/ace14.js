import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'
import { storefront } from './shop-kit.js'

// The southeast stair belongs to L01, with access to A31 in the same complex.
// Local +x runs downtown, +z faces Eighth Avenue. See surveys/ace14.json.
const c = Math.cos(0.500366),
  s = Math.sin(0.500366)
export const stairMouth = { x: 128.854, z: -2849.954 }
const x = stairMouth.x - 5.58 * c - 0.12 * s,
  z = stairMouth.z - 5.58 * s + 0.12 * c
export const entrance = { x: x - 0.14 * c, z: z - 0.14 * s, station: 'A31' }
const iron = 0x165147,
  rim = 0x357367,
  dark = 0x0f3936
const enamel = 0x101419,
  white = 0xfffcf4

function signs(m) {
  const end = storefront(m, x, z, -c, -s)
  end.panel(0, 0.27, 0.134, 1.76, 0.9, dark, 0.1)
  end.panel(0, 0.31, 0.142, 1.65, 0.81, enamel, 0.01)
  end.panel(0, 1.075, 0.146, 1.61, 0.008, white)
  // Mixed-case Street: x-height e bowls and an open r shoulder.
  end.word('14 S', -0.565, 0.856, 0.148, 0.39, 0.152, white)
  const bar = (a, h, w, t) => end.panel(a, h, 0.148, w, t, white)
  for (const a of [-0.32, 0.067, 0.306, 0.511]) {
    bar(a, 0.867, 0.023, 0.13)
    bar(a + 0.004, 0.947, 0.062, 0.019)
    bar(a + 0.015, 0.856, 0.044, 0.022)
  }
  bar(-0.254, 0.856, 0.023, 0.111)
  end.stroke(-0.254, 0.933, -0.217, 0.957, 0.148, 0.022, white)
  for (const a of [-0.15, -0.029]) {
    end.word('C', a, 0.856, 0.148, 0.105, 0.111, white)
    bar(a + 0.005, 0.903, 0.094, 0.017)
    bar(a + 0.039, 0.914, 0.024, 0.03)
  }
  end.word('S', 0.205, 0.856, 0.148, 0.11, 0.152, white)
  for (const a of [0.41, 0.646]) end.word('O', a, 0.856, 0.148, 0.101, 0.111, white)
  bar(0.451, 0.856, 0.022, 0.106)
  bar(0.57, 0.856, 0.022, 0.111)
  bar(0.57, 0.982, 0.022, 0.026)
  bar(0.72, 0.856, 0.021, 0.111)
  bar(0.786, 0.856, 0.021, 0.095)
  end.stroke(0.72, 0.94, 0.757, 0.959, 0.148, 0.02, white)
  end.stroke(0.757, 0.959, 0.786, 0.945, 0.148, 0.02, white)
  for (const [i, letter] of [...'ACEL'].entries()) {
    const a = (i - 1.5) * 0.39
    end.disc(a, 0.59, 0.149, 0.175, i === 3 ? 0x959a9b : 0x0962b4)
    end.word(letter, a, 0.49, 0.156, 0.15, 0.2, white)
  }
  // The long panel faces the street, between the two lamps.
  const side = storefront(m, x + c * 2.8, z + s * 2.8, s, -c)
  side.panel(0, 0.63, 1.004, 1.69, 0.43, dark, 0.045)
  side.panel(0, 0.66, 1.011, 1.64, 0.37, enamel)
  side.word('SUBWAY', 0, 0.74, 1.017, 1.17, 0.213, white)
}

// Cast collar, warm opal glass, equatorial band, green cap. Only the lower
// hemisphere uses the city's luminous material at night.
function globe({ face }, a, d) {
  let previous
  for (const [h, r, color, kind] of [
    [1.17, 0.062],
    [2.12, 0.062, iron],
    [2.15, 0.078, rim],
    [2.25, 0.111, iron],
    [2.28, 0.114, rim],
    [2.32, 0.08, dark],
    [2.37, 0.094, iron],
    [2.399, 0.13, 0xd9c697, 9],
    [2.46, 0.176, 0xffe8b6, 9],
    [2.54, 0.194, 0xfff3ce, 9],
    [2.549, 0.207, dark],
    [2.572, 0.207, rim],
    [2.582, 0.192, dark],
    [2.653, 0.169, 0x178550],
    [2.72, 0.109, 0x21975b],
    [2.75, 0.035, 0x46aa71],
  ]) {
    const ring = Array.from({ length: 12 }, (_, i) => {
      const t = (i * Math.PI) / 6
      return [a + r * Math.cos(t), h, d + r * Math.sin(t)]
    })
    if (previous)
      for (let i = 0; i < 12; i++) {
        const j = (i + 1) % 12
        face(
          [previous[i], ring[i], ring[j], previous[j]],
          color,
          kind,
          0.92 - 0.19 * Math.cos((i * Math.PI) / 6),
        )
      }
    previous = ring
  }
  for (let i = 1; i < 11; i++) face([previous[0], previous[i], previous[i + 1]], 0x46aa71)
}

function railing(f, a) {
  const { box, face } = f
  const beam = (y, h, w, color) => box(a - w, y, -5.6, a + w, h, 0.09, color)
  beam(-0.014, 0.172, 0.123, 0x464744)
  beam(0.172, 0.342, 0.086, iron)
  beam(0.34, 0.368, 0.094, rim)
  beam(1.065, 1.149, 0.075, iron)
  beam(1.149, 1.175, 0.084, rim)
  for (let i = 0; i <= 36; i++) {
    const d = -5.55 + (i * 5.6) / 36
    if (i % 12 === 0) {
      box(a - 0.08, 0.165, d - 0.08, a + 0.08, 1.192, d + 0.08, iron)
      box(a - 0.098, 1.192, d - 0.098, a + 0.098, 1.223, d + 0.098, rim)
    } else {
      box(a - 0.018, 0.366, d - 0.018, a + 0.018, 1.07, d + 0.018, iron)
      face(
        [
          [a, 1.17, d - 0.032],
          [a, 1.17, d + 0.032],
          [a, 1.222, d],
        ],
        dark,
      )
    }
  }
  if (a < 0) for (const d of [-5.55, 0.05]) globe(f, a, d)
}

export function ace14(m) {
  const unit = TILE / 4096
  const a = [x / unit, z / unit]
  const f = rowFrame(m, a, [a[0] - s, a[1] + c], -0.68)
  // At the setback neither illustrated sidewalk reaches the mapped stair.
  // Lap both paving strips from below; carry the slab into the adjoining walls.
  m.quad(
    ...[
      [-3.6, 9],
      [16.1, 9],
      [16.1, -18.5],
      [-3.6, -18.5],
    ].map(([u, v]) =>
      m.vertex(stairMouth.x - s * u - c * v, -0.69, stairMouth.z + c * u - s * v, 0xc8c3b9, u, -2, v),
    ),
  )
  for (const side of [-0.94, 0.94]) railing(f, side)
  f.box(-0.94, 0, -0.035, 0.94, 0.16, 0.135, 0x464744)
  f.box(-0.94, 0.16, -0.025, 0.94, 0.318, 0.15, iron)
  f.box(-0.94, 1.123, -0.025, 0.94, 1.185, 0.15, iron)
  // Keep a solid walk surface. Compress the fall of the steps, letting the
  // nosings darken into the shadow behind the station board.
  f.box(-0.82, -0.014, -5.63, 0.82, 0.178, -5.44, 0x868681)
  for (let i = 0; i < 10; i++) {
    const d = -5.44 + i * 0.32,
      h = 0.162 - i * 0.015
    const stone = 0x777974 - i * 0x0b0b0a
    f.box(-0.82, -0.014, d, 0.82, h, d + 0.32, stone)
    f.box(-0.82, h, d + 0.275, 0.82, h + 0.004, d + 0.32, i < 2 ? 0xf6c539 : stone + 0x23221f)
  }
  f.box(-0.82, -0.014, -2.24, 0.82, 0.013, -0.035, 0x0a1015)
  signs(m)
}
