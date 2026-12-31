import { rowFrame } from '../../row-frame.js'

const brick = 0x965d50, joint = 0xa06b5a, base = 0x947253, coping = 0xcbbfa6
const stone = 0xe3d7bd, shade = 0x8e8579, dark = 0x41312b, panel = 0x653c2b
const copper = 0x629477, ridge = 0x405f50, slate = 0x52635f, iron = 0x302e2b

// The map shell is slightly skew. Carry its shear through the roof sections.
function nave({ face, length }) {
  const at = (x, y, d) => [x - 0.848 * d / 38.735, y, -d]
  const roof = x => 10.3 - 0.25 * Math.abs(x - 11.5)
  function span(l, r, a, b, lower) {
    const strip = (d, x, drop) => at(x, roof(x) - drop, d)
    for (const [f, end, drop] of [[a, 33.5, 0], [33.5, b, lower]]) {
      const p = strip(f, l, drop), q = strip(f, r, drop)
      const s = strip(end, r, drop), t = strip(end, l, drop)
      face([p, q, s, t], slate, 5)
      for (const [i, j] of [[q, s], [s, t], [t, p]]) {
        if (i === q && r !== length && !(f === 33.5 && r === 17.86)) continue
        if (i === t && l !== 0 && !(f === 33.5 && l === 5.8)) continue
        if (i === s && end === 33.5 && !lower) continue
        face([i, j, [j[0], -0.5, j[2]], [i[0], -0.5, i[2]]], brick, 0, 0.81)
      }
    }
  }
  // A narrow reveal bridges the square front tower and skew outer wall.
  face([at(0, -0.5, 4.7), at(0, roof(0), 4.7), [0, roof(0), -4.7], [0, -0.5, -4.7]], brick)
  span(0, 5.8, 4.7, 38.735, 2.85)
  span(5.8, 11.5, 4.7, 38.735, 0)
  span(11.5, 17.86, 4.7, 38.735, 0)
  span(17.86, length, 4.7, 38.735, 2.85)
  for (const [l, r] of [[5.8, 11.5], [11.5, 17.86]]) {
    face([at(l, 8.18, 0), at(r, 8.18, 0), at(r, 8.04, 1.85), at(l, 8.04, 1.85)], slate, 5)
    face([at(l, 8.04, 1.85), at(r, 8.04, 1.85), at(r, roof(r), 4.7), at(l, roof(l), 4.7)], slate, 5)
  }
}

function cross({ box }, x, y, z, size) {
  box(x - size * 0.072, y, z - 0.05, x + size * 0.072, y + size, z + 0.05, shade)
  box(x - size * 0.34, y + size * 0.59, z - 0.049, x + size * 0.34, y + size * 0.73, z + 0.049, coping)
  box(x - 0.15, y - 0.04, z - 0.15, x + 0.15, y + 0.12, z + 0.15, ridge)
}

function hip({ face }, x, z, half, h, peak, seams) {
  const corners = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([i, j]) => [x + i * half, h, z + j * half])
  const tip = [x, peak, z]
  for (let i = 0; i < 4; i++) {
    const a = corners[i], b = corners[(i + 1) % 4]
    face([a, b, tip], copper, 0, [1, 0.81, 0.78, 0.91][i])
    for (let j = 1; j < seams; j++) {
      const point = u => a.map((v, k) => v + u * (b[k] - v) + (k === 1 ? 0.038 : 0))
      face([point(j / seams - 0.005), point(j / seams + 0.005), [x, peak + 0.038, z]], ridge)
    }
  }
}

function tower(f, left) {
  const { box } = f, l = left ? 0 : 17.62, r = left ? 6.2 : f.length
  const x = (l + r) / 2, h = left ? 10.99 : 9.86, peak = left ? 13.62 : 12.72
  box(l, -0.5, -6.1, r, h - 0.32, -0.28, brick)
  box(l, -0.5, -6.12, r, 1.24, -0.18, base)
  for (let i = 0; i < 12; i++) {
    const s = l + (r - l) * (i + 0.5) / 12
    box(s - 0.09, h - 0.54, -0.3, s + 0.09, h - 0.3, -0.14, shade)
  }
  box(l - 0.08, h - 0.32, -6.19, r + 0.08, h - 0.11, -0.05, ridge)
  box(l - 0.16, h - 0.11, -6.25, r + 0.16, h, 0.06, copper)
  hip(f, x, -3.05, 3.11, h, peak, 12)
  cross(f, x, peak - 0.03, -3.05, 1.32)
  box(x - 0.41, h - 1.53, -0.3, x + 0.41, h - 0.76, -0.22, coping)
  box(x - 0.35, h - 1.45, -0.23, x + 0.35, h - 0.81, -0.19, dark)
  for (const p of [l + 0.73, r - 0.73]) {
    const top = left ? 11.27 : 9.04
    box(p - 0.73, -0.5, -0.29, p + 0.73, 1.24, 0.43, base)
    box(p - 0.675, 1.24, -0.29, p + 0.675, 4.81, 0.35, brick)
    box(p - 0.72, 4.81, -0.29, p + 0.72, 5.02, 0.38, coping)
    box(p - 0.57, 5.02, -0.29, p + 0.57, top, 0.22, brick)
    if (left) {
      box(p - 0.6, 8.85, -0.29, p + 0.6, 9.19, 0.26, stone)
      box(p - 0.41, top, -0.64, p + 0.41, 12.08, 0.12, ridge)
      box(p - 0.55, 12.08, -0.79, p + 0.55, 12.19, 0.26, copper)
      hip(f, p, -0.26, 0.55, 12.19, 12.67, 1)
      cross(f, p, 12.66, -0.26, 0.38)
    }
    hip(f, p, -0.22, 0.67, top, top + 0.36, 1)
  }
}

// Half of a pointed arch in normalized coordinates, from spring to crown.
const curve = [[1, 0], [0.98, 0.24], [0.89, 0.46], [0.75, 0.64], [0.56, 0.79], [0.32, 0.91], [0, 1]]
// [half-width, rise, projection, finish of the strip arriving here]. The
// tower windows have a narrow even border; the door mouldings widen overhead.
const windowSection = [
  [0, 0], [0.16, 0.16, shade], [0.36, 0.17, stone], [0.42, 0.1, shade],
  [0.82, 0.23, coping], [1, 0.24, stone],
].map(([u, z, color]) => [0.345 + u * 0.18, 0.66 + u * 0.18, z - 0.19, color])
const portalSection = [
  [0.803, 0.9, -0.02],
  [0.845, 1.05, 0.075, shade], [0.89, 1.12, 0.075, coping], [0.91, 1.18, 0.03, dark],
  [0.97, 1.31, 0.15, shade], [1.02, 1.39, 0.15, coping], [1.045, 1.45, 0.1, dark],
  [1.12, 1.57, 0.23, shade], [1.17, 1.63, 0.23, coping], [1.21, 1.71, 0.18, shade],
  [1.27, 1.78, 0.31, shade], [1.39, 1.93, 0.31, stone], [1.39, 1.93, -0.08, shade],
]

function arch({ face, box }, x, foot, spring, section, fill, kind) {
  const [[w, , z]] = section
  box(x - w, foot, z - 0.08, x + w, spring, z, fill, kind)
  for (const sign of [-1, 1]) {
    const at = (i, j) => {
      const [u, v] = curve[i], [width, rise, depth] = section[j]
      return [x + sign * u * width, spring + v * rise, depth]
    }
    for (let i = 1; i < curve.length; i++) {
      face([[x, spring, z], at(i - 1, 0), at(i, 0)], fill, kind)
    }
    for (let j = 1; j < section.length; j++) {
      const u = at(0, j - 1), v = at(0, j), color = section[j][3]
      face([u, v, [v[0], foot, v[2]], [u[0], foot, u[2]]], color)
      for (let i = 1; i < curve.length; i++) {
        face([at(i - 1, j - 1), at(i - 1, j), at(i, j), at(i, j - 1)], color)
      }
    }
  }
}

function lancets(f, x) {
  const { box } = f
  box(x - 1.03, 2.47, -0.29, x + 1.03, 4.99, -0.23, shade)
  for (const c of [x - 0.49, x + 0.49]) {
    arch(f, c, 2.65, 5.03, windowSection, 0x435765, 9.375)
    for (const h of [3.55, 4.26, 5]) box(c - 0.35, h, -0.2, c + 0.35, h + 0.057, -0.148, iron)
  }
  box(x - 1.12, 2.59, -0.3, x + 1.12, 2.65, 0.12, stone)
  for (const s of [-1, 1]) {
    const c = x + 1.057 * s
    for (const h of [3.13, 4.06, 4.92]) box(c - 0.12, h, -0.28, c + 0.12, h + 0.29, 0.07, coping)
  }
  box(x - 0.49, 6.13, -0.29, x + 0.49, 6.45, -0.2, coping)
}

// Section through the rake, dropping from the outer arris into the blind
// triangular field. The pointed outer lip of the arch forms its curved foot.
const gableSection = [
  [0, 0.32, coping], [0.11, 0.32, stone], [0.21, 0.17, shade],
  [0.46, 0.17, stone], [0.55, -0.08, shade],
]

function portal(f, x) {
  const { box, face } = f
  box(x - 1.4, 0.61, -0.29, x + 1.4, 4.98, -0.08, coping)
  face([[x - 1.4, 4.98, -0.08], [x, 7.34, -0.08], [x + 1.4, 4.98, -0.08]], stone)
  for (const s of [-1, 1]) {
    for (let i = 1; i <= 5; i++) {
      const y = 4.8 + i * 0.39, w = 1.63 - i * 0.225
      box(x + (s < 0 ? -w : 0), y - 0.09, -0.29, x + (s < 0 ? 0 : w), y + 0.3, -0.106, coping)
    }
    const rake = (drop, z) => [[x, 7.43 - drop, z], [x + s * 1.42, 4.95 - drop, z]]
    let [a, b] = rake(0, -0.106)
    for (const [drop, z, color] of gableSection) {
      const [c, d] = rake(drop, z)
      face([a, b, d, c], color)
      a = c
      b = d
    }
    box(x + s * 1.34 - 0.08, 1.28, -0.1, x + s * 1.34 + 0.08, 4.95, 0.26, stone)
    const p = x + s * 1.15
    box(p - 0.32, 0.71, -0.11, p + 0.32, 1.25, 0.4, base)
    box(p - 0.33, 1.25, -0.11, p + 0.33, 1.31, 0.42, coping)
  }
  box(x - 0.25, 7.25, -0.29, x + 0.25, 8.17, -0.03, coping)
  cross(f, x, 8.17, -0.11, 0.84)
  arch(f, x, 1.28, 4.04, portalSection, stone, 0)
  box(x - 0.81, 0.7, -0.05, x + 0.81, 3.54, 0.012, dark)
  box(x - 0.87, 3.54, -0.04, x + 0.87, 3.78, 0.16, stone)
  box(x - 0.79, 3.78, -0.04, x + 0.79, 3.98, 0.015, shade)
  box(x - 0.72, 3.98, -0.04, x + 0.72, 4.045, 0.095, stone)
  for (const c of [x - 0.405, x + 0.405]) {
    box(c - 0.385, 0.73, 0.011, c + 0.385, 2.91, 0.045, panel)
    for (const [a, b] of [[0.88, 1.4], [1.53, 2.69]]) {
      box(c - 0.303, a, 0.043, c + 0.303, b, 0.078, dark)
      box(c - 0.247, a + 0.05, 0.075, c + 0.247, b - 0.05, 0.108, panel)
    }
    box(c - 0.32, 3.02, 0.011, c + 0.32, 3.38, 0.042, 0x352b28)
  }
}

function stair({ face, box }) {
  for (let i = 0; i < 4; i++) {
    const h = 0.72 - 0.18 * i, z = 0.57 + 0.29 * i
    box(6.03, -0.1, i ? z - 0.29 : -0.28, 17.37, h, z, coping)
    box(6.03, h - 0.04, z, 17.37, h, z + 0.024, stone)
  }
  for (const x of [6.28, 9.91, 13.49, 17.12]) {
    for (const [z, y] of [[0.29, 1.54], [1.32, 0.97]]) {
      box(x - 0.032, 0.15, z - 0.03, x + 0.032, y, z + 0.03, iron)
    }
    for (const y of [1.54, 1.34]) {
      const end = y - 0.57
      face([[x - 0.03, y, 0.29], [x + 0.03, y, 0.29], [x + 0.03, end, 1.32], [x - 0.03, end, 1.32]], iron)
      face([[x, y, 0.29], [x, y - 0.05, 0.29], [x, end - 0.05, 1.32], [x, end, 1.32]], iron)
    }
  }
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const { box, length } = f
  nave(f)
  tower(f, true)
  tower(f, false)
  // Front screen, sitting back from the shoulders of the buttresses.
  box(6.18, -0.5, -0.47, 17.65, 8.16, -0.28, brick)
  box(6.18, -0.5, -0.41, 17.65, 1.23, -0.15, base)
  for (let y = 1.38; y < 8.1; y += 0.083) {
    f.face([[0, y, -0.26], [length, y, -0.26], [length, y + 0.011, -0.26], [0, y + 0.011, -0.26]], joint)
  }
  for (const y of [7.19, 7.84]) box(0, y, -0.29, length, y + 0.12, -0.06, stone)
  box(6.14, 7.96, -0.46, 17.75, 8.19, -0.19, brick)
  box(6.14, 8.19, -0.5, 17.75, 8.25, -0.08, stone)
  for (const x of [6.39, 9.91, 13.49, 17.12]) {
    box(x - 0.38, -0.5, -0.29, x + 0.38, 1.23, 0.36, base)
    box(x - 0.31, 1.23, -0.29, x + 0.31, 4.84, 0.22, brick)
    box(x - 0.34, 4.84, -0.29, x + 0.34, 5.05, 0.29, coping)
    box(x - 0.245, 5.05, -0.29, x + 0.245, 8.14, 0.11, brick)
    hip(f, x, -0.1, 0.36, 8.14, 8.4, 1)
  }
  for (const x of [8.12, 11.7, 15.28]) portal(f, x)
  for (const x of [3.21, 20.15]) lancets(f, x)
  stair(f)
}
