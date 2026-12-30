import { rowFrame } from '../../row-frame.js'

const brick = 0x974935, red = 0x77362d, chalk = 0xefe6d6, stone = 0xcbbdb0
const metal = 0x697975, lead = 0x454445, silver = 0x81918d, dark = 0x322b2b
const glass = 0x394854, gold = 0xe2c282

function panel({ face }, x, y, w, h, z, color, kind = 0) {
  const l = x - w / 2, r = x + w / 2
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function arch({ face }, x, y, r, h, z, w, color, kind = 0) {
  const n = r > 0.8 ? 16 : 10
  function p(i, a) {
    const t = Math.PI * i / n
    return [x + (r + a) * Math.cos(t), y + (h + a) * Math.sin(t), z]
  }
  for (let i = 0; i < n; i++) {
    if (!w) face([[x, y, z], p(i, 0), p(i + 1, 0)], color, kind)
    else face([p(i, 0), p(i + 1, 0), p(i + 1, w), p(i, w)], color)
  }
}

function cupola({ face, box }, x, d, type) {
  const big = type === 0, small = type === 2, n = big ? 24 : 14
  const profile = big ? [
    [3.7, 19.9], [3.7, 21], [3.39, 22.75], [3.14, 22.86], [3.14, 25.18],
    [3.4, 25.47], [3.38, 25.76], [3.03, 26], [3.76, 27.38], [3.88, 28.65],
    [3.59, 29.54], [2.6, 30.26], [1.35, 31.37], [0.55, 32.39], [0.12, 35.65]
  ] : small ? [
    [0.65, 13.3], [0.65, 15.15], [0.78, 15.22], [0.78, 15.42], [0.64, 15.5],
    [0.96, 16.11], [0.93, 16.64], [0.7, 17.03], [0.21, 17.43], [0.055, 18.65]
  ] : [
    [1.53, 19.1], [1.53, 20.6], [1.13, 21.25], [1.13, 23.46], [1.3, 23.64],
    [1.3, 23.86], [1.11, 24], [1.63, 24.6], [1.66, 25.25], [1.41, 25.66],
    [0.65, 26.12], [0.22, 26.87], [0.08, 28.5]
  ]
  const p = (i, [r, h], s = 0) => {
    const a = 2 * Math.PI * i / n
    return [x + (r + s) * Math.sin(a), h, -d + (r + s) * Math.cos(a)]
  }
  for (let i = 0; i < n; i++) {
    for (let j = 1; j < profile.length; j++) {
      const a = profile[j - 1], b = profile[j]
      const color = j > (big ? 7 : small ? 4 : 6) ? silver : j === (big ? 4 : small ? 1 : 3) ? brick : chalk
      const flare = (a[0] - b[0]) / Math.hypot(a[0] - b[0], a[1] - b[1])
      const sheen = 0.79 + 0.18 * Math.cos(2 * i * Math.PI / n + 0.98) + 0.27 * flare
      face([p(i, a), p(i + 1, a), p(i + 1, b), p(i, b)], color, 0, sheen)
      if (color === silver && j < profile.length - 1)
        face([p(i, a, 0.015), p(i + 0.035, a, 0.015), p(i + 0.035, b, 0.015), p(i, b, 0.015)], lead)
    }
    if (!small && !(i % 2)) {
      const [r, y] = profile[big ? 3 : 2], h = y + (big ? 1.66 : 1.54)
      const corner = (t, b, s) => p(i + t, [r, b], s)
      for (const [s, w, color] of [[0.033, 0.71, chalk], [0.065, 0.52, dark]]) {
        face([corner(1-w, y, s), corner(1+w, y, s), corner(1+w, h, s), corner(1-w, h, s)], color)
        for (let j = 0; j < 6; j++) {
          const pt = k => corner(1 + w * Math.cos(k * Math.PI / 6), h + 0.74 * w * Math.sin(k * Math.PI / 6), s)
          face([corner(1, h, s), pt(j), pt(j + 1)], color)
        }
      }
    }
  }
  const h = profile.at(-1)[1], k = big ? 1 : small ? 0.39 : 0.54
  box(x - k * 0.068, h - 0.13, -d - 0.07, x + k * 0.068, h + k * 2.85, -d + 0.07, gold)
  for (const [w, y] of [[0.94, 1.94], [0.38, 2.52]])
    box(x - k*w, h + y*k, -d - 0.08, x + k*w, h + (y+0.11)*k, -d + 0.08, gold)
  const bar = (a, b) => [x + a * k, h + (0.89 + b - a * 0.45) * k, -d + 0.09]
  face([bar(-0.46, 0), bar(0.46, 0), bar(0.46, 0.12), bar(-0.46, 0.12)], gold)
}

// East 97th Street: x runs along the frontage; negative z goes into the nave.
function nave({ face, box, length }, ring) {
  const [a, b] = ring, u = b[0] - a[0], v = b[1] - a[1]
  const scale = length / (u * u + v * v)
  function point(i, h) {
    const x = ring[i][0] - a[0], z = ring[i][1] - a[1]
    return [(u * x + v * z) * scale, h, (u * z - v * x) * scale]
  }
  const junction = (i, d, h) => {
    const [x, , z] = point(i ? 2 : 9, h)
    return [i * length + (i * length - x) * d / z, h, -d]
  }
  const rear = (i, h) => junction(i, 18.9, h)
  for (let i = 2; i < 9; i++) {
    face([point(i, -1), point(i + 1, -1), point(i + 1, 13.16), point(i, 13.16)], brick)
    if (i > 2 && i < 8) face([point(i, 13.16), point(i + 1, 13.16), [7.27, 15.25, -21]], metal)
  }
  for (const i of [0, 1]) {
    const j = i ? 2 : 9, k = i ? 3 : 8
    const q = (d, h) => junction(i, d, h)
    face([q(0, -1), point(j, -1), point(j, 13.16), q(3.65, 13.16)], brick)
    face([q(0, -1), q(3.65, 13.16), q(3.65, 14.6), q(0, 11.28)], brick)
    face([q(3.65, 13.16), rear(i, 13.16), rear(i, 18.84), q(3.65, 18.84)], brick)
    face([rear(i, 13.16), point(j, 13.16), point(k, 13.16)], metal)
    face([rear(i, 13.16), point(k, 13.16), [7.27, 15.25, -21]], metal)
  }
  face([rear(0, 13.16), rear(1, 13.16), [7.27, 15.25, -21]], metal)
  face([rear(0, 13.16), rear(1, 13.16), rear(1, 18.84), rear(0, 18.84)], brick)
  const edge = (i) => junction(i === 1 || i === 2 ? 1 : 0, i < 2 ? 3.65 : 18.9, 18.84)
  const hip = (i) => [i === 1 || i === 2 ? 10.7 : 3.8, 20.39, i < 2 ? -8.1 : -14.7]
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    face([edge(i), edge(j), hip(j), hip(i)], metal)
  }
  face([hip(0), hip(1), hip(2), hip(3)], metal)
  box(0, 14.5, -3.73, length - 0.05, 18.84, -3.6, brick)
}

function porch(f) {
  const { box, face } = f
  box(3.16, -1, -0.85, 11.84, 6.2, -0.39, stone)
  box(4.46, 1, -0.42, 10.54, 4.25, -0.35, dark)
  box(4.36, -0.1, -0.54, 10.64, 1.18, 0.44, stone)
  for (let i = 0; i < 7; i++) {
    const z = 0.44 + i * 0.257
    box(4.34, -0.1, z, 10.66, 1.18 * (7 - i) / 8, z + 0.257, i % 2 ? stone : 0xb3a697)
  }
  for (const x of [5, 10]) {
    for (const [y, z] of [[1.18, 0.34], [0.24, 1.98]])
      box(x - 0.024, y - 0.14, z, x + 0.024, y + 0.86, z + 0.05, dark)
    for (const sign of [-1, 1]) {
      const a = x + sign * 0.026
      face([[a, 2.04, 0.34], [a, 1.1, 2.03], [a, 1.16, 2.03], [a, 2.1, 0.34]], dark)
    }
  }
  for (const x of [4.01, 10.99]) {
    box(x - 0.72, -0.5, -0.5, x + 0.72, 5.06, 0.36, chalk)
    box(x - 0.84, 2.88, -0.5, x + 0.84, 3.08, 0.52, stone)
    box(x - 0.45, -0.35, 0.36, x + 0.45, 1.45, 1.83, stone)
    box(x - 0.51, 1.42, 0.32, x + 0.51, 1.53, 1.86, chalk)
    box(x - 0.06, 1.53, 1.46, x + 0.06, 2.68, 1.58, dark)
    box(x - 0.18, 2.34, 1.34, x + 0.18, 2.79, 1.7, dark)
    panel(f, x, 2.4, 0.25, 2.72, 1.71, gold, 9.25)
    for (const s of [-1, 1]) box(x + s * 0.18 - 0.035, 4.48, 0.3, x + s * 0.18 + 0.035, 4.66, 0.53, stone)
  }
  for (const [x, r, h] of [[5.52, 0.79, 0.66], [7.5, 0.98, 0.93], [9.48, 0.79, 0.66]]) {
    const y = 4.06
    for (const sign of [-1, 1]) {
      const a = x + sign * r / 2
      box(a - r / 2 + 0.015, 1.18, -0.34, a + r / 2 - 0.015, y, -0.29, 0x46261d)
      for (let i = 0; i < 3; i++) {
        const b = 1.33 + i * 0.86
        panel(f, a, b, r - 0.22, b + 0.67, -0.26, 0x341e19)
        panel(f, a, b + 0.04, r - 0.33, b + 0.62, -0.25, 0x583427)
      }
      const shaft = x + sign * r
      box(shaft - 0.06, 1.18, -0.34, shaft + 0.06, y, 0.28, stone)
    }
    arch(f, x, y, r, h, -0.28, 0, glass, 9.375)
    for (let j = 0; j < 12; j++) {
      const p = i => [x + r * Math.cos(i * Math.PI / 12), y + h * Math.sin(i * Math.PI / 12), -0.25]
      face([[x, y, -0.25], p(j), p(j + 0.19)], gold)
    }
    arch(f, x, y, r, h, 0.16, 0.18, chalk)
    arch(f, x, y, r + 0.13, h + 0.13, 0.2, 0.04, stone)
  }
  // Shallow pointed span over the three door heads, with its own soffit.
  for (let i = 0; i < 20; i++) {
    const p = (j, dy, z) => [4.28 + j * 0.322, 4.95 + 0.86 * Math.sin(j * Math.PI / 20) + dy, z]
    face([p(i, 0, 0.44), p(i + 1, 0, 0.44), p(i + 1, 0, -0.34), p(i, 0, -0.34)], stone)
    face([p(i, 0, 0.44), p(i + 1, 0, 0.44), [p(i + 1, 0, 0)[0], 6.17, 0.44], [p(i, 0, 0)[0], 6.17, 0.44]], chalk)
    face([p(i, 0.09, 0.47), p(i + 1, 0.09, 0.47), p(i + 1, 0.18, 0.47), p(i, 0.18, 0.47)], stone)
  }
  box(3.08, 6.08, -0.41, 11.92, 7.14, 0.44, stone)
  for (const y of [6.09, 6.99]) box(3, y, 0.4, 12, y + 0.15, 0.61, chalk)
  for (let i = 0; i < 18; i++) {
    const x = 4.64 + i * 0.336
    panel(f, x, 6.38, 0.19, 6.64, 0.46, red)
    arch(f, x, 6.64, 0.095, 0.12, 0.46, 0, red)
  }
  for (const x of [3.89, 11.11]) {
    box(x - 0.59, 6.31, 0.39, x + 0.59, 6.9, 0.51, chalk)
    panel(f, x, 6.41, 0.95, 6.78, 0.52, stone)
    arch(f, x, 7.14, 0.42, 0.39, 0.39, 0.12, chalk)
  }
  for (const s of [1, -1]) arch(f, 7.5, 6.62, 0.5, s * 0.52, 0.64, 0, chalk)
  panel(f, 7.5, 6.29, 0.13, 6.96, 0.65, stone)
  panel(f, 7.5, 6.64, 0.52, 6.74, 0.66, stone)
}

function gable(f) {
  const { box, face } = f
  box(3.16, 7.1, -0.9, 11.84, 12.65, 0.11, brick)
  face([[3.16, 12.65, 0.11], [11.84, 12.65, 0.11], [7.5, 16.14, 0.11]], brick)
  for (const s of [-1, 1]) {
    const point = (t, b, z) => [7.5 + s * t * 4.34, 16.1 - t * 3.47 + b, z]
    face([point(0, 0, 0.1), point(1, 0, 0.1), point(1, -1.4, -0.9), point(0, -1.4, -0.9)], metal)
    for (const [b, h, z, color] of [[-1.27, 0.16, 0.29, chalk], [-0.96, 0.77, 0.31, stone], [-0.18, 0.23, 0.43, chalk], [0.05, 0.13, 0.51, lead]]) {
      face([point(0, b, z), point(1, b, z), point(1, b + h, z), point(0, b + h, z)], color)
      face([point(0, b, z), point(1, b, z), point(1, b, 0), point(0, b, 0)], stone)
    }
    for (let j = 0; j < 13; j++) {
      const [x, y] = point((j + 0.5) / 13, -0.56, 0)
      for (const sign of [-1, 1]) {
        arch(f, x, y, 0.16, sign * 0.16, 0.351, 0, lead)
        arch(f, x, y, 0.08, sign * 0.08, 0.368, 0, chalk)
      }
    }
  }
  for (const [x, w, y] of [[5.71, 1.44, 11.99], [7.5, 1.82, 12.73], [9.29, 1.44, 11.99]]) {
    panel(f, x, 7.26, w, y, 0.14, glass, 9.375)
    arch(f, x, y, w / 2, w / 2, 0.14, 0, glass, 9.375)
    for (const [dw, width, z, color] of [[0, 0.1, 0.19, dark], [0.09, 0.11, 0.235, stone], [0.2, 0.068, 0.32, chalk]])
      arch(f, x, y, w / 2 + dw, w / 2 + dw, z, width, color)
    for (const b of [7.31, 8.47, 9.73, 11.05, y]) {
      panel(f, x, b - 0.04, w, b + 0.04, 0.17, dark)
      if (b >= y) continue
      const m = b + 0.53
      face([[x - 0.36, m, 0.166], [x, m + 0.44, 0.166], [x + 0.36, m, 0.166], [x, m - 0.44, 0.166]], b < 9 ? 0x784f42 : 0x536872, 9.375)
    }
    for (const j of [-1, 0, 1]) panel(f, x + j * w / 4, 7.28, 0.035, y, 0.175, lead)
  }
  for (const x of [4.91, 6.52, 8.48, 10.09]) {
    const h = x < 5 || x > 10 ? 12 : 12.73
    for (const a of [x - 0.053, x + 0.053]) box(a - 0.044, 7.07, 0.135, a + 0.044, h, 0.39, chalk)
    for (const b of [7.17, 7.43, 8.02, 9.89, 11.14, h - 0.2]) box(x - 0.142, b, 0.19, x + 0.142, b + 0.12, 0.45, stone)
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  const { face, box, length } = f
  nave(f, spec.ring)
  box(0, -1, -3.68, length, 11.28, -0.9, brick)
  for (const side of [-1, 1]) {
    const x = 7.5 + side * 5.36, tower = 7.5 + side * 6.76
    const left = side === -1 ? 0 : 11.8, right = side === -1 ? 3.2 : length
    box(left, -1, -1, right, 11.28, 0, brick)
    box(left, 0, 0, right, 3.02, 0.042, stone)
    for (const [y, h] of [[2.84, 3.19], [6.13, 6.22], [6.93, 7.01], [10.17, 10.47], [11.1, 11.32]]) box(left, y, 0, right, h, 0.12, chalk)
    for (const i of [-1, 0, 1]) {
      const a = x + i * 0.79, y = i ? 4.03 : 4.29, w = i ? 0.23 : 0.29
      panel(f, a, 3.23, w * 2, y, 0.07, dark, 9.375)
      arch(f, a, y, w, w, 0.07, 0, dark, 9.375)
      arch(f, a, y, w, w, 0.13, 0.11, chalk)
      for (const sign of [-1, 1]) panel(f, a + sign * (w + 0.055), 3.2, 0.11, y, 0.13, chalk)
    }
    box(x - 0.61, 7.34, 0, x + 0.61, 9.01, 0.12, stone)
    panel(f, x, 7.58, 0.52, 8.2, 0.14, dark, 9.375)
    arch(f, x, 8.2, 0.26, 0.35, 0.14, 0, dark, 9.375)
    arch(f, x, 9.01, 0.61, 0.63, 0.15, 0, stone)
    arch(f, x, 9.01, 0.61, 0.63, 0.24, 0.09, chalk)
    for (const a of [x - 0.52, x + 0.52]) box(a - 0.056, 7.34, 0.12, a + 0.056, 9.08, 0.27, chalk)
    for (const y of [7.27, 8.9]) box(x - 0.72, y, 0, x + 0.72, y + 0.13, 0.31, chalk)
    box(tower - 0.64, 11.25, -1.63, tower + 0.64, 14.36, -0.13, brick)
    for (const h of [11.38, 12.82, 13.34, 14.13]) box(tower - 0.72, h, -1.67, tower + 0.72, h + 0.17, 0.14, stone)
    cupola(f, tower, 0.86, 2)
    const eave = (i, y, z) => [7.5 + side * i, y, z]
    face([eave(0, 11.27, 0), eave(7.5, 11.27, 0), eave(7.5, 14.69, -3.7), eave(0, 14.69, -3.7)], silver)
    face([eave(0, 15.44, -0.22), eave(4.32, 11.26, -0.22), eave(4.32, 11.26, -3.71), eave(0, 15.44, -3.71)], metal)
  }
  box(0, 14.21, -3.67, 14.94, 14.83, -3.5, brick)
  for (const x of [2.25, 5.58, 9.26, 12.55]) {
    arch(f, x, 17.12, 1.36, 1.21, -3.53, 0, stone)
    for (const r of [0.8, 1.04, 1.28]) arch(f, x, 17.12, r, r * 0.92, -3.44, 0.1, chalk)
  }
  for (const h of [15.55, 16.81]) box(0, h, -3.68, 14.94, h + 0.27, -3.19, chalk)
  for (let i = 0; i < 22; i++) panel(f, 0.62 + i * 0.65, 16.13, 0.22, 16.42, -3.52, chalk)
  for (const [x, d] of spec.fit.outerDrums) cupola(f, x, d, 1)
  cupola(f, 7.21, 11.42, 0)
  porch(f)
  gable(f)
}
