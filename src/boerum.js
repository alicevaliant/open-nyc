import { TILE } from './geo.js'
import { storefront } from './shop-kit.js'
import { Batch } from './tiles.js'

const iron = 0x20272c,
  stone = 0xe2d5be,
  brick = 0xad5640,
  zinc = 0x566771,
  glass = 9.375,
  lit = 9.25

// Edges of 14/4825/6161 left to right from the street, including the west
// buffer. Use the shell's roof plane, not the PLUTO lot's tallest structure.
function elevation(m, x, z, X, Z, roof, color) {
  const s = TILE / 4096,
    dx = X - x,
    dz = Z - z,
    n = Math.hypot(dx, dz)
  const w = n * s,
    h = roof + 0.68
  const front = storefront(m, TILE + ((x + X) * s) / 2, TILE + ((z + Z) * s) / 2, -dz / n, dx / n)
  const { panel } = front
  panel(0, -0.44, 0.033, w, h + 0.44, color, 0.037, -1)
  panel(0, -0.4, 0.073, w, 0.79, 0x695d55, 0.05)
  panel(0, h - 0.14, 0.22, w, 0.16, zinc, 0.22)
  return { ...front, w, h }
}

// Floating glass color grades toward reflected sky, behind the meeting rails.
function sash(panel, x, y, w, h, i, frame = iron) {
  panel(x, y, 0.071, w, h, frame)
  panel(
    x,
    y + 0.09,
    0.093,
    w - 0.16,
    h - 0.17,
    i % 5 === 1 ? 0x736961 : 0x35434c,
    0,
    i % 5 === 1 ? lit : glass,
    i % 3 ? 0x91a9b0 : 0x687e8b,
  )
  panel(x, y + h * 0.54, 0.107, w - 0.09, 0.072, frame)
}

function glazing({ panel, w }, bays, height) {
  const pitch = (w - 0.76) / bays
  panel(0, 0, 0.085, w - 0.62, height, iron)
  for (let i = 0; i < bays; i++) {
    const x = (i + 0.5 - bays / 2) * pitch
    panel(
      x,
      0.19,
      0.112,
      pitch - 0.1,
      height - 0.31,
      i % 3 ? 0x2d3a40 : 0x4a4942,
      0,
      i % 3 ? glass : lit,
      0x8298a1,
    )
    panel(x, 2.35, 0.125, pitch, 0.075, iron)
  }
  panel(0, height, 0.225, w, 0.16, iron, 0.2)
}

// https://cdn.prod.website-files.com/62c33c61d648a71a901baade/63d30ae761107bf7f9816ec7_attachment%20%2820%29.webp
// J3K's 83 Third exterior: two unequal openings, five black sashes per
// floor, two pairs of star anchors and a narrow stepped metal crown.
function slate(m) {
  const { panel, stroke, word, w, h } = elevation(m, 58, 3330, 46, 3354, 12.8, 0x535d69)
  // Thin horizontal bed joints across the slate-painted brick, behind the trim.
  for (let i = 0; i < 98; i++) panel(0, 3.83 + i * 0.093, 0.044, w, 0.012, 0x656d75)
  for (let f = 0; f < 2; f++) {
    const y = 4.52 + f * 4.35,
      height = f ? 2.04 : 2.58
    for (let i = -2; i <= 2; i++) {
      const x = i * 1.98
      sash(panel, x, y, 1.26, height, i + f)
      panel(x, y + height + 0.09, 0.19, 1.52, 0.17, iron, 0.165)
      panel(x, y - 0.09, 0.185, 1.39, 0.092, 0x9b9891, 0.155)
    }
    for (const x of [-2.27, -1.8, 1.8, 2.27]) {
      const point = (i) => [
        x + 0.17 * Math.sin((i * 4 * Math.PI) / 5),
        y + height + 0.62 + 0.17 * Math.cos((i * 4 * Math.PI) / 5),
      ]
      for (let i = 0; i < 5; i++) stroke(...point(i), ...point(i + 1), 0.103, 0.044, iron)
    }
  }
  for (let i = 0; i < 3; i++)
    panel(
      0,
      h - 0.64 + i * 0.16,
      0.22 + i * 0.055,
      w - 0.13,
      0.12,
      i === 2 ? iron : zinc,
      0.205 + i * 0.055,
    )
  for (const [x, width, bays] of [
    [-2.69, 4.92, 3],
    [1.96, 3.48, 3],
    [4.88, 1.04, 1],
  ]) {
    panel(x, 0, 0.096, width, 3.22, iron, 0.07)
    panel(x, 3.15, 0.21, width + 0.27, 0.33, iron, 0.19)
    const step = (width - 0.1) / bays
    for (let i = 0; i < bays; i++) {
      const a = x + (i + 0.5 - bays / 2) * step
      panel(a, 0.14, 0.12, step - 0.081, 2.48, 0x38434a, 0, glass, 0xa4ac9e)
      panel(a, 2.7, 0.12, step - 0.081, 0.32, 0x597681, 0, glass)
      panel(a, 0.6, 0.137, step - 0.081, 0.23, 0x778b8d)
    }
    panel(x + width / 2 - step + 0.12, 0.91, 0.195, 0.045, 0.63, stone, 0.08)
  }
  word('83', 4.88, 3.22, 0.23, 0.49, 0.18, stone)
  panel(0, 3.63, 0.175, w, 0.092, 0x80858a, 0.15)
}

function fireEscape({ panel, stroke }, x, y, pitch) {
  for (let i = 0; i < 3; i++) {
    const a = y + i * pitch
    panel(x, a, 0.69, 3.44, 0.105, iron, 0.65)
    panel(x, a + 1.04, 0.69, 3.44, 0.055, iron)
    for (let k = -10; k <= 10; k++) panel(x + k * 0.17, a, 0.68, 0.028, 1.06, iron)
    for (const side of [-1, 1]) {
      panel(x + side * 1.69, a + 1.04, 0.69, 0.045, 0.055, iron, 0.66)
      panel(x + side * 1.51, a - 0.43, 0.4, 0.083, 0.43, iron, 0.37)
    }
    if (i === 2) continue
    for (const d of [0.36, 0.57]) stroke(x - 1.41, a, x + 1.4, a + pitch, d, 0.069, iron)
    for (let j = 1; j < 12; j++)
      panel(x - 1.41 + (2.81 * j) / 12, a + (pitch * j) / 12, 0.58, 0.32, 0.047, iron, 0.235)
  }
}

// 93 Third at Bergen: narrow, warmer brick corner and wraparound display glass.
function corner(m, side) {
  const wall = side
    ? elevation(m, 19, 3406, 62, 3428, 14.7, brick)
    : elevation(m, 29, 3387, 19, 3406, 14.7, brick)
  const { panel, w, h, word } = wall,
    count = side ? 7 : 3,
    step = w / count
  glazing(wall, side ? 11 : 5, 3.07)
  panel(0, 3.18, 0.17, w, 0.57, 0x374950, 0.13)
  if (!side) word('93', 0, 3.32, 0.2, 0.63, 0.27, stone)
  for (let i = 0; i < count; i++) {
    const x = step * (i + 0.5 - count / 2)
    for (let f = 0; f < 3; f++) {
      const y = 4.55 + 3.22 * f
      sash(panel, x, y, 1.44, 2.14, i + 2 * f)
      panel(x, y - 0.12, 0.216, 1.75, 0.12, stone, 0.196)
      panel(x, y + 2.14, 0.17, 1.74, 0.24, stone, 0.15)
    }
  }
  panel(0, h - 0.92, 0.27, w, 0.13, zinc, 0.25)
  panel(0, h - 0.27, 0.46, w, 0.18, 0x899ba1, 0.43)
  for (let i = 0; i <= count * 2; i++)
    panel(((i - count) * (w - 0.43)) / (count * 2), h - 0.86, 0.39, 0.22, 0.64, zinc, 0.36)
  if (!side) fireEscape(wall, 1.56, 4.27, 3.22)
}

// Dean Street paired factory lights and pale headers; heavier corbelled
// masonry on the Bergen Street wing of the former brewery.
// https://esd.ny.gov/sites/default/files/AYCDC-07-Cultural.pdf (fig. 7-31)
function loft(wall, brewery = false) {
  const { panel, w, h } = wall,
    bays = brewery ? 4 : 5,
    floors = brewery ? 4 : 5,
    pitch = (h - 1.03) / floors,
    step = w / bays,
    trim = brewery ? 0x833c2d : stone
  for (let i = 0; i <= bays; i++) {
    const x = ((i - bays / 2) * (w - 0.6)) / bays
    panel(x, 0.27, 0.24, 0.59, h - 1.01, brewery ? 0x924533 : 0xba6242, 0.21, -1)
    panel(x, 0.26, 0.29, 0.6, 0.42, 0x968171, 0.27)
  }
  for (let i = 0; i < bays; i++) {
    const x = (i + 0.5 - bays / 2) * step
    for (let f = 0; f < floors; f++) {
      const y = 0.79 + pitch * f
      const height = pitch - 0.99
      for (const side of [-1, 1]) {
        const a = x + side * 0.735
        sash(panel, a, y, 1.24, height, i + f + side)
        if (!f) for (let j = -3; j <= 3; j++) panel(a + j * 0.162, y, 0.133, 0.022, height, iron)
      }
      panel(x, y - 0.18, 0.24, 3.02, 0.17, 0xb59e88, 0.21)
      panel(x, y + height, 0.21, 3.1, 0.266, trim, 0.19)
    }
    for (let j = -3; j <= 3; j++) panel(x + j * 0.461, h - 1.09, 0.219, 0.23, 0.33, trim, 0.19)
  }
  panel(0, h - 0.86, 0.31, w, 0.18, trim, 0.28)
  panel(0, h - 0.45, 0.24, w, 0.126, 0x873828, 0.215)
}

// West side: the long industrial office block (88) and narrow corner (96).
// Follow the retained vector massing, not a forecast of redevelopment.
function opposite(m) {
  const old = elevation(m, -14, 3369, 39, 3264, 17, 0x995b47)
  const { panel, w, h } = old,
    step = w / 12
  panel(0, 0.17, 0.06, w, 4.03, 0xb09e88)
  for (let i = 0; i < 12; i++) {
    const x = (i - 5.5) * step
    for (let f = 0; f < 4; f++) {
      const y = 1 + 4 * f
      sash(panel, x, y, 3.27, 2.51, i + f, zinc)
      for (const offset of [-0.81, 0, 0.81]) panel(x + offset, y, 0.121, 0.064, 2.51, zinc)
      panel(x, y - 0.123, 0.204, 3.49, 0.12, 0xd4c5ab, 0.18)
    }
    if (i) panel(x - step / 2, 0.25, 0.24, 0.69, h - 0.89, 0x9e6352, 0.21, -1)
  }
  for (const y of [4.12, 16.46]) panel(0, y, 0.28, w, 0.21, stone, 0.25)
  old.word('88', -step / 2, 3.67, 0.114, 0.7, 0.32, iron)
  const narrow = elevation(m, -21, 3384, -14, 3369, 17, 0xd4bda0)
  glazing(narrow, 4, 3.36)
  for (let f = 0; f < 4; f++)
    for (let j = -1; j <= 1; j++) {
      const y = 4.2 + 3.19 * f
      sash(narrow.panel, j * 2.12, y, 1.23, 2.1, j + f)
      narrow.panel(j * 2.12, y - 0.14, 0.19, 1.49, 0.13, stone, 0.165)
    }
  narrow.panel(0, 16.98, 0.34, narrow.w, 0.32, zinc, 0.31)
}

// https://naftaligroup.com/316-bergen-st/
// 316 Bergen / 101 Third. Alternate projecting pale ribbon frames and
// taller curtain glass, keeping the block's two elevations continuous.
function ribbons(wall, bays) {
  const { panel, w } = wall,
    step = w / bays
  glazing(wall, bays * 2, 3.53)
  for (let f = 0; f < 7; f++) {
    const y = 3.79 + 3.09 * f
    panel(0, y, 0.149, w, 0.26, iron, 0.12)
    for (let i = 0; i < bays; i++) {
      const x = (i + 0.5 - bays / 2) * step,
        ribbon = (i + Math.floor(f / 2)) % 4 < 2
      if (ribbon) panel(x, y, 0.204, step - 0.012, 0.76, 0xdedcd6, 0.175)
      const sill = y + (ribbon ? 0.78 : 0.27)
      panel(
        x,
        sill,
        0.119,
        step - 0.21,
        y + 2.91 - sill,
        (i + f) % 7 ? 0x465766 : 0x997665,
        0,
        (i + f) % 7 ? glass : lit,
        0xadc2c9,
      )
      for (const offset of [-1, 1])
        panel(x + (offset * step) / 6, sill, 0.143, 0.101, y + 2.91 - sill, iron)
      if (f < 5 && i % 4 === 1) panel(x + step / 2, y, 0.211, 0.28, 3.09, 0xdedcd6, 0.18)
      if (i % 4 === 3 && !ribbon && f > 0) {
        panel(x, y, 0.66, step, 0.14, zinc, 0.62)
        panel(x, y + 1.13, 0.66, step, 0.063, iron)
        for (let k = -11; k <= 11; k++)
          panel(x + (k * (step - 0.12)) / 22, y + 0.12, 0.64, 0.033, 1.035, iron)
      }
    }
  }
}

export function boerum() {
  const m = new Batch()
  slate(m)
  corner(m, false)
  corner(m, true)
  loft(elevation(m, 62, 3428, 94, 3444, 19, 0xaa513d), true)
  loft(elevation(m, 81, 3286, 58, 3330, 20, 0xb55a3d))
  loft(elevation(m, 129, 3310, 84, 3286, 20, 0xb55a3d))
  // The one short blank corner on the vector footprint joins the two loft fronts.
  const turn = elevation(m, 84, 3286, 81, 3286, 20, 0xb55a3d)
  turn.panel(0, 0.26, 0.29, turn.w, 0.42, 0x968171, 0.27)
  turn.panel(0, turn.h - 0.86, 0.31, turn.w, 0.18, stone, 0.28)
  turn.panel(0, turn.h - 0.45, 0.24, turn.w, 0.126, 0x873828, 0.215)
  opposite(m)
  ribbons(elevation(m, 0, 3445, -29, 3502, 25, 0x313941), 7)
  ribbons(elevation(m, 90, 3491, 0, 3445, 25, 0x313941), 11)
  return m.pack()
}
