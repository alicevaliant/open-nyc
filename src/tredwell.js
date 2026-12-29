import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

// Seabury Tredwell House. The HABS section fixes the vertical intervals;
// the four dormers and two stacks follow the laser scan, not the 20 m shell.
const brick = 0x944738, dark = 0x602f2a, rust = 0x82392c, iron = 0x262f37
const stone = 0xb4a494, marble = 0xd5c7b5, gray = 0x958578, cream = 0xe7d8b9
const shutter = 0x273738, shadow = 0x433634, edge = 0x544940, slate = 0x585969

function panel({ face }, a, y, b, h, z, color, kind = 0, light = 1) {
  face([[a, y, z], [b, y, z], [b, h, z], [a, h, z]], color, kind, light)
}

function brickwork(f, a, y, b, h) {
  panel(f, a, y, b, h, -0.021, brick)
  for (let j = Math.ceil(y / 0.081); j * 0.081 < h - 0.017; j++) {
    const t = j * 0.081
    panel(f, a, t, b, t + 0.013, -0.014, j % 3 ? 0xa75945 : 0x894033)
  }
}

function leaf(f, l, r, y, h) {
  panel(f, l, y, r, h, 0.065, shutter)
  const n = Math.floor((h - y) / 0.055)
  for (let j = 1; j < n - 1; j++) {
    const t = y + ((h - y) * j) / n
    panel(f, l + 0.05, t, r - 0.05, t + 0.034, 0.079, j % 2 ? 0x1e2b30 : 0x1e2e32)
  }
  for (const k of [0, 0.33, 0.66, 0.97]) {
    const t = y + k * (h - y)
    panel(f, l, t, r, t + 0.061, 0.086, 0x334340)
  }
}

// Frame the actual wall cut. The mullions sit in front of the dark glass,
// behind the face of the wall. The 2023 views show six-over-six on the main floors.
function sash(f, x, y, h, leaves, rows, w = 1.165) {
  const { face, box } = f
  const l = x - w / 2, r = x + w / 2, mid = (y + h) / 2
  const tint = y > 9 ? 0x46515a : 0x55565b
  panel(f, l, y, r, h, -0.223, tint, x < 3 || y > 9 ? 9.375 : 9.25)
  for (const u of [l, r]) {
    face([[u, y, -0.229], [u, h, -0.229], [u, h, 0], [u, y, 0]], shadow)
    panel(f, u === l ? u : u - 0.062, y, u === l ? u + 0.062 : u, h, -0.164, cream)
    if (leaves) leaf(f, u === l ? u - 0.55 : u + 0.016, u === l ? u - 0.016 : u + 0.55, y, h)
  }
  for (const u of [x - 0.177, x + 0.177]) panel(f, u - 0.012, y, u + 0.012, h, -0.193, cream)
  for (let i = 0; i <= 2 * rows; i++) {
    const t = y + ((h - y) * i) / (2 * rows)
    panel(f, l, t - 0.011, r, t + 0.011, -0.188, cream)
  }
  box(l, mid - 0.043, -0.199, r, mid + 0.043, -0.124, stone)
  box(l - 0.078, y - 0.094, -0.232, r + 0.078, y, 0.121, marble)
  box(l - 0.14, h, -0.232, r + 0.14, h + 0.211, 0.097, gray)
  box(l - 0.185, h + 0.204, 0.016, r + 0.185, h + 0.276, 0.153, stone)
}

const centers = [1.373, 3.742, 6.117]
function storey(f, low, sill, head, high, front, first = false) {
  const row = first ? centers.slice(0, 2) : centers
  const side = first && front ? 4.956 : f.length
  brickwork(f, 0, low, side, sill)
  let left = 0
  for (const x of row) {
    brickwork(f, left, sill, x - 0.583, head)
    sash(f, x, sill, head, front, front || sill > 9 ? 2 : 3)
    left = x + 0.583
  }
  brickwork(f, left, sill, side, head)
  brickwork(f, 0, head, side, high)
}

function ring(f, x, y, a, b, z, color, n = 20) {
  const at = (i, r) => [x + Math.cos(i * Math.PI / n) * r, y + Math.sin(i * Math.PI / n) * r, z]
  for (let i = 0; i < n; i++) f.face([at(i, a), at(i, b), at(i + 1, b), at(i + 1, a)], color)
}

function shaft({ face }, x, y, z, r, h, tint) {
  const at = (t, level) => [x + r * Math.cos(t * Math.PI / 5), level, z + r * Math.sin(t * Math.PI / 5)]
  for (let i = 0; i < 10; i++) {
    face([at(i, y), at(i + 1, y), at(i + 1, h), at(i, h)], tint, 0, 0.89 + Math.sin(i * 0.628) * 0.12)
  }
}

function doorway(f) {
  const { box, face } = f, x = 6.094, y = 1.468, spring = 4.204
  const l = 4.956, r = 7.232
  brickwork(f, r, 1.35, f.length, 5.743)
  brickwork(f, l, 5.336, r, 5.743)
  panel(f, l, y, r, spring, -0.507, shadow)
  panel(f, x - 0.481, y, x + 0.481, 3.861, -0.417, cream)
  // The elevation also shows a vestibule door. In the 2023 close view the
  // street leaf has four broad panels, not the narrower paired panels.
  for (let i = 0; i < 4; i++) {
    const a = y + 0.13 + 0.562 * i
    panel(f, x - 0.379, a, x + 0.379, a + 0.41, -0.402, stone)
    panel(f, x - 0.356, a + 0.025, x + 0.356, a + 0.385, -0.391, cream)
    panel(f, x - 0.317, a + 0.067, x + 0.317, a + 0.346, -0.379, marble)
  }
  box(x - 0.18, 2.603, -0.423, x + 0.18, 2.662, -0.347, 0xa68753)
  shaft(f, x - 0.41, 2.364, -0.333, 0.047, 2.455, 0xb08b55)
  for (const sign of [-1, 1]) {
    const u = x + sign * 0.658, v = x + sign * 0.946
    panel(f, u - 0.146, y, u + 0.146, 3.981, -0.381, cream)
    for (let i = 0; i < 3; i++) {
      const t = y + 0.659 + i * 0.574
      panel(f, u - 0.101, t, u + 0.101, t + 0.517, -0.366, 0x535457, 9.25)
    }
    shaft(f, u, y + 0.162, -0.146, 0.103, 3.765, cream)
    for (let i = -2; i <= 2; i++) {
      const a = u + i * 0.033
      panel(f, a - 0.006, y + 0.188, a + 0.006, 3.707, -0.036, stone)
    }
    for (const level of [y, 3.738]) box(u - 0.137, level, -0.293, u + 0.137, level + 0.165, 0.026, cream)
    for (const delta of [-0.091, 0.091]) shaft(f, u + delta, 3.699, 0.005, 0.061, 3.791, stone)
    box(v - 0.189, y, -0.535, v + 0.189, spring, 0.115, gray)
    box(v - 0.11, y, 0.102, v + 0.11, spring, 0.14, stone)
    for (let i = 0; i < 5; i++) {
      const low = y + i * 0.637
      box(v - 0.214, low, 0.06, v + 0.214, low + 0.196, 0.194, marble)
      panel(f, v - 0.157, low + 0.035, v + 0.157, low + 0.158, 0.199, gray)
    }
  }
  box(x - 0.81, 3.888, -0.545, x + 0.81, spring, 0.083, cream)
  box(x - 0.85, 4.126, -0.552, x + 0.85, spring, 0.178, marble)
  const at = (t, rad, z) => [x + rad * Math.cos(t), spring + rad * Math.sin(t), z]
  for (let j = 0; j < 24; j++) {
    const t = j * Math.PI / 24, b = t + Math.PI / 24
    const up = (a) => [at(a, 1.127, 0)[0], 5.346, -0.021]
    face([at(t, 1.127, -0.021), up(t), up(b), at(b, 1.127, -0.021)], brick)
    face([[x, spring, -0.189], at(t, 0.819, -0.189), at(b, 0.819, -0.189)], 0x39383b, 9.375)
    face([at(t, 0.81, -0.214), at(t, 0.81, 0.143), at(b, 0.81, 0.143), at(b, 0.81, -0.214)], shadow)
  }
  ring(f, x, spring, 0.81, 1.136, 0.135, stone, 24)
  ring(f, x, spring, 0.874, 0.942, 0.171, gray, 24)
  ring(f, x, spring, 1.073, 1.139, 0.168, marble, 24)
  for (let i = 1; i < 5; i++) {
    const t = i * Math.PI / 5
    face([at(t - 0.038, 0.214, -0.113), at(t - 0.019, 0.814, -0.113), at(t + 0.019, 0.814, -0.113), at(t + 0.038, 0.214, -0.113)], cream)
  }
  for (let i = 0; i < 17; i++) {
    const a = (i + 0.5) * Math.PI / 17
    face([at(a - 0.065, 0.782, -0.066), at(a, 0.678, -0.066), at(a + 0.065, 0.782, -0.066)], cream)
  }
  ring(f, x, spring, 0.743, 0.806, -0.072, cream)
  ring(f, x, spring, 0.078, 0.272, -0.098, cream)
  ring(f, x, spring, 0.059, 0.087, -0.105, stone)
  face([[x - 0.119, 5.012, 0.216], [x + 0.119, 5.012, 0.216], [x + 0.192, 5.471, 0.216], [x - 0.192, 5.471, 0.216]], marble)
  for (const sign of [-1, 1]) {
    const u = x + sign * 0.202
    box(u - 0.04, 5.063, 0.109, u + 0.04, 5.391, 0.184, stone)
  }
}

function dormer(f, x, eave, back = false) {
  const { box, face } = f
  const base = back ? 14.354 : 14.824, spring = eave - 0.64
  const ridge = eave + 0.521, w = back ? 0.767 : 0.904, inset = 0.47
  for (const sign of [-1, 1]) {
    const u = x + sign * w, side = x + sign * 0.536
    face([[u, base, 0], [u, eave, 0], [u, eave, -4.236]], edge)
    for (let i = 1; i < 9; i++) {
      const y = eave - 0.237 * i
      if (y < base) break
      face([[u + sign * 0.011, y, 0], [u + sign * 0.011, y, -i * 0.427], [u + sign * 0.011, y + 0.032, -i * 0.427], [u + sign * 0.011, y + 0.032, 0]], slate)
    }
    box(x + (sign < 0 ? -w : inset), base, -0.198, x + (sign < 0 ? -inset : w), eave, 0.022, back ? gray : marble)
    box(side - 0.064, base, 0.016, side + 0.064, spring + 0.384, 0.117, cream)
    box(side - 0.115, spring + 0.19, 0.07, side + 0.115, spring + 0.376, 0.174, stone)
    const a = [x, ridge, 0.174], b = [u + sign * 0.091, eave, 0.174]
    face([a, b, [b[0], eave, -4.216], [x, ridge, -5.082]], slate, 6)
    face([a, b, [b[0], eave - 0.094, 0.174], [x, ridge - 0.094, 0.174]], cream)
  }
  face([[x - w, eave - 0.023, 0], [x, ridge, 0], [x + w, eave - 0.023, 0]], back ? stone : cream)
  panel(f, x - inset, spring, x + inset, eave, -0.099, marble)
  const sill = base + 0.074, h = spring + (back ? 0.385 : 0)
  panel(f, x - inset, sill, x + inset, h, -0.062, 0x374754, 9.375)
  if (!back) {
    for (let i = 0; i < 14; i++) {
      const at = (n) => [x + inset * Math.cos(n * Math.PI / 14), spring + inset * Math.sin(n * Math.PI / 14), -0.062]
      face([[x, spring, -0.062], at(i), at(i + 1)], 0x374754, 9.375)
    }
    ring(f, x, spring, inset - 0.019, inset + 0.101, 0.072, cream, 14)
    box(x - 0.041, spring + 0.434, -0.034, x + 0.041, spring + 0.613, 0.123, stone)
  }
  panel(f, x - 0.017, sill, x + 0.017, back ? h : spring + inset, -0.031, cream)
  for (let i = 1; i <= 3; i++) {
    const y = sill + ((h - sill) * i) / 3
    panel(f, x - inset, y - 0.021, x + inset, y + 0.021, -0.015, stone)
  }
  box(x - 0.623, base - 0.085, -0.219, x + 0.623, sill, 0.128, marble)
}

function roof(f) {
  const { face, box } = f
  const a = [-0.015, 14.768, 0.181], b = [7.578, 14.768, 0.181]
  const c = [7.926, 14.374, -16.822], d = [-0.187, 14.462, -16.822]
  const l = [-0.094, 19.338, -8.01], r = [7.729, 19.338, -8.01]
  face([a, b, r, l], slate, 6)
  face([l, r, c, d], slate, 6)
  box(-0.127, 19.245, -8.116, 7.775, 19.391, -7.904, edge)
  for (const z of [-4.49, -12.292]) {
    box(0, 14.754, z - 0.872, 0.824, 20.151, z + 0.872, rust)
    box(-0.043, 20.061, z - 0.915, 0.866, 20.257, z + 0.915, gray)
  }
}

function flank(f, exposed) {
  const { length, face } = f
  const l = exposed ? 0 : length, r = length - l, ridge = (l + r) / 2
  panel(f, 0, -1.596, length, 10.01, -0.011, exposed ? 0x98513f : rust)
  panel(f, 0, 10.01, length, 14.51, 0, exposed ? 0xc1b9b1 : dark)
  face([[l, 14.49, 0], [l, 15.698, 0], [ridge, 19.437, 0], [r, 14.49, 0]], exposed ? 0xc1b9b1 : dark)
  // The pale party wall follows the slope. Carry its parapet above the
  // slate and down to the stepped shoulder visible in the June 2023 view.
  face([[l, 14.36, 0.009], [ridge, 19.536, 0.009], [r, 14.563, 0.009]], exposed ? 0xc1b9b1 : dark)
  if (!exposed) return
  face([[3.264, 17.141, 0.031], [ridge, 19.437, 0.031], [13.468, 16.32, 0.031]], rust)
  face([[0, 12.048, 0.026], [0, 15.709, 0.026], [1.731, 16.53, 0.026]], rust)
  // The outline of the vanished neighbor reads as a pale build-up
  // and a ragged patch on the lower brickwork, not another window bay.
  panel(f, 0.072, 0.009, 0.387, 10.091, 0.052, stone)
  panel(f, 0.02, 9.98, length - 0.04, 10.147, 0.087, gray)
  panel(f, 3.327, 12.301, 3.702, 12.658, 0.029, iron)
  for (let i = 0; i < 61; i++) {
    const y = 2.628 + 0.101 * i
    const l = 1.146 + 1.493 * Math.sin(0.071 * i) ** 2
    const r = 12.81 + 0.225 * Math.cos(2.145 * i)
    panel(f, l + 0.237 * Math.cos(i), y, r, y + 0.097, 0.026, i % 4 === 0 ? 0x995d48 : 0xaa7465)
    if (i > 42) panel(f, l + 1.4, y, r - 0.651, y + 0.076, 0.036, i % 3 === 0 ? 0xa98070 : 0xba998c)
  }
  for (const [x, y] of [[5.41, 13.08], [6.86, 12.874], [9.91, 11.436], [11.818, 11.173]]) {
    panel(f, x - 0.025, y - 0.139, x + 0.025, y + 0.139, 0.047, iron)
    panel(f, x - 0.105, y - 0.021, x + 0.105, y + 0.021, 0.051, iron)
  }
}

function finial(f, x, z) {
  const { face, box } = f
  const plinth = 0.238
  box(x - plinth, -0.245, z - plinth, x + plinth, 0.67, z + plinth, marble)
  box(x - 0.262, 0.614, z - 0.26, x + 0.262, 0.709, z + 0.26, stone)
  panel(f, x - 0.17, 0.134, x + 0.17, 0.56, z + 0.248, gray)
  panel(f, x - 0.129, 0.186, x + 0.129, 0.531, z + 0.257, stone)
  const at = (i, r, y) => [x + r * Math.cos(i * Math.PI / 5), y, z + r * Math.sin(i * Math.PI / 5)]
  function band(y, a, h, b) {
    for (let i = 0; i < 10; i++) face([at(i, a, y), at(i + 1, a, y), at(i + 1, b, h), at(i, b, h)], iron)
  }
  band(0.709, 0.199, 0.886, 0.173)
  band(0.886, 0.195, 1.047, 0.089)
  band(1.038, 0.087, 1.153, 0.056)
  const levels = [[1.124, 0.06], [1.19, 0.152], [1.301, 0.172], [1.672, 0.109], [1.826, 0.15]]
  for (let i = 0; i < 10; i++) {
    for (let j = 1; j < levels.length; j++) {
      const [y, r] = levels[j - 1], [t, q] = levels[j]
      face([at(i, r, y), at(i + 0.285, r, y), at(i + 0.285, q, t), at(i, q, t)], iron)
    }
  }
  band(1.796, 0.211, 1.894, 0.148)
  band(1.894, 0.148, 2.038, 0.042)
  band(2.038, 0.029, 2.097, 0.082)
  band(2.097, 0.082, 2.159, 0.08)
  band(2.159, 0.08, 2.203, 0.028)
  band(2.203, 0.028, 2.348, 0.012)
}

function stair(f) {
  const { box, face } = f
  box(4.904, -0.63, -0.526, 7.313, 1.446, 1.074, marble)
  for (let i = 0; i < 7; i++) {
    const y = 1.452 - i * 0.207, z = 1.067 + i * 0.292
    box(4.986, -0.28, z, 7.261, y, z + 0.293, stone)
    box(4.955, y - 0.046, z + 0.232, 7.292, y + 0.006, z + 0.316, marble)
  }
  for (const x of [5.036, 7.209]) {
    finial(f, x, 3.129)
    const at = (z, h, dx = 0) => [x + dx, 1.449 + h - Math.max(0, z - 1.22) * 0.712, z]
    for (const [a, b] of [[0.042, 1.22], [1.22, 2.986]]) {
      for (const h of [0.108, 0.861]) {
        face([at(a, h), at(b, h), at(b, h + 0.054), at(a, h + 0.054)], iron)
        face([at(a, h + 0.054, -0.04), at(b, h + 0.054, -0.04), at(b, h + 0.054, 0.04), at(a, h + 0.054, 0.04)], iron)
      }
      const n = Math.round((b - a) / 0.294)
      for (let i = 0; i < n; i++) {
        const z = a + ((b - a) * i) / n, t = at(z, 0.89)[1]
        box(x - 0.017, t - 1.066, z - 0.013, x + 0.017, t, z + 0.013, iron)
        for (const h of [0.312, 0.682]) {
          const arc = (i, r) => at(z + 0.148 + Math.cos(i * Math.PI / 4) * r, h + Math.sin(i * Math.PI / 4) * r * 1.42)
          for (let j = 0; j < 8; j++) face([arc(j, 0.103), arc(j, 0.139), arc(j + 1, 0.139), arc(j + 1, 0.103)], iron)
        }
      }
    }
  }
  box(0.061, -0.32, 2.911, 4.899, 0.227, 3.164, stone)
  for (const y of [0.311, 1.223]) box(0.073, y, 2.991, 4.937, y + 0.041, 3.046, iron)
  for (let i = 0; i <= 26; i++) {
    const x = 0.095 + i * 0.181
    box(x - 0.012, 0.192, 2.998, x + 0.012, 1.36, 3.038, iron)
    face([[x - 0.052, 1.328, 3.045], [x, 1.461, 3.045], [x + 0.052, 1.328, 3.045]], iron)
    if (i === 26 || (i > 7 && i < 17)) continue
    for (let j = 0; j < 4; j++) {
      const u = 0.333 + j * 0.22
      for (const sign of [-1, 1]) {
        const v = u + (sign < 0 ? 0.22 : 0), t = v + sign * 0.22
        face([[x, v, 3.025], [x, v + 0.022, 3.025], [x + 0.181, t + 0.022, 3.025], [x + 0.181, t, 3.025]], iron)
      }
    }
  }
}

export function draw(m, { ring }) {
  const [a, b] = ring
  const u = b[0] - a[0], v = b[1] - a[1], k = (4096 / TILE) / Math.hypot(u, v)
  const map = (x, d) => [a[0] + (u * x + v * d) * k, a[1] + (v * x - u * d) * k]
  const frame = (x, d, t, e) => rowFrame(m, map(x, d), map(t, e), -0.68)
  const f = frame(0, 0, 7.534, 0), { box } = f
  box(0, -1.59, -0.31, 7.534, 1.37, 0.02, stone)
  for (const x of centers.slice(0, 2)) {
    box(x - 0.61, -0.23, 0.018, x + 0.61, 1.084, 0.114, gray)
    panel(f, x - 0.492, 0, x + 0.492, 0.927, 0.126, shadow)
    for (let j = -4; j <= 4; j++) panel(f, x + j * 0.109 - 0.013, 0, x + j * 0.109 + 0.013, 0.954, 0.167, iron)
  }
  storey(f, 1.357, 2.104, 4.808, 5.743, true, true)
  storey(f, 5.743, 6.702, 9.102, 9.866, true)
  storey(f, 9.866, 10.723, 12.556, 14.198, true)
  box(0, 14.128, -0.732, 7.534, 14.947, 0.034, rust)
  box(-0.016, 13.944, 0.012, 7.559, 14.112, 0.142, marble)
  box(-0.058, 14.589, -0.226, 7.592, 14.788, 0.422, cream)
  box(-0.079, 14.76, 0.376, 7.616, 14.896, 0.493, edge)
  for (let i = 0; i < 17; i++) {
    const x = 0.158 + i * 0.441
    box(x, 14.397, 0.017, x + 0.172, 14.61, 0.387, stone)
  }
  doorway(f)
  stair(f)
  flank(frame(7.535, 0, 7.926, 16.831), true)
  flank(frame(-0.189, 16.831, 0, 0), false)
  const back = frame(7.926, 16.83, -0.189, 16.83)
  back.box(0, -1.58, -0.32, back.length, 1.424, -0.024, dark)
  storey(back, 1.422, 2.017, 4.612, 5.678, false)
  // The stair sash is lower than the pair beside it (HABS sheet 2).
  const split = frame(7.926, 16.83, 5.307, 16.83)
  brickwork(split, 0, 5.678, 0.79, 9.733)
  brickwork(split, 1.956, 5.678, split.length, 9.733)
  sash(split, 1.373, 5.761, 8.143, false, 3)
  brickwork(split, 0.79, 5.678, 1.956, 5.761)
  brickwork(split, 0.79, 8.143, 1.956, 9.733)
  const pair = frame(5.307, 16.83, -0.189, 16.83)
  storey(pair, 5.678, 6.411, 8.932, 9.733, false, true)
  storey(back, 9.733, 10.518, 12.482, 14.472, false)
  roof(f)
  for (const x of [1.99, 5.712]) dormer(frame(0, x < 3 ? 0.51 : 0.376, 1, x < 3 ? 0.51 : 0.376), x, 17.265)
  for (const x of [2.251, 5.901]) {
    const d = x < 4 ? 15.98 : 16.191
    dormer(frame(7.926, d, 6.926, d), x, 16.67, true)
  }
}
