import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'

const ashlar = 0xc7b8a1, light = 0xe4d9c3, buff = 0xd6c5a9, shade = 0x8b7a65
const iron = 0x393735, deep = 0x29292a, copper = 0x80a497

function opening({ box, face }, x, door, plaque) {
  const half = door ? 1.19 : 0.96, a = x - half, b = x + half, y = door ? 1.62 : 3.03
  box(a - 0.21, y - 0.13, -0.03, b + 0.21, 7.35, 0.095, shade)
  box(a, y, 0.08, b, 7.17, 0.12, deep, door ? 0 : 9.375)
  for (const l of [a - 0.31, b]) {
    box(l, y - 0.08, -0.01, l + 0.31, 7.52, 0.245, light)
    box(l - 0.07, 7.18, 0.22, l + 0.39, 7.8, 0.54, buff)
    face([[l, 6.84, 0.249], [l + 0.31, 6.84, 0.249], [l + 0.31, 7.18, 0.53], [l, 7.18, 0.53]], shade)
  }
  if (door) {
    box(x - 0.044, y, 0.12, x + 0.044, 7.13, 0.2, iron)
    box(a, 6.04, 0.12, b, 6.19, 0.2, shade)
  } else {
    box(a - 0.41, y - 0.26, -0.02, b + 0.41, y, 0.42, light)
    for (let j = 1; j < 10; j++) {
      const l = a + j * 0.192
      box(l - 0.025, y, 0.14, l + 0.025, 7.15, 0.203, iron)
    }
    for (const h of [3.37, 5.94, 6.87]) box(a, h, 0.2, b, h + 0.067, 0.234, iron)
  }
  box(a - 0.38, 7.21, 0.01, b + 0.38, 7.83, 0.282, buff)
  box(a - 0.56, 7.83, -0.02, b + 0.56, 8.09, 0.63, shade)
  box(a - 0.64, 8.09, -0.02, b + 0.64, 8.26, 0.69, light)
  box(x - 1.24, 9.96, -0.01, x + 1.24, 12.15, 0.14, light)
  box(x - 1.09, 10.09, 0.13, x + 1.09, 12.02, 0.161, shade)
  box(x - 0.98, 10.2, 0.155, x + 0.98, 11.87, 0.175, plaque ? buff : deep)
  if (!plaque) for (let i = -3; i <= 3; i++) {
    const l = x + i * 0.26
    box(l - 0.042, 10.19, 0.17, l + 0.042, 11.88, 0.217, iron)
  }
}

function pilaster({ box }, x) {
  box(x - 0.55, 1.82, -0.06, x + 0.55, 13.18, 0.33, buff)
  for (let j = -2; j <= 2; j++) {
    const a = x + j * 0.18
    box(a - 0.045, 2.14, 0.305, a + 0.045, 12.79, 0.39, light)
  }
  for (const y of [1.75, 12.63, 13.47]) box(x - 0.69, y, -0.02, x + 0.69, y + 0.24, 0.48, light)
  box(x - 0.64, 12.87, 0.01, x + 0.64, 13.47, 0.4, shade)
}

function facade(f, fit, grand) {
  const { length, box } = f
  for (const [a, b, d, color] of [
    [-0.44, 1.72, 0.183, shade], [1.72, 1.88, 0.309, light],
    [13.7, 14.01, 0.31, shade], [14.01, 14.24, 0.36, light], [14.24, 15.33, 0.145, buff],
    [15.33, 15.68, 0.391, shade], [15.68, 15.97, 0.57, light], [19.24, 19.49, 0.264, copper],
  ]) {
    if (grand && b <= 1.88) {
      box(0, a, -0.041, 12.22, b, d, color)
      box(15.72, a, -0.041, length, b, d, color)
    } else box(0, a, -0.041, length, b, d, color)
  }
  for (let j = 0.16; j < length - 0.16; j += 0.36) {
    f.face([[j, 15.19, 0.32], [j + 0.16, 15.19, 0.32], [j + 0.16, 15.35, 0.32], [j, 15.35, 0.32]], light)
    const l = j - 0.12
    f.face([[l, 19.48, 0.18], [l + 0.34, 19.48, 0.18], [l + 0.17, 19.93, 0.18]], copper)
  }
  if (grand) {
    fit.bays.forEach((x, i) => opening(f, x, i === 2, i === 0))
    for (const x of [1.13, 26.84]) pilaster(f, x)
  } else {
    for (let j = 0; j < 7; j++) {
      const x = length - 1.13 - j * 4.47
      pilaster(f, x)
      if (j < 6) opening(f, x - 2.235, false, false)
    }
  }
}

function column({ face, box }, x) {
  // Faceted shaft with a narrower neck and paired leaf tiers below the abacus.
  function point(i, h, r) {
    const t = i * Math.PI / 24
    return [x + Math.cos(t) * r, h, 1.35 + Math.sin(t) * r]
  }
  for (let i = 0; i < 48; i++) {
    const r = i % 2 ? 0.7 : 0.648, s = 1.348 - r
    face([point(i, 2.14, r), point(i + 1, 2.14, s), point(i + 1, 12.52, s * 0.88), point(i, 12.52, r * 0.88)], i % 2 ? buff : light)
    if (i % 3) continue
    for (const [y, h, a, b] of [[1.81, 2.14, 0.893, 0.702], [12.52, 12.79, 0.624, 0.77], [12.79, 13.7, 0.67, 0.891]])
      face([point(i, y, a), point(i + 3, y, a), point(i + 3, h, b), point(i, h, b)], y > 12.7 ? shade : light)
    for (const [y, h, r] of [[12.71, 13.34, 0.92], [13.18, 13.74, 1.04]])
      face([point(i, y, r - 0.115), point(i + 3, y, r - 0.115), point(i + 1.5, h, r)], light)
  }
  box(x - 0.93, 1.56, 0.42, x + 0.93, 1.83, 2.28, light)
  box(x - 0.97, 13.65, 0.38, x + 0.97, 13.92, 2.32, light)
}

function pediment({ box, face }) {
  box(4.82, 13.9, -0.04, 23.12, 14.28, 2.36, light)
  box(4.91, 14.28, -0.05, 23.03, 15.13, 2.13, buff)
  box(4.78, 15.13, -0.03, 23.16, 15.64, 2.37, shade)
  box(4.61, 15.63, -0.07, 23.33, 15.92, 2.56, light)
  for (let i = 0; i < 47; i++) box(4.92 + 0.39 * i, 15.05, 2.13, 5.12 + 0.39 * i, 15.39, 2.43, buff)
  const mid = 13.97
  face([[4.9, 15.92, 1.04], [23.04, 15.92, 1.04], [mid, 19.41, 1.04]], shade)
  for (const x of [4.9, 23.04]) {
    face([[x, 15.91, 0], [x, 15.91, 2.34], [mid, 19.41, 2.34], [mid, 19.41, 0]], buff)
    for (const [z, y, h, color] of [[2.01, -0.49, -0.16, shade], [2.34, -0.16, 0.06, light]])
      face([[x, 15.91 + y, z], [mid, 19.41 + y, z], [mid, 19.41 + h, z], [x, 15.91 + h, z]], color)
    const s = Math.sign(x - mid)
    // Block in the silhouette of the relief flanking the dial, not individual figures.
    for (let j = 0; j < 6; j++) {
      const a = mid + s * (1.43 + j * 0.8), h = 17.51 - j * 0.232
      face([[a, 15.94, 1.18], [a + s * 1.02, 15.94, 1.18], [a + s * 0.51, h, 1.31], [a, h - 0.25, 1.25]], buff)
    }
  }
  const point = (i, r, z) => [mid + r * Math.sin(Math.PI * i / 24), 17.35 + r * Math.cos(Math.PI * i / 24), z]
  for (let j = 0; j < 48; j++) {
    face([point(j, 0, 1.31), point(j, 1.15, 1.31), point(j + 1, 1.15, 1.31)], light)
    face([point(j, 1.15, 1.31), point(j, 1.35, 1.22), point(j + 1, 1.35, 1.22), point(j + 1, 1.15, 1.31)], iron)
    if (j % 4 === 0) face([point(j, 0.84, 1.34), point(j, 1.12, 1.34), point(j + 0.55, 1.12, 1.34), point(j + 0.55, 0.84, 1.34)], iron)
  }
}

function shell({ face, length }, ring) {
  const [a, b] = ring
  const scale = (TILE / 4096) ** 2 / length
  const u = (b[0] - a[0]) * scale, v = (b[1] - a[1]) * scale
  const point = (i, h) => {
    const x = ring[i][0] - a[0], z = ring[i][1] - a[1]
    return [u * x + v * z, h, u * z - v * x]
  }
  const floor = p => [p[0], -0.46, p[2]]
  const wall = (p, q) => face([floor(p), floor(q), q, p], ashlar)
  const rear = point(5, 19.8), east = point(4, 15.78), cut = point(2, 15.64)
  function back(x, h) {
    const r = (x - rear[0]) / (east[0] - rear[0])
    return [x, h, rear[2] + r * (east[2] - rear[2])]
  }
  const joint = back(cut[0], 15.64), far = point(3, 15.78)
  face([cut, far, east, joint], 0x887e73, 5)
  wall(cut, far)
  wall(far, east)
  wall(east, joint)

  const rim = [point(0, 20.54), point(1, 20.54), back(cut[0], 19.8), rear]
  const square = (r, h) => [[-r, r], [r, r], [r, -r], [-r, -r]].map(([x, z]) => [13.73 + x, h, -13.46 + z])
  const foot = square(8.68, 22.54), cap = square(8.68, 25)
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    if (i === 1) {
      // The eastern hall edge turns slightly at the start of the wing.
      const corner = point(2, 20.2)
      wall(rim[i], corner)
      wall(corner, rim[j])
      face([rim[i], corner, rim[j]], 0x89847d, 5)
    } else wall(rim[i], rim[j])
    face([rim[i], rim[j], foot[j], foot[i]], 0x89847d, 5)
    face([foot[i], foot[j], cap[j], cap[i]], 0x807768)
    face([cap[i], cap[j], [13.73, 28.225, -13.46]], 0x81918d, 5)
  }
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(f, ring)
  facade(f, fit, true)
  facade(rowFrame(batch, ring[5], ring[0], -0.68), fit, false)
  // Keep the stair within the model sidewalk rather than extending into traffic.
  for (const x of [4.83, 15.72]) {
    f.box(x, -0.47, 0, x + 7.39, 1.61, 2.27, ashlar)
    for (let j = 0; j <= 34; j++) {
      const l = x + 0.215 * j
      f.box(l, 1.61, 2.22, l + 0.038, 2.67, 2.29, iron)
    }
    f.box(x, 2.48, 2.21, x + 7.39, 2.55, 2.31, iron)
  }
  for (let j = 0; j < 9; j++) f.box(12.22, -0.46, 0.03 + 0.29 * j, 15.72, (9 - j) * 0.18, 0.32 + 0.29 * j, buff)
  for (const x of fit.columns) column(f, x)
  pediment(f)
}
