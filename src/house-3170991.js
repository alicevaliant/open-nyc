import { rowFrame } from './row-frame.js'

const brick = 0x825245, russet = 0x894536, dark = 0x512f2c, ash = 0x78554a
const stone = 0xe6cb9f, gold = 0xd8af74, frame = 0x392f2b, glass = 0x38434a
const tau = 2 * Math.PI

function panel({ face }, l, low, r, high, z, color, kind = 0) {
  face([[l, low, z], [r, low, z], [r, high, z], [l, high, z]], color, kind)
}

// Pointed heads are two intersecting arcs, unlike the window rims within them.
function arch(f, x, base, spring, r, rise, z, color, pointed = false, rim = 0.12) {
  const n = pointed ? 20 : 10, depth = z + rim * 0.66
  const angle = pointed ? Math.PI / 3 : Math.PI / 2
  const at = (j, extra, d) => {
    const a = angle * (1 - Math.abs(2 * j / n - 1))
    const u = (Math.cos(a) - Math.cos(angle)) / (1 - Math.cos(angle))
    return [x + (j < n / 2 ? 1 : -1) * u * (r + extra), spring + Math.sin(a) * (rise + extra) / Math.sin(angle), d]
  }
  const kind = color === glass ? 9.375 : 0
  if (spring > base) {
    panel(f, x - r, base, x + r, spring, z, color, kind)
    for (const a of [x - r - rim, x + r]) f.box(a, base, z - 0.02, a + rim, spring, depth, dark)
  }
  for (let i = 0; i < n; i++) {
    const a = at(i, 0, z), b = at(i + 1, 0, z)
    f.face([[x, spring, z], a, b], color, kind)
    const c = at(i, 0, depth), d = at(i + 1, 0, depth)
    f.face([a, b, d, c], dark)
    f.face([c, d, at(i + 1, rim, depth), at(i, rim, depth)], i % 2 ? russet : dark)
    f.face([at(i, rim, depth), at(i + 1, rim, depth), at(i + 1, rim, z - 0.06), at(i, rim, z - 0.06)], dark)
  }
}

function wheel(f, x, y, r, color) {
  const point = (j, scale, z) => [x + r * scale * Math.cos(tau * j / 24), y + r * scale * Math.sin(tau * j / 24), z]
  for (let i = 0; i < 24; i++) {
    const a = point(i, 1, 0.136), b = point(i + 1, 1, 0.136)
    f.face([[x, y, 0.136], a, b], color, 9.25)
    const c = point(i, 1, 0.245), d = point(i + 1, 1, 0.245)
    f.face([a, b, d, c], frame)
    f.face([c, d, point(i + 1, 1.14, 0.245), point(i, 1.14, 0.245)], i % 2 ? russet : dark)
    f.face([point(i, 1.14, 0.245), point(i + 1, 1.14, 0.245), point(i + 1, 1.14, 0.07), point(i, 1.14, 0.07)], dark)
  }
  if (r > 1) {
    for (let j = 2; j < 24; j += 4) {
      f.face([point(j, 1, 0.174), point(j + 8, 1, 0.174), point(j + 8, 0.94, 0.174), point(j, 0.94, 0.174)], frame)
    }
  }
}

function light(f, x, base, spring, r, pale = false) {
  arch(f, x, base, spring, r, r, 0.121, glass)
  const rail = (y) => panel(f, x - r, y, x + r, y + 0.069, 0.152, frame)
  if (pale) {
    arch(f, x, spring - 0.18, spring, r * 0.93, r * 0.93, 0.149, 0xbab5a6, false, 0.04)
    rail(spring - 0.2)
  }
  rail((base + spring) / 2)
  rail(spring - 0.035)
  panel(f, x - 0.028, base, x + 0.028, spring, 0.162, frame)
  f.box(x - r - 0.16, base - 0.08, 0.08, x + r + 0.16, base, 0.25, dark)
}

// Narrow cream inlay turns at each step in the parapet.
function border(f, a, b, y, top) {
  const n = Math.round((b - a + top - y) / 1.08)
  const dx = (b - a) / n, dy = (top - y) / n
  for (let i = 0; i < n; i++) {
    const x = a + dx * i, h = y + dy * i
    const p = (u, v) => [x + u * dx - v * dy, h + u * dy + v * dx, 0.11]
    f.face([p(-0.075, 0), p(0, -0.085), p(0.075, 0), p(0, 0.085)], gold)
    f.face([p(0.097, -0.06), p(0.903, -0.06), p(0.903, 0.06), p(0.097, 0.06)], stone)
  }
}

function podium(f, end, bays) {
  const { box } = f
  box(0, -1.4, -0.12, end, 4.49, 0.052, brick)
  box(0, -1.4, -0.12, end, 1.14, 0.09, 0x734237)
  for (let x = 0.07; x < end - 0.16; x += 0.28) box(x, 4.16, 0.05, x + 0.134, 4.47, 0.206, dark)
  box(0, 4.44, 0, end, 4.58, 0.34, dark)
  box(0, 4.56, 0, end, 4.62, 0.36, ash)
  for (const x of bays) {
    panel(f, x - 0.5, 1.3, x + 0.5, 3.11, 0.063, 0x302829)
    for (let j = -3; j <= 3; j++) panel(f, x + j * 0.13, 1.3, x + j * 0.13 + 0.026, 3.11, 0.083, ash)
    box(x - 0.56, 1.24, 0.042, x + 0.56, 1.32, 0.143, dark)
  }
  for (let i = 0; i < 19; i++) {
    const y = 1.15 + i * 0.156
    panel(f, 0, y, end, y + 0.016, 0.056, 0x916458)
  }
}

function corner(f, x) {
  arch(f, x, 4.62, 6.3, 0.41, 0.53, 0.084, glass, true, 0.16)
  arch(f, x, 9.13, 10.62, 0.34, 0.49, 0.078, glass, true)
  for (const y of [8.8, 12.07, 12.34]) f.box(x - 1.52, y, -0.05, x + 1.52, y + 0.13, 0.128, dark)
}

function avenue(f) {
  const { box } = f
  podium(f, 25.6, [1.55, 6.84, 8.29, 12.98, 14.44, 15.9, 20.55, 22.1, 23.65])
  corner(f, 1.53)
  for (const [a, b, h] of [[3.06, 6.8, 17.94], [6.8, 21.65, 18.82], [21.65, 25.6, 17.94]]) {
    box(a, 4.52, -0.24, b, h, 0.034, ash)
    box(a, h - 0.115, -0.25, b, h + 0.018, 0.12, dark)
    border(f, a + 0.26, b - 0.26, h - 0.49, h - 0.49)
  }
  for (const x of [3.44, 25.17]) border(f, x, x, 4.62, 17.45)
  for (const x of [7.05, 21.39]) border(f, x, x, 17.36, 18.36)
  for (const [x, r, peak, row] of [
    [6.79, 1.94, 14.3, [5.76, 7.66]],
    [14.05, 3.7, 16.24, [11.21, 12.63, 14.05, 15.47, 16.89]],
    [21.56, 1.93, 14.3, [20.34, 22.76]],
  ]) {
    arch(f, x, 8.91, 10.43, r, peak - 10.43, 0.074, stone, true, 0.264)
    panel(f, x - r, 6.9, x + r, 8.91, 0.074, 0xc2a481)
    box(x - r - 0.3, 8.75, 0.04, x + r + 0.3, 8.98, 0.31, dark)
    for (const a of row) light(f, a, 4.64, 7.32, 0.47, true)
    if (row.length === 2) light(f, x, 9, 11.81, 0.885)
  }
  wheel(f, 14.05, 13.24, 1.29, 0x52545a)
  for (const x of [11.88, 14.05, 16.22]) light(f, x, 9, x === 14.05 ? 10.81 : 12.05, 0.605)

  // Western end rises above the stepped field. The striped brow hides the threshold.
  box(25.6, -1.4, -2.8, 30.18, 19.56, 0.016, 0x695148)
  box(25.6, 19.47, -2.86, 30.21, 19.7, 0.16, dark)
  for (let j = 0; j < 5; j++) arch(f, 26.48 + j * 0.68, 16.96, 17.13, 0.2, 0.23, 0.071, dark)
  for (const x of [27.19, 28.56]) {
    light(f, x, 13.03, 14.76, 0.477, true)
    light(f, x, 9.06, 10.41, 0.35)
  }
  wheel(f, 27.875, 15.95, 0.4, 0xb4b6ad)
  arch(f, 28.02, 0, 3.4, 1.11, 0.99, 0.062, frame, false, 0.22)
  box(25.37, 3.41, 0, 29.5, 3.52, 1.52, dark)
  for (let j = 0; j < 16; j++) {
    const x = 25.37 + j * 0.257
    panel(f, x, 3.26, x + 0.257, 3.52, 1.527, j % 2 ? 0x453d32 : 0x877765)
  }
  for (const x of [25.42, 29.35]) box(x, -1.4, 1.36, x + 0.073, 3.42, 1.434, 0xb9ad92)
}

function coney(f) {
  podium(f, f.length, [4.54, 6.1, 7.68, 9.26])
  corner(f, 1.55)
  corner(f, 13.55)
  f.box(2.36, 4.53, -0.24, 11.99, 17.88, 0.036, ash)
  for (const x of [2.77, 11.42]) border(f, x, x, 4.62, 17.39)
  border(f, 2.77, 11.42, 17.39, 17.39)
  arch(f, 7.34, 8.86, 10, 3.65, 6.04, 0.073, stone, true, 0.33)
  wheel(f, 7.53, 13.51, 1.245, 0x9ca3a4)
  f.box(3.51, 8.67, 0.04, 11.24, 8.85, 0.29, dark)
  for (const x of [4.5, 10.75]) {
    panel(f, x - 0.48, 4.66, x + 0.48, 6.57, 0.08, glass, 9.375)
    panel(f, x - 0.04, 4.66, x + 0.04, 6.57, 0.104, frame)
  }
  arch(f, 7.72, 6.75, 7.38, 1.48, 1.74, 0.095, stone, false, 0.25)
  for (const x of [7.03, 8.41]) light(f, x, 4.65, 6.92, 0.54, true)
  wheel(f, 7.72, 8.055, 0.43, 0xb1b3aa)
}

function turret(f, x, d, sides, profile) {
  for (let j = 0; j < sides; j++) {
    const point = (i, [y, r]) => [x + r * Math.cos(i * tau / sides), y, -d + r * Math.sin(i * tau / sides)]
    for (let k = 1; k < profile.length; k++) {
      const a = profile[k - 1], b = profile[k]
      f.face([point(j, a), point(j + 1, a), point(j + 1, b), point(j, b)], b[2], 0, 0.87 + Math.sin(tau * j / sides) * 0.13)
    }
    const top = profile.at(-1)
    f.face([point(j, top), point(j + 1, top), [x, top[0], -d]], top[2])
  }
}

export function draw(batch, { ring }) {
  const walls = ring.map((a, i) => rowFrame(batch, a, ring[(i + 1) % ring.length], -0.73))
  const f = walls[0]
  for (const { length, box } of walls) box(0, -1.4, -0.22, length, 17.39, 0, brick)
  f.face([[0, 16.94, 0], [f.length, 16.94, 0], [30.1444, 16.94, -14.6586], [0, 16.94, -15.1061]], 0x857b6e, 5)
  avenue(f)
  coney(walls[3])
  turret(f, 1.19, 1.29, 8, [
    [16.9, 1.49], [17.72, 1.44, dark], [17.81, 1.33, ash], [18.55, 1.33, 0xc4aa82],
    [18.69, 1.36, frame], [21.95, 1.29, 0x473635], [22.28, 1.51, dark], [22.41, 1.55, frame],
    [23.15, 1.53, dark], [23.32, 1.64, frame], [23.58, 1.65, dark], [23.74, 1.49, frame],
    [24.26, 1.29, 0x473635], [24.84, 0.42, 0x372e2e],
  ])
  const green = 0x60998f
  turret(f, 1.35, 13.33, 16, [
    [16.9, 1.46], [19.68, 1.46, ash], [19.85, 1.68, dark], [20.03, 1.71, 0x3e716a],
    [20.65, 1.72, green], [21.18, 1.42, green], [21.7, 0.93, green], [22.13, 0.22, green],
    [22.38, 0.1, 0x3e716a],
  ])
}
