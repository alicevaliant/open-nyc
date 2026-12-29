import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

// Blackwell House. Across Main Street the low wing is on the right;
// the last 2.8 m of mapped depth are a separate, much lower roof.
const paint = 0xeeeae1, rail = 0xfff8ec, shade = 0xc3bfad, reveal = 0x68635b
const sash = 0xcac4b4, glass = 0x435360, stone = 0x776f67, slate = 0x534f50, lead = 0x43474a

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function boards(f, l, y, r, h) {
  for (let i = Math.floor(y / 0.119); i * 0.119 < h; i++) {
    const a = Math.max(y, i * 0.119), b = Math.min(h, (i + 1) * 0.119)
    if (b - a < 0.0008) continue
    f.face([[l, a, 0.018], [r, a, 0.018], [r, b, 0], [l, b, 0]], i % 4 ? paint : 0xe8e5dd)
    panel(f, l, a, r, Math.min(b, a + 0.016), 0.026, shade)
  }
}

// Six over six. The casing bridges the actual cut in the siding.
function light(f, x, y, h, width = 0.92) {
  const { box } = f, l = x - width / 2, r = x + width / 2
  panel(f, l, y, r, h, -0.045, glass, x > 7 ? 9.375 : 9.25)
  for (const a of [l, r]) {
    box(a - 0.048, y, -0.052, a + 0.048, h, 0.053, reveal)
    box(a - 0.038, y, 0.052, a + 0.038, h, 0.075, sash)
  }
  for (const a of [x - width / 6, x + width / 6]) panel(f, a - 0.013, y, a + 0.013, h, -0.018, sash)
  for (let i = 1; i <= 3; i++) {
    const m = y + (h - y) * i / 4, t = i === 2 ? 0.031 : 0.014
    panel(f, l, m - t, r, m + t, -0.011, sash)
  }
  box(l - 0.075, y - 0.077, -0.049, r + 0.075, y + 0.015, 0.11, shade)
  box(l - 0.065, h - 0.022, -0.049, r + 0.065, h + 0.04, 0.086, reveal)
  box(l - 0.082, h + 0.04, 0, r + 0.082, h + 0.075, 0.101, paint)
}

function front(f) {
  const { box } = f
  for (const upper of [false, true]) {
    const lo = upper ? 3.94 : 0.49, hi = upper ? 7.52 : 3.94
    const y = upper ? 4.81 : 1.59, h = upper ? 6.61 : 3.35
    let last = 0.4
    const centers = upper ? [2.15, 4.54, 6.9, 9.3, 11.68] : [2.28, 4.67, 6.9, 9.43, 11.81]
    for (const x of centers) {
      const door = !upper && x === 6.9, half = door ? 0.63 : 0.46
      const a = x - half, b = x + half
      boards(f, last, lo, a, hi)
      if (door) {
        box(a, 0.47, -0.17, b, 3.64, -0.112, 0x48291e)
        for (const j of [a, b]) box(j - 0.076, 0.58, -0.13, j + 0.076, 3.64, 0.087, rail)
        box(a - 0.102, 3.55, -0.125, b + 0.102, 3.68, 0.112, rail)
      } else {
        boards(f, a, lo, b, y)
        light(f, x, y, h)
      }
      boards(f, a, door ? 3.64 : h, b, hi)
      last = b
    }
    boards(f, last, lo, 13.52, hi)
  }
  for (let i = 0; i < 7; i++) {
    const y = 0.49 - 0.208 * i
    for (let x = 0.41 - (i % 2) * 0.242; x < 13.48; x += 0.494) {
      panel(f, Math.max(x, 0.4), y - 0.188, Math.min(x + 0.47, 13.52), y, 0.008, i % 3 ? 0x625d59 : 0x686463)
    }
  }
  for (const x of [2.78, 4.53, 12.01]) {
    panel(f, x - 0.425, 0.025, x + 0.425, 0.442, 0.023, 0x302f2c)
    for (let i = -1; i < 2; i++) panel(f, x + i * 0.19 - 0.012, 0.03, x + i * 0.19 + 0.012, 0.432, 0.028, stone)
    panel(f, x - 0.425, 0.235, x + 0.425, 0.26, 0.03, stone)
  }
  for (const a of [0.4, 13.52]) {
    box(a - 0.057, 0.495, -0.062, a + 0.057, 7.49, 0.06, rail)
    box(a - 0.035, 0.16, 0.065, a + 0.035, 7.65, 0.155, lead)
  }
  box(0.32, 7.33, -0.01, 13.58, 7.56, 0.122, shade)
  for (let x = 0.45; x < 13.52; x += 0.167) box(x, 7.375, 0.117, x + 0.078, 7.51, 0.174, paint)
  box(0.18, 7.51, -0.02, 13.76, 7.66, 0.312, rail)
  box(0.16, 7.621, 0.299, 13.79, 7.717, 0.389, lead)
}

function slope({ face }, l, r, z, y, end, h, rows) {
  const point = (x, i, drop = 0) => [x, y + (h - y) * i / rows - drop, z + (end - z) * i / rows]
  for (let i = 0; i < rows; i++) {
    face([point(l, i), point(r, i), point(r, i + 1), point(l, i + 1)], i % 3 ? slate : 0x595658)
  }
  for (const a of [l, r]) face([point(a, 0), point(a, rows), point(a, rows, 0.106), point(a, 0, 0.106)], shade)
  face([point(l, 0), point(r, 0), point(r, 0, 0.106), point(l, 0, 0.106)], lead)
}

function gable({ face }, x, z, end, eave, top, half) {
  for (const sign of [-1, 1]) {
    const a = x + half * sign
    face([[x, top, z], [a, eave, z], [a, eave, end], [x, top, end]], slate)
    face([[x, top, z], [a, eave, z], [a, eave - 0.085, z], [x, top - 0.085, z]], lead)
  }
  face([[x - half, eave - 0.09, z - 0.03], [x + half, eave - 0.09, z - 0.03], [x, top - 0.05, z - 0.03]], paint)
}

function dormer(f, x, y, depth, width) {
  const a = x - width, b = x + width, eave = y + 1.458
  for (const s of [a, b]) {
    f.face([[s, y - 0.12, 0], [s, eave, 0], [s, eave, -depth], [s, y - 0.12, -depth]], paint)
    f.box(s - 0.034, y - 0.11, -0.07, s + 0.034, eave, 0.047, shade)
  }
  for (const [l, r] of [[a, x - 0.38], [x + 0.38, b]]) boards(f, l, y - 0.1, r, eave)
  boards(f, x - 0.38, y - 0.1, x + 0.38, y + 0.141)
  boards(f, x - 0.38, eave - 0.128, x + 0.38, eave)
  light(f, x, y + 0.141, eave - 0.128, 0.76)
  gable(f, x, 0.111, -depth, eave, y + 1.99, width + 0.062)
  f.box(a - 0.046, eave - 0.079, -0.05, b + 0.046, eave, 0.099, rail)
}

function stack({ box }, x) {
  box(x - 0.329, 9.22, -4.57, x + 0.329, 10.9, -3.46, 0x874d3d)
  box(x - 0.367, 9.52, -4.61, x + 0.367, 9.98, -3.416, lead)
  box(x - 0.376, 10.86, -4.634, x + 0.376, 10.99, -3.392, 0x995c49)
}

function portico({ face, box }) {
  box(5.27, 0.59, -0.24, 8.53, 0.83, 2.265, shade)
  for (let i = 0; i < 5; i++) {
    const z = 3.72 - i * 0.291, y = (i + 1) * 0.166
    box(5.435, -1.014, z - 0.3, 8.365, y, z, 0xbaafa0)
    box(5.398, y - 0.038, z - 0.285, 8.402, y, z + 0.02, paint)
  }
  for (const x of [5.43, 8.37]) {
    const a = x - 0.093, b = x + 0.093
    box(a - 0.042, -1.025, 2.017, b + 0.042, 0.617, 2.264, stone)
    box(a, 0.83, 2.043, b, 3.81, 2.23, rail)
    for (const y of [0.83, 3.57, 3.69]) box(a - 0.035, y, 2.014, b + 0.035, y + 0.083, 2.268, paint)
    for (const y of [0.922, 1.742]) box(x - 0.062, y, -0.198, x + 0.062, y + 0.082, 2.111, rail)
    for (let i = 0; i < 15; i++) {
      const z = -0.067 + 0.14 * i
      box(x - 0.023, 0.984, z, x + 0.023, 1.748, z + 0.046, paint)
    }
    box(x - 0.077, 0.017, 3.49, x + 0.077, 1.251, 3.645, paint)
    box(x - 0.094, 1.207, 3.46, x + 0.094, 1.27, 3.681, rail)
    for (let i = 0; i < 8; i++) {
      const z = 2.286 + i * 0.16, y = 0.79 - i * 0.073
      box(x - 0.025, y - 0.159, z, x + 0.025, y + 0.918, z + 0.05, paint)
    }
    const p = (s, z, t) => [x + s * 0.05, 1.795 - (z - 2.2) * 0.45 - t, z]
    for (const s of [-1, 1]) face([p(s, 2.2, 0), p(s, 3.55, 0), p(s, 3.55, 0.096), p(s, 2.2, 0.096)], shade)
    face([p(1, 2.2, 0), p(1, 3.55, 0), p(-1, 3.55, 0), p(-1, 2.2, 0)], rail)
  }
  box(5.265, 3.721, -0.21, 8.535, 4.04, 2.287, paint)
  box(5.143, 3.987, -0.208, 8.657, 4.082, 2.372, rail)
  gable({ face }, 6.9, 2.35, -0.214, 4.092, 4.87, 1.822)
  for (const sign of [-1, 1]) {
    const a = 6.9 + 1.49 * sign
    face([[6.9, 4.717, 2.397], [a, 4.073, 2.397], [a - 0.227 * sign, 4.073, 2.397], [6.9, 4.612, 2.397]], rail)
  }
}

export function draw(m, { ring }) {
  const [a, b] = ring
  const dx = b[0] - a[0], dz = b[1] - a[1], scale = 4096 / TILE / Math.hypot(dx, dz)
  const map = (x, d) => [a[0] + (dx * x + dz * d) * scale, a[1] + (dz * x - dx * d) * scale]
  const frame = (d, back = false) => rowFrame(m, map(back ? 19.32 : 0, d), map(back ? 0 : 19.32, d), -0.9)
  const f = frame(0), { face, box } = f
  box(0.4, -1.013, -8.18, 13.52, 0.49, -0.19, stone)
  box(0.4, 0.49, -8.18, 13.52, 7.823, -0.41, paint)
  box(0.4, 7.5, -0.42, 13.52, 7.83, -0.19, paint)
  for (const x of [0.4, 13.52]) {
    face([[x, 7.812, -0.19], [x, 9.915, -4.166], [x, 7.812, -8.18]], paint)
    face([[x, 7.813, -8.18], [x, 7.935, -8.18], [x, 9.915, -4.166]], paint)
    face([[x, 0.49, -0.19], [x, 0.49, -0.412], [x, 7.79, -0.412], [x, 7.79, -0.19]], paint)
  }
  front(frame(0.19))
  slope(f, 0.166, 13.782, 0.166, 7.664, -4.166, 9.916, 24)
  slope(f, 0.166, 13.782, -8.379, 7.839, -4.166, 9.916, 23)
  for (const x of [0.726, 13.06]) stack(f, x)
  for (const x of [4.28, 9.5]) dormer(frame(0.46), x, 8, 3.71, 0.598)
  for (const x of [4.58, 9.856]) dormer(frame(7.979, true), 19.32 - x, 8, 3.82, 0.602)
  // The mapped approach rides 0.88 m above the lawn. Bring the landing
  // down to both surfaces, keeping the first tread clear of the path.
  box(5.35, -1.007, 3.61, 8.476, -0.014, 4.61, 0x9a9185)
  portico(f)

  // East shed roof and supports, no window pattern assigned to the hidden rear.
  slope(f, 0.33, 13.864, -11.084, 3.885, -8.11, 4.611, 14)
  box(0.395, 3.58, -11.002, 13.786, 3.868, -10.712, paint)
  for (let i = 0; i <= 5; i++) {
    const x = 0.52 + 2.622 * i
    box(x - 0.1, -1.013, -10.949, x + 0.1, 3.671, -10.752, shade)
  }
  box(13.52, -1.013, -5.86, 19.126, 0.49, -0.208, stone)
  box(13.52, 0.49, -5.86, 19.126, 5.033, -0.208, paint)
  boards(frame(0.208), 13.6, 0.49, 19.126, 4.971)
  box(13.53, 4.95, -0.78, 19.126, 5.222, -0.184, paint)
  face([[19.126, 5.231, -0.208], [19.126, 5.033, -5.86], [19.126, 6.811, -2.902]], paint)
  slope(f, 13.512, 19.337, 0.04, 5.097, -2.902, 6.813, 16)
  slope(f, 13.512, 19.337, -6.014, 4.953, -2.902, 6.813, 17)
  dormer(frame(0.233), 16.424, 4.918, 2.709, 0.672)
  dormer(frame(5.637, true), 2.738, 4.918, 2.769, 0.672)
}
