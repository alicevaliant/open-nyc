import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { trimBands } from '../../kit/trim.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { lettering } from '../../lettering.js'

// Valentine–Varian House. The west wall faces Bainbridge Avenue. The
// two pitches and the porch have independent profiles in the laser scan.
const mortar = 0xb8aea0, stones = [0x706b64, 0x8e8272, 0x787572, 0x867a6b, 0x665f59, 0x928b82, 0x81796f]
const ivory = 0xf3ecd9, putty = 0xd7cebb, iron = 0x211f24, shadow = 0x474344

// The Bainbridge wall has wandering beds, from thin slips to deep blocks.
// Shared and slowly varying joint heights keep adjacent courses together.
const rubble = [0x56545a, 0x807462, 0x706f70, 0x837569, 0x605953, 0x888481, 0x67676a]
function fieldstone(f, a, b, y, h, i, step, n, z) {
  const bed = (row, x) => row * step + 0.032 * Math.sin(2.21 * row + 1.93 * x)
  const foot = x => Math.max(y, bed(i, x) + 0.013)
  const head = x => Math.min(h, bed(i + 1, x) - 0.011)
  if (Math.min(head(a) - foot(a), head(b) - foot(b)) < 0.047) return
  const color = rubble[n % rubble.length]
  const skew = (n % 6) * 0.005
  const left = [a + skew, foot(a), z], right = [b - 0.027 + skew, foot(b), z]
  const crown = [b - skew, head(b), z + 0.006]
  if (n % 3 && b - a > 0.16) {
    const shoulder = [a, head(a) - 0.034, z], corner = [a + 0.055, head(a), z + 0.008]
    f.face([left, right, crown, shoulder], color)
    f.face([shoulder, crown, corner], color)
  } else {
    f.face([left, right, crown, [a + 0.027 - skew, head(a), z + 0.006]], color)
  }
}

// Vary the joints as well as the stone colour. Keep a continuous bed
// behind the shallow relief and use clipping, not glass over masonry.
function stone(f, l, y, r, h, { step = 0.168, west = true } = {}) {
  panel(f, l, y, r, h, -0.026, west ? 0xb4b1aa : mortar)
  for (let i = Math.floor(y / step); i * step < h; i++) {
    const low = Math.max(y, i * step + 0.013), high = Math.min(h, (i + 1) * step - 0.009)
    if (high - low < 0.04) continue
    let x = -0.133 * (i % 4)
    for (let j = 0; x < r; j++) {
      const n = Math.abs(i * i * 37 + 53 * j + i * j * 11 + 3 * j * j)
      const end = x + step * (1.59 + (n % 13) * 0.165)
      const a = Math.max(l, x), b = Math.min(end - 0.026, r)
      if (b - a > 0.077) {
        const tilt = ((n % 5) - 2) * 0.008, z = (n % 8) * 0.004
        if (west) fieldstone(f, a, b, y, h, i, step, n, z)
        else f.face([[a, low + Math.abs(tilt), z], [b - 0.015, low, z], [b, high - Math.abs(tilt), z + 0.006],
          [a + 0.021, high, z + 0.006]], stones[n % stones.length])
      }
      x = end
    }
  }
}

// The dark leaves show two broad fields, not rows of slats. Their
// cross-rails sit well above the sash meeting rail on the outer bays.
function shutter(f, l, r, y, top, split) {
  const frame = 0x292931, stile = 0.051, rail = 0.068
  const middle = y + split * (top - y) - rail / 2
  f.box(l, y, 0.041, r, top, 0.107, 0x16151b)
  rectReveal(f, l, y, r, top, { from: 0.107, to: 0.131, color: iron })
  sashFrame(f, l, y, r, top, {
    stiles: [stile, 0.131, frame], rails: [rail, 0.131, frame], inset: stile,
    at: [y, middle, top - rail],
  })
  for (const [a, b] of [[y + rail, middle], [middle + rail, top - rail]]) {
    rectReveal(f, l + stile, a, r - stile, b, {
      from: 0.131, to: 0.107, color: frame, light: [1.34, 0.83, 0.6, 1],
    })
  }
}

function sash(f, x, y, top, upper) {
  const half = upper ? 0.366 : 0.46, mid = (y + top) / 2
  const l = x - half, r = x + half, pane = half - 0.084
  sashFrame(f, l, y, r, top, { stiles: [0.064, -0.154, 0.052, ivory] })
  const split = !upper ? 0.70 : x === 7.24 ? 0.44 : 0.62
  shutter(f, l - 0.026 - half, l - 0.026, y, top, split)
  shutter(f, r + 0.026, r + 0.026 + half, y, top, split)

  // Six over six. The pale upper sash runs just outside the dark lower one.
  for (const [a, b, z, glass] of [[y, mid, -0.121, 0x292631], [mid, top, -0.076, 0x777f87]]) {
    panel(f, l, a, r, b, z, glass, upper ? 9.375 : 9.25)
    sashFrame(f, l + 0.064, a, r - 0.064, b, { stiles: [0.02, z + 0.045, ivory] })
    for (const bar of [x - pane / 3, x + pane / 3]) {
      panel(f, bar - 0.018, a, bar + 0.018, b, z + 0.037, ivory)
    }
    const t = (a + b) / 2
    panel(f, l, t - 0.018, r, t + 0.018, z + 0.027, ivory)
  }
  f.box(l, mid - 0.03, -0.122, r, mid + 0.03, -0.01, ivory)
  trimBands(f, l, r, [
    [y - 0.081, y, 0.049, -0.161, 0.131, ivory],
    [top, top + 0.079, 0.039, -0.164, 0.076, putty],
  ])
}

function entry(f) {
  const { box, face } = f, x = 7.1
  box(x - 1.135, 0.63, -0.218, x + 1.135, 3.185, -0.114, putty)
  box(x - 0.448, 0.645, -0.115, x + 0.448, 2.802, -0.083, ivory)
  for (const s of [-1, 1]) {
    const u = x + 0.21 * s, v = x + 0.556 * s, p = x + 0.948 * s
    for (const [a, b] of [[0.81, 1.46], [1.592, 2.322], [2.456, 2.71]]) {
      box(u - 0.151, a, -0.084, u + 0.151, b, -0.061, 0xb9ad98)
      panel(f, u - 0.13, a + 0.025, u + 0.13, b - 0.022, -0.051, ivory)
    }
    panel(f, v - 0.073, 1.805, v + 0.073, 2.738, -0.092, 0x453e37, 9.375)
    for (const h of [2.105, 2.417]) box(v - 0.074, h, -0.09, v + 0.074, h + 0.027, -0.059, ivory)
    box(p - 0.182, 0.646, -0.117, p + 0.182, 2.83, 0.065, ivory)
    for (let i = -2; i <= 2; i++) panel(f, p + i * 0.054, 0.911, p + i * 0.054 + 0.022, 2.734, 0.073, putty)
    box(p - 0.19, 2.781, -0.108, p + 0.19, 2.901, 0.122, putty)
  }
  box(x + 0.365, 1.499, -0.088, x + 0.407, 1.748, -0.014, iron)
  box(x - 1.15, 2.891, -0.118, x + 1.15, 3.096, 0.096, ivory)
  lettering(f, '3266', x, 2.93, 0.111, 0.424, 0.101, iron, 1, 0)
  box(x - 1.303, 3.109, -0.052, x + 1.303, 3.255, 1.84, putty)
  box(x - 0.119, 3.051, 0.721, x + 0.119, 3.11, 0.867, iron)
  // Horizontal bead across the base of the recessed gable.
  box(x - 1.33, 3.159, 1.763, x + 1.33, 3.222, 1.875, ivory)
  for (const s of [-1, 1]) {
    const u = x + s * 1.149
    box(u - 0.077, 0.631, 1.441, u + 0.077, 3.124, 1.607, ivory)
    box(u - 0.105, 2.942, 1.404, u + 0.105, 3.119, 1.641, putty)
    const end = x + s * 1.476
    face([[x, 4.044, 1.767], [end, 3.235, 1.767], [x, 3.235, 1.767]], putty, 0, 0.81)
    const at = (v, dz, h) => [v ? end : x, (v ? 3.265 : 4.074) + h, dz]
    face([at(0, -0.05, 0), at(1, -0.05, 0), at(1, 1.911, 0), at(0, 1.911, 0)], shadow)
    face([at(0, 1.903, -0.034), at(1, 1.903, -0.034), at(1, 1.903, -0.237), at(0, 1.903, -0.237)], ivory)
    face([at(0, 1.903, -0.237), at(1, 1.903, -0.237), at(1, 1.767, -0.237), at(0, 1.767, -0.237)], putty, 0, 0.63)
    face([at(0, 1.911, 0), at(1, 1.911, 0), at(1, 1.911, -0.034), at(0, 1.911, -0.034)], iron)
    face([at(1, -0.05, 0), at(1, 1.911, 0), at(1, 1.911, -0.237), at(1, -0.05, -0.237)], ivory)
    for (let i = 0; i < 4; i++) {
      const z = 1.621 + i * 0.299
      box(u - 0.016, 0.622 - 0.155 * i, z, u + 0.016, 1.503 - 0.155 * i, z + 0.033, iron)
    }
    const rail = (z, dy) => [u, 1.525 - (z - 1.621) * 0.518 + dy, z]
    face([rail(1.6, 0), rail(2.583, 0), rail(2.583, -0.054), rail(1.6, -0.054)], iron)
  }
  for (let i = 0; i < 4; i++) {
    const z = 1.75 + i * 0.299, h = 0.64 - 0.155 * i
    box(x - 1.39, -0.551, i === 0 ? -0.21 : z - 0.299, x + 1.39, h, z, 0x92877b)
    box(x - 1.414, h - 0.069, z - 0.29, x + 1.414, h + 0.006, z + 0.035, 0xb1a596)
  }
}

function west(f) {
  const { length: w, box } = f
  for (const [upper, centers, y, h] of [
    [false, [2.18, 4.69, 7.1, 9.91, 12.48], 1.61, 3.03],
    [true, [2.17, 4.77, 7.24, 10.01, 12.55], 4.21, 5.306],
  ]) {
    let l = 0
    for (const x of centers) {
      const door = !upper && x === 7.1, radius = door ? 1.135 : upper ? 0.366 : 0.46
      stone(f, l, upper ? 3.17 : -0.53, x - radius, upper ? 5.83 : 3.17)
      stone(f, x - radius, upper ? 3.17 : -0.53, x + radius, door ? 0.64 : y)
      if (door) entry(f)
      else {
        sash(f, x, y, h, upper)
        stone(f, x - radius, h, x + radius, upper ? 5.83 : 3.17)
      }
      l = x + radius
    }
    stone(f, l, upper ? 3.17 : -0.53, w, upper ? 5.83 : 3.17)
  }
  trimBands(f, 0, w, [
    [5.533, 5.798, 0.033, -0.12, 0.101, putty],
    [5.741, 5.815, 0.074, -0.108, 0.211, ivory],
  ])
  f.face([[0, 5.79, 0], [w, 5.79, 0], [w, 6.026, 0], [0, 5.885, 0]], putty)
  box(0.39, -0.16, 0.054, 0.491, 5.779, 0.155, putty)
}

function roof({ face, box }) {
  const peak = (x) => [x, 9.474 - 0.00438 * (x - 7.1), -5.336 + 0.02544 * (x - 7.1)]
  for (const rear of [false, true]) {
    const at = (side, t) => {
      const x = side ? 14.31 : -0.105, r = peak(x + (side ? 0.103 : 0.299))
      const e = rear ? [x + (side ? 0.21 : 0.58), 6.01, side ? -10.57 : -11.04] :
        [x, side ? 5.92 : 5.80, 0.194]
      return r.map((v, i) => v + t * (e[i] - v))
    }
    for (let i = 0; i < 32; i++) {
      const a = i / 32, b = (i + 1) / 32
      face([at(0, a), at(1, a), at(1, b), at(0, b)], [0x665e54, 0x6c655b, 0x70685d][i % 3])
    }
    const drop = ([x, y, z]) => [x, y - 0.118, z]
    for (const side of [0, 1]) {
      const a = at(side, 0), b = at(side, 1)
      face([a, b, drop(b), drop(a)], putty)
    }
    const a = at(0, 1), b = at(1, 1)
    face([a, b, drop(b), drop(a)], shadow)
  }
  for (const [x, z, h] of [[1.247, -5.19, 10.425], [13.604, -4.96, 10.56]]) {
    box(x - 0.491, 8.4, z - 0.455, x + 0.491, h - 0.074, z + 0.455, putty)
    box(x - 0.528, h - 0.092, z - 0.489, x + 0.528, h, z + 0.489, ivory)
    box(x - 0.32, h, z - 0.269, x + 0.32, h + 0.009, z + 0.269, shadow)
  }
}

export function draw(batch, { ring: [a, b, c, d] }) {
  const frame = (p, q) => rowFrame(batch, p, q, -0.68)
  const front = frame(a, b), back = frame(c, d)
  west(front)
  stone(back, 0, -0.54, back.length, 6.21, { step: 0.259, west: false })
  back.box(-0.019, 5.899, -0.05, back.length + 0.019, 6.194, 0.181, putty)
  for (const [f, ridge, left, right, peak] of [
    [frame(b, c), 5.155, 6.03, 6.26, 9.432],
    [frame(d, a), 5.133, 6.217, 5.885, 9.477],
  ]) {
    stone(f, 0, -0.55, f.length, 5.821, { step: 0.235, west: false })
    f.face([[0, 5.821, 0], [f.length, 5.821, 0], [f.length, right, 0], [0, left, 0]], stones[1])
    f.face([[0, left, 0], [f.length, right, 0], [ridge, peak, 0]], stones[1])
    for (const x of [0, f.length - 0.083]) f.box(x, -0.55, -0.077, x + 0.083, 5.815, -0.014, stones[1])
  }
  roof(front)
}
