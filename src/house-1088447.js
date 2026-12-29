import earcut from 'earcut'
import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

const brick = 0xbcae99, stone = 0xd5c7af, cream = 0xe5dac1, shadow = 0x918577
const iron = 0x443e36, metal = 0x656467, mullion = 0x393936, glass = 0x45545c, roof = 0x777375

function outline([a, b, ...rest]) {
  const dx = b[0] - a[0], dz = b[1] - a[1]
  const scale = TILE / (4096 * Math.hypot(dx, dz))
  return [a, b, ...rest].map(([x, z]) => {
    const u = x - a[0], v = z - a[1]
    return [(dx * u + dz * v) * scale, (dx * v - dz * u) * scale]
  })
}

function volume({ face }, ring, h) {
  const top = ring.map(([x, z]) => [x, h, z])
  const indices = earcut(ring.flat())
  for (let i = 0; i < indices.length; i += 3)
    face([top[indices[i]], top[indices[i + 1]], top[indices[i + 2]]], roof)
  for (let i = 1; i < ring.length; i++) {
    const j = (i + 1) % ring.length
    const [x, z] = ring[i], [u, v] = ring[j]
    face([[x, -1.4, z], [u, -1.4, v], top[j], top[i]], brick, 0, v > z ? 0.83 : 0.92)
  }
}

// The tall roof behind Broadway starts nearly 15 m back from the cornice.
function shell(f, ring) {
  const p = outline(ring)
  volume(f, p, 50.95)
  for (const [x, d, right, rear, y] of [
    [12.15, 14.9, 26, 55, 57.28],
    [9.9, 2, 17.9, 10.4, 55.11],
    [14.4, 55.2, 22.9, 59.4, 55.12],
    [0.5, 15.2, 2.55, 18.6, 60.01],
    [7.9, 50.7, 11.5, 54, 60.9],
    [12.25, 30.2, 14.55, 35, 58.88],
  ]) {
    f.box(x, 50.9, -rear, right, y - 0.15, -d, metal)
    f.box(x - 0.06, y - 0.15, -rear - 0.06, right + 0.06, y, 0.06 - d, roof)
  }
}

function panel(f, l, y, r, h, z, color, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function shaft(f, x) {
  const { box, face } = f
  const p = (i, h, r) => [x + Math.cos(i * Math.PI / 8) * r, h, 1.085 + Math.sin(i * Math.PI / 8) * r]
  box(x - 0.27, 0.01, 0.75, x + 0.27, 0.48, 1.39, shadow)
  for (const [y, r, h, s, color] of [
    [0.48, 0.26, 0.64, 0.23, stone], [0.64, 0.21, 4.32, 0.163, 0xb69880],
    [4.32, 0.2, 4.37, 0.2, cream], [4.37, 0.16, 4.57, 0.22, stone],
  ]) {
    for (let j = 0; j < 16; j++)
      face([p(j, y, r), p(j + 1, y, r), p(j + 1, h, s), p(j, h, s)], color, 0, 0.9 + Math.cos(j * Math.PI / 8) * 0.15)
  }
  for (const u of [x - 0.2, x + 0.2]) {
    const arc = (j, r, z) => [u + r * Math.cos(j), 4.54 + r * Math.sin(j), z]
    for (let i = 0; i < 20; i++) {
      const a = i * Math.PI / 10, b = a + Math.PI / 10
      face([arc(a, 0, 1.32), arc(a, 0.132, 1.32), arc(b, 0.132, 1.32)], shadow)
      face([arc(a, 0.086, 1.34), arc(a, 0.13, 1.34), arc(b, 0.13, 1.34), arc(b, 0.086, 1.34)], cream)
    }
  }
  box(x - 0.31, 4.63, 0.7, x + 0.31, 4.71, 1.36, stone)
}

// The oblique photograph catches the spring and ring but not the sill.
function entrance(f) {
  const { box, face } = f, center = 15.48, spring = 3.38
  panel(f, 14.44, 0.06, 16.52, spring, 0.026, 0x302a25)
  box(14.43, -0.3, 0.02, 16.53, 0.09, 1.16, shadow)
  const arc = (i, r, z) => [center + Math.cos(i * Math.PI / 24) * r, spring + Math.sin(i * Math.PI / 24) * r, z]
  for (let j = 0; j < 24; j++) {
    face([arc(j, 0, 0.026), arc(j, 1.04, 0.026), arc(j + 1, 1.04, 0.026)], iron)
    face([arc(j, 1.04, 0.026), arc(j, 1.04, 0.76), arc(j + 1, 1.04, 0.76), arc(j + 1, 1.04, 0.026)], shadow)
    for (const [r, s, z, color] of [[1.04, 1.12, 0.79, cream], [1.12, 1.31, 0.76, stone], [1.31, 1.37, 0.8, cream]])
      face([arc(j, r, z), arc(j, s, z), arc(j + 1, s, z), arc(j + 1, r, z)], color)
  }
  for (const x of [14.26, 16.7]) {
    box(x - 0.18, -0.01, 0, x + 0.18, spring, 0.76, stone)
    box(x - 0.24, spring - 0.16, 0, x + 0.24, spring, 0.87, cream)
  }
  for (const x of [14.03, 16.91]) shaft(f, x)
  for (const [y, h, r, z, color] of [
    [4.7, 4.82, 1.86, 1.38, cream], [4.82, 4.97, 1.8, 1.32, shadow],
    [4.97, 5.06, 1.91, 1.39, cream], [5.06, 5.59, 1.85, 1.34, stone],
    [5.59, 5.69, 1.9, 1.41, shadow], [5.69, 5.82, 1.95, 1.45, stone],
    [5.82, 5.96, 2, 1.54, cream],
  ]) box(center - r + 0.16, y, 0, center + r - 0.16, h, z, color)
  for (let i = 0; i < 31; i++) {
    const x = 13.89 + i * 0.106
    box(x, 5.51, 1.32, x + 0.067, 5.61, 1.41, stone)
  }
}

function globe({ box, face }, x, y, z, radius) {
  box(x - 0.052, y - 0.61, z - 0.45, x + 0.052, y - 0.51, z, iron)
  box(x - 0.042, y - 0.56, z - 0.042, x + 0.042, y - 0.21, z + 0.042, iron)
  box(x - 0.103, y - 0.28, z - 0.103, x + 0.103, y - radius + 0.02, z + 0.103, iron)
  const point = (i, j) => {
    const t = j * Math.PI / 8, a = i * Math.PI / 6
    return [x + Math.sin(t) * Math.cos(a) * radius, y + Math.cos(t) * radius, z + Math.sin(t) * Math.sin(a) * radius]
  }
  for (let i = 0; i < 12; i++) for (let j = 0; j < 8; j++) {
    const a = point(i, j), b = point(i + 1, j), c = point(i + 1, j + 1), d = point(i, j + 1)
    face(!j ? [a, c, d] : j === 7 ? [a, b, c] : [a, b, c, d], 0xf3efdc, 0, 1.12 - j * 0.056)
  }
}

function lights(f, a, b, y, h, z, n) {
  panel(f, a, y, b, h, z, mullion)
  const width = (b - a) / n
  for (let i = 0; i < n; i++) {
    const x = a + i * width
    panel(f, x + 0.045, y + 0.076, x + width - 0.045, h - 0.08, z + 0.014, glass, 9.375)
  }
  const m = y + 0.59 * (h - y)
  panel(f, a, m - 0.045, b, m + 0.045, z + 0.027, mullion)
}

function lower(f) {
  const { box } = f
  // Taller hood to the right of two dark, glazed projections.
  for (const [l, r] of [[0.65, 5.51], [6.48, 11.37]]) {
    box(l + 0.15, -0.25, 0.05, r - 0.15, 4.7, 0.89, iron)
    lights(f, l + 0.18, r - 0.18, 0.34, 4.69, 0.9, 4)
    for (const [y, h, z, inset] of [[4.68, 4.76, 1.11, 0.11], [4.76, 5.15, 1.04, 0.12], [5.15, 5.26, 1.13, 0.06], [5.26, 5.37, 1.21, 0]])
      box(l + inset, y, 0, r - inset, h, z, iron)
    lights(f, l + 0.09, r - 0.09, 5.42, 9.83, 0.12, 4)
  }
  for (const x of [0.66, 5.99, 12.25, 17.85, 22.24, 26.85]) {
    const width = x === 5.99 ? 0.36 : 0.58
    const z = x >= 17 ? 0.54 : 0.79
    box(x - width, -0.16, -0.02, x + width, 10.36, z, stone)
    for (const y of [1.53, 8.47, 8.77, 9.82]) box(x - width - 0.062, y, 0, x + width + 0.062, y + 0.145, z + 0.08, cream)
    if (x === 17.85 || x === 0.66) for (let i = 0; i < 14; i++) {
      const y = 1.78 + i * 0.47
      box(x - width + 0.055, y, z, x + width - 0.055, y + 0.41, z + 0.09, shadow)
      f.face([[x - width + 0.055, y + 0.41, z + 0.09], [x + width - 0.055, y + 0.41, z + 0.09],
        [x + width - 0.11, y + 0.34, z + 0.15], [x - width + 0.16, y + 0.32, z + 0.15]], stone)
    }
  }
  entrance(f)
  lights(f, 13.26, 17.17, 6.15, 9.8, 0.15, 3)
  for (const left of [18.44, 22.84]) {
    lights(f, left, left + 3.17, 0.34, 4.91, 0.08, 3)
    box(left, 4.91, 0, left + 3.17, 5.47, 0.22, iron)
    lights(f, left, left + 3.17, 5.47, 9.76, 0.08, 3)
  }
  globe(f, 5.97, 6.64, 1.19, 0.165)
  globe(f, 12.6, 7.24, 0.92, 0.17)
  globe(f, 14.36, 3.35, 0.85, 0.112)
}

// Above the photographed base these are rhythm and height proxies, not
// readings of individual windows. Ledge heights follow the scan ridges.
function upper(f) {
  const { box, length: w } = f
  for (const [a, b, n] of [[1.15, 5.73, 4], [6.16, 11.84, 4], [13.12, 17.25, 3], [18.36, 21.72, 3], [22.72, 26.27, 3]]) {
    for (const y of [11.13, 15.61, 19.72, 23.81, 27.86, 31.76, 35.62, 39.48, 43.66, 47.4]) {
      const h = y + (y < 12 ? 3.46 : 2.79)
      lights(f, a, b, y, h, 0.02, n)
      box(a - 0.04, y - 0.16, 0, b + 0.04, y, 0.24, stone)
    }
  }
  for (const [x, half, z] of [[0.64, 0.53, 0.71], [5.96, 0.2, 0.44], [12.47, 0.63, 0.68], [17.8, 0.53, 0.33], [22.2, 0.47, 0.31], [26.86, 0.55, 0.34]])
    box(x - half, 10.76, 0, x + half, 50.84, z, stone)
  for (const [y, z] of [[10.87, 1.12], [15.36, 1.08], [39.1, 0.93], [43.34, 0.75], [50.86, 0.56]]) {
    box(0, y - 0.87, 0, w, y - 0.44, z * 0.79, stone)
    box(0, y - 0.44, 0, w, y - 0.32, z * 0.88, shadow)
    box(0, y - 0.32, 0, w, y, z, cream)
    if (y < 16) for (let j = 0; j < 18; j++) {
      const x = 0.34 + 1.56 * j
      box(x, y - 1.09, 0.14, x + 0.36, y - 0.15, z - 0.12, shadow)
    }
  }
  box(0, 50.84, -0.52, w, 52.1, 0.17, brick)
  box(0, 52.1, -0.59, w, 52.28, 0.35, stone)
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  shell(f, spec.ring)
  panel(f, 0, -1.4, f.length, 50.95, 0, brick)
  lower(f)
  upper(f)
}
