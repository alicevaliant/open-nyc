import { panel } from './kit/panel.js'
import { lettering } from './lettering.js'

const stone = 0xe5d7bd,
  shade = 0xb29d86,
  bronze = 0x443f39,
  glass = 0x293b49

// Revolved profiles keep the capitals and the rings of the column bases
// legible from across Eighth without stacking separate solid cylinders.
function column(f, x) {
  const profile = [
    [5, 1.08],
    [5.4, 1.08],
    [5.6, 0.87],
    [5.8, 0.96],
    [6, 0.82],
    [19, 0.69],
    [19.2, 0.84],
    [19.4, 0.75],
    [20.5, 1.07],
    [20.85, 1.07],
  ]
  for (let i = 0; i < 16; i++) {
    const point = (k, [y, r]) => [
      x + r * Math.cos((k * Math.PI) / 8),
      y,
      2.1 + r * Math.sin((k * Math.PI) / 8),
    ]
    for (let j = 1; j < profile.length; j++) {
      const a = profile[j - 1],
        b = profile[j]
      f.face(
        [point(i, a), point(i + 1, a), point(i + 1, b), point(i, b)],
        i % 2 && (j === 5 || j === 8) ? 0xc8b598 : stone,
        0.25,
        0.86 + 0.16 * Math.sin((i * Math.PI) / 8),
      )
    }
  }
  f.box(x - 1.16, 20.85, 0.95, x + 1.16, 21.1, 3.25, stone, 0.25)
}

function pavilion(f, x) {
  for (const side of [-1, 1]) {
    const a = x + side * 6.1
    f.box(a - 0.74, 4.5, 0.52, a + 0.74, 21.1, 1.24, stone, 0.25)
    panel(f, a - 0.6, 6, a + 0.6, 19.3, 1.26, 0x39668b)
    panel(f, x + side * 2.7 - 0.29, 17, x + side * 2.7 + 0.29, 20.4, 0.83, glass)
  }
  panel(f, x - 0.96, 17, x + 0.96, 20.4, 0.83, glass)
  panel(f, x - 2.35, 5.5, x + 2.35, 11.4, 0.84, shade)
  panel(f, x - 1.73, 5.63, x + 1.73, 11.42, 0.88, 0x3e5267)
  for (let i = 0; i < 16; i++) {
    const point = (j, r) => [x + r * Math.cos((j * Math.PI) / 8), 8.8 + r * Math.sin((j * Math.PI) / 8), 0.91]
    f.face([point(i, 1.15), point(i, 1.37), point(i + 1, 1.37), point(i + 1, 1.15)], 0xc79e57, 0.25)
  }
  for (let i = 0; i < 14; i++) {
    const arc = (j, r) => [
      x + r * Math.cos((j * Math.PI) / 14),
      11.4 + r * Math.sin((j * Math.PI) / 14),
      0.84,
    ]
    f.face([[x, 11.4, 0.84], arc(i, 2.35), arc(i + 1, 2.35)], shade)
    f.face([arc(i, 2.35), arc(i, 2.6), arc(i + 1, 2.6), arc(i + 1, 2.35)], stone, 0.25)
  }
  f.box(x - 4.8, 14.8, 0.7, x + 4.8, 16.1, 1.14, stone, 0.25)
  lettering(f, 'MOYNIHAN TRAIN HALL', x, 15.14, 1.17, 8.9, 0.59, bronze, 1, 0)
  for (const a of [-3, 0, 3]) {
    panel(f, x + a - 1.22, 0, x + a + 1.22, 3.4, 0.84, glass, 9.375)
    panel(f, x + a - 1.15, 2.9, x + a + 1.15, 3.32, 0.87, 0xecba80, 9.25)
  }
  f.box(x - 5, 3.42, 0.7, x + 5, 3.61, 2.1, bronze)
  lettering(f, 'TO TRAINS', x, 3.64, 1.86, 5.2, 0.62, bronze, 1, 0)
}

export function farley(f) {
  const w = f.length
  for (let x = 0; x < w; x += 5) panel(f, x, 5, Math.min(x + 4.9, w), 21, 0.05, 0x786856)
  const step = (w - 5) / 19
  for (let i = 0; i < 20; i++) {
    const x = 2.5 + i * step
    column(f, x)
    if (i === 19) break
    panel(f, x + 0.91, 5, x + step - 0.91, 19.6, 0.09, glass, 9.375)
    for (const y of [8, 12, 16]) panel(f, x + 0.91, y, x + step - 0.91, y + 0.21, 0.12, bronze)
    panel(f, x + 1, 7.4, x + step - 1, 7.95, 0.13, 0xffcc8e, 9.25)
  }
  f.box(0, -1.4, -0.2, w, 5, 3.8, shade)
  for (let i = 0; i < 31; i++) {
    const d = 3.8 + i * 0.303,
      y = 5 - (i * 5) / 31
    f.box(0, -1.4, d, w, y, d + 0.303, i % 2 ? stone : 0xd6c7b0, 0.25)
  }
  for (let i = -7; i <= 51; i++) {
    const x = i * 1.94
    f.box(x - 0.15, -1.4, 16.4, x + 0.15, 0.96, 16.7, shade)
    f.box(x - 0.16, 0.96, 16.39, x + 0.16, 1.03, 16.71, stone)
  }
  for (const x of [0.2, w / 2, w - 0.2]) {
    for (let i = 0; i <= 5; i++) {
      const z = 3.8 + i * 1.86,
        y = 5 - i
      f.box(x - 0.05, y - 0.25, z, x + 0.05, y + 1, z + 0.09, bronze)
    }
    for (const y of [5.6, 6])
      f.face(
        [
          [x, y, 3.8],
          [x, y + 0.09, 3.8],
          [x, y - 4.91, 13.2],
          [x, y - 5, 13.2],
        ],
        bronze,
      )
  }
  for (const x of [-7.9, w + 7.9]) {
    f.box(x - 8, -1.4, -1.5, x + 8, 27, 0.8, stone, 0.25)
    pavilion(f, x)
  }
  for (const [y, top, z, color] of [
    [21.1, 22.9, 3.4, stone],
    [22.9, 23.32, 3.8, shade],
    [23.32, 23.55, 4, stone],
    [26.8, 27.3, 1.4, stone],
  ]) {
    f.box(-16, y, -0.15, w + 16, top, z, color, 0.25)
  }
  for (let i = 0; i < 20; i++) {
    const x = 2.5 + i * step
    panel(f, x - 1, 23.53, x + 1, 26.5, 0.12, shade)
    panel(f, x - 0.76, 23.64, x + 0.76, 26.34, 0.16, glass, 9.375)
  }
}

export function gallery(f) {
  const n = Math.round(f.length / 4.6),
    dx = f.length / n
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * dx
    for (const [y, top] of [
      [1, 4],
      [6, 19.5],
      [23.6, 26.3],
    ]) {
      panel(f, x - 1.15, y, x + 1.15, top, 0.08, glass, 9.375)
    }
    f.box(x - 0.42, 5, 0, x + 0.42, 21, 0.52, stone, 0.25)
  }
  for (const y of [4.8, 21, 23, 26.8]) f.box(0, y, -0.1, f.length, y + 0.38, 0.74, stone, 0.25)
}

// Each former sorting-room roof is its own quadrilateral. Pin the vault
// along all four edges; adjacent bays share a spring line, not a ridge.
export function vault(m, corners) {
  const nx = 22,
    nz = 10
  const vertex = (i, j, color, lift) => {
    const u = i / nx,
      v = j / nz
    const blend = (k) =>
      (1 - u) * ((1 - v) * corners[0][k] + v * corners[1][k]) +
      u * ((1 - v) * corners[3][k] + v * corners[2][k])
    const rise = 7 * Math.sqrt(16 * u * (1 - u) * v * (1 - v))
    return m.vertex(blend(0), 18 + rise + lift, blend(1), color, 1, 0.25)
  }
  function pane(i, j, w, h, color, lift = 0) {
    m.quad(
      vertex(i, j, color, lift),
      vertex(i + w, j, color, lift),
      vertex(i + w, j + h, color, lift),
      vertex(i, j + h, color, lift),
    )
  }
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      pane(i, j, 1, 1, (i + j) % 3 ? 0x789eaf : 0x87aaba)
      pane(i, j, 0.06, 1, bronze, 0.05)
      pane(i, j, 1, 0.08, bronze, 0.05)
    }
}
