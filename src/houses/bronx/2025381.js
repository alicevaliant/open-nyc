import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'

// Morrison Avenue. Align the curtain wall with the measured parapet;
// its forward offset grows from half a metre to just under a metre.
const metal = 0xbbb8ad, light = 0xd5d3c7, dark = 0x525357, seal = 0x323335
const masonry = 0xab8c72, tar = 0x817c76, red = 0xb93d39, shade = 0x69423f
const step = 6.694

function brick(f, l, r, height) {
  const colors = [0xc3a687, 0x997e68, 0x8b7161, 0xb49577]
  panel(f, l, -0.56, r, height, 0, masonry)
  for (let i = 0; i * 0.079 < height; i++) {
    const y = i * 0.079
    panel(f, l, y, r, y + 0.012, 0.008, 0xb99c81)
    for (let j = 0; ; j++) {
      const n = (j * 47 + i * 31 + (i + j) * (i + j)) % 41
      const x = l + (0.5 * (i % 2) + j * 3 + (n % 3)) * 0.216
      if (x + 0.21 > r) break
      panel(f, x, y + 0.012, x + 0.207, Math.min(height, y + 0.078), 0.011, colors[n % 4])
    }
  }
}

// A dark glazing stop turns into the opening. Keep both lights in the
// divided transoms set back from the main curtain-wall rails.
function stop(f, l, y, r, h, from, to) {
  const w = 0.017
  const section = [w, from, seal]
  sashFrame(f, l, y, r, h, { stiles: section, rails: section, at: [y, h - w], inset: w })
  rectReveal(f, l + w, y + w, r - w, h - w, { from, to, color: dark })
}

function transomSash(f, l, r) {
  const y = 2.558, h = 2.994, w = 0.047, bottom = 2.645
  const section = [w, -0.035, metal]
  sashFrame(f, l, y, r, h, { stiles: section, rails: section, at: [h - w], inset: w })
  panel(f, l + w, y, r - w, bottom, -0.035, metal)
  stop(f, l + w, bottom, r - w, h - w, -0.035, -0.108)
}

// The door heads sit below a dark narrow light, not a solid header.
function vestibule(f, l, r) {
  const { box } = f, center = (l + r) / 2 + 0.092
  box(l, -0.524, -0.494, r, 0.018, 0.064, 0xa39d93)
  box(l, 2.454, -0.493, r, 2.537, -0.035, dark)
  panel(f, l, 2.117, r, 2.462, -0.387, 0x3f484c, 9.375)
  box(center - 0.9, 2.117, -0.416, center + 0.9, 2.217, -0.265, metal)
  box(center - 0.9, 2.151, -0.274, center + 0.9, 2.192, -0.249, light)
  for (const sign of [-1, 1]) {
    const x = center + sign * 0.448, jamb = center + sign * 0.938
    sashFrame(f, x - 0.443, 0.018, x + 0.443, 2.117, { stiles: [0.118, -0.42, -0.28, light] })
    box(x - 0.325, 0.018, -0.42, x + 0.325, 0.27, -0.28, light)
    box(x - 0.325, 1.992, -0.42, x + 0.325, 2.117, -0.28, light)
    stop(f, x - 0.325, 0.27, x + 0.325, 1.992, -0.296, -0.322)
    panel(f, x - 0.325, 0.27, x + 0.325, 1.992, -0.322, 0x343939, 9.375)

    // The short bar on the left is visible; mirror it behind the parked car.
    const mount = center + sign * 0.076, end = center + sign * 0.62
    box(mount - 0.043, 0.95, -0.299, mount + 0.043, 1.1, -0.211, dark)
    box(Math.min(mount, end), 1.008, -0.22, Math.max(mount, end), 1.05, -0.176, metal)
    box(jamb - 0.047, 0.018, -0.449, jamb + 0.047, 2.454, -0.261, metal)
    const edge = sign < 0 ? l : r
    panel(f, Math.min(jamb, edge), 0.018, Math.max(jamb, edge), 2.117, -0.387, 0x3f484c, 9.375)
    box(edge - 0.029, 0.01, -0.428, edge + 0.029, 2.521, -0.011, dark)
  }
  box(center - 0.008, 0.018, -0.444, center + 0.008, 2.117, -0.371, seal)
}

function canopy({ box, face }) {
  box(3.46, 2.606, -0.024, 9.408, 2.831, 1.582, shade)
  box(3.447, 2.601, 1.558, 9.421, 2.846, 1.611, red)
  box(3.459, 2.588, 0.018, 9.405, 2.609, 1.557, 0xb1a79b)
  box(3.451, 2.833, -0.017, 9.407, 2.852, 1.574, 0x983f39)
  for (const x of [3.558, 9.298]) {
    box(x - 0.055, 3.151, -0.07, x + 0.055, 3.256, 0.06, dark)
    const at = (u, t, h) => [x + u, 3.2 - 0.362 * t + h, 0.046 + 1.483 * t]
    face([at(-0.013, 0, 0), at(0.013, 0, 0), at(0.013, 1, 0), at(-0.013, 1, 0)], seal)
    face([at(0, 0, -0.012), at(0, 0, 0.012), at(0, 1, 0.012), at(0, 1, -0.012)], seal)
  }
}

// Coloured spines stand for the broken bands below the lights, not
// individually identified titles or an interior floor plan.
function display(f, l, r, i) {
  const colors = [0x997359, 0xad9b83, 0x6b5a4f, 0x685556, 0x67706e, 0x76584d]
  const mid = (l + r) / 2
  for (const [a, b] of [[l + 0.093, mid - 0.063], [mid + 0.032, r - 0.111]]) {
    const n = i === 4 && a > mid ? 1 : 2
    f.box(a, 0.982, -0.113, b, 1.029 + n * 0.299, -0.085, 0x45403d)
    for (let j = 0; j < n; j++) {
      const y = 1.026 + j * 0.299
      for (let k = 0; k < 9; k++) {
        const x = a + 0.041 + 0.101 * k, t = k * k + i + 13 * j
        panel(f, x, y, x + 0.086, y + 0.163 + (t % 7) * 0.014, -0.07, colors[t % colors.length])
      }
      panel(f, a, y - 0.042, b, y, -0.058, 0x8d7e6a)
    }
  }
  if (i === 3 || i === 5) {
    const x = i === 3 ? mid : mid + 0.32
    f.box(x - 0.236, 1.018, -0.054, x + 0.236, 1.84, -0.022, 0x50484a)
    for (let j = 0; j < 4; j++) {
      const y = 1.134 + 0.143 * j
      panel(f, x - 0.188, y, x + 0.188, y + 0.097, -0.009, colors[j + 1])
    }
  }
}

function wall(f) {
  const { box, length } = f, joints = [step, 9.591, 12.081, 14.64, 17.2, 19.84, 22.49, 25.1, length]
  brick(f, 0, step, 5.758)
  box(-0.011, 5.739, -0.343, step + 0.015, 5.857, 0.049, dark)
  box(step, 4.437, -0.329, length, 4.776, 0.041, metal)
  box(step, 4.735, -0.351, length, 4.789, 0.051, light)
  brick(f, joints[1], length, 0.965)
  box(joints[1], 0.901, -0.148, length, 0.988, 0.065, 0x988878)
  for (let i = 0; i <= 8; i++) {
    const x = joints[i], w = i === 0 || i === 8 ? 0.048 : 0.146
    const bottom = i < 2 ? -0.486 : 0.958
    // Two narrow edge beads flank a broad post, with a shadow joint on each side.
    if (i === 0 || i === 8) box(x - w, bottom, -0.204, x + w, 4.456, 0.045, metal)
    else {
      box(x - w, bottom, -0.204, x + w, 4.456, -0.018, seal)
      box(x - 0.096, bottom, -0.026, x + 0.096, 4.456, 0.045, metal)
      for (const u of [x - w, x + w]) box(u - 0.029, bottom, -0.034, u + 0.029, 4.447, 0.059, light)
    }
    if (i === 8) break
    const l = x + w, r = joints[i + 1] - (i === 7 ? 0.048 : 0.146), mid = (l + r) / 2
    for (const u of [l, r]) box(u - 0.031, 0.976, -0.178, u + 0.031, 4.47, 0.005, dark)
    box(mid - 0.056, 2.517, -0.144, mid + 0.056, 4.47, -0.035, seal)
    box(mid - 0.038, 2.517, -0.056, mid + 0.038, 4.47, 0.018, metal)
    // The added frames alternate, counting the entrance as the first bay.
    if (i === 1 || i === 3 || i === 5) {
      transomSash(f, l + 0.031, mid - 0.056)
      transomSash(f, mid + 0.056, r - 0.031)
    }
    for (const y of [2.501, 3.017, 4.431]) {
      box(l, y, -0.148, r, y + 0.057, 0.02, metal)
      panel(f, l, y - 0.023, r, y, -0.026, seal)
    }
    const lit = i >= 3
    panel(f, l, 3.052, r, 4.456, -0.101, i < 3 ? 0x85999a : 0x748687, 9.375)
    const transom = lit ? 0x7e7159 : i === 2 ? 0x77898f : 0x424747
    panel(f, l, 2.531, r, 3.042, -0.108, transom, lit ? 9.25 : 9.375)
    if (i === 0) vestibule(f, l, r)
    else {
      panel(f, l, 0.958, r, 2.517, -0.115, lit ? 0x756353 : 0x454545, lit ? 9.25 : 9.375)
      if (lit && i < 7) {
        // Warm strips and irregular low displays are visible through the
        // clear part of the glazing, not on the shaded upper panels.
        for (const y of [2.05, 2.13, 2.195, 2.265, 2.35]) {
          panel(f, l + 0.038, y - 0.017, r - 0.052, y + 0.017, -0.097, 0xd8bd94)
          panel(f, l + 0.19, y - 0.012, r - 0.176, y + 0.012, -0.085, 0xf2d6a4, 9)
        }
        panel(f, l + 0.1, 2.666, r - 0.1, 2.71, -0.09, 0xc1a57e)
        display(f, l, r, i)
      }
    }
  }
  canopy(f)
}

function shell({ face, box, length }) {
  // A tall screen masks the much lower roof behind it. At the opposite
  // corner the main roof has only a shallow upstand along Morrison.
  box(0, 3.622, -0.272, step, 5.754, -0.029, masonry)
  box(step - 0.182, 3.622, -3.723, step + 0.123, 5.713, -0.101, metal)
  box(step - 0.209, 5.709, -3.764, step + 0.139, 5.834, 0.016, dark)
  for (const y of [4.774, 5.201]) box(step, y, -3.71, step + 0.134, y + 0.019, -0.086, dark)
  const left = -0.154, right = 27.455
  face([[0, 3.64, 0], [step, 3.64, 0], [step, 3.64, -29.98], [left, 3.64, -29.97]], tar)
  face([[step, 4.49, 0], [length, 4.49, 0], [right, 4.49, -29.995], [step, 4.49, -29.98]], 0x968e82)
  box(step - 0.078, 3.624, -29.98, step, 4.504, -0.065, 0x948678)
  for (const [a, b, h, depth] of [[left, step, 3.64, 29.97], [step, right, 4.49, 29.995]]) {
    box(a, -0.571, -depth, b, h - 0.02, -depth + 0.194, masonry)
    box(a, h - 0.074, -depth - 0.017, b, h + 0.09, -depth + 0.211, 0x988777)
  }
  for (const [a, b, h, z] of [[0, left, 3.64, -29.97], [length, right, 4.49, -29.995]]) {
    face([[a, -0.572, 0], [b, -0.572, z], [b, h, z], [a, h, 0]], masonry, 0, 0.88)
    face([[a, h - 0.053, 0], [b, h - 0.053, z], [b, h + 0.056, z], [a, h + 0.056, 0]], metal)
  }
  box(-0.019, 3.624, -1.55, 0.195, 5.859, 0, masonry)
  box(-0.035, 5.839, -1.566, 0.22, 5.924, 0.024, dark)
  box(0, 3.626, -7.11, 0.164, 4.673, -1.532, masonry)
  // Two elevated return clusters. No inferred ducts or roof furniture.
  for (const [x, z, w, d, y, h] of [[2.62, -8.42, 2.45, 2.88, 3.64, 6.06], [16.29, -26.61, 1.49, 1.25, 4.49, 5.665]]) {
    box(x, y - 0.02, z, x + w, h - 0.056, z + d, 0x928d81)
    box(x - 0.045, h - 0.069, z - 0.049, x + w + 0.045, h, z + d + 0.042, metal)
  }
}

export function draw(batch, { ring: [a, b] }) {
  const dx = b[0] - a[0], dz = b[1] - a[1], k = 4096 / (TILE * Math.hypot(dx, dz))
  const out = ([x, z], distance) => [x - dz * k * distance, z + dx * k * distance]
  const f = rowFrame(batch, out(a, 0.5), out(b, 0.97), -0.68)
  shell(f)
  wall(f)
}
