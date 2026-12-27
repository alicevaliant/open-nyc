import { Batch } from './tiles.js'
import { rad } from './geo.js'

// Local metres (+u to Bradhurst, +v toward W 145th). harbor/14-4826-6153:
// 1082378282 park, 1187269562 swimming pool, 15536290992 spray playground,
// 36292860 grouped bathhouse. Wrap the existing shells; don't delete adjacent lots.
// Elevations, circulation and arcade based on LPC LP-2238, pp.13–17, 23–36:
// https://s-media.nyc.gov/agencies/lpc/lp/2238.pdf . Compress the scarp to
// meet the flat street model. Planting, stage graphic and finishes illustrative.
const c = Math.cos(29 * rad),
  s = Math.sin(29 * rad),
  tau = Math.PI * 2
const brick = 0xa7563e,
  russet = 0x813e32,
  stone = 0xd4c7ad,
  iron = 0x273935,
  glass = 0x283c47,
  wood = 0xab6237,
  paving = 0xc2b7a6,
  slate = 0x656360,
  grade = -0.79,
  dance = 1.61,
  pool = 2.65

export function jackie() {
  const m = new Batch()
  const point = ([u, v, y], col, light = 1, kind = 0) =>
    m.vertex(5154 + c * u - s * v, y, -12285 + s * u + c * v, col, light, kind)
  function quad(a, b, d, e, col, light, kind) {
    m.quad(...[a, b, d, e].map((p) => point(p, col, light, kind)))
  }
  function flat(a, b, l, r, y, col, kind) {
    quad([a, l, y], [a, r, y], [b, r, y], [b, l, y], col, 1, kind)
  }
  function wall(x, l, r, y, h, col, light) {
    quad([x, l, y], [x, r, y], [x, r, h], [x, l, h], col, light)
  }
  function box(a, b, l, r, y, h, col, kind) {
    flat(a, b, l, r, h, col, kind)
    wall(a, l, r, y, h, col, 0.85)
    wall(b, l, r, y, h, col, 0.96)
    for (const v of [l, r]) quad([a, v, y], [b, v, y], [b, v, h], [a, v, h], col, v === l ? 0.69 : 0.88)
  }
  function post(u, v, y, h, w, col) {
    box(u - w, u + w, v - w, v + w, y, h, col)
  }
  const polar = (u, v, r, t, h) => [u + r * Math.cos(t), v + r * Math.sin(t), h]
  function round(u, v, y, h, r, col, n = 10, top = r) {
    const center = point([u, v, h], col)
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n,
        b = (tau * (i + 1)) / n
      const p = point(polar(u, v, top, a, h), col),
        q = point(polar(u, v, top, b, h), col)
      m.indices.push(center, q, p)
      if (y !== h)
        quad(
          polar(u, v, r, a, y),
          polar(u, v, r, b, y),
          polar(u, v, top, b, h),
          polar(u, v, top, a, h),
          col,
          0.85 + 0.14 * Math.cos(a - 1),
        )
    }
  }
  function lamp(u, v, y) {
    post(u, v, y, y + 0.62, 0.15, iron)
    post(u, v, y + 0.6, y + 3.81, 0.065, iron)
    round(u, v, y + 3.54, y + 3.83, 0.09, iron, 6, 0.23)
    box(u - 0.15, u + 0.15, v - 0.15, v + 0.15, y + 3.8, y + 4.34, 0xffdfa1, 9)
    round(u, v, y + 4.32, y + 4.54, 0.34, iron, 6, 0.05)
  }
  function bench(u, v, y, side) {
    for (const t of [-0.88, 0.88])
      box(u - 0.27, u + 0.26, v + t - 0.055, v + t + 0.055, y, y + 0.5, iron)
    box(u - 0.31, u + 0.31, v - 1.18, v + 1.18, y + 0.43, y + 0.52, wood)
    for (const h of [0.61, 0.8])
      box(u + 0.25 * side - 0.05, u + 0.25 * side + 0.05, v - 1.18, v + 1.18, y + h, y + h + 0.15, wood)
  }
  function rail(u, l, r, y) {
    const n = Math.ceil((r - l) / 1.75)
    for (let i = 0; i <= n; i++) post(u, l + ((r - l) * i) / n, y, y + 1.07, 0.043, iron)
    for (const h of [0.41, 1.05]) box(u - 0.045, u + 0.045, l, r, y + h, y + h + 0.06, iron)
  }
  // Runs from the sidewalk towards the west. Centre handrail on broad stairs.
  function stairs(x, l, r, lo, hi, n) {
    for (let i = 0; i < n; i++)
      box(x - (i + 1) * 0.42, x - i * 0.42, l, r, lo - 0.35, lo + ((hi - lo) * (i + 1)) / n, stone)
    if (r - l > 5) {
      const v = (l + r) / 2
      for (const i of [0, 0.5, 1])
        post(x - i * n * 0.42, v, lo + (hi - lo) * i, lo + 0.96 + (hi - lo) * i, 0.04, iron)
      for (const d of [-0.04, 0.04])
        quad(
          [x, v + d, lo + 0.96],
          [x - 0.42 * n, v + d, hi + 0.96],
          [x - 0.42 * n, v + d, hi + 0.89],
          [x, v + d, lo + 0.89],
          iron,
        )
    }
  }
  // A vaulted soffit plus alternating radial brick courses; the arched opening
  // is cut into the raised fascia, ahead of the recessed, unbroken wall.
  function arch(x, v, h, r, depth, w, col, cap = 0) {
    const at = (u, t, R) => [u, v + R * Math.cos(t), h + R * Math.sin(t)]
    for (let i = 0; i < 18; i++) {
      const a = (tau * i) / 36,
        b = (tau * (i + 1)) / 36
      const A = at(x, a, r),
        B = at(x, b, r),
        C = at(x, b, r + w),
        D = at(x, a, r + w)
      quad(A, B, C, D, col, i % 2 ? 0.94 : 1.07)
      quad(A, B, at(x - depth, b, r), at(x - depth, a, r), russet, 0.74)
      if (cap) quad(C, D, [x, D[1], cap], [x, C[1], cap], brick)
      else quad(C, D, at(x - depth, a, r + w), at(x - depth, b, r + w), stone)
    }
  }
  function windowArc(u, v, y, h, r, col) {
    wall(u, v - r, v + r, y, h, col)
    for (let i = 0; i < 8; i++) {
      const t = (tau * i) / 16,
        b = t + tau / 16
      m.indices.push(
        ...[
          [u, v, h],
          [u, v + r * Math.cos(t), h + r * 0.55 * Math.sin(t)],
          [u, v + r * Math.cos(b), h + r * 0.55 * Math.sin(b)],
        ].map((p) => point(p, col)),
      )
    }
  }

  function bathhouse() {
    // Wrap, don't fill, the footprint used for survey picking and collision.
    box(17.5, 32.43, -76.44, 38.35, -1.95, 8.24, brick)
    box(32.4, 34.03, -26.5, -6, -1.95, 8.25, brick)
    box(18.15, 31.8, -75.85, 37.7, 8.22, 8.32, slate)
    box(17.46, 18.12, -76.48, 38.42, 8.21, 8.64, stone)
    for (let i = 0; i <= 14; i++) {
      const v = -75.78 + 8.09 * i
      box(16.85, 17.55, v - 0.37, v + 0.37, pool, 7.62, brick)
      box(16.75, 17.57, v - 0.42, v + 0.42, 7.62, 7.81, stone)
      if (i === 14) break
      const door = i === 0 || i === 6 || i === 7 || i === 13
      windowArc(17.46, v + 4, door ? pool : 5.13, 6.54, door ? 1.02 : 1.96, glass)
      box(17.35, 17.48, v + 3.94, v + 4.06, door ? pool : 5.14, 7.05, iron)
      if (!door) box(17.27, 17.54, v + 1.94, v + 6.06, 4.98, 5.14, stone)
    }
    for (const [start, end, count] of [
      [-72.6, -26.4, 6],
      [-26.4, -6, 2],
      [-6, 34.5, 6],
    ]) {
      const central = count === 2,
        w = (end - start) / count,
        face = central ? 34.06 : 32.46,
        front = face + 1.1
      box(face - 0.61, front + 0.1, start, end, 8.25, 8.5, stone)
      box(face - 0.61, front + 0.1, start, end, 9.23, 9.41, stone)
      for (let v = start; v < end; v += 0.84) {
        wall(front - 0.1, v, v + 0.27, 8.5, 9.23, stone)
        wall(face + 0.46, v, v + 0.27, 8.5, 9.23, stone)
        quad(
          [front - 0.1, v, 8.5],
          [face + 0.46, v, 8.5],
          [face + 0.46, v, 9.23],
          [front - 0.1, v, 9.23],
          stone,
          0.76,
        )
      }
      for (let i = 0; i < count; i++) {
        const v = start + w * (i + 0.5),
          r = w * 0.5 - 0.52,
          rise = 7.91 - r
        arch(front, v, rise, r, 1.16, 0.52, brick, 8.28)
        if (i > 0) {
          const paired = start < -70 && i % 2
          round(face + 0.34, v - w * 0.5, paired ? rise - 0.53 : -1.82, rise, 0.88, brick)
          if (paired)
            box(face, front + 0.29, v - w * 0.5 - 1, v - w * 0.5 + 1, rise - 0.63, rise - 0.28, stone)
        }
        if (central) {
          windowArc(face, v, grade, 1.33, 0.99, iron)
          wall(face + 0.01, v - 0.79, v + 0.79, grade, 1.12, 0x2f675e)
          post(face + 0.04, v, grade, 1.2, 0.045, iron)
          for (const t of [-0.69, 0.69]) windowArc(face, v + t, 3.72, 6.36, 0.23, russet)
          box(face, face + 0.17, v - 0.64, v + 0.64, 2.04, 3.15, stone)
          windowArc(face + 0.2, v, 2.15, 2.66, 0.44, 0x946548)
        } else {
          windowArc(face, v, 4.24, 5.87, r - 0.28, glass)
          for (const t of [-1.35, 0, 1.35])
            box(face, face + 0.12, v + t - 0.08, v + t + 0.08, 4.19, t ? 6.92 : 7.39, russet)
          wall(face + 0.02, v - r + 0.25, v + r - 0.25, 5.18, 5.27, iron)
          box(face, face + 0.21, v - r + 0.14, v + r - 0.14, 4.1, 4.26, stone)
          for (const off of [-1.22, 0, 1.22]) {
            windowArc(face, v + off, 0.37, 1.76, 0.48, glass)
            box(face, face + 0.17, v + off - 0.54, v + off + 0.54, 0.24, 0.4, stone)
          }
        }
      }
    }
    for (const v of [-72.6, -26.4, -6, 34.5]) {
      const x = v < -70 || v > 30 ? 31.46 : 32.75,
        r = 3.52
      round(x, v, -1.94, 10.52, r, brick, 24)
      round(x, v, 10.5, 10.76, r + 0.06, stone, 24)
      round(x, v, 10.74, 10.83, r - 0.34, slate, 24)
      for (let j = 0; j < 24; j++) {
        const [a, b] = polar(x, v, r - 0.13, (tau * j) / 24)
        post(a, b, 10.72, 11.15, 0.19, brick)
      }
      wall(x + r + 0.01, v - 0.51, v + 0.51, 3.64, 8.77, glass)
      for (let h = 3.5; h < 8.85; h += 0.82)
        box(x + r - 0.15, x + r + 0.1, v - 0.55, v + 0.55, h, h + 0.088, russet)
    }
    for (const v of [-76.55, 38.46]) {
      for (const u of [21, 25, 29])
        quad([u - 0.6, v, 3.9], [u + 0.6, v, 3.9], [u + 0.6, v, 6.8], [u - 0.6, v, 6.8], glass)
      box(17.35, 31, v - 0.36, v + 0.36, 8.24, 8.66, stone)
    }
    round(18.3, -76, 2, 8.73, 1.35, russet)
    round(18.3, -76, 8.7, 9.62, 1.55, stone, 12, 0.44)
  }

  function swim() {
    // Raised solid platform stopping at the lip; the water surface is low
    // enough that a normal stride cannot walk across the pool.
    box(-23, 18, -76, 44, -1.9, pool - 0.94, brick)
    box(-23, 17.51, -76, -34, pool - 1, pool, paving, -0.75)
    box(-23, 17.51, 37.8, 44, pool - 1, pool, paving, -0.75)
    for (const d of [-1, 1]) {
      const [a, b] = d === 1 ? [12.4, 17.5] : [-22.99, -12.4]
      box(a, b, -34, 37.8, pool - 1, pool, paving, -0.75)
      const u = d * 12.94
      box(u - 0.57, u + 0.57, -34.92, 25.4, pool, pool + 0.055, 0xdca647)
      for (const v of [-28, -5, 18]) {
        for (const w of [v - 0.36, v + 0.36]) {
          box(u - 0.032, u + 0.032, w - 0.042, w + 0.042, pool, pool + 0.81, stone)
          box(
            u - d * 0.92 - 0.032,
            u - d * 0.92 + 0.032,
            w - 0.042,
            w + 0.042,
            pool - 0.61,
            pool + 0.81,
            stone,
          )
          box(
            Math.min(u, u - d * 0.92) - 0.04,
            Math.max(u, u - d * 0.92) + 0.04,
            w - 0.042,
            w + 0.042,
            pool + 0.79,
            pool + 0.87,
            stone,
          )
        }
      }
    }
    const water = pool - 0.53
    box(-12.4, 12.4, -34.91, -33.98, pool, pool + 0.055, 0xdca647)
    flat(-12.41, 12.41, -34, 25.41, water, 0x54bacc)
    round(0, 25.4, water + 0.014, water + 0.014, 12.4, 0x54bacc, 48)
    const rim = (t, r, y) => polar(0, 25.4, r, t, y)
    for (let i = 0; i < 24; i++) {
      const a = (tau * i) / 48,
        b = (tau * (i + 1)) / 48
      const corner = (t) => rim(t, 12.4 / Math.max(Math.abs(Math.cos(t)), Math.sin(t)), pool)
      quad(rim(a, 12.4, pool), rim(b, 12.4, pool), corner(b), corner(a), paving)
      quad(rim(a, 12.4, pool), rim(b, 12.4, pool), rim(b, 12.4, water), rim(a, 12.4, water), 0x9ddada)
      quad(
        rim(a, 12.4, pool + 0.05),
        rim(b, 12.4, pool + 0.05),
        rim(b, 13.49, pool + 0.05),
        rim(a, 13.49, pool + 0.05),
        0xdca647,
      )
    }
    for (let u = -10; u <= 10; u += 2.5) {
      flat(u - 0.09, u + 0.09, -32, 23, water + 0.018, 0x226a8b)
      for (const v of [-32, 23]) flat(u - 0.63, u + 0.63, v - 0.08, v + 0.08, water + 0.022, 0x226a8b)
    }
    for (let i = 0; i < 160; i++) {
      const u = 11.68 * Math.sin(i * 172.83),
        v = 29.52 * Math.cos(i * 7.38) - 3
      flat(u - 0.34, u + 0.34, v, v + 0.035, water + 0.03, i % 3 ? 0x85d6de : 0xb5eeee)
    }
    for (let j = 0; j < 6; j++) {
      const y = pool + 0.33 * (j + 1)
      box(-22.7, -17.16 - 0.9 * j, -34, 33, pool, y, j % 2 ? paving : 0xb0a696)
      for (const v of [-25, -3, 18])
        flat(-18.06 - 0.9 * j, -17.16 - 0.9 * j, v, v + 1.45, y + 0.015, 0xf2c359)
      box(-0.34, 17.3, -75.6, -70.7 - 0.8 * j, pool, y, stone)
    }
    rail(-22.38, -34, 33, pool + 1.98)
    for (const v of [-34, 33]) post(-21.93, v, pool, 5.34, 0.82, brick)
    for (const v of [-18, 11]) lamp(-20.38, v, 3.98)
    box(-9, 17, -39.07, -38.91, pool + 0.92, pool + 1, iron)
    for (let u = -9; u <= 17; u += 1) post(u, -39, pool, pool + 1, 0.047, iron)
    // Painted splash pad in the old diving tank. Shade sails and spray palms.
    quad(
      [-8.8, -42, pool + 0.04],
      [-8.8, -51, pool + 0.04],
      [1, -68.6, pool + 0.04],
      [12, -68.6, pool + 0.04],
      0x76a9b1,
    )
    m.indices.push(
      ...[
        [-8.8, -42],
        [12, -68.6],
        [12, -42],
      ].map((p) => point([...p, pool + 0.04], 0x76a9b1)),
    )
    for (const [u, v, col] of [
      [-3, -49, 0xd54f39],
      [5, -57, 0xe9ac37],
      [8, -47, 0x268f76],
      [5, -64, 0x2474be],
    ]) {
      round(u, v, pool + 0.067, pool + 0.067, 2.5, col, 16)
      post(u, v, pool, pool + 2.7, 0.145, col)
      round(u, v, pool + 2.36, pool + 2.84, 1.61, 0xf8e2bc, 10, 0.35)
      for (let i = 0; i < 8; i++) {
        const a = (tau * i) / 8
        quad(
          polar(u, v, 1.6, a, pool + 2.38),
          polar(u, v, 1.6, a + 0.04, pool + 2.38),
          polar(u, v, 1.83, a + 0.07, pool + 0.08),
          polar(u, v, 1.83, a, pool + 0.08),
          0xb3ecf3,
        )
      }
    }
    post(13, -68, pool, 13, 0.094, stone)
    for (let i = 0; i < 7; i++)
      box(10.36, 13, -68.05, -67.96, 11 + i * 0.23, 11.23 + i * 0.23, i % 2 ? stone : 0xa43e38)
    box(11.94, 13.01, -68.09, -67.91, 11.7, 12.63, 0x315077)
    // South service gate, with an open route from the W 145th plaza.
    stairs(8.4, 45, 52, grade, pool, 20)
    box(-9, 0, 44, 52, -1.6, pool, paving)
    for (let u = -22; u <= 18; u += 4) {
      if (u === -6) continue
      post(u, 43.66, pool, pool + 2.2, 0.35, brick)
      post(u, 43.66, pool + 2.2, pool + 2.39, 0.43, stone)
      if (u < -10 || (u >= -2 && u < 18)) {
        for (let j = 1; j < 10; j++) {
          const a = u + j * 0.4
          quad(
            [a - 0.035, 43.66, pool],
            [a + 0.035, 43.66, pool],
            [a + 0.035, 43.66, pool + 1.72],
            [a - 0.035, 43.66, pool + 1.72],
            iron,
          )
        }
        box(u, u + 4, 43.57, 43.76, pool + 1.55, pool + 1.67, iron)
      }
    }
  }

  function bandshell() {
    // Drum encloses the low stock cylinder. Segment the half dome behind a
    // deep cast stone proscenium. An original number 42 sunburst, not a mural copy.
    const v = -109.25,
      x = -5,
      stage = 2.46,
      spring = 5.65,
      r = 6.6
    round(x, v, dance, spring, r, russet, 24)
    for (let j = 0; j < 6; j++) {
      const globe = (i, k) =>
        polar(x, v, r * Math.cos((k * tau) / 24), (i * tau) / 24, spring + r * Math.sin((k * tau) / 24))
      for (let i = 0; i < 24; i++)
        quad(
          globe(i, j),
          globe(i + 1, j),
          globe(i + 1, j + 1),
          globe(i, j + 1),
          slate,
          0.69 + 0.04 * j + 0.09 * Math.sin(i * 1.31),
        )
    }
    const front = 2.72
    box(-5, front, v - 6.9, v + 6.9, dance, spring, russet)
    arch(front + 0.46, v, spring, 6, 8.18, 0.92, brick)
    arch(front + 0.55, v, spring, 6.92, 8.27, 0.32, stone)
    const sun = 0xf0ab2f,
      red = 0xa73229,
      ink = 0x283c56
    wall(front + 0.03, v - 6, v + 6, stage, spring, red)
    for (let i = 0; i < 36; i++) {
      const ray = (k, d) => [
        front + 0.03,
        v + d * Math.cos((tau * k) / 72),
        spring + d * Math.sin((tau * k) / 72),
      ]
      m.indices.push(
        ...[ray(i, 0), ray(i, 6), ray(i + 1, 6)].map((p) => point(p, sun, i % 2 ? 0.92 : 1.05)),
      )
    }
    for (let i = 0; i < 32; i++) {
      const ball = (k) => [
        front + 0.06,
        v + 2.92 * Math.cos((tau * k) / 32),
        6.45 + 2.92 * Math.sin((tau * k) / 32),
      ]
      m.indices.push(...[[front + 0.06, v, 6.45], ball(i), ball(i + 1)].map((p) => point(p, 0xffe7b0)))
    }
    // Positive v is left when viewed from Bradhurst.
    for (const [i, line] of ['1010111', '1010001', '1110111', '0010100', '0010111'].entries())
      for (let j = 0; j < line.length; j++)
        if (line[j] === '1')
          wall(
            front + 0.092,
            v + (2.48 - j) * 0.56,
            v + (3.5 - j) * 0.56,
            7.45 - i * 0.69,
            8.16 - i * 0.69,
            ink,
          )
    flat(-5, front, v - 6.9, v + 6.9, 4.96, russet)
    for (const d of [-1, 1]) {
      for (let i = 0; i < 9; i++) {
        const y = 4.85 + i * 0.4,
          z = v + d * (2.31 - 0.12 * Math.cos((i - 4) * 0.6))
        wall(front + 0.097, z - 0.1, z + 0.1, y, y + 0.095, red)
      }
      const t = v + d * 6.58
      box(2.35, 7.6, t - 2.25, t + 2.25, dance, stage - 0.02, brick)
      round(2.06, v + d * 6.88, dance, spring, 0.97, brick)
      round(2.06, v + d * 6.88, spring, spring + 0.22, 1.04, stone)
      for (let j = 0; j < 5; j++)
        box(
          3.1,
          7.6,
          v + d * (9 + 0.36 * j) - 0.18,
          v + d * (9 + 0.36 * j) + 0.18,
          dance,
          stage - 0.17 * j,
          stone,
        )
    }
    for (const side of [-1, 1]) {
      const z = v + side * 10.4
      round(1.55, z, dance, dance + 0.81, 0.46, stone, 10, 0.71)
      round(1.55, z, dance + 0.8, dance + 1.38, 0.85, 0x60803d, 8, 0.46)
      for (let j = 0; j < 6; j++) {
        const [a, b] = polar(1.55, z, 0.52, (tau * j) / 6)
        post(a, b, dance + 1.18, dance + 1.51, 0.14, j % 2 ? 0xe3903b : 0xf8cd56)
      }
    }
    // Broad curved apron, a contrasting nosing, and simple steps to each wing.
    for (let i = 0; i < 20; i++) {
      const edge = (k, h, d) => [
        2 + 6.18 * Math.sin((tau * k) / 40) + d,
        v + 8.16 * Math.cos((tau * k) / 40),
        h,
      ]
      const a = edge(i, stage, 0),
        b = edge(i + 1, stage, 0)
      quad(a, b, [2, b[1], stage], [2, a[1], stage], paving)
      quad(a, b, edge(i + 1, dance, 0), edge(i, dance, 0), russet)
      quad(
        edge(i, stage, 0.05),
        edge(i + 1, stage, 0.05),
        edge(i + 1, stage - 0.17, 0.05),
        edge(i, stage - 0.17, 0.05),
        stone,
      )
    }
  }
  // Curved retaining walls, swept seating ledges and capped piers. Positive
  // side is the avenue; benches are on the inside of the west wall only.
  function bays(u, l, r, n, side, base) {
    const span = (r - l) / n,
      top = base + (side > 0 ? 1.08 : 2.12)
    for (let i = 0; i <= n; i++) {
      const v = l + span * i
      round(u, v, -1.72, top + 0.2, 0.72, brick, 8)
      round(u, v, top + 0.2, top + 0.41, 0.79, stone, 8)
      if (i === n) break
      const at = (k, h, d = 0) => [
        u + side * (1.1 * Math.sin((tau * k) / 12) - d),
        v + (span * k) / 6,
        h,
      ]
      for (let k = 0; k < 6; k++) {
        const panel = (a, b, y, h, col) =>
          quad(
            at(k, y, a),
            at(k + 1, y, a),
            at(k + 1, h, b),
            at(k, h, b),
            col,
            0.83 + 0.16 * Math.sin(0.6 * k),
          )
        panel(0, 0, -1.64, top, brick)
        panel(-0.22, 0.22, top, top, stone)
        panel(0.2, 0.2, top - 0.19, top, stone)
        if (side < 0) {
          panel(0, 0.59, base + 0.47, base + 0.47, stone)
          panel(0.59, 0.59, base, base + 0.47, paving)
        }
      }
    }
  }

  // A collection of irregular overlapping, faceted crowns. Keep the lowest
  // branch well above both the path and the walkSurface headroom filter.
  function tree(u, v, y, i) {
    const k = Math.sin(13.37 * i),
      h = 7.4 + 1.65 * k
    post(u, v, y, y + 1.24, 0.24, 0x594739)
    round(u, v, y + 1.2, y + h, 0.24, 0x67503c, 6, 0.12)
    for (let j = 0; j < 3; j++) {
      const t = i + (tau * j) / 3,
        w = 3.48 + 0.65 * Math.cos(i + j * 4.13)
      const a = u + 1.75 * Math.cos(t),
        b = v + 1.75 * Math.sin(t),
        top = y + h + 1.24 + j * 1.18
      const col = [0x64893f, 0x557d42, 0x76994b, 0x88a850, 0x4b7547][(i + j) % 5]
      // Paired facets fork the trunk into the lower boughs.
      const start = y + h * 0.53 + 0.36 * j
      const tip = Math.max(5.75, top - w * 0.58)
      quad([u - 0.14, v, start], [u + 0.14, v, start], [a + 0.07, b, tip], [a - 0.07, b, tip], 0x594739)
      quad([u, v - 0.14, start], [u, v + 0.14, start], [a, b + 0.07, tip], [a, b - 0.07, tip], 0x725039)
      const apex = point([a - 0.52, b + 0.26, top + w], col, 1.05)
      const root = point([u, v, Math.max(5.58, top - w + 0.42)], col, 0.53)
      const ring = []
      for (let k = 0; k < 7; k++)
        ring.push(
          point(
            polar(a, b, w + 0.23 * Math.sin(i + k), t + (tau * k) / 7, top + 0.51 * Math.sin(2 * k)),
            col,
            0.82 + 0.14 * Math.sin(t + k),
          ),
        )
      for (let k = 0; k < 7; k++)
        m.indices.push(root, ring[k], ring[(k + 1) % 7], apex, ring[(k + 1) % 7], ring[k])
    }
  }
  function garden(u, v, y, i) {
    box(u - 1.32, u + 1.32, v - 1.34, v + 1.34, y, y + 0.14, slate)
    flat(u - 1.16, u + 1.16, v - 1.17, v + 1.17, y + 0.16, 0x725743)
    tree(u, v, y + 0.15, i)
  }
  function promenade() {
    box(-19, 29, -140, -76, -1.7, dance, paving, -0.75)
    box(-19, 26.12, -152, -140, -1.7, dance, paving, -0.75)
    box(-19, 29, -231, -152, -1.7, dance, paving, -0.75)
    stairs(32, -152, -140, grade, dance, 14)
    for (const v of [-152, -140]) {
      box(25.6, 32.14, v - 0.36, v + 0.36, grade, dance + 0.2, brick)
      box(25.54, 32.21, v - 0.4, v + 0.4, dance + 0.2, dance + 0.38, stone)
      lamp(24, v, dance)
    }
    bays(-4, -140, -117.2, 3, -1, dance)
    bays(-4, -101.28, -76, 3, -1, dance)
    bays(29.03, -140, -76, 6, 1, dance)
    bays(-4, -231, -152, 8, -1, dance)
    // The raised path behind the seating niches has two connections.
    stairs(-5, -152, -140, dance, 4.66, 18)
    box(-5, 3, -152, -140, dance, dance + 0.02, stone)
    rail(28.7, -231, -152, dance)
    for (let i = 0; i < 6; i++) {
      const v = -217 + i * 11.24
      garden(25.6, v, dance, i + 15)
      garden(0.16, v, dance, i + 4)
      bench(24, v + 4, dance, 1)
      lamp(26.1, v + 6, dance)
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const v = -109.25 + side * (13 + i * 9.16)
        garden(6, v, dance, i + (side > 0 ? 1 : 5))
        garden(24, v, dance, i + (side > 0 ? 11 : 17))
        bench(22, v + 3.1, dance, 1)
        bench(5, v + 3.1, dance, -1)
        lamp(1, v, dance)
      }
      lamp(26, -109.25 + side * 6, dance)
    }
    // A border of warm and dark hexagonal blocks around the dance floor.
    for (let j = 0; j < 74; j++) {
      const u = j % 2 ? 9.31 : 20.69,
        v = -135 + Math.floor(j / 2) * 1.43
      const ring = Array.from({ length: 6 }, (_, k) =>
        point(polar(u, v, 0.76, (tau * k) / 6, dance + 0.026), j % 4 < 2 ? 0x9f8270 : 0xb59c82),
      )
      for (let i = 1; i < 5; i++) m.indices.push(ring[0], ring[i + 1], ring[i])
    }
    for (const u of [8.2, 10.29, 19.62, 21.68]) flat(u, u + 0.13, -136, -82, dance + 0.02, stone)
    // North landing meets W 150th at grade. Keep the shelter at 149th.
    for (const [u, b, y] of [
      [-12.56, -18, 4.66],
      [10, -12.56, dance],
      [28, 10, dance],
    ]) {
      const edge = (v, h) => [u, v, h]
      quad(
        edge(-231, y),
        edge(-304, grade),
        [b, -304, grade],
        [b, -231, y],
        u === 10 ? 0x93ad62 : paving,
        1,
        -0.75,
      )
      if (u !== 10) quad(edge(-231, y), edge(-304, grade), edge(-304, -1.81), edge(-231, -1.81), brick)
    }
  }

  function slopes() {
    // Stair behind the dance floor and the high walk to 150th. A tapered
    // spur comes back to the (flat, in the base tile) Edgecombe pavement.
    box(-18, -12.56, -231, -139, -1.76, 4.66, 0xcdb893, -0.75)
    rail(-12.79, -230, -152, 4.66)
    for (const v of [-217, -187, -157]) lamp(-17.4, v, 4.66)
    for (let i = 0; i < 31; i++)
      box(
        -35 + 0.46 * i,
        -35 + 0.46 * (i + 1),
        -206,
        -201,
        -1.45,
        grade + ((4.66 - grade) * (i + 1)) / 31,
        stone,
      )
    box(-20.74, -18, -206, -201, -1.62, 4.66, paving)
    box(-36.2, -35, -206, -201, -1.6, grade, stone)
    for (const [a, b] of [
      [-304, -206],
      [-201, 44],
    ]) {
      const n = Math.ceil((b - a) / 6)
      function section(i) {
        const v = a + ((b - a) * i) / n
        const f = Math.min(1, (44 - v) / 19, (v + 304) / 73)
        const top = grade + (4.66 - grade) * f
        const ridge = top + (4.7 + 1.8 * Math.sin(i * 23.53) + 0.8 * Math.cos(i * 9.14)) * f
        const edge = v > -80 ? -22.92 : -18
        return [
          [-34.5, v, grade],
          [-32.7, v, ridge],
          [-29 + 1.15 * Math.sin(i), v, ridge - 0.26],
          [-25.4 + Math.cos(i * 8), v, top + 1.26 * f],
          [edge, v, top],
          [edge, v, -1.74],
        ]
      }
      const colors = [slate, 0x678747, 0x897c6e, 0x728947, slate]
      let prev = section(0)
      for (let i = 1; i <= n; i++) {
        const row = section(i)
        for (let j = 0; j < 5; j++)
          quad(
            prev[j],
            prev[j + 1],
            row[j + 1],
            row[j],
            colors[j],
            0.89 + 0.13 * Math.cos(i * 6.84 + j * 3.48),
          )
        if (i < n) {
          const [u, v, h] = row[3]
          round(
            u,
            v,
            h - 1.7,
            h + 0.94 * Math.sin(i) + 0.83,
            v > -80 ? 2.47 : 4.04,
            0x857969,
            6,
            1.62 + 0.55 * Math.sin(i * 3.8),
          )
          if (v > -234) tree(i % 3 ? -29.4 : -25.3, v, i % 3 ? row[2][2] - 1.24 : h - 0.74, i + 2)
        }
        prev = row
      }
      for (const k of [0, n]) {
        const row = section(k)
        for (let i = 0; i < 4; i++)
          quad(
            row[i],
            row[i + 1],
            [row[i + 1][0], row[i + 1][1], -1.67],
            [row[i][0], row[i][1], -1.67],
            slate,
          )
      }
    }
    // Exposed schist around the cut-back end of the spray pad, then sloping
    // ground reaching to the back of the bandshell.
    box(-18, -4.5, -139, -76, -1.66, 2.38, 0x70944c)
    for (let i = 0; i < 10; i++) {
      const v = -134 + i * 8.91
      const u = i < 7 ? -15 : -13 + (9 - i) * 3
      round(u, v, 1.21, 4.64 + 1.26 * Math.sin(i * 8), 4.27, 0x897b6e, 7, 2.58)
      if (i < 7) tree(u, v, 3.63, i + 9)
    }
  }
  function grounds() {
    box(-34.8, 36.8, -308, 83, -1.95, grade, 0x8aa957)
    box(31.74, 36.8, -307, 83, -1.62, grade + 0.038, paving, -0.75)
    flat(27.8, 34, -153, -139, grade + 0.056, paving, -0.75)
    flat(12, 36, -308, -301, grade + 0.073, paving, -0.75)
    flat(-34, 36, 53, 66, grade + 0.068, paving, -0.75)
    flat(-7, 8.6, 45, 83, grade + 0.083, paving, -0.75)
    for (const d of [-1, 1]) {
      const u = d * 17 + 2
      for (const v of [49, 71]) {
        tree(u, v, grade, v + (d > 0 ? 3 : 7))
        tree(u + d * 7, v + 3, grade, v + 5)
        bench(d * 14, v + 1, grade, d)
        lamp(d * 12, v - 1, grade)
      }
      for (let j = 0; j < 6; j++)
        round(d * 9.3, 69 + j * 1.75, grade, grade + 0.67, 0.91, 0x526d39, 6, 0.67)
      post(d * 7, 81, grade, grade + 1.75, 0.62, brick)
      post(d * 7, 81, grade + 1.75, grade + 1.89, 0.74, stone)
    }
  }

  grounds()
  slopes()
  promenade()
  bandshell()
  swim()
  bathhouse()
  return m.pack()
}
