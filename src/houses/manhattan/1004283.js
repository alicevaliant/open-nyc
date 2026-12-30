import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { lettering } from '../../lettering.js'

// Stanton Street Shul. x east along Stanton; z out toward the ironwork.
const brick = 0xc8a780, stone = 0xdddcd8, rim = 0xf1ead9, shadow = 0xa09788
const iron = 0x242631, oak = 0xb67c43, lead = 0x41332d, soot = 0x292c30
const tau = Math.PI * 2

function strip({ face }, [x, y], [u, v], z, w, color) {
  const k = w / (2 * Math.hypot(x - u, y - v)), a = (y - v) * k, b = (u - x) * k
  face([[x + a, y + b, z], [x - a, y - b, z], [u - a, v - b, z], [u + a, v + b, z]], color)
}

function star(f, x, y, z, radius, color) {
  const point = (i) => [x + radius * Math.sin(tau * i / 6), y + radius * Math.cos(tau * i / 6)]
  for (let i = 0; i < 6; i++) strip(f, point(i), point(i + 2), z, radius * 0.14, color)
}

function around(x, y, r, i, n = 32) {
  return [x + r * Math.cos(tau * i / n), y + r * Math.sin(tau * i / n)]
}

function band({ face }, x, y, r, w, z, d, color, count = 32) {
  for (let i = 0; i < count; i++) {
    const p = (j, s, t) => [...around(x, y, s, j), t]
    face([p(i, r, z), p(i + 1, r, z), p(i + 1, r + w, d), p(i, r + w, d)], color)
  }
}

function wall(f, coping) {
  const { face, box, length: w } = f
  const pts = [[0, -1.4], [w, -1.4], [w, coping], [0, coping]], cuts = []
  function opening(loop, z, color, glass = false) {
    cuts.push(pts.length)
    pts.push(...loop)
    const at = (j) => [...loop[j], z]
    for (let i = 0; i < loop.length; i++) {
      const j = (i + 1) % loop.length
      face([[...loop[i], 0], [...loop[j], 0], at(j), at(i)], shadow, 0, 0.73)
      if (i && j) face([at(0), at(i), at(j)], color, glass ? 9.375 : 0)
    }
  }
  function rect(l, b, r, h, z, color, glass) {
    opening([[l, b], [r, b], [r, h], [l, h]], z, color, glass)
  }
  // The upper wheel is divided into individual coloured sectors; the lower one
  // has horizontal bars in front of the dark glass.
  for (const [x, y, r, upper] of [[2.97, 4.06, 0.608, false], [2.95, 8.14, 0.825, true]]) {
    opening(Array.from({ length: 32 }, (_, i) => around(x, y, r, i)), -0.29, 0x34363d, true)
    band(f, x, y, r, 0.058, 0, 0.076, rim)
    band(f, x, y, r + 0.058, 0.115, 0.076, 0.076, stone)
    band(f, x, y, r + 0.173, 0.024, 0.076, 0, shadow)
    if (upper) {
      const colors = [0x60514c, 0x546d83, 0x888782, 0x484962]
      for (let i = 0; i < 16; i++) {
        const p = (j, s) => [...around(x, y, s, j, 16), -0.235]
        face([p(i, 0.2), p(i, r), p(i + 1, r), p(i + 1, 0.2)], colors[i % 4])
        strip(f, around(x, y, 0.2, i, 16), around(x, y, r, i, 16), -0.188, 0.041, lead)
      }
      band(f, x, y, 0.174, 0.046, -0.172, -0.172, lead)
      star(f, x, y, -0.15, 0.17, 0xc1b17f)
    } else {
      star(f, x, y, -0.21, 0.58, 0x4f4a41)
      for (const dy of [-0.24, 0, 0.24]) {
        const a = Math.sqrt(r * r - dy * dy)
        box(x - a, y + dy, -0.17, x + a, y + dy + 0.026, -0.125, lead)
      }
    }
  }
  for (const [x, b, t] of [[1.17, 7, 8.43], [4.85, 6.897, 8.4]]) {
    const l = x - 0.4, r = x + 0.4
    opening([[l, b], [r, b], ...Array.from({ length: 17 }, (_, i) => around(x, t, 0.4, i))], -0.214, 0x465365, true)
    for (const a of [l, r - 0.038]) box(a, b, -0.214, a + 0.038, t, -0.126, lead)
    for (const a of [l - 0.17, r]) box(a, b, -0.01, a + 0.17, t, 0.079, stone)
    band(f, x, t, 0.4, 0.17, 0.079, 0.079, stone, 16)
    band(f, x, t, 0.4, 0, -0.05, 0.079, rim, 16)
    band(f, x, t, 0.57, 0.01, 0.079, 0, shadow, 16)
    for (const h of [b, (b + t) / 2, t]) box(l, h, -0.21, r, h + 0.047, -0.102, h === t ? rim : lead)
    box(l - 0.21, b - 0.11, -0.018, r + 0.21, b, 0.17, stone)
    // Blind arcade in the spandrel just below each sill.
    rect(x - 0.42, 5.84, x + 0.42, b - 0.23, -0.13, 0xad7f51)
    for (const a of [x - 0.21, x + 0.21]) {
      box(a - 0.046, 5.84, -0.125, a + 0.046, b - 0.427, -0.032, oak)
      box(a - 0.081, b - 0.49, -0.126, a + 0.081, b - 0.424, -0.01, lead)
    }
    band(f, x, b - 0.44, 0.185, 0.029, -0.044, -0.044, lead, 16)
  }
  for (const [l, b, r, h] of [[0.78, 3, 1.56, 5.01], [4.51, 2.95, 5.3, 4.96]]) {
    rect(l, b, r, h, -0.19, 0x282d38, true)
    for (const a of [l - 0.04, r]) box(a, b, -0.012, a + 0.04, h, 0.031, rim)
    for (const t of [b + 0.6, b + 0.7, h - 0.34]) box(l, t, -0.19, r, t + 0.041, -0.135, shadow)
    for (let i = 1; i < 6; i++) {
      const a = l + (r - l) * i / 6
      box(a, b, -0.12, a + 0.024, b + 0.61, -0.09, iron)
    }
    box(l - 0.084, b - 0.088, -0.03, r + 0.084, b, 0.145, rim)
  }
  for (const [l, r, h, n] of [[0.62, 1.6, 2.52, 1], [2.11, 3.78, 2.5, 2], [4.36, 5.34, 2.46, 1]]) {
    rect(l, 0.17, r, h, -0.34, 0x874f2d)
    for (let j = 0; j < n; j++) {
      const a = l + (r - l) * j / n + 0.024, b = l + (r - l) * (j + 1) / n - 0.024
      box(a, 0.18, -0.335, b, h - 0.046, -0.285, oak)
      box(a + 0.09, 0.31, -0.286, b - 0.09, 1.09, -0.244, 0x976334)
      box(a + 0.129, 0.36, -0.245, b - 0.129, 1.053, -0.23, oak)
      for (let k = 0; k < 3; k++) {
        const dx = (b - a - 0.17) / 3, t = a + 0.085 + k * dx
        box(t + 0.018, 1.22, -0.289, t + dx - 0.018, h - 0.183, -0.269, soot)
      }
      const t = j ? a + 0.05 : b - 0.078
      box(t, 1.02, -0.29, t + 0.028, 1.22, -0.199, iron)
    }
    box(l, -0.25, -0.36, r, 0.17, 0.31, shadow)
  }
  const mesh = earcut(pts.flat(), cuts)
  for (let i = 0; i < mesh.length; i += 3) {
    face(mesh.slice(i, i + 3).map((j) => [...pts[j], 0]), brick)
  }
}

function orders(f, top) {
  const { face, box, length: w } = f
  for (const [l, r] of [[0, 0.54], [1.61, 2.1], [3.79, 4.35], [5.35, w]]) {
    box(l, -0.62, -0.01, r, 5.13, 0.1, stone)
    box(l + 0.078, 0.31, 0.094, r - 0.078, 4.29, 0.117, shadow)
    box(l + 0.1, 0.34, 0.115, r - 0.1, 4.266, 0.133, stone)
    for (const [b, h, d] of [[0, 0.26, 0.23], [4.47, 4.52, 0.16], [4.92, 5, 0.175], [5, 5.1, 0.224]]) {
      box(l, b, 0.082, r, h, d, rim)
    }
  }
  for (const [b, h, d, color] of [
    [5.1, 5.49, 0.155, stone], [5.49, 5.56, 0.203, rim], [5.56, 5.7, 0.16, shadow],
    [5.7, 5.79, 0.25, stone], [5.79, 5.85, 0.302, rim], [9.37, 9.43, 0.086, shadow],
    [9.43, 9.62, 0.068, stone], [9.62, 9.71, 0.156, rim], [top - 0.069, top, 0.078, shadow],
  ]) box(0, b, -0.013, w, h, d, color)
  for (let i = 0; i < 37; i++) {
    const x = w * (i + 0.5) / 37
    box(x - 0.049, 5.56, 0.151, x + 0.049, 5.7, 0.232, stone)
  }
  for (const [x, a] of [[1.16, 0.473], [2.94, 0.67], [4.85, 0.483]]) {
    box(x - a, 9.7, -0.02, x + a, top - 0.06, 0.048, stone)
    box(x - a + 0.073, 9.79, 0.047, x + a - 0.073, top - 0.16, 0.061, shadow)
    box(x - a + 0.084, 9.8, 0.059, x + a - 0.084, top - 0.18, 0.074, stone)
  }
  star(f, 2.94, 10.35, 0.088, 0.24, rim)
  // The two raking edges of the pediment step out in front of the dentils.
  const a = [1.34, 5.85], b = [2.94, 7.06], c = [4.54, 5.85]
  face([a, b, c].map((p) => [...p, 0.201]), stone)
  for (const end of [a, c]) {
    face([[...end, 0], [...b, 0], [...b, 0.304], [...end, 0.304]], shadow)
    for (const [s, d, width, color] of [[0, 0.305, 0.105, rim], [-0.105, 0.274, 0.066, shadow], [-0.192, 0.233, 0.065, rim]]) {
      strip(f, [end[0], end[1] + s], [b[0], b[1] + s], d, width, color)
    }
    for (let i = 2; i < 18; i++) {
      const x = end[0] + (b[0] - end[0]) * i / 18, y = 5.745 + (b[1] - 5.85) * i / 18
      box(x - 0.024, y - 0.027, 0.189, x + 0.024, y + 0.027, 0.289, stone)
    }
  }
  for (const [l, r] of [[0.54, 1.61], [2.1, 3.79], [4.35, 5.35]]) {
    box(l, 2.54, -0.012, r, 2.86, 0.091, stone)
    box(l, 2.86, -0.01, r, 2.92, 0.163, rim)
  }
  lettering(f, 'ERECTED 1913', 2.946, 2.637, 0.099, 1.42, 0.129, shadow, 0.78, 0)
  for (const x of [1.86, 4.08]) {
    box(x - 0.041, 2.43, 0.108, x + 0.041, 2.86, 0.259, iron)
    box(x - 0.076, 2.61, 0.259, x + 0.076, 2.811, 0.409, rim, 9)
    for (const y of [2.58, 2.82]) box(x - 0.097, y, 0.232, x + 0.097, y + 0.031, 0.43, iron)
  }
}

function gate(f) {
  const { face, box, length: w } = f, c = w / 2
  for (const y of [0.163, 0.336, 1.527, 1.702]) box(0.04, y, 1.083, w - 0.04, y + 0.033, 1.12, iron)
  for (const x of [0.058, c - (w - 0.116) / 6, c, c + (w - 0.116) / 6, w - 0.058]) {
    box(x - 0.028, -0.11, 1.055, x + 0.028, x === c ? 2.61 : 2.107, 1.133, iron)
  }
  const dx = (w - 0.116) / 42
  for (let i = 0; i <= 42; i++) {
    const x = 0.058 + dx * i, y = 2.012 + Math.max(0, 1 - Math.abs(c - x)) * 0.421
    if (![0, 14, 21, 28, 42].includes(i)) box(x - 0.01, 0.036, 1.075, x + 0.01, y, 1.11, iron)
    face([[x - 0.027, y - 0.012, 1.11], [x + 0.027, y - 0.012, 1.11], [x, y + 0.1, 1.11]], iron)
    if (i === 42) continue
    for (const h of [0.265, 1.631]) {
      for (let j = 0; j < 8; j++) {
        const p = (k, r) => [...around(x + dx / 2, h, r, k, 8), 1.114]
        face([p(j, 0.054), p(j, 0.073), p(j + 1, 0.073), p(j + 1, 0.054)], iron)
      }
    }
  }
  for (const s of [-1, 1]) {
    const a = c + s * (w - 0.116) / 6, b = c + s * (c - 0.06)
    for (const [p, q] of [
      [[b, 0.37], [a, 1.54]], [[a, 0.37], [c, 1.54]], [[a, 2.017], [c, 2.436]],
      [[a, 1.921], [c, 2.34]], [[a, 2.017], [b, 2.017]],
    ]) strip(f, p, q, 1.131, 0.031, iron)
    for (const y of [0.28, 1.62, 2]) box(b - 0.017, y, 0, b + 0.017, y + 0.034, 1.09, iron)
    for (let i = 1; i <= 6; i++) box(b - 0.013, -0.06, 0.15 * i, b + 0.013, 2.051, 0.15 * i + 0.02, iron)
  }
  star(f, c, 2.701, 1.146, 0.148, iron)
}

function roof(f, ring, { coping, slope, lifts }) {
  const { face, box, length: w } = f
  const [[x, z], [b, t]] = ring, unit = TILE / 4096
  const u = (b - x) * unit / w, v = (t - z) * unit / w
  const depth = ([a, b]) => [(u * (a - x) + v * (b - z)) * unit, (v * (a - x) - u * (b - z)) * unit]
  const [base, fall, rise, crease] = slope
  const high = (d) => base + d * fall + Math.max(0, d - crease) * rise
  const tip = ([a, d], h = high(d)) => [a, h, -d]
  const end = [depth(ring[3]), depth(ring[2])]
  const lines = [0, crease].map((d) => end.map(([a, b], i) => [w * i + (a - w * i) * d / b, d]))
  lines.push(end)
  const returnWall = (a, b) => face([tip(a), tip(b), tip(b, -1.4), tip(a, -1.4)], brick, 0, 0.78)
  for (let i = 0; i < 2; i++) {
    const [a, b] = lines[i], [c, d] = lines[i + 1]
    face([tip(a), tip(b), tip(d), tip(c)], 0x817c75, 5)
    returnWall(a, c)
    returnWall(b, d)
  }
  returnWall(...end)
  box(0, base - 0.08, -0.31, w, coping, -0.003, brick)
  for (const [l, r, a, b, h] of lifts) {
    box(l, 10.02, -b, r, h - 0.105, -a, 0x827c72)
    box(l - 0.028, h - 0.105, -b - 0.028, r + 0.028, h, -a + 0.028, 0x686765, 5)
  }
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  roof(f, ring, fit)
  wall(f, fit.coping)
  orders(f, fit.coping)
  gate(f)
}
