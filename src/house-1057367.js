import { rowFrame } from './row-frame.js'

const ashlar = 0x998e7e, block = 0xa99f8d, shadow = 0x686259, pale = 0xd5cbb7
const limestone = 0xe4dcc9, slate = 0x5a6164, red = 0x862e32, bronze = 0x573d33
const grade = -0.68

function panel(f, l, y, r, h, z, color, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// Pointed heads in the front plane. With a soffit, carry the arch back to
// the glazing, or through to daylight for the tower openings.
function arch(f, x, spring, radius, rise, z, width, back, top) {
  const n = radius > 2 ? 24 : radius > 0.6 ? 12 : 6
  function point(i, border, depth) {
    const t = (2 * i) / n - 1
    return [x + (radius + border) * t, spring + (rise + border) * Math.sqrt(1 - Math.abs(t) ** 1.4), depth]
  }
  for (let i = 0; i < n; i++) {
    const a = point(i, 0, z), b = point(i + 1, 0, z)
    f.face([a, b, point(i + 1, width, z), point(i, width, z)], i % 3 ? pale : limestone)
    if (back === undefined) continue
    const c = point(i, 0, back), d = point(i + 1, 0, back)
    f.face([a, b, d, c], shadow)
    if (top) {
      f.face([point(i, 0, 0), point(i + 1, 0, 0), [b[0], top, 0], [a[0], top, 0]], block)
      f.face([c, d, [d[0], top, back], [c[0], top, back]], shadow)
    } else {
      f.face([[x, spring, back], c, d], 0x403f40, 9.375)
    }
  }
}

function foil(f, x, y, r, z) {
  function pt(i, s) {
    const a = Math.PI * i / 8, rad = s * (1 + 0.18 * Math.cos(4 * a))
    return [x + rad * Math.cos(a), y + rad * Math.sin(a), z]
  }
  for (let i = 0; i < 16; i++) f.face([pt(i, r), pt(i + 1, r), pt(i + 1, r * 0.73), pt(i, r * 0.73)], limestone)
}

function masonry(f, l, r, base, h, z) {
  for (let i = 0; base + 0.24 * i < h - 0.1; i++) {
    const y = base + i * 0.24
    panel(f, l, y, r, y + 0.016, z + 0.01, shadow)
    const a = l + ((i * 13) % 17) / 17 * (r - l - 0.43)
    panel(f, a, y + 0.017, a + 0.43, y + 0.211, z + 0.011, i % 4 ? block : 0x8a8074)
  }
}

function belfry(f) {
  const { box, length: w } = f
  const cx = w / 2 - 0.13
  box(0, 17.32, -0.43, w, 17.65, 0.08, pale)
  box(0, 26.99, -0.42, w, 30.13, 0, ashlar)
  let last = 0
  for (const x of [cx - 1.155, cx + 1.155]) {
    const r = 0.78
    box(last, 17.65, -0.4, x - r, 27, 0, block)
    last = x + r
    arch(f, x, 25.84, r, 0.86, 0.026, 0.108, -0.4, 27.01)
    arch(f, x, 25.84, r + 0.108, 1.002, 0.091, 0.048)
    for (const a of [x - r - 0.113, x - 0.056, x + r]) box(a, 17.65, -0.18, a + 0.113, 25.84, 0.109, pale)
    for (const y of [20.49, 22.39]) box(x - r, y, -0.122, x + r, y + 0.084, 0.04, block)
    for (const a of [x - 0.39, x + 0.39]) {
      arch(f, a, 23.92, 0.335, 0.44, 0.07, 0.077)
      arch(f, a, 25.37, 0.33, 0.502, 0.09, 0.07)
    }
    foil(f, x, 26.02, 0.34, 0.111)
    for (const a of [x - 0.83, x, x + 0.83]) {
      box(a - 0.052, 14.22, 0, a + 0.052, 17.35, 0.09, pale)
      box(a - 0.046, 27, 0, a + 0.046, 28.47, 0.086, pale)
    }
    for (const a of [x - 0.45, x + 0.45]) {
      panel(f, a - 0.36, 13.22, a + 0.36, 14.09, 0.022, pale)
      foil(f, a, 13.675, 0.27, 0.06)
    }
  }
  box(last, 17.65, -0.4, w, 27, 0, block)
  for (const y of [13, 14.13, 28.37, 29.97]) box(0, y, -0.08, w, y + 0.135, 0.159, limestone)
  for (let i = 0; i < 7; i++) {
    const a = w * (i + 0.5) / 7
    box(a - 0.251, 30.13, -0.339, a + 0.251, 30.47, 0, block)
    box(a - 0.285, 30.47, -0.388, a + 0.285, 30.57, 0.044, pale)
  }
}

function pinnacle(f, x, z, large) {
  const cap = large ? 34.12 : 32.65
  for (const [y, h, r] of [[0, 5.36, 0.53], [5.36, 13, 0.45], [13, 24, 0.36], [24, 27.5, 0.31]]) {
    f.box(x - r, y, z - r, x + r, h, z + r, ashlar)
    f.box(x - r - 0.05, h - 0.155, z - r - 0.06, x + r + 0.05, h, z + r + 0.06, pale)
  }
  const r = large ? 0.8 : 0.25
  const pt = (i, radius, y) => [x + radius * Math.cos(i * Math.PI / 4), y, z + radius * Math.sin(i * Math.PI / 4)]
  const levels = [[27.5, r], [30.2, r], [30.38, 1.08 * r], [cap - 1.35, 0.905 * r],
    [cap - 0.86, 0.72 * r], [cap - 0.46, 0.32 * r]]
  for (let i = 0; i < 8; i++) {
    for (let j = 1; j < levels.length; j++) {
      const [y, a] = levels[j - 1], [h, b] = levels[j]
      f.face([pt(i, a, y), pt(i + 1, a, y), pt(i + 1, b, h), pt(i, b, h)], j % 2 ? block : pale)
    }
    f.face([pt(i, 0.32 * r, cap - 0.46), pt(i + 1, 0.32 * r, cap - 0.46), [x, cap, z]], limestone)
    if (large) {
      const [a, , b] = pt(i, 0.955 * r, 0)
      f.box(a - 0.059, 27.5, b - 0.059, a + 0.059, cap - 1.24, b + 0.059, pale)
    }
  }
}

function greatWindow(f) {
  const { box } = f
  const x = 11.02
  panel(f, x - 3.61, 4.45, x + 3.61, 11.43, -0.14, 0x514a45, 9.375)
  for (const [r, rise, z, width, back] of [[3.61, 4.02, 0.04, 0.235, -0.14],
    [3.88, 4.39, 0.17, 0.177], [4.09, 4.69, 0.275, 0.21]]) {
    arch(f, x, 11.43, r, rise, z, width, back)
    for (const l of [x - r - width, x + r]) box(l, 4.23, -0.18, l + width, 11.43, z, pale)
  }
  for (const dx of [-2.38, 0, 2.38]) {
    const a = x + dx, h = dx ? 12.31 : 13.67
    for (let j = -2; j <= 2; j++) {
      const b = a + 0.576 * j, w = Math.abs(j) === 2 ? 0.078 : 0.034
      box(b - w, 4.44, -0.155, b + w, h, 0.018, pale)
      if (j < 2) arch(f, b + 0.288, h - 0.28, 0.242, 0.43, 0.051, 0.068)
    }
    for (const offset of [-0.575, 0.575]) arch(f, a + offset, h - 2.15, 0.51, 0.68, 0.067, 0.099)
    foil(f, a, h + 0.58, 0.469, 0.084)
    arch(f, a, h - 0.2, 1.09, 1.54, 0.096, 0.098)
  }
  box(7.3, 4.12, -0.28, 14.74, 4.45, 0.234, limestone)
}

function doors(f) {
  const { box } = f
  for (const a of [8.82, 11.02, 13.22]) {
    box(a - 1.1, 0.63, -0.27, a + 1.1, 4.12, -0.195, bronze)
    for (const dx of [-0.45, 0.45]) {
      const b = a + dx
      box(b - 0.425, 0.66, -0.195, b + 0.425, 3.03, -0.153, red)
      for (const y of [0.91, 1.93]) panel(f, b - 0.31, y, b + 0.31, y + 0.85, -0.124, 0x692326)
    }
    arch(f, a, 3, 0.907, 0.838, 0.064, 0.17, -0.131)
    for (const b of [a - 1.09, a + 0.91]) box(b, 0.53, -0.26, b + 0.18, 3.08, 0.164, pale)
  }
  for (let i = 0; i < 4; i++) box(7.32, -0.4, 0.35 * i - 0.27, 14.72, 0.64 - i * 0.16, 0.35 * i + 0.08, pale)
}

function front(f) {
  const { box, face } = f
  box(6.04, -0.75, -0.52, 21.502, 14.43, -0.284, ashlar)
  for (const [l, r] of [[6.04, 7.345], [14.695, 21.502]]) {
    box(l, -0.73, -0.335, r, 14.43, 0, ashlar)
    masonry(f, l, r, 0.85, 14.41, 0)
    for (const h of [0.68, 4.02, 13.24, 14.44]) box(l, h - 0.146, -0.28, r, h, 0.185, pale)
  }
  // The rake of the roof continues behind the lower right parapet.
  face([[16.78, 14.38, -0.28], [16.78, 16.27, -0.28], [20.1, 14.38, -0.28]], block)
  box(16.65, 14.35, -0.45, 21.5, 14.67, 0.06, ashlar)
  box(16.66, 14.67, -0.51, 21.52, 14.79, 0.115, pale)
  const peak = [11.02, 20.08, -0.276]
  face([[5.14, 14.4, -0.276], [5.14, 17.37, -0.276], peak, [11.02, 14.4, -0.276]], block)
  face([[11.02, 14.4, -0.276], peak, [16.9, 17.37, -0.276], [16.9, 14.4, -0.276]], block)
  for (const sign of [-1, 1]) {
    const a = 11.02 + sign * 5.88
    face([[a, 17.37, -0.65], [a, 17.37, 0.14], [11.02, 20.08, 0.14], [11.02, 20.08, -0.65]], pale)
    face([[a, 17.37, 0.14], [a, 17.22, 0.14], [11.02, 19.93, 0.14], [11.02, 20.08, 0.14]], limestone)
    const b = 11.02 + sign * 0.65
    box(b - 0.19, 17.89, 0, b + 0.19, 19.16, 0.074, shadow)
    arch(f, b, 19.12, 0.18, 0.22, 0.123, 0.084)
  }
  box(10.88, 17.87, -0.48, 11.16, 20.93, 0.195, limestone)
  box(10.65, 20.44, -0.17, 11.39, 20.61, 0.237, pale)
  box(15.61, 0, -0.51, 16.61, 17.91, 0.49, ashlar)
  for (const y of [1, 4.29, 12.73, 16.7, 18]) box(15.53, y - 0.15, -0.54, 16.69, y, 0.58, pale)
  for (const a of [17.48, 19.02, 20.58]) {
    box(a - 0.22, 4.16, 0, a + 0.22, 7.48, 0.051, shadow)
    arch(f, a, 7.48, 0.22, 0.32, 0.158, 0.118)
    box(a - 0.41, 1.14, 0, a + 0.41, 2.86, 0.056, block)
  }
  greatWindow(f)
  doors(f)
}

function shell(batch, ring, f) {
  const { box, face } = f
  // West 114th side and the returns of the stepped rear annex.
  for (let i = 1; i <= 9; i++) {
    const side = rowFrame(batch, ring[i], ring[i + 1], grade)
    const h = i === 9 || i === 1 ? 14.37 : i === 8 ? 13.65 : 12.41
    side.box(0, -0.84, -0.32, side.length, h, 0, i === 9 ? ashlar : block)
    side.box(0, h - 0.09, -0.36, side.length, h + 0.16, 0.12, pale)
    if (i === 9) {
      for (const y of [0.62, 4.1, 13.55]) side.box(0, y, -0.22, side.length, y + 0.16, 0.104, pale)
      // Only the first tall pointed opening is readable through the trees.
      const x = side.length - 3.25
      panel(side, x - 1.12, 4.38, x + 1.12, 11.39, 0.039, 0x414346, 9.375)
      arch(side, x, 11.39, 1.12, 1.34, 0.22, 0.17, 0.041)
      for (const dx of [-1.18, 0, 1.18]) side.box(x + dx - 0.078, 4.29, 0, x + dx + 0.078, 11.39, 0.19, pale)
      for (const a of [x - 1.95, x + 1.95]) side.box(a - 0.29, 0, -0.27, a + 0.29, 13.69, 0.38, block)
    }
  }
  // Rear roof steps; a lower flat deck meets the back wall of the nave.
  face([[0.8, 13.65, -29], [8.2, 13.65, -29], [8.2, 13.65, -37.18], [0.79, 13.65, -37.17]], slate, 5)
  box(8.07, 12.36, -37.18, 13.36, 13.65, -37.03, block)
  box(8.07, 12, -37.18, 8.2, 13.65, -29, block)
  face([[8.1, 12.41, -29], [13.3, 12.41, -29], [13.366, 12.41, -37.192], [8.1, 12.41, -37.18]], slate, 5)
  face([[13.28, 12.41, -29], [30.24, 12.41, -29], [30.276, 12.41, -36.078], [13.271, 12.41, -35.563]], slate, 5)
  face([[21.34, 12.41, -27.075], [30.24, 12.41, -27.075], [30.24, 12.41, -29.02], [21.34, 12.41, -29.02]], slate, 5)
  face([[22.959, 12.405, -27.08], [22.902, 12.405, -21.797], [30.2, 12.405, -21.873], [30.24, 12.405, -27.08]], slate, 5)
  box(21.25, 11.9, -29, 21.55, 14.37, -26.69, block)
  box(0.93, 12, -29.01, 21.55, 14.36, -28.75, ashlar)
  face([[1.93, 14.34, -29], [11.02, 19.55, -29], [20.11, 14.34, -29]], block)
  // Left pitch stops at the belfry. A shallow gutter separates each pitch from its parapet.
  const height = (x) => 19.55 - 0.573 * Math.abs(x - 11.02)
  for (const [l, r, d] of [[1.93, 6, 5.47], [6, 11.02, 0.29], [11.02, 20.11, 0.29]]) {
    face([[l, height(l), -d], [r, height(r), -d], [r, height(r), -29], [l, height(l), -29]], slate, 5)
  }
  box(1, 14.09, -29, 1.94, 14.34, -5.47, slate, 5)
  box(20.1, 14.07, -29, 21.55, 14.34, -0.29, slate, 5)
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], grade)
  const u = (ring[1][0] - ring[0][0]) / f.length, v = (ring[1][1] - ring[0][1]) / f.length
  const p = (x, d) => [ring[0][0] + u * x + v * d, ring[0][1] + v * x - u * d]
  const tower = [p(0, -0.28), p(6.08, -0.28), p(6.08, 5.53), p(0, 5.53)]
  shell(batch, ring, f)
  front(f)
  f.box(0, -0.82, -5.53, 6.08, 17.36, 0.28, ashlar)
  f.box(0.18, 28.78, -5.36, 5.91, 28.92, 0.1, slate, 5)
  tower.forEach((start, i) => {
    const wall = rowFrame(batch, start, tower[(i + 1) % 4], grade)
    belfry(wall)
    if (i !== 0 && i !== 3) return
    masonry(wall, 0.49, wall.length - 0.47, 0.86, 12.92, 0)
    for (const h of [0.79, 5.28]) wall.box(0, h - 0.114, -0.17, wall.length, h, 0.113, pale)
    if (i === 3) {
      const a = wall.length / 2
      wall.box(a - 0.97, 0.27, 0, a + 0.97, 4.92, 0.163, pale)
      wall.box(a - 0.67, 0.28, 0.15, a + 0.67, 2.91, 0.201, bronze)
      for (const b of [a - 0.47, a + 0.47]) wall.box(b - 0.19, 5.77, 0, b + 0.19, 7.92, 0.12, shadow)
    }
  })
  for (const x of [0.08, 5.94]) for (const z of [0.24, -5.36]) pinnacle(f, x, z, x > 5 && z > 0)
}
