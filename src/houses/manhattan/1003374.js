import { panel as facePanel } from '../../kit/panel.js'
import { roundel } from '../../kit/roundels.js'
import { sashFrame } from '../../kit/sash.js'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const grade = -0.68
const stone = 0x76625b, slate = 0x544e4b, iron = 0x353337, timber = 0x613823
const ashlar = 0xd2bcaa, edge = 0xead6bd, shade = 0x977969, reveal = 0x514139

// Two slopes fitted behind the separate 18 m block. The roof axis is
// slightly off the normal to James Street, as are the two long walls.
function nave({ face, length }, [a, b, c, d]) {
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
  function rear(p, h) {
    const dx = (p[0] - a[0]) * TILE / 4096, dz = (p[1] - a[1]) * TILE / 4096
    return [dx * Math.cos(angle) + dz * Math.sin(angle), h, dz * Math.cos(angle) - dx * Math.sin(angle)]
  }
  const l = [0, 13.81, 0], r = [length, 13.68, 0], ridge = [11.01, 17.14, 0]
  const L = rear(d, 13.95), R = rear(c, 13.83), peak = [13.54, 17.27, -29.82]
  const foot = ([x, , z]) => [x, -0.55, z]
  face([foot(L), foot(l), l, L], stone, 0, 0.84)
  face([foot(r), foot(R), R, r], stone, 0, 0.93)
  face([foot(R), foot(L), L, R], stone, 0, 0.86)
  face([R, L, peak], stone, 0, 0.86)
  face([l, ridge, peak, L], slate, 5)
  face([ridge, r, R, peak], slate, 5)
  face([[0, 11.48, 0], [length, 11.48, 0], r, l], ashlar)
  face([l, r, ridge], ashlar)
}

function column({ box, face }, x) {
  // Alternating edge and channel depths around the taper.
  const n = 64
  function p(i, y, radius) {
    const a = 2 * Math.PI * i / n
    return [x + radius * Math.cos(a), y, 0.12 + radius * Math.sin(a)]
  }
  for (let i = 0; i < n; i++) {
    const rib = (j) => j % 4 === 0 ? 0.052 : 0
    const shaft = (j, top) => p(j, top ? 10.67 : 1.08, (top ? 0.58 : 0.7) + rib(j))
    face([shaft(i, false), shaft(i + 1, false), shaft(i + 1, true), shaft(i, true)],
      i % 4 === 0 ? shade : i % 4 === 3 ? edge : ashlar)
    for (const [y, r, h, s, color] of [
      [0.96, 0.81, 1.08, 0.81, shade], [1.08, 0.8, 1.19, 0.75, edge],
      [10.61, 0.66, 10.72, 0.68, shade], [10.72, 0.68, 11.08, 0.89, edge],
      [11.08, 0.89, 11.19, 0.89, ashlar],
    ]) face([p(i, y, r), p(i + 1, y, r), p(i + 1, h, s), p(i, h, s)], color)
  }
  box(x - 0.96, 11.19, -0.83, x + 0.96, 11.49, 1.05, edge)
}

function doorway(f, x, z) {
  const panel = (l, y, r, h, d, color, kind) => f.box(x + l, y, z - 0.01, x + r, h, z + d, color, kind)
  panel(-1.23, 0.97, 1.23, 5.1, 0.035, reveal)
  for (const side of [-1, 1]) {
    const c = 0.38 * side, jamb = 1.015 * side
    panel(jamb - 0.235, 0.97, jamb + 0.235, 4.11, 0.21, ashlar)
    panel(jamb - 0.26, 4.11, jamb + 0.26, 4.2, 0.245, shade)
    panel(jamb - 0.26, 4.2, jamb + 0.26, 4.39, 0.265, edge)
    panel(c - 0.36, 0.97, c + 0.36, 3.74, 0.082, timber)
    for (const y of [1.14, 2.32, 3.28]) {
      const h = y === 1.14 ? 0.96 : y === 2.32 ? 0.76 : 0.3
      panel(c - 0.26, y, c + 0.26, y + h, 0.1, reveal)
      panel(c - 0.21, y + 0.05, c + 0.21, y + h - 0.05, 0.12, 0x784129)
    }
    panel(c - 0.35, 3.8, c + 0.35, 4.31, 0.076, 0x414852, 9.375)
  }
  panel(-0.78, 3.74, 0.78, 3.8, 0.135, shade)
  panel(-0.045, 3.8, 0.045, 4.39, 0.135, ashlar)
  panel(-1.28, 4.34, 1.28, 4.42, 0.295, shade)
  panel(-1.26, 4.42, 1.26, 4.98, 0.184, ashlar)
  panel(-1.33, 4.98, 1.33, 5.08, 0.295, shade)
  panel(-1.44, 5.08, 1.44, 5.34, 0.37, edge)
  for (let i = -2; i <= 2; i++) {
    roundel(f, { x: x + i * 0.52, y: 4.68, segments: 10 }, ({ band, disc }) => {
      band(0.127, z + 0.184, 0.084, z + 0.263, shade)
      disc(0.084, z + 0.263, edge)
    })
  }
}

function upperLight(f, x) {
  const { box } = f
  box(x - 0.89, 7.11, -0.16, x + 0.89, 10.08, -0.1, reveal)
  box(x - 0.76, 7.16, -0.1, x + 0.76, 9.99, -0.074, 0x828681, 9.375)
  sashFrame(f, x - 0.77, 7.16, x + 0.77, 9.99, {
    stiles: [0.09, -0.1, -0.005, edge],
    rails: [0.06, -0.08, -0.02, edge], at: [7.8, 8.53, 9.26, 9.93], inset: 0.09,
  })
  box(x - 0.04, 7.16, -0.08, x + 0.04, 9.93, -0.01, edge)
  // A thick stone lip around the light, above the framed tablet.
  for (const l of [x - 0.99, x + 0.84]) box(l, 7.17, -0.15, l + 0.15, 10.08, 0.08, ashlar)
  box(x - 1.04, 10, -0.16, x + 1.04, 10.08, 0.1, edge)
  box(x - 1.05, 5.78, -0.16, x + 1.05, 7.11, -0.01, edge)
  facePanel(f, x - 0.75, 6.02, x + 0.75, 6.82, 0.015, shade)
  box(x - 0.69, 6.08, -0.01, x + 0.69, 6.74, 0.04, ashlar)
  for (const l of [x - 0.94, x + 0.75]) box(l, 6.02, -0.01, l + 0.19, 6.82, 0.13, edge)
  box(x - 0.96, 5.81, -0.01, x + 0.96, 6.02, 0.15, ashlar)
  box(x - 0.94, 6.82, -0.01, x + 0.94, 7.01, 0.13, ashlar)
  box(x - 1.08, 7.01, -0.14, x + 1.08, 7.17, 0.18, edge)
}

function pediment({ box, face, length: w }) {
  for (const [y, h, z, color] of [
    [11.48, 12.21, 0.47, ashlar], [12.21, 12.39, 0.58, edge], [12.39, 13.57, 0.43, ashlar],
    [13.57, 13.83, 0.69, shade], [13.83, 14.09, 0.84, edge], [14.09, 14.22, 0.88, ashlar],
  ]) box(-0.13, y, -0.74, w + 0.13, h, z, color)
  const c = w / 2
  face([[0, 14, 0.37], [w, 14, 0.37], [c, 17.79, 0.37]], ashlar)
  for (const x of [0, w]) {
    for (const [y, h, z, color] of [[13.86, 14.08, 0.54, shade], [14.08, 14.4, 0.73, edge], [14.4, 14.54, 0.79, shade]]) {
      const start = (v, d) => [x, v, d], end = (v, d) => [c, v + 3.65, d]
      face([start(y, z), end(y, z), end(h, z), start(h, z)], color)
      face([start(h, z), end(h, z), end(h, -0.18), start(h, -0.18)], slate)
      face([start(y, z), end(y, z), end(y, 0.36), start(y, 0.36)], shade)
    }
    face([[x, 13.74, 0], [c, 17.14, 0], [c, 17.85, 0.37], [x, 14, 0.37]], ashlar)
  }
  box(c - 0.09, 17.84, 0.26, c + 0.09, 19.63, 0.47, edge)
  box(c - 0.55, 19.02, 0.24, c + 0.55, 19.18, 0.49, edge)
}

// Only the three visible bays on the exposed stone return.
function side({ length: w, box }) {
  box(0, 12.42, -0.05, w, 13.68, 0.12, shade)
  box(0, 13.57, 0.12, w, 13.74, 0.2, stone)
  for (const x of [w - 3.45, w - 8, w - 12.55]) {
    box(x - 1.16, 2.35, -0.02, x + 1.16, 11.46, 0.06, reveal)
    box(x - 1.02, 2.46, 0.06, x + 1.02, 11.34, 0.08, 0x737977, 9.375)
    box(x - 0.04, 2.36, 0.08, x + 0.04, 11.4, 0.13, iron)
    for (let i = 1; i < 7; i++) {
      const y = 2.46 + i * 8.88 / 7
      box(x - 1.06, y, 0.08, x + 1.06, y + 0.055, 0.12, iron)
    }
    box(x - 1.33, 11.4, -0.02, x + 1.33, 11.87, 0.17, shade)
  }
}

export function draw(batch, spec) {
  const [a, b, , d] = spec.ring, f = rowFrame(batch, a, b, grade)
  const { length: w, box } = f, c = w / 2
  nave(f, spec.ring)
  side(rowFrame(batch, d, a, grade))
  // The retained center block starts 0.9 m behind the street plane.
  box(0, -0.55, -1.06, w, 11.48, -0.75, shade)
  box(0, -0.55, -0.75, w, 0.97, 0.98, stone)
  for (let i = 1; i <= 6; i++) box(0.1, -0.42, 0.98, w - 0.1, 0.97 * (7 - i) / 7, 0.98 + i * 0.23, shade)
  for (const x of [c - 2.04, c + 2.04]) column(f, x)
  doorway(f, c, -0.75)
  for (const left of [true, false]) {
    const l = left ? 0 : w - 6.33, r = l + 6.33, x = l + 3.165
    box(l, 0.97, -0.75, r, 11.48, -0.15, ashlar)
    doorway(f, x, -0.15)
    for (const u of [l, r - 1.4]) {
      box(u, 0.97, -0.16, u + 1.4, 11.15, 0.31, ashlar)
      box(u - 0.07, 10.96, -0.15, u + 1.47, 11.15, 0.4, shade)
      box(u - 0.12, 11.15, -0.15, u + 1.52, 11.48, 0.48, edge)
    }
    upperLight(f, x)
  }
  pediment(f)
}
