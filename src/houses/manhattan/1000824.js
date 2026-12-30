import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const ashlar = 0xc9b8a9, brick = 0xb99782, lintel = 0xac9481, edge = 0xe1d0ba
const seam = 0x897262, bronze = 0x453f3f, sash = 0x655553, glass = 0x42505a
const copper = 0x68817b, roof = 0x716e6d
const centers = [3.02, 5.03, 9.65, 11.96, 15.68, 18, 21.71, 24.02, 28.66, 30.67]

function panel(f, x, y, w, h, z, color, kind = 0) {
  const l = x - w / 2, r = x + w / 2
  f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function windowBay(f, x, y, w, h, z, plain = false) {
  const sill = y - h / 2, top = y + h / 2
  panel(f, x, sill - 0.07, w + 0.24, top + 0.1, z, seam)
  panel(f, x, sill, w, top, z + 0.026, bronze)
  panel(f, x, sill + 0.08, w - 0.14, top - 0.18, z + 0.047, glass, 9.375)
  panel(f, x, y - 0.11, w, y - 0.018, z + 0.071, sash)
  if (plain) return
  panel(f, x, sill - 0.11, w + 0.28, sill, z + 0.086, edge)
  panel(f, x, top - 0.1, w + 0.12, top + 0.03, z + 0.086, lintel)
  for (const s of [-1, 1]) {
    const a = x + s * w / 2, b = a + s * 0.1
    f.face([[a, sill, z + 0.026], [b, sill, z + 0.12], [b, top, z + 0.12], [a, top, z + 0.026]], s < 0 ? seam : edge)
  }
}

function round(f, x, y, rx, ry, z, color) {
  const p = i => [x + rx * Math.cos(i * Math.PI / 8), y + ry * Math.sin(i * Math.PI / 8), z]
  for (let i = 0; i < 16; i++) f.face([[x, y, z], p(i), p(i + 1)], color)
}

// The supports disappear below the crop. Carry the two shafts down but
// do not supply a doorway design or inscription from the dark opening.
function portico(f) {
  const { box, face } = f
  box(7.4, -0.5, -0.08, 26.3, 16.06, 0.43, ashlar)
  panel(f, 16.85, -0.5, 6.15, 8.63, 0.47, bronze)
  for (const x of [4.02, 10.78, 22.92, 29.68]) {
    const z = x < 7 || x > 27 ? 0.13 : 0.52
    windowBay(f, x, 4.62, 2.75, 7.14, z)
    panel(f, x, 1.04, 0.13, 8.24, z + 0.09, sash)
    panel(f, x, 6.27, 2.8, 6.45, z + 0.11, sash)
  }
  for (const x of [13.82, 19.88]) {
    const p = (i, y, r) => [x + r * Math.cos(i * Math.PI / 12), y, 0.95 + r * Math.sin(i * Math.PI / 12)]
    for (let i = 0; i < 24; i++) {
      face([p(i, 0.37, 0.61), p(i + 1, 0.37, 0.61), p(i + 1, 7.85, 0.5), p(i, 7.85, 0.5)], i % 2 ? ashlar : lintel)
    }
    for (const [y, h, w] of [[-0.5, 0.44, 0.72], [7.7, 7.91, 0.61], [7.91, 8.43, 0.72], [8.43, 8.64, 0.83]]) {
      box(x - w, y, 0, x + w, h, 0.95 + w, y === 7.91 ? lintel : edge)
    }
  }
  for (const [l, r, d] of [[7.21, 26.49, 0.92], [12.94, 20.76, 1.87]]) {
    box(l, 8.57, 0, r, 10.64, d, ashlar)
    box(l - 0.11, 8.54, -0.05, r + 0.11, 8.87, d + 0.12, lintel)
    box(l - 0.25, 10.36, -0.06, r + 0.25, 10.77, d + 0.29, edge)
  }
  for (const x of [4.02, 29.68]) {
    windowBay(f, x, 13.12, 1.81, 3.38, 0.17)
    for (let i = -2; i <= 2; i++) panel(f, x + i * 0.45, 14.9, 0.4, 15.52 - 0.1 * Math.abs(i), 0.22, edge)
  }
  for (const x of centers.slice(2, -2)) {
    windowBay(f, x, 13.05, 1.44, 3.46, 0.49)
    box(x - 0.9, 14.79, 0.36, x + 0.9, 15.1, 0.8, edge)
  }
  // Swags between the four carved brackets and a shield on the axis.
  for (const x of [8.08, 13.92, 19.78, 25.62]) {
    box(x - 0.41, 10.8, 0.36, x + 0.41, 16.03, 0.71, edge)
    box(x - 0.58, 15.29, 0.63, x + 0.58, 16.17, 1.03, lintel)
    for (const [y, r, c] of [[15.02, 0.65, seam], [15.09, 0.51, ashlar], [14.75, 0.28, lintel]]) {
      round(f, x, y, r, r * 1.3, 1.09 + (0.66 - r) * 0.16, c)
    }
    for (let i = -2; i <= 2; i++) panel(f, x + i * 0.23, 15.44, 0.11, 16.01, 1.19, edge)
  }
  for (const x of [11, 16.85, 22.7]) {
    const arc = (i, dy) => [x + i * 0.43, 15.32 + 0.018 * i * i + dy, 0.93]
    for (let i = -6; i < 6; i++) face([arc(i, 0), arc(i + 1, 0), arc(i + 1, 0.2), arc(i, 0.2)], lintel)
    for (let j = 0; j < 3; j++) round(f, x, 15.28 - 0.27 * j, 0.18, 0.21, 0.97 + j * 0.014, edge)
  }
  for (let i = 0; i < 12; i++) {
    const a = Math.PI * i / 6
    round(f, 16.85 + 0.94 * Math.cos(a), 19.53 + Math.sin(a), 0.3, 0.3, 0.47, lintel)
  }
  round(f, 16.85, 19.53, 0.91, 1, 0.52, seam)
  round(f, 16.85, 19.53, 0.72, 0.81, 0.59, edge)
  round(f, 16.85, 19.53, 0.48, 0.56, 0.65, ashlar)
}

function belts(f) {
  const { length: w, box } = f
  for (const [y, h, d, c] of [
    [10.26, 10.57, 0.31, edge], [15.81, 16.2, 0.6, edge], [19.8, 20.02, 0.21, lintel],
    [66.38, 66.63, 0.26, edge], [69.89, 70.21, 0.52, seam], [70.21, 70.59, 0.84, edge],
    [70.59, 70.84, 0.98, lintel], [78.26, 78.53, 0.32, edge], [82.49, 82.91, 0.34, lintel],
    [82.91, 83.18, 0.47, edge], [84.37, 84.96, 1.04, bronze], [84.96, 85.37, 1.19, copper],
    [85.37, 85.75, 1.31, 0x849d8f],
  ]) box(-d, y, -0.06, w + d, h, d, c)
}

function broad(f) {
  const { box, length: w } = f
  for (const x of [3.85, w - 3.85]) {
    panel(f, x, 19.94, 7.7, 66.49, 0.04, ashlar)
    for (let y = 20.16; y < 66.41; y += 0.388) panel(f, x, y, 7.7, y + 0.091, 0.07, seam)
  }
  for (let y = 0.61; y < 19.85; y += 0.57) panel(f, w / 2, y, w, y + 0.056, 0.08, seam)
  for (let i = 0; i < 14; i++) {
    const y = 18.24 + 3.868 * i
    if (i > 0) panel(f, w / 2, y - 2.03, w, y - 1.88, 0.096, seam)
    for (const x of centers) windowBay(f, x, y, 1.22, i === 13 ? 1.89 : 2.57, 0.134)
  }
  for (const x of centers.slice(2, -2)) {
    box(x - 0.86, 19.41, 0, x + 0.86, 19.69, 0.36, edge)
    for (let i = -1; i <= 1; i++) panel(f, x + i * 0.38, 19.56, 0.29, 19.95, 0.405, lintel)
  }
  portico(f)
  for (const x of [4.02, 29.68]) windowBay(f, x, 74.4, 1.6, 5.91, 0.15)
  for (const x of centers.slice(2, -2)) {
    windowBay(f, x, 72.78, 1.36, 1.83, 0.15)
    windowBay(f, x, 76.04, 1.36, 2.57, 0.15)
  }
  for (const x of [7.7, 13.8, 19.9, 26]) {
    box(x - 0.31, 70.74, -0.07, x + 0.31, 78.48, 0.46, edge)
    for (const y of [70.95, 73.66, 77.61]) box(x - 0.48, y, 0, x + 0.48, y + 0.45, 0.72, lintel)
  }
  for (const x of [4.02, 10.8, 16.85, 22.9, 29.68]) box(x - 1.78, 77.57, 0, x + 1.78, 78, 0.53, edge)
  for (let i = -7; i <= 7; i++) windowBay(f, w / 2 + 2.12 * i, 80.17, 1.31, 2.21, 0.14)
  for (let x = 0.28; x < w; x += 0.93) {
    box(x - 0.19, 83.26, 0, x + 0.19, 84.44, 0.74, lintel)
    box(x - 0.23, 83.99, 0.55, x + 0.23, 84.42, 0.89, edge)
  }
  belts(f)
}

function exchange(f) {
  const w = f.length
  // The first pairs are readable; spacing farther along the return is inferred.
  for (let i = 0; i < 14; i++) {
    const y = 18.24 + 3.868 * i
    panel(f, w / 2, y - 2.03, w, y - 1.88, 0.03, seam)
    for (let j = 0; j < 12; j++) {
      for (const s of [-1, 1]) windowBay(f, w - 3.99 - 5.87 * j + s * 1.06, y, 1.23, 2.53, 0.06, true)
    }
  }
  for (let j = 0; j < 12; j++) {
    const x = w - 3.99 - 5.87 * j
    for (const [y, width, height] of [[5.08, 2.8, 6.43], [13.14, 2.18, 3.46], [74.4, 1.86, 5.91]]) {
      windowBay(f, x, y, width, height, 0.08, true)
    }
    for (const s of [-1, 1]) windowBay(f, x + s * 1.06, 80.17, 1.34, 2.21, 0.08, true)
  }
  belts(f)
}

export function draw(batch, { ring }) {
  const frames = ring.map((p, i) => rowFrame(batch, p, ring[(i + 1) % ring.length], -0.68))
  for (const { length: w, face } of frames) {
    for (const [y, h, c] of [[-1.36, 20, ashlar], [20, 66.48, brick], [66.48, 85.75, ashlar]]) {
      face([[0, y, 0], [w, y, 0], [w, h, 0], [0, h, 0]], c)
    }
    face([[0, 84.89, -0.18], [w, 84.89, -0.18], [w, 85.75, -0.18], [0, 85.75, -0.18]], lintel)
    face([[0, 85.75, -0.18], [w, 85.75, -0.18], [w, 85.75, 0], [0, 85.75, 0]], edge)
  }
  const ids = ring.map(([x, z]) => batch.vertex(x * TILE / 4096, 84.89 - 0.68, z * TILE / 4096, roof, 1, 0))
  batch.indices.push(...earcut(ring.flat()).map(i => ids[i]))
  const { box } = frames[0]
  box(4.2, 84.82, -23.7, 14.6, 89.92, -3, lintel)
  box(10.1, 84.82, -36.1, 17.6, 89.6, -23.7, lintel)
  box(6.2, 84.82, -53.7, 17.8, 89.9, -36.1, lintel)
  box(17.8, 84.82, -52.2, 21.4, 87.54, -32.6, roof)
  box(22.3, 84.82, -41.8, 33.7, 87.28, -33.4, lintel)
  box(22.6, 87.2, -40.5, 26.1, 92.46, -34.3, roof)
  broad(frames[0])
  exchange(frames.at(-1))
}
