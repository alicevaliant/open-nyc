import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { dividedLight } from '../../kit/windows.js'
import { roofCap } from '../../kit/roofs.js'

const stone = 0xb99284, shade = 0x75594c, iron = 0x242934

// Two high clusters sit back from the street at the east party wall.
function shell(f) {
  const w = f.length
  // Both long sides advance 0.036 m along the frontage in 16.002 m.
  const section = (d) => [0.03612 * d / 16.002, -d]
  const at = (d) => {
    const [x, z] = section(d)
    return [[x, z], [x + w, z]]
  }
  const profile = [[0, 13.15], [1.65, 13.15], [2, 12.93], [7, 12.49], [11, 12.35], [16.002, 12.65]]
  for (let i = 1; i < profile.length; i++) {
    const [a, h] = profile[i - 1], [b, k] = profile[i]
    const rim = roofCap(f, [...at(a), ...at(b).reverse()],
      (_, z) => h + (k - h) * (-z - a) / (b - a), 0x786e68)
    for (let j = 0; j < 4; j++) {
      if ((j === 0 && i !== 1) || (j === 2 && i !== profile.length - 1)) continue
      const l = rim[j], r = rim[(j + 1) % 4]
      f.face([l, r, [r[0], -0.42, r[2]], [l[0], -0.42, l[2]]], j ? 0x926958 : stone)
    }
  }
  f.box(4.12, 12.25, -7.18, 5.52, 15.28, -4.18, 0x938478)
  f.box(3.35, 12.25, -11.72, 5.54, 17.2, -8.4, 0x82756a)
}

function portal(f, x) {
  panel(f, x - 1.12, 0, x + 1.12, 2.78, 0.03, 0x28252b)
  for (const s of [-1, 1]) {
    const m = x + s * 0.481
    panel(f, m - 0.47, 0.04, m + 0.47, 2.68, 0.05, 0x16424d)
    for (const c of [m - 0.213, m + 0.213]) {
      for (const [b, t] of [[0.23, 0.87], [0.98, 1.2], [1.31, 2.51]]) {
        panel(f, c - 0.155, b, c + 0.155, t, 0.065, 0x102c38)
        f.box(c - 0.125, b + 0.035, 0.063, c + 0.125, t - 0.035, 0.088, 0x1e5460)
        panel(f, c - 0.155, b, c + 0.155, b + 0.016, 0.091, 0x518691)
      }
    }
    f.box(x + s * 0.082 - 0.017, 0.83, 0.05, x + s * 0.082 + 0.017, 1.07, 0.155, 0xd9cead)
    const edge = x + s * 1.1
    f.box(edge - 0.085, -0.03, 0, edge + 0.085, 2.82, 0.18, shade)
  }
  f.box(x - 1.15, 2.7, 0, x + 1.15, 2.87, 0.22, shade)
  f.box(x - 0.15, 2.86, 0.29, x + 0.15, 3.17, 0.53, 0xffdaa1)
  for (const y of [2.83, 3.17]) f.box(x - 0.18, y, 0.15, x + 0.18, y + 0.05, 0.56, iron)
  for (const c of [x - 0.15, x, x + 0.15]) f.box(c - 0.014, 2.86, 0.51, c + 0.014, 3.2, 0.55, iron)
}

// Broken, overlapping leaf masses rather than painting greenery across openings.
function ivy(f, l, b, r, t, depth) {
  panel(f, l, b, r, t, depth, 0x344b31)
  const colors = [0x455932, 0x586e42, 0x63794c, 0x384d34, 0x556539]
  const n = Math.ceil((r - l) / 0.151), w = (r - l) / n
  for (let i = 0; i < n; i++) {
    const x = l + w * i
    for (let j = 0; b + j * 0.189 < t; j++) {
      const k = (19 * i + j * 13 + 7 * i * j) % 43
      const y = b + j * 0.189, z = depth + 0.018 + 0.011 * (k % 7)
      const a = Math.max(-0.02, y - 0.02 - 0.039 * (k % 6)), h = Math.min(t + 0.05, y + 0.22)
      const mid = x + w * (0.25 + (k % 8) * 0.07)
      f.face([[x, y, z], [mid, a, z + 0.07], [x + w, y, z], [mid, h, z]], colors[k % 5])
    }
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  const w = f.length, x = w / 2
  shell(f)
  for (let j = 1; j <= 6; j++) panel(f, 0, j * 0.54, w, j * 0.54 + 0.028, 0.018, shade)
  portal(f, x)
  // Carry the red paving across the gap from the wall to the sidewalk.
  f.box(x - 1.29, -0.42, 0, x + 1.29, 0.015, 1.25, 0x9c6557, -2)
  ivy(f, 0, 0, x - 1.2, 3.4, 0.115)
  ivy(f, x + 1.55, 0.9, w, 3.46, 0.115)
  f.box(0, 3.21, 0, w, 3.45, 0.31, stone)
  ivy(f, 0, 3.19, w, 3.56, 0.32)
  const pitch = w / 3
  for (const y of [3.76, 6.86, 9.96]) {
    for (const c of [x - pitch, x, x + pitch]) {
      panel(f, c - 0.55, y - 0.07, c + 0.55, y + 1.61, 0.027, iron)
      dividedLight(f, c - 0.49, y, c + 0.49, y + 1.54, 0.049, 0x534446,
        { trim: 0xb6a99a, edges: false, bars: [{ rows: 2, half: 0.024, z: 0.072 }] })
    }
    ivy(f, 0, y - 0.22, 0.59, y + 1.69, 0.14)
    ivy(f, w - 0.59, y - 0.22, w, y + 1.69, 0.14)
    for (const c of [pitch, 2 * pitch]) ivy(f, c - 0.54, y - 0.32, c + 0.54, y + 1.66, 0.14)
    ivy(f, 0, y + 1.55, w, y + 2.93, 0.23)
  }
  f.box(0, 12.92, 0, w, 13.15, 0.19, shade)
  for (const [l, r] of [[0, x - 1.29], [x + 1.29, w]]) {
    f.box(l, -0.42, 0, r, 0.13, 1.25, shade)
    for (const h of [0.24, 0.86, 1.08]) f.box(l, h, 1.19, r, h + 0.036, 1.24, iron)
    const edge = l === 0 ? r - 0.02 : l + 0.02
    for (const h of [0.24, 0.86, 1.08]) f.box(edge - 0.02, h, 0.13, edge + 0.02, h + 0.036, 1.2, iron)
    for (let i = 0; i < 9; i++) {
      const d = 0.18 + i * 0.116
      f.box(edge - 0.015, 0.12, d, edge + 0.015, 1.1, d + 0.03, iron)
    }
    for (let i = 0; i <= 12; i++) {
      const c = l + 0.02 + i * (r - l - 0.04) / 12
      f.box(c - 0.015, 0.12, 1.2, c + 0.015, 1.1, 1.23, iron)
    }
  }
}
